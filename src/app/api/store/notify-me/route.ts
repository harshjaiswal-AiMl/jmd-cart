import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { MobileNotifyMeService } from "@/modules/mobile/mobile-notify-me.service";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ subscribed: false });
  }
  const productId = req.nextUrl.searchParams.get("productId") || "";
  if (!productId) {
    return NextResponse.json({ subscribed: false });
  }
  const subscribed = await MobileNotifyMeService.isSubscribed(
    productId,
    session.user.id
  );
  return NextResponse.json({ subscribed });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Please sign in to subscribe for back-in-stock alerts." },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const productId = typeof body.productId === "string" ? body.productId : "";
  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const res = await MobileNotifyMeService.requestBackInStockNotification({
    productId,
    userId: session.user.id,
    phone: (session.user as { phone?: string | null }).phone ?? null,
  });
  return NextResponse.json(res, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const productId = req.nextUrl.searchParams.get("productId") || "";
  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const res = await MobileNotifyMeService.unsubscribe({
    productId,
    userId: session.user.id,
  });
  return NextResponse.json({ success: true, ...res });
}
