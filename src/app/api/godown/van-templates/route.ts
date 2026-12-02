import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.VAN_ISSUE_LOAD)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const templates = await prisma.vanLoadingTemplate.findMany({
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.user.role, Permission.VAN_ISSUE_LOAD)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const vanId = typeof body.vanId === "string" ? body.vanId.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const lines = Array.isArray(body.lines) ? body.lines : [];

  if (!vanId || !name || lines.length === 0) {
    return NextResponse.json(
      { error: "Van, template name, and at least one product line are required." },
      { status: 400 }
    );
  }

  const template = await prisma.vanLoadingTemplate.create({
    data: {
      vanId,
      name,
      lines,
    },
  });

  return NextResponse.json({ success: true, template }, { status: 201 });
}
