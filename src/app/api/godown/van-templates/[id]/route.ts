import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { vanService } from "@/modules/van/van.service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.VAN_ISSUE_LOAD)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  const template = await prisma.vanLoadingTemplate.update({
    where: { id },
    data: {
      ...(typeof body.name === "string" ? { name: body.name.trim() } : {}),
      ...(typeof body.vanId === "string" ? { vanId: body.vanId.trim() } : {}),
      ...(Array.isArray(body.lines) ? { lines: body.lines } : {}),
    },
  });

  return NextResponse.json({ success: true, template });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.VAN_ISSUE_LOAD)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  await prisma.vanLoadingTemplate.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.VAN_ISSUE_LOAD)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const template = await prisma.vanLoadingTemplate.findUnique({ where: { id } });
  if (!template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const rawLines = Array.isArray(body.lines)
    ? body.lines
    : Array.isArray(template.lines)
    ? (template.lines as Array<{ productId: string; qty: number }>)
    : [];

  const items = rawLines
    .filter((l: { productId: string; qty: number }) => l.productId && Number(l.qty) > 0)
    .map((l: { productId: string; qty: number }) => ({
      productId: l.productId,
      cartons: 0,
      pieces: Math.round(Number(l.qty)),
    }));

  if (items.length === 0) {
    return NextResponse.json(
      { error: "At least one item with qty > 0 is required to apply template." },
      { status: 400 }
    );
  }

  try {
    const vanDay = await vanService.createVanIssueSheet(
      session.user.role,
      session.user.id,
      {
        vanLocationId: body.vanId || template.vanId,
        salespersonId:
          typeof body.salespersonId === "string" && body.salespersonId
            ? body.salespersonId
            : undefined,
        notes: `Applied from template: ${template.name}`,
        items,
      }
    );
    return NextResponse.json({ success: true, vanDay }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to apply template" },
      { status: 400 }
    );
  }
}
