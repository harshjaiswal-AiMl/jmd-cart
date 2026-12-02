import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { OrderStatus } from "@prisma/client";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.DISPATCH_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const orders = await prisma.order.findMany({
    where: {
      status: {
        in: [
          OrderStatus.PENDING,
          OrderStatus.CONFIRMED,
          OrderStatus.PROCESSING,
          OrderStatus.PICKING,
          OrderStatus.PACKED,
          OrderStatus.DISPATCHED,
        ],
      },
    },
    include: {
      user: { select: { name: true, phone: true } },
      items: {
        include: {
          product: { select: { id: true, name: true, shortCode: true } },
        },
      },
      packages: { orderBy: { boxNumber: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.DISPATCH_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!orderId) {
    return NextResponse.json({ error: "orderId is required" }, { status: 400 });
  }

  // Handle Dispatch action with unpacked-items guard
  if (body.action === "DISPATCH") {
    const blockIfUnpacked = body.blockIfUnpacked !== false;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, packages: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const totalOrdered = order.items.reduce((s, it) => s + it.qty, 0);
    let totalPacked = 0;
    for (const pkg of order.packages) {
      if (Array.isArray(pkg.items)) {
        for (const pi of pkg.items as Array<{ qty?: number }>) {
          totalPacked += Number(pi.qty) || 0;
        }
      }
    }

    if (blockIfUnpacked && totalPacked < totalOrdered) {
      return NextResponse.json(
        {
          error: `Dispatch blocked: ${totalOrdered - totalPacked} unit(s) remain unpacked (${totalPacked}/${totalOrdered} packed).`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.DISPATCHED },
    });
    return NextResponse.json({ success: true, order: updated });
  }

  // Create a new OrderPackage box
  const existingCount = await prisma.orderPackage.count({ where: { orderId } });
  const boxNumber = Number(body.boxNumber) || existingCount + 1;
  const weightKg = body.weightKg != null ? Number(body.weightKg) : null;
  const items = Array.isArray(body.items) ? body.items : [];
  const notes = typeof body.notes === "string" ? body.notes.trim() : null;

  if (items.length === 0) {
    return NextResponse.json(
      { error: "Assign at least one item to the packing box." },
      { status: 400 }
    );
  }

  const pkg = await prisma.orderPackage.create({
    data: {
      orderId,
      boxNumber,
      bundleCount: 1,
      weightKg,
      items,
      packedBy: session.user.id,
      notes,
    },
  });

  // Auto-mark order PACKED if all ordered units are now packed
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, packages: true },
  });
  if (order) {
    const totalOrdered = order.items.reduce((s, it) => s + it.qty, 0);
    let totalPacked = 0;
    for (const p of order.packages) {
      if (Array.isArray(p.items)) {
        for (const pi of p.items as Array<{ qty?: number }>) {
          totalPacked += Number(pi.qty) || 0;
        }
      }
    }
    if (totalPacked >= totalOrdered && order.status !== OrderStatus.DISPATCHED) {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.PACKED },
      });
    }
  }

  return NextResponse.json({ success: true, package: pkg }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.DISPATCH_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Package id required" }, { status: 400 });
  }

  await prisma.orderPackage.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
