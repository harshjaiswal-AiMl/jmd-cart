import http from "node:http";
import { describe, it, expect, beforeEach, afterAll, beforeAll } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  UnconfiguredEInvoiceProvider,
  getEInvoiceProvider,
  setEInvoiceProvider,
  resetEInvoiceProvider,
  GenericGspEInvoiceProvider,
} from "@/lib/e-invoice";
import { billingService } from "@/modules/billing/billing.service";
import { eInvoiceService } from "@/modules/billing/einvoice.service";
import { settingsService } from "@/modules/settings/settings.service";
import { UserRole, InvoiceStatus, PaymentMode } from "@prisma/client";

describe("E-Invoice IRP Integration (B1)", () => {
  let mockServer: http.Server;
  let mockBaseUrl: string;
  let authCalls = 0;
  let forceDuplicateError = false;
  let failFirstAttempt500 = false;
  let invoiceCalls = 0;

  beforeAll(async () => {
    mockServer = http.createServer((req, res) => {
      let rawBody = "";
      req.on("data", (chunk) => {
        rawBody += chunk;
      });
      req.on("end", () => {
        res.setHeader("Content-Type", "application/json");
        if (req.url === "/eivital/v1.04/auth" && req.method === "POST") {
          authCalls++;
          res.writeHead(200);
          res.end(
            JSON.stringify({
              Status: 1,
              Data: { AuthToken: "mock-irp-token-abc123" },
            })
          );
          return;
        }

        if (req.url === "/eicore/v1.03/Invoice" && req.method === "POST") {
          invoiceCalls++;
          if (failFirstAttempt500 && invoiceCalls === 1) {
            res.writeHead(502);
            res.end(JSON.stringify({ Status: 0, message: "Bad Gateway" }));
            return;
          }
          if (forceDuplicateError) {
            res.writeHead(400);
            res.end(
              JSON.stringify({
                Status: 0,
                ErrorDetails: [
                  { ErrorCode: "2150", ErrorMessage: "Duplicate IRN for document" },
                ],
              })
            );
            return;
          }
          const parsed = JSON.parse(rawBody || "{}");
          const docNo = parsed?.DocDtls?.No || "INV";
          res.writeHead(200);
          res.end(
            JSON.stringify({
              Status: 1,
              Data: {
                Irn: `64CHARIRN_${docNo.replace(/[^A-Za-z0-9]/g, "")}_VERIFIED`,
                AckNo: "112026000012345",
                AckDt: new Date().toISOString(),
                SignedQRCode: "eyJhbGciOiJSUzI1NiJ9.SIGNED_QR_DATA",
              },
            })
          );
          return;
        }

        if (req.url === "/eicore/v1.03/Invoice/Cancel" && req.method === "POST") {
          res.writeHead(200);
          res.end(
            JSON.stringify({
              Status: 1,
              Data: { CancelDate: new Date().toISOString() },
            })
          );
          return;
        }

        res.writeHead(404);
        res.end(JSON.stringify({ Status: 0, message: "Not found" }));
      });
    });

    await new Promise<void>((resolve) => {
      mockServer.listen(0, "127.0.0.1", () => {
        const addr = mockServer.address() as { port: number };
        mockBaseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => mockServer.close(() => resolve()));
  });

  beforeEach(async () => {
    resetEInvoiceProvider();
    authCalls = 0;
    invoiceCalls = 0;
    forceDuplicateError = false;
    failFirstAttempt500 = false;
    await prisma.setting.deleteMany({
      where: { key: "einvoice_settings" },
    });
  });

  it("defaults to UnconfiguredEInvoiceProvider when credentials are absent (no fake IRN)", async () => {
    const provider = getEInvoiceProvider();
    expect(provider).toBeInstanceOf(UnconfiguredEInvoiceProvider);
    expect(provider.isLive).toBe(false);

    const business = await settingsService.getBusinessDetails();
    const b2bInvoice: any = {
      id: "inv-b2b",
      number: "INV/26-27/000003",
      party: { gstin: "10ABCDE1234F1Z5", name: "Gupta Traders" },
    };

    const res = await provider.generateIrn(b2bInvoice, business);
    expect(res.success).toBe(false);
    expect(res.status).toBe("EINVOICE_NOT_CONFIGURED");
    expect(res.irn).toBeUndefined();
  });

  it("caches auth token, generates IRN/QR via recorded-contract IRP server, retries 5xx, and enforces 24h cancel window", async () => {
    const gsp = new GenericGspEInvoiceProvider({
      baseUrl: mockBaseUrl,
      clientId: "test_client",
      clientSecret: "test_secret",
      gstin: "10AAAAA0000A1Z5",
      username: "jmd_test",
      password: "secret",
      sandbox: true,
    });
    const business = await settingsService.getBusinessDetails();
    const b2bInvoice: any = {
      id: "inv-gsp-1",
      number: "INV/26-27/000101",
      version: 1,
      createdAt: new Date(),
      taxablePaise: 10000,
      cgstPaise: 900,
      sgstPaise: 900,
      igstPaise: 0,
      roundOffPaise: 0,
      totalPaise: 11800,
      party: { gstin: "10ABCDE1234F1Z5", name: "Gupta Traders" },
      items: [],
    };

    // Retry on transient 502
    failFirstAttempt500 = true;
    const genRes = await gsp.generateIrn(b2bInvoice, business);
    expect(genRes.success).toBe(true);
    expect(genRes.status).toBe("GENERATED");
    expect(genRes.irn).toContain("64CHARIRN_INV2627000101");
    expect(genRes.qrCode).toContain("SIGNED_QR_DATA");
    expect(invoiceCalls).toBe(2);
    expect(authCalls).toBe(1);

    // Duplicate IRN validation error (4xx, no retry)
    forceDuplicateError = true;
    const dupRes = await gsp.generateIrn(b2bInvoice, business);
    expect(dupRes.success).toBe(false);
    expect(dupRes.status).toBe("FAILED");
    expect(dupRes.error).toContain("Duplicate IRN");
    expect(authCalls).toBe(1); // token reused from cache!

    // Cancel outside 24h window -> blocked
    const oldAck = new Date(Date.now() - 25 * 60 * 60 * 1000);
    const expiredCancel = await gsp.cancelIrn(genRes.irn!, "Mistake", undefined, oldAck);
    expect(expiredCancel.success).toBe(false);
    expect(expiredCancel.error).toContain("24 hours");

    // Cancel inside 24h window -> succeeds
    const validCancel = await gsp.cancelIrn(genRes.irn!, "Mistake", undefined, new Date());
    expect(validCancel.success).toBe(true);
    expect(validCancel.status).toBe("CANCELLED");
  });

  it("end-to-end: finalizeInvoice without GSP creds records EINVOICE_NOT_CONFIGURED, then retry with GSP stores attempt + IRN", async () => {
    const product = await prisma.product.findFirst({ where: { active: true } });
    if (!product) throw new Error("No active product");

    let party = await prisma.party.findFirst({ where: { gstin: { not: null } } });
    if (!party) {
      party = await prisma.party.create({
        data: {
          name: "Test E-Invoice B2B Party",
          type: "RETAILER",
          phone: "9876599999",
          gstin: "10ABCDE1234F1Z5",
          creditLimitPaise: 5000000,
          creditDays: 30,
        },
      });
    }

    const shopLoc = await prisma.location.findFirst({ where: { type: "SHOP" } });
    if (!shopLoc) throw new Error("No shop location");

    await prisma.stockBalance.upsert({
      where: { productId_locationId: { productId: product.id, locationId: shopLoc.id } },
      update: { qty: { increment: 50 } },
      create: { productId: product.id, locationId: shopLoc.id, qty: 50 },
    });

    const admin = await prisma.user.findFirst({ where: { role: UserRole.SUPER_ADMIN } });
    if (!admin) throw new Error("No super admin found");

    // 1. Finalize without credentials -> must NOT create fake IRN
    const finalized = await billingService.finalizeInvoice(
      UserRole.SUPER_ADMIN,
      {
        channel: "SHOP",
        locationId: shopLoc.id,
        partyId: party.id,
        idempotencyKey: `einv_unconf_${Date.now()}`,
        items: [{ productId: product.id, qty: 2 }],
        payments: [{ mode: PaymentMode.CASH, amountPaise: 100 }],
      },
      admin.id,
      "127.0.0.1"
    );

    expect(finalized.irn).toBeNull();
    const invBefore = await prisma.invoice.findUnique({ where: { id: finalized.id } });
    expect(invBefore?.einvoiceStatus).toBe("EINVOICE_NOT_CONFIGURED");

    // 2. Retry with GSP provider -> stores IRN + einvoice_attempts row
    setEInvoiceProvider(
      new GenericGspEInvoiceProvider({
        baseUrl: mockBaseUrl,
        clientId: "test_client",
        clientSecret: "test_secret",
        gstin: "10AAAAA0000A1Z5",
        username: "jmd_test",
        password: "secret",
        sandbox: true,
      })
    );

    const retryRes = await eInvoiceService.generateForInvoice(finalized.id);
    expect(retryRes.status).toBe("GENERATED");
    expect(retryRes.irn).toContain("64CHARIRN");

    const attempts = await prisma.eInvoiceAttempt.findMany({
      where: { invoiceId: finalized.id },
      orderBy: { createdAt: "asc" },
    });
    expect(attempts.length).toBe(2);
    expect(attempts[0].status).toBe("EINVOICE_NOT_CONFIGURED");
    expect(attempts[1].status).toBe("GENERATED");

    // 3. Cancel invoice triggers IRN cancellation
    const cancelRes = await billingService.cancelInvoice(
      UserRole.SUPER_ADMIN,
      { invoiceId: finalized.id, reason: "Test cancel" },
      admin.id,
      "127.0.0.1"
    );
    expect(cancelRes.invoice.status).toBe(InvoiceStatus.CANCELLED);
    const invAfter = await prisma.invoice.findUnique({ where: { id: finalized.id } });
    expect(invAfter?.einvoiceStatus).toBe("CANCELLED");
  });
});
