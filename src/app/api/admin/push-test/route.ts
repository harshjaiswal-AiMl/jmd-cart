import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getFcmServiceAccount,
  mobileDeviceService,
} from "@/modules/mobile/mobile-device.service";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (
    session.user.role !== UserRole.SUPER_ADMIN &&
    session.user.role !== UserRole.ADMIN
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sa = getFcmServiceAccount();
  const logs = await prisma.pushNotificationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({
    configured: Boolean(sa),
    projectId: sa?.project_id ?? null,
    logs,
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (
    session.user.role !== UserRole.SUPER_ADMIN &&
    session.user.role !== UserRole.ADMIN
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : "JMD Cart Test Notification";
  const messageBody =
    typeof body.body === "string" && body.body.trim()
      ? body.body.trim()
      : "Push delivery pipeline verification";
  const fcmToken =
    typeof body.fcmToken === "string" ? body.fcmToken.trim() : undefined;
  const validateOnly = body.validateOnly !== false;

  const result = await mobileDeviceService.sendTestNotification({
    title,
    body: messageBody,
    fcmToken,
    validateOnly,
    actorUserId: session.user.id,
  });

  const logs = await prisma.pushNotificationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const httpStatus = result.status === "sent" ? 200 : 422;
  return NextResponse.json({ ...result, logs }, { status: httpStatus });
}
