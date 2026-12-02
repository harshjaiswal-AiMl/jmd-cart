import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { billingRepository } from "@/modules/billing/billing.repository";
import { settingsService } from "@/modules/settings/settings.service";
import {
  getEInvoiceProvider,
  EInvoiceGenerationResult,
  EInvoiceCancellationResult,
} from "@/lib/e-invoice";

function maskSecrets(obj: unknown): Prisma.InputJsonValue | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const clone = JSON.parse(JSON.stringify(obj));
  const redactKeys = new Set([
    "client_secret",
    "clientSecret",
    "Password",
    "password",
    "AuthToken",
    "authToken",
  ]);
  function walk(node: unknown) {
    if (!node || typeof node !== "object") return;
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (redactKeys.has(k)) {
        (node as Record<string, unknown>)[k] = "***MASKED***";
      } else if (typeof v === "object") {
        walk(v);
      }
    }
  }
  walk(clone);
  return clone as Prisma.InputJsonValue;
}

export const eInvoiceService = {
  async generateForInvoice(
    invoiceId: string,
    idempotencyKey?: string
  ): Promise<EInvoiceGenerationResult> {
    const [fullInvoice, businessDetails, eInvoiceSettings] = await Promise.all([
      billingRepository.findById(invoiceId),
      settingsService.getBusinessDetails(),
      settingsService.getEInvoiceSettings(),
    ]);

    if (!fullInvoice) {
      throw new Error(`Invoice ${invoiceId} not found`);
    }

    const provider = getEInvoiceProvider(
      eInvoiceSettings,
      businessDetails.gstin
    );

    if (!provider.isEligible(fullInvoice)) {
      const skipped: EInvoiceGenerationResult = {
        success: true,
        status: "SKIPPED",
        message: "B2C / unregistered buyer; E-Invoice not applicable.",
      };
      await prisma.invoice.update({
        where: { id: invoiceId },
        data: { einvoiceStatus: "SKIPPED", einvoiceError: null },
      });
      return skipped;
    }

    const result = await provider.generateIrn(
      fullInvoice,
      businessDetails,
      idempotencyKey
    );

    await prisma.eInvoiceAttempt.create({
      data: {
        invoiceId,
        action: "GENERATE",
        provider: provider.name,
        status: result.status,
        idempotencyKey: idempotencyKey || `irn_${invoiceId}_v${fullInvoice.version}`,
        requestPayload: maskSecrets(result.requestPayload),
        responsePayload: maskSecrets(result.responsePayload),
        httpStatus: result.httpStatus ?? null,
        errorMessage: result.error ?? null,
      },
    });

    if (result.success && result.irn) {
      await prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          irn: result.irn,
          qr: result.qrCode ?? null,
          einvoiceStatus: "GENERATED",
          einvoiceAckNo: result.ackNo ?? null,
          einvoiceAckDate: result.ackDate ? new Date(result.ackDate) : new Date(),
          einvoiceError: null,
        },
      });
    } else {
      await prisma.invoice.update({
        where: { id: invoiceId },
        data: {
          einvoiceStatus: result.status,
          einvoiceError: result.error || "E-Invoice generation failed",
        },
      });
    }

    return result;
  },

  async cancelForInvoice(
    invoiceId: string,
    reason: string
  ): Promise<EInvoiceCancellationResult> {
    const [invoice, businessDetails, eInvoiceSettings] = await Promise.all([
      prisma.invoice.findUnique({
        where: { id: invoiceId },
        select: { id: true, irn: true, einvoiceAckDate: true },
      }),
      settingsService.getBusinessDetails(),
      settingsService.getEInvoiceSettings(),
    ]);

    if (!invoice || !invoice.irn) {
      throw new Error("Invoice does not have an active IRN to cancel.");
    }

    const provider = getEInvoiceProvider(
      eInvoiceSettings,
      businessDetails.gstin
    );
    const result = await provider.cancelIrn(
      invoice.irn,
      reason,
      undefined,
      invoice.einvoiceAckDate
    );

    await prisma.eInvoiceAttempt.create({
      data: {
        invoiceId,
        action: "CANCEL",
        provider: provider.name,
        status: result.status,
        requestPayload: maskSecrets(result.requestPayload),
        responsePayload: maskSecrets(result.responsePayload),
        httpStatus: result.httpStatus ?? null,
        errorMessage: result.error ?? null,
      },
    });

    await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        einvoiceStatus: result.success ? "CANCELLED" : "FAILED",
        einvoiceError: result.success ? null : result.error || "IRN cancel failed",
      },
    });

    return result;
  },
};
