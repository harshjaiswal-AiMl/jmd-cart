import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { godownService } from "@/modules/godown/godown.service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.STOCK_AUDIT)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  try {
    if (body.action === "APPROVE") {
      const audit = await godownService.approveStockAudit(
        session.user.role,
        session.user.id,
        id
      );
      return NextResponse.json({ success: true, audit });
    }
    if (body.action === "REJECT") {
      const audit = await godownService.rejectStockAudit(
        session.user.role,
        session.user.id,
        id
      );
      return NextResponse.json({ success: true, audit });
    }
    if (Array.isArray(body.lines)) {
      const existing = await prisma.stockAudit.findUnique({ where: { id } });
      if (!existing || existing.status !== "PENDING") {
        return NextResponse.json(
          { error: "Only PENDING audits can be updated" },
          { status: 400 }
        );
      }
      for (const ln of body.lines as Array<{ id: string; countedQty: number }>) {
        if (ln.id && typeof ln.countedQty === "number" && ln.countedQty >= 0) {
          await prisma.stockAuditLine.update({
            where: { id: ln.id },
            data: { countedQty: Math.round(ln.countedQty) },
          });
        }
      }
      const updated = await prisma.stockAudit.findUnique({
        where: { id },
        include: {
          location: { select: { id: true, name: true, type: true } },
          lines: {
            include: {
              product: { select: { id: true, name: true, shortCode: true } },
            },
          },
        },
      });
      return NextResponse.json({ success: true, audit: updated });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update audit" },
      { status: 400 }
    );
  }
}
