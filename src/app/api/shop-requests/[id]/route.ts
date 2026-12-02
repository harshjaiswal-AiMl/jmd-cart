import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { MovementType, ShopPickStatus, ShopRequestStatus, UserRole } from "@prisma/client";
import { stockService } from "@/modules/stock/stock.service";

const GODOWN_ROLES: UserRole[] = [
  UserRole.GODOWN,
  UserRole.WAREHOUSE_MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

const SHOP_OR_GODOWN_ROLES: UserRole[] = [...GODOWN_ROLES, UserRole.SHOP];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!SHOP_OR_GODOWN_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  // Handle ShopPickTask status update
  if (id === "pick-task" && body.pickTaskId) {
    if (!GODOWN_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const pickStatus = (body.status as ShopPickStatus) || ShopPickStatus.PICKED;
    const updatedTask = await prisma.shopPickTask.update({
      where: { id: String(body.pickTaskId) },
      data: {
        status: pickStatus,
        pickedAt: pickStatus === ShopPickStatus.PICKED ? new Date() : null,
      },
    });
    return NextResponse.json({ success: true, pickTask: updatedTask });
  }

  const nextStatus = body.status as ShopRequestStatus | undefined;
  if (!nextStatus) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
  }

  const existing = await prisma.shopRequest.findUnique({
    where: { id },
    include: { lines: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  if (
    (nextStatus === ShopRequestStatus.APPROVED ||
      nextStatus === ShopRequestStatus.REJECTED ||
      nextStatus === ShopRequestStatus.DISPATCHED) &&
    !GODOWN_ROLES.includes(session.user.role)
  ) {
    return NextResponse.json(
      { error: "Only Godown or Admin can approve/dispatch requests" },
      { status: 403 }
    );
  }

  // Update approvedQty per line if provided (supports partial pick!)
  if (Array.isArray(body.lines)) {
    for (const ln of body.lines as Array<{ id: string; approvedQty: number }>) {
      if (ln.id && typeof ln.approvedQty === "number" && ln.approvedQty >= 0) {
        await prisma.shopRequestLine.update({
          where: { id: ln.id },
          data: { approvedQty: Math.round(ln.approvedQty) },
        });
      }
    }
  }

  // Post transfer movement when dispatched
  if (
    nextStatus === ShopRequestStatus.DISPATCHED &&
    existing.status !== ShopRequestStatus.DISPATCHED
  ) {
    const [godownLoc, shopLoc, freshLines] = await Promise.all([
      prisma.location.findFirst({ where: { active: true, type: "GODOWN" } }),
      prisma.location.findFirst({ where: { active: true, type: "SHOP" } }),
      prisma.shopRequestLine.findMany({ where: { requestId: id } }),
    ]);

    if (godownLoc && shopLoc) {
      for (const ln of freshLines) {
        const qty = ln.approvedQty ?? ln.requestedQty;
        if (qty > 0) {
          await stockService.postMovement({
            type: MovementType.TRANSFER,
            productId: ln.productId,
            fromLocationId: godownLoc.id,
            toLocationId: shopLoc.id,
            qty,
            referenceType: "SHOP_REQUEST",
            referenceId: id,
            reason: `Shop Request ${existing.requestNumber} dispatched`,
            idempotencyKey: `sr_disp_${id}_${ln.id}`,
            actorId: session.user.id,
          });
        }
      }
    }
  }

  const updated = await prisma.shopRequest.update({
    where: { id },
    data: {
      status: nextStatus,
      ...(nextStatus === ShopRequestStatus.APPROVED
        ? { approvedBy: session.user.id }
        : {}),
    },
    include: {
      lines: {
        include: {
          product: { select: { id: true, name: true, shortCode: true } },
        },
      },
    },
  });

  return NextResponse.json({ success: true, request: updated });
}
