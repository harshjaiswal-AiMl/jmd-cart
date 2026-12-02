import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { receivingService } from "@/modules/ocr/receiving.service";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.STOCK_RECEIVE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const scans = await receivingService.listScans(session.user.role);
  return NextResponse.json({ scans });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.STOCK_RECEIVE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data" },
      { status: 400 }
    );
  }

  const locationId = (formData.get("locationId") as string | null)?.trim();
  const supplierPartyId =
    (formData.get("supplierPartyId") as string | null)?.trim() || null;
  const companyId =
    (formData.get("companyId") as string | null)?.trim() || null;

  if (!locationId) {
    return NextResponse.json(
      { error: "Receiving location is required" },
      { status: 400 }
    );
  }

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    return NextResponse.json(
      { error: "Please attach a bill image (JPG, PNG, WebP) or PDF file" },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      {
        error: `Unsupported file type (${file.type || "unknown"}). Only JPG, PNG, WebP, or PDF files are allowed.`,
      },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      {
        error: `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 10 MB.`,
      },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const scan = await receivingService.createScan(
      session.user.role,
      session.user.id,
      {
        locationId,
        supplierPartyId,
        companyId,
        files: [
          {
            buffer,
            mimeType: file.type,
            originalName: file.name || "bill-scan",
          },
        ],
      }
    );

    return NextResponse.json({ success: true, scan }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to process bill scan",
      },
      { status: 500 }
    );
  }
}
