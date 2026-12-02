import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ShopRequestStatus, UserRole } from "@prisma/client";

const ALLOWED_ROLES: UserRole[] = [
  UserRole.SHOP,
  UserRole.GODOWN,
  UserRole.WAREHOUSE_MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!ALLOWED_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [requests, pickTasks] = await Promise.all([
    prisma.shopRequest.findMany({
      include: {
        lines: {
          include: {
            product: { select: { id: true, name: true, shortCode: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.shopPickTask.findMany({
      include: {
        order: { select: { id: true, orderNumber: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  return NextResponse.json({ requests, pickTasks });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!ALLOWED_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json(
      { error: "At least one product item is required" },
      { status: 400 }
    );
  }

  const priority = body.priority === "URGENT" ? "[URGENT] " : "[NORMAL] ";
  const notes = `${priority}${typeof body.notes === "string" ? body.notes.trim() : ""}`.trim();
  const requestNumber = `SR-${Date.now().toString().slice(-6)}`;

  const created = await prisma.shopRequest.create({
    data: {
      requestNumber,
      status: ShopRequestStatus.PENDING,
      requestedBy: session.user.id,
      notes,
      lines: {
        create: items.map((it: { productId: string; qty: number }) => ({
          productId: it.productId,
          requestedQty: Math.max(1, Math.round(Number(it.qty) || 1)),
        })),
      },
    },
    include: {
      lines: {
        include: {
          product: { select: { id: true, name: true, shortCode: true } },
        },
      },
    },
  });

  return NextResponse.json({ success: true, request: created }, { status: 201 });
}
