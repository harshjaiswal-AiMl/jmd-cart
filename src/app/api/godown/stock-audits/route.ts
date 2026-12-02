import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { godownService } from "@/modules/godown/godown.service";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.STOCK_AUDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const status = req.nextUrl.searchParams.get("status");
  const audits = await prisma.stockAudit.findMany({
    where: status && status !== "ALL" ? { status: status as "PENDING" | "APPROVED" | "REJECTED" } : undefined,
    include: {
      location: { select: { id: true, name: true, type: true } },
      lines: {
        include: {
          product: { select: { id: true, name: true, shortCode: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ audits });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.STOCK_AUDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const audit = await godownService.createStockAudit(
      session.user.role,
      session.user.id,
      body
    );
    return NextResponse.json({ success: true, audit }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create stock audit" },
      { status: 400 }
    );
  }
}
