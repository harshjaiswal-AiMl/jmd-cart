import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

interface FcmServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let startupWarnLogged = false;
let cachedOAuthToken: { token: string; expiresAt: number } | null = null;

export function getFcmServiceAccount(): FcmServiceAccount | null {
  const rawJson = process.env.FCM_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Partial<FcmServiceAccount>;
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          project_id: parsed.project_id,
          client_email: parsed.client_email,
          private_key: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      // fall through to individual env vars
    }
  }

  const projectId = process.env.FCM_PROJECT_ID?.trim();
  const clientEmail = process.env.FCM_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FCM_PRIVATE_KEY?.trim()?.replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }

  if (!startupWarnLogged) {
    startupWarnLogged = true;
    console.warn(
      "[MobilePush] WARN: FCM HTTP v1 service account is not configured. Push notifications will be recorded as skipped_no_credentials."
    );
  }
  return null;
}

async function getFcmAccessToken(sa: FcmServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedOAuthToken && now < cachedOAuthToken.expiresAt - 60) {
    return cachedOAuthToken.token;
  }

  const header = Buffer.from(
    JSON.stringify({ alg: "RS256", typ: "JWT" })
  ).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  ).toString("base64url");

  const sign = crypto.createSign("RSA-SHA256");
  sign.update(`${header}.${claim}`);
  const signature = sign.sign(sa.private_key, "base64url");
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const body = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
    error?: string;
  };
  if (!res.ok || !body.access_token) {
    throw new Error(
      body.error_description || body.error || `OAuth2 token error (${res.status})`
    );
  }

  cachedOAuthToken = {
    token: body.access_token,
    expiresAt: now + (body.expires_in || 3600),
  };
  return cachedOAuthToken.token;
}

async function dispatchFcmV1(params: {
  sa: FcmServiceAccount;
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  validateOnly?: boolean;
}): Promise<{ ok: boolean; messageId?: string; errorText?: string }> {
  const accessToken = await getFcmAccessToken(params.sa);
  const url = `https://fcm.googleapis.com/v1/projects/${params.sa.project_id}/messages:send`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      validate_only: Boolean(params.validateOnly),
      message: {
        token: params.token,
        notification: {
          title: params.title,
          body: params.body,
        },
        data: params.data || {},
      },
    }),
    signal: AbortSignal.timeout(10000),
  });

  const json = (await res.json().catch(() => ({}))) as {
    name?: string;
    error?: { message?: string; status?: string };
  };

  if (res.ok && json.name) {
    return { ok: true, messageId: json.name };
  }

  return {
    ok: false,
    errorText: json.error?.message || `FCM v1 HTTP ${res.status}`,
  };
}

export interface DeviceRegistrationInput {
  deviceId: string;
  platform: "android" | "ios";
  fcmToken?: string | null;
  appVersion?: string | null;
  locale?: string;
  notificationPreferences?: {
    orderUpdates?: boolean;
    backInStock?: boolean;
    promotional?: boolean;
  };
  userId?: string | null;
}

export class MobileDeviceService {
  /**
   * Registers or updates a customer device.
   */
  static async registerDevice(input: DeviceRegistrationInput) {
    const {
      deviceId,
      platform,
      fcmToken,
      appVersion,
      locale = "en",
      notificationPreferences = {
        orderUpdates: true,
        backInStock: true,
        promotional: false,
      },
      userId,
    } = input;

    // Check if device exists
    const existing = await prisma.customerDevice.findUnique({
      where: { deviceId },
    });

    if (existing) {
      return prisma.customerDevice.update({
        where: { deviceId },
        data: {
          platform,
          fcmToken: fcmToken !== undefined ? fcmToken : existing.fcmToken,
          appVersion: appVersion !== undefined ? appVersion : existing.appVersion,
          locale: locale || existing.locale,
          notificationPreferences: {
            ...(typeof existing.notificationPreferences === "object" && existing.notificationPreferences
              ? (existing.notificationPreferences as any)
              : {}),
            ...notificationPreferences,
          },
          userId: userId !== undefined ? userId : existing.userId,
          lastSeenAt: new Date(),
        },
      });
    }

    return prisma.customerDevice.create({
      data: {
        deviceId,
        platform,
        fcmToken: fcmToken || null,
        appVersion: appVersion || null,
        locale,
        notificationPreferences,
        userId: userId || null,
        lastSeenAt: new Date(),
      },
    });
  }

  /**
   * Updates last-seen timestamp (heartbeat).
   */
  static async heartbeat(deviceId: string) {
    try {
      await prisma.customerDevice.update({
        where: { deviceId },
        data: { lastSeenAt: new Date() },
      });
      return { success: true };
    } catch {
      return { success: false, error: "Device not found" };
    }
  }

  /**
   * Unregisters FCM push token on logout or permission revocation.
   */
  static async unregisterDevice(deviceId: string) {
    try {
      await prisma.customerDevice.update({
        where: { deviceId },
        data: {
          fcmToken: null,
          userId: null,
          lastSeenAt: new Date(),
        },
      });
      return { success: true };
    } catch {
      return { success: false };
    }
  }

  /**
   * Dispatches push notification to customer devices for a specific user or device.
   */
  static async sendPushNotification(params: {
    userId?: string;
    deviceId?: string;
    type: "orderUpdates" | "backInStock" | "promotional";
    title: string;
    body: string;
    data?: Record<string, string>;
  }) {
    const { userId, deviceId, type, title, body, data = {} } = params;

    // Find eligible devices
    const devices = await prisma.customerDevice.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(deviceId ? { deviceId } : {}),
        fcmToken: { not: null },
      },
    });

    const activeDevices = devices.filter((dev) => {
      if (!dev.fcmToken) return false;
      const prefs = dev.notificationPreferences as any;
      if (prefs && typeof prefs === "object") {
        if (type === "promotional" && !prefs.promotional) return false;
        if (type === "orderUpdates" && prefs.orderUpdates === false) return false;
        if (type === "backInStock" && prefs.backInStock === false) return false;
      }
      return true;
    });

    if (activeDevices.length === 0) {
      return { deliveredCount: 0, failedCount: 0, skipped: true, status: "no_devices" };
    }

    const sa = getFcmServiceAccount();
    let deliveredCount = 0;
    let failedCount = 0;

    if (!sa) {
      for (const dev of activeDevices) {
        await prisma.pushNotificationLog.create({
          data: {
            userId: dev.userId,
            deviceId: dev.deviceId,
            title,
            body,
            type,
            status: "skipped_no_credentials",
            errorText: "FCM HTTP v1 service account credentials not configured.",
          },
        });
        failedCount++;
      }
      return {
        deliveredCount: 0,
        failedCount,
        skipped: false,
        skippedNoCredentials: true,
        status: "skipped_no_credentials",
      };
    }

    const stringData: Record<string, string> = { type };
    if (data) {
      for (const [k, v] of Object.entries(data)) {
        stringData[k] = String(v);
      }
    }

    for (const dev of activeDevices) {
      try {
        const result = await dispatchFcmV1({
          sa,
          token: dev.fcmToken!,
          title,
          body,
          data: stringData,
        });

        if (result.ok) {
          deliveredCount++;
          await prisma.pushNotificationLog.create({
            data: {
              userId: dev.userId,
              deviceId: dev.deviceId,
              title,
              body,
              type,
              status: "sent",
              fcmMessageId: result.messageId || null,
            },
          });
        } else {
          failedCount++;
          await prisma.pushNotificationLog.create({
            data: {
              userId: dev.userId,
              deviceId: dev.deviceId,
              title,
              body,
              type,
              status: "failed",
              errorText: result.errorText || "FCM v1 send failed",
            },
          });
          if (
            result.errorText?.includes("UNREGISTERED") ||
            result.errorText?.includes("Requested entity was not found")
          ) {
            await prisma.customerDevice.update({
              where: { id: dev.id },
              data: { fcmToken: null },
            });
          }
        }
      } catch (err) {
        failedCount++;
        const errMsg = err instanceof Error ? err.message : "FCM transport error";
        await prisma.pushNotificationLog.create({
          data: {
            userId: dev.userId,
            deviceId: dev.deviceId,
            title,
            body,
            type,
            status: "failed",
            errorText: errMsg,
          },
        });
      }
    }

    return {
      deliveredCount,
      failedCount,
      skipped: false,
      status: deliveredCount > 0 ? "sent" : "failed",
    };
  }

  async sendTestNotification(params: {
    title: string;
    body: string;
    fcmToken?: string;
    validateOnly?: boolean;
    actorUserId?: string;
  }) {
    const sa = getFcmServiceAccount();
    if (!sa) {
      const log = await prisma.pushNotificationLog.create({
        data: {
          userId: params.actorUserId ?? null,
          title: params.title,
          body: params.body,
          type: "adminTest",
          status: "skipped_no_credentials",
          validateOnly: Boolean(params.validateOnly),
          errorText:
            "FCM HTTP v1 service account not configured (set FCM_SERVICE_ACCOUNT_JSON or FCM_PROJECT_ID + FCM_CLIENT_EMAIL + FCM_PRIVATE_KEY).",
        },
      });
      return {
        status: "skipped_no_credentials" as const,
        errorText: log.errorText,
        log,
      };
    }

    const token =
      params.fcmToken?.trim() ||
      (
        await prisma.customerDevice.findFirst({
          where: { fcmToken: { not: null } },
          select: { fcmToken: true },
        })
      )?.fcmToken;

    if (!token) {
      const log = await prisma.pushNotificationLog.create({
        data: {
          userId: params.actorUserId ?? null,
          title: params.title,
          body: params.body,
          type: "adminTest",
          status: "failed",
          validateOnly: Boolean(params.validateOnly),
          errorText: "No device FCM token provided or registered in database.",
        },
      });
      return { status: "failed" as const, errorText: log.errorText, log };
    }

    try {
      const result = await dispatchFcmV1({
        sa,
        token,
        title: params.title,
        body: params.body,
        data: { type: "adminTest" },
        validateOnly: Boolean(params.validateOnly),
      });

      const log = await prisma.pushNotificationLog.create({
        data: {
          userId: params.actorUserId ?? null,
          title: params.title,
          body: params.body,
          type: "adminTest",
          status: result.ok ? "sent" : "failed",
          fcmMessageId: result.messageId ?? null,
          errorText: result.errorText ?? null,
          validateOnly: Boolean(params.validateOnly),
        },
      });
      return {
        status: (result.ok ? "sent" : "failed") as "sent" | "failed",
        messageId: result.messageId,
        errorText: result.errorText,
        log,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "FCM request error";
      const log = await prisma.pushNotificationLog.create({
        data: {
          userId: params.actorUserId ?? null,
          title: params.title,
          body: params.body,
          type: "adminTest",
          status: "failed",
          errorText: errMsg,
          validateOnly: Boolean(params.validateOnly),
        },
      });
      return { status: "failed" as const, errorText: errMsg, log };
    }
  }
}

export const mobileDeviceService = new MobileDeviceService();
