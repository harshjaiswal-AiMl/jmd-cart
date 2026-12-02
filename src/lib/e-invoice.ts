import { InvoiceWithDetails } from "@/modules/billing/billing.types";
import { BusinessDetails, EInvoiceSettings } from "@/modules/settings/settings.types";

export type EInvoiceStatusType =
  | "GENERATED"
  | "SKIPPED"
  | "FAILED"
  | "EINVOICE_NOT_CONFIGURED"
  | "CANCELLED";

export interface EInvoiceGenerationResult {
  success: boolean;
  irn?: string;
  qrCode?: string;
  ackNo?: string;
  ackDate?: string;
  status: EInvoiceStatusType;
  message?: string;
  error?: string;
  httpStatus?: number;
  requestPayload?: Record<string, unknown>;
  responsePayload?: Record<string, unknown>;
}

export interface EInvoiceCancellationResult {
  success: boolean;
  irn: string;
  cancelledAt?: string;
  status: "CANCELLED" | "FAILED" | "EINVOICE_NOT_CONFIGURED";
  message?: string;
  error?: string;
  httpStatus?: number;
  requestPayload?: Record<string, unknown>;
  responsePayload?: Record<string, unknown>;
}

export interface EInvoiceProvider {
  readonly name: string;
  readonly isLive: boolean;

  isEligible(invoice: InvoiceWithDetails): boolean;

  generateIrn(
    invoice: InvoiceWithDetails,
    business: BusinessDetails,
    idempotencyKey?: string
  ): Promise<EInvoiceGenerationResult>;

  cancelIrn(
    irn: string,
    reason: string,
    remarks?: string,
    ackDate?: Date | string | null
  ): Promise<EInvoiceCancellationResult>;
}

export interface GspCredentials {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  gstin: string;
  username: string;
  password?: string;
  sandbox?: boolean;
}

export function isValidB2bInvoice(invoice: InvoiceWithDetails): boolean {
  const partyGstin = invoice.party?.gstin?.trim();
  return Boolean(partyGstin && partyGstin.length === 15);
}

/**
 * Unconfigured E-Invoice Provider.
 * Active whenever GSP credentials are missing. Never returns a fake/dummy IRN.
 */
export class UnconfiguredEInvoiceProvider implements EInvoiceProvider {
  public readonly name = "unconfigured";
  public readonly isLive = false;

  isEligible(invoice: InvoiceWithDetails): boolean {
    return isValidB2bInvoice(invoice);
  }

  async generateIrn(
    invoice: InvoiceWithDetails
  ): Promise<EInvoiceGenerationResult> {
    if (!this.isEligible(invoice)) {
      return {
        success: true,
        status: "SKIPPED",
        message:
          "Invoice is B2C or buyer does not have a valid 15-digit GSTIN; E-Invoice skipped.",
      };
    }

    return {
      success: false,
      status: "EINVOICE_NOT_CONFIGURED",
      error:
        "GSP E-Invoice credentials are not configured. Set EINVOICE_GSP_* environment variables or configure GSP credentials in Admin Settings.",
    };
  }

  async cancelIrn(irn: string): Promise<EInvoiceCancellationResult> {
    return {
      success: false,
      irn,
      status: "EINVOICE_NOT_CONFIGURED",
      error:
        "GSP E-Invoice credentials are not configured; cannot cancel IRN with IRP.",
    };
  }
}

/**
 * Real NIC / GSP E-Invoice Provider (v1.03 / v1.04).
 * Supports sandbox and production endpoints, auth token caching,
 * idempotent retries on timeout/5xx, and 24-hour IRN cancellation window.
 */
export class GenericGspEInvoiceProvider implements EInvoiceProvider {
  public readonly name: string;
  public readonly isLive = true;

  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor(private readonly creds: GspCredentials) {
    this.name = creds.sandbox ? "gsp-sandbox" : "gsp-live";
  }

  isEligible(invoice: InvoiceWithDetails): boolean {
    return isValidB2bInvoice(invoice);
  }

  private assertCredentials() {
    if (
      !this.creds.baseUrl ||
      !this.creds.clientId ||
      !this.creds.clientSecret ||
      !this.creds.gstin ||
      !this.creds.username
    ) {
      throw new Error("GSP credentials are incomplete; cannot call IRP.");
    }
  }

  private async getAuthToken(): Promise<string> {
    this.assertCredentials();
    const now = Date.now();
    if (this.cachedToken && now < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    const base = this.creds.baseUrl.replace(/\/+$/, "");
    const res = await fetch(`${base}/eivital/v1.04/auth`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        client_id: this.creds.clientId,
        client_secret: this.creds.clientSecret,
        gstin: this.creds.gstin,
      },
      body: JSON.stringify({
        UserName: this.creds.username,
        Password: this.creds.password || "",
      }),
      signal: AbortSignal.timeout(15000),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.Status === 0 || !data?.Data?.AuthToken) {
      const errMsg =
        data?.ErrorDetails?.[0]?.ErrorMessage ||
        data?.message ||
        `GSP authentication failed (HTTP ${res.status})`;
      throw new Error(errMsg);
    }

    this.cachedToken = String(data.Data.AuthToken);
    // Cache for 50 minutes (NIC tokens typically last 6 hours; conservative TTL)
    this.tokenExpiresAt = now + 50 * 60 * 1000;
    return this.cachedToken;
  }

  private buildIrpPayload(
    invoice: InvoiceWithDetails,
    business: BusinessDetails
  ): Record<string, unknown> {
    const dt = invoice.invoiceDate || invoice.finalizedAt || invoice.createdAt;
    const dd = String(dt.getDate()).padStart(2, "0");
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const yyyy = dt.getFullYear();

    return {
      Version: "1.1",
      TranDtls: {
        TaxSch: "GST",
        SupTyp: "B2B",
        RegRev: "N",
      },
      DocDtls: {
        Typ: "INV",
        No: invoice.number,
        Dt: `${dd}/${mm}/${yyyy}`,
      },
      SellerDtls: {
        Gstin: this.creds.gstin || business.gstin || "",
        LglNm: business.legalName || business.tradeName || "Seller",
        Addr1: business.address || "Address",
        Loc: "Saharsa",
        Pin: 852201,
        Stcd: (this.creds.gstin || business.gstin || "10").slice(0, 2),
      },
      BuyerDtls: {
        Gstin: invoice.party?.gstin || "",
        LglNm: invoice.party?.name || invoice.customerName || "Buyer",
        Pos: (invoice.party?.gstin || "10").slice(0, 2),
        Addr1: invoice.party?.address || invoice.customerAddress || "Address",
        Loc: "Saharsa",
        Pin: 852201,
        Stcd: (invoice.party?.gstin || "10").slice(0, 2),
      },
      ItemList: (invoice.items || []).map((item, idx) => {
        const halfTax = Math.round((item.taxPaise || 0) / 2);
        const totAmt = item.unitPricePaise * item.qty;
        return {
          SlNo: String(idx + 1),
          PrdDesc: item.product?.name || item.productId,
          IsServc: "N",
          HsnCd: item.hsn || "210690",
          Qty: item.qty,
          Unit: item.unitLabel || "PCS",
          UnitPrice: Number((item.unitPricePaise / 100).toFixed(2)),
          TotAmt: Number((totAmt / 100).toFixed(2)),
          Discount: Number((((totAmt - item.taxablePaise - item.taxPaise) > 0 ? (totAmt - item.taxablePaise - item.taxPaise) : 0) / 100).toFixed(2)),
          AssAmt: Number((item.taxablePaise / 100).toFixed(2)),
          GstRt: Number((item.gstRateBp / 100).toFixed(2)),
          CgstAmt: Number((halfTax / 100).toFixed(2)),
          SgstAmt: Number(((item.taxPaise - halfTax) / 100).toFixed(2)),
          IgstAmt: 0,
          TotItemVal: Number(((item.taxablePaise + item.taxPaise) / 100).toFixed(2)),
        };
      }),
      ValDtls: {
        AssVal: Number((invoice.taxablePaise / 100).toFixed(2)),
        CgstVal: Number((invoice.cgstPaise / 100).toFixed(2)),
        SgstVal: Number((invoice.sgstPaise / 100).toFixed(2)),
        IgstVal: Number((invoice.igstPaise / 100).toFixed(2)),
        RndOffAmt: Number((invoice.roundOffPaise / 100).toFixed(2)),
        TotInvVal: Number((invoice.totalPaise / 100).toFixed(2)),
      },
    };
  }

  async generateIrn(
    invoice: InvoiceWithDetails,
    business: BusinessDetails,
    idempotencyKey?: string
  ): Promise<EInvoiceGenerationResult> {
    if (!this.isEligible(invoice)) {
      return {
        success: true,
        status: "SKIPPED",
        message: "Invoice is B2C or missing 15-char buyer GSTIN.",
      };
    }

    this.assertCredentials();
    const requestPayload = this.buildIrpPayload(invoice, business);
    const base = this.creds.baseUrl.replace(/\/+$/, "");
    const idemKey = idempotencyKey || `irn_${invoice.id}_${invoice.version || 1}`;

    let lastHttpStatus: number | undefined;
    let lastResponse: Record<string, unknown> | undefined;
    let lastError = "Unknown GSP error";

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const token = await this.getAuthToken();
        const res = await fetch(`${base}/eicore/v1.03/Invoice`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            client_id: this.creds.clientId,
            client_secret: this.creds.clientSecret,
            gstin: this.creds.gstin,
            user_name: this.creds.username,
            AuthToken: token,
            "X-Idempotency-Key": idemKey,
          },
          body: JSON.stringify(requestPayload),
          signal: AbortSignal.timeout(15000),
        });

        lastHttpStatus = res.status;
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        lastResponse = data;

        const bodyData = (data?.Data || {}) as Record<string, unknown>;
        const irn = bodyData?.Irn ? String(bodyData.Irn) : undefined;
        const qrCode = bodyData?.SignedQRCode
          ? String(bodyData.SignedQRCode)
          : undefined;
        const ackNo = bodyData?.AckNo ? String(bodyData.AckNo) : undefined;
        const ackDate = bodyData?.AckDt ? String(bodyData.AckDt) : undefined;

        if (res.ok && data?.Status === 1 && irn) {
          return {
            success: true,
            irn,
            qrCode,
            ackNo,
            ackDate,
            status: "GENERATED",
            message: "IRN generated via GSP/IRP.",
            httpStatus: res.status,
            requestPayload,
            responsePayload: data,
          };
        }

        const errDetails = Array.isArray(data?.ErrorDetails)
          ? (data.ErrorDetails as Array<{ ErrorCode?: string; ErrorMessage?: string }>)
          : [];
        const firstErr = errDetails[0];
        lastError =
          firstErr?.ErrorMessage ||
          (typeof data?.message === "string" ? data.message : "") ||
          `IRP rejected request (HTTP ${res.status})`;

        // Do not retry 4xx validation or duplicate IRN errors
        if (res.status >= 400 && res.status < 500) {
          break;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Network timeout calling GSP";
      }
    }

    return {
      success: false,
      status: "FAILED",
      error: lastError,
      httpStatus: lastHttpStatus,
      requestPayload,
      responsePayload: lastResponse,
    };
  }

  async cancelIrn(
    irn: string,
    reason: string,
    remarks?: string,
    ackDate?: Date | string | null
  ): Promise<EInvoiceCancellationResult> {
    this.assertCredentials();

    // Enforce NIC 24-hour cancellation window when ackDate is known
    if (ackDate) {
      const ackMs = new Date(ackDate).getTime();
      if (!Number.isNaN(ackMs) && Date.now() - ackMs > 24 * 60 * 60 * 1000) {
        return {
          success: false,
          irn,
          status: "FAILED",
          error:
            "IRN cancellation window expired (NIC allows cancellation only within 24 hours of Ack Date). Issue a Credit Note instead.",
        };
      }
    }

    const requestPayload = {
      Irn: irn,
      CnlRsn: "1",
      CnlRem: `${reason}${remarks ? ` - ${remarks}` : ""}`.slice(0, 100),
    };

    try {
      const token = await this.getAuthToken();
      const base = this.creds.baseUrl.replace(/\/+$/, "");
      const res = await fetch(`${base}/eicore/v1.03/Invoice/Cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          client_id: this.creds.clientId,
          client_secret: this.creds.clientSecret,
          gstin: this.creds.gstin,
          user_name: this.creds.username,
          AuthToken: token,
        },
        body: JSON.stringify(requestPayload),
        signal: AbortSignal.timeout(15000),
      });

      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.ok && data?.Status === 1) {
        const bodyData = (data?.Data || {}) as Record<string, unknown>;
        return {
          success: true,
          irn,
          cancelledAt: bodyData?.CancelDate
            ? String(bodyData.CancelDate)
            : new Date().toISOString(),
          status: "CANCELLED",
          message: "IRN cancelled on IRP.",
          httpStatus: res.status,
          requestPayload,
          responsePayload: data,
        };
      }

      const errDetails = Array.isArray(data?.ErrorDetails)
        ? (data.ErrorDetails as Array<{ ErrorMessage?: string }>)
        : [];
      return {
        success: false,
        irn,
        status: "FAILED",
        error:
          errDetails[0]?.ErrorMessage ||
          `IRP cancel failed (HTTP ${res.status})`,
        httpStatus: res.status,
        requestPayload,
        responsePayload: data,
      };
    } catch (err) {
      return {
        success: false,
        irn,
        status: "FAILED",
        error: err instanceof Error ? err.message : "Failed to cancel IRN",
        requestPayload,
      };
    }
  }
}

export function resolveEInvoiceProvider(
  settings?: EInvoiceSettings | null,
  businessGstin?: string | null
): EInvoiceProvider {
  if (overrideProvider) {
    return overrideProvider;
  }

  const baseUrl =
    process.env.EINVOICE_GSP_BASE_URL?.trim() ||
    settings?.gspBaseUrl?.trim() ||
    "";
  const clientId =
    process.env.EINVOICE_GSP_CLIENT_ID?.trim() ||
    settings?.gspClientId?.trim() ||
    "";
  const clientSecret =
    process.env.EINVOICE_GSP_CLIENT_SECRET?.trim() ||
    settings?.gspClientSecret?.trim() ||
    "";
  const gstin =
    process.env.EINVOICE_GSP_GSTIN?.trim() || businessGstin?.trim() || "";
  const username =
    process.env.EINVOICE_GSP_USERNAME?.trim() ||
    settings?.gspUsername?.trim() ||
    "";
  const password = process.env.EINVOICE_GSP_PASSWORD?.trim() || "";
  const sandbox = process.env.EINVOICE_SANDBOX !== "false";

  if (baseUrl && clientId && clientSecret && gstin && username) {
    return new GenericGspEInvoiceProvider({
      baseUrl,
      clientId,
      clientSecret,
      gstin,
      username,
      password,
      sandbox,
    });
  }

  return new UnconfiguredEInvoiceProvider();
}

let overrideProvider: EInvoiceProvider | null = null;

export function getEInvoiceProvider(
  settings?: EInvoiceSettings | null,
  businessGstin?: string | null
): EInvoiceProvider {
  return resolveEInvoiceProvider(settings, businessGstin);
}

export function setEInvoiceProvider(provider: EInvoiceProvider): void {
  overrideProvider = provider;
}

export function resetEInvoiceProvider(): void {
  overrideProvider = null;
}
