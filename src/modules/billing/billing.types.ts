import { z } from "zod";
import {
  InvoiceChannel,
  InvoiceStatus,
  PaymentMode,
  PaymentStatus,
  Invoice,
  InvoiceItem,
  Payment,
  CreditNote,
  Location,
  Party,
  User,
  InvoiceRevision,
} from "@prisma/client";

export const invoiceItemInputSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  qty: z.number().int().min(1, "Quantity must be at least 1 piece"),
  unitPriceOverridePaise: z.number().int().min(0).optional(),
  unitLabel: z.string().optional(),
  originalMrpPaise: z.number().int().optional(),
  mrpOverridden: z.boolean().optional(),
  rateOverridden: z.boolean().optional(),
  mrpOverridePaise: z.number().int().optional(),
  updateMasterMrp: z.boolean().optional(),
});

export type InvoiceItemInput = z.infer<typeof invoiceItemInputSchema>;

export const paymentInputSchema = z.object({
  mode: z.nativeEnum(PaymentMode),
  amountPaise: z.number().int().min(1, "Payment amount must be greater than zero"),
});

export type PaymentInput = z.infer<typeof paymentInputSchema>;

export const creditOverrideInputSchema = z.object({
  approvedByUserId: z.string().min(1, "Approver user ID is required"),
  reason: z.string().min(3, "Override reason must be at least 3 characters"),
});

export type CreditOverrideInput = z.infer<typeof creditOverrideInputSchema>;

export const finalizeInvoiceInputSchema = z.object({
  channel: z.nativeEnum(InvoiceChannel).default(InvoiceChannel.SHOP),
  locationId: z.string().min(1, "Location ID is required"),
  partyId: z.string().nullable().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  customerAddress: z.string().optional(),
  agentUserId: z.string().optional(),
  agentCode: z.string().optional(),
  buyerType: z.string().optional(),
  orderDiscountBp: z.number().int().min(0).max(10000).default(0),
  isInterState: z.boolean().default(false),
  items: z.array(invoiceItemInputSchema).min(1, "At least one item is required"),
  payments: z.array(paymentInputSchema).default([]),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  idempotencyKey: z.string().min(1, "Idempotency key is required"),
  notes: z.string().optional(),
  creditOverride: creditOverrideInputSchema.optional(),
  invoiceDate: z.coerce.date().optional(),
  documentType: z.enum(["RETAIL", "GST"]).default("RETAIL"),
  pricingTier: z.string().optional(),
});

export type FinalizeInvoiceInput = z.input<typeof finalizeInvoiceInputSchema>;
export type FinalizeInvoiceOutput = z.output<typeof finalizeInvoiceInputSchema>;

export const cancelInvoiceInputSchema = z.object({
  invoiceId: z.string().min(1, "Invoice ID is required"),
  reason: z.string().min(3, "Cancellation reason must be at least 3 characters"),
});

export type CancelInvoiceInput = z.infer<typeof cancelInvoiceInputSchema>;

export interface InvoiceWithDetails
  extends Omit<
    Invoice,
    "einvoiceStatus" | "einvoiceAckNo" | "einvoiceAckDate" | "einvoiceError"
  > {
  einvoiceStatus?: string | null;
  einvoiceAckNo?: string | null;
  einvoiceAckDate?: Date | null;
  einvoiceError?: string | null;
  location: Location;
  party: Party | null;
  creator: Pick<User, "id" | "name" | "role"> | null;
  creditOverrideUser: Pick<User, "id" | "name" | "role"> | null;
  agentUser?: Pick<User, "id" | "name" | "role" | "agentCode"> | null;
  items: (InvoiceItem & {
    product: {
      id: string;
      name: string;
      shortCode: string;
      weight?: string | null;
      packSize: number;
      packLabel: string;
    };
  })[];
  payments: Payment[];
  creditNotes: CreditNote[];
  revisions?: (InvoiceRevision & {
    editor?: Pick<User, "id" | "name" | "role"> | null;
  })[];
}

export interface InvoiceListFilters {
  status?: InvoiceStatus;
  locationId?: string;
  partyId?: string;
  channel?: InvoiceChannel;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  limit?: number;
  offset?: number;
}
