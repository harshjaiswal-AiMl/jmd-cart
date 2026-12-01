import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

interface StoredEnvelope<T> {
  data: T;
  expiresAt: number | null;
}

function buildKey(namespace: string, id: string): string {
  return `auth_state:${namespace}:${id}`;
}

export async function getAuthState<T>(namespace: string, id: string): Promise<T | null> {
  const key = buildKey(namespace, id);
  const row = await prisma.setting.findUnique({ where: { key } });
  if (!row || !row.value || typeof row.value !== "object") {
    return null;
  }

  const envelope = row.value as unknown as StoredEnvelope<T>;
  if (envelope.expiresAt && Date.now() > envelope.expiresAt) {
    await prisma.setting.deleteMany({ where: { key } });
    return null;
  }

  return envelope.data;
}

export async function setAuthState<T>(
  namespace: string,
  id: string,
  data: T,
  ttlMs?: number
): Promise<void> {
  const key = buildKey(namespace, id);
  const envelope: StoredEnvelope<T> = {
    data,
    expiresAt: typeof ttlMs === "number" ? Date.now() + ttlMs : null,
  };
  const jsonValue = envelope as unknown as Prisma.InputJsonValue;

  await prisma.setting.upsert({
    where: { key },
    update: { value: jsonValue },
    create: { key, value: jsonValue },
  });

  // Opportunistically prune stale auth_state rows older than 24h to prevent table bloat
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await prisma.setting.deleteMany({
    where: {
      key: { startsWith: "auth_state:" },
      updatedAt: { lt: cutoff },
    },
  });
}

export async function deleteAuthState(namespace: string, id: string): Promise<void> {
  const key = buildKey(namespace, id);
  await prisma.setting.deleteMany({ where: { key } });
}
