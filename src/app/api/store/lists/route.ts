import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { MobileSavedListService } from "@/modules/mobile/mobile-saved-list.service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const lists = await MobileSavedListService.getUserLists(session.user.id);
  return NextResponse.json({ lists });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));

  // Add item to existing list
  if (body.listId && body.productId) {
    const item = await MobileSavedListService.addItemToList(
      session.user.id,
      String(body.listId),
      String(body.productId),
      Number(body.quantity) || 1
    );
    return NextResponse.json({ success: true, item }, { status: 201 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "List name is required" }, { status: 400 });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  const list = await MobileSavedListService.createList(
    session.user.id,
    name,
    items
  );
  return NextResponse.json({ success: true, list }, { status: 201 });
}
