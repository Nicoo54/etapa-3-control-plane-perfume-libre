import "server-only";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getPrismaClient, isDatabaseConfigured } from "@/lib/db/prisma";
import { pageSchema, searchQuerySchema } from "@/lib/validation/schemas";

export interface AuditLogInput {
  actorUserId: string;
  action: string;
  targetType: "USER" | "ORDER" | "PRODUCT" | "REPORT";
  targetId: string;
  status: "SUCCESS" | "FAILED";
  errorMsg?: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface AuditLogItem {
  id: string;
  createdAt: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  status: "SUCCESS" | "FAILED";
  errorMsg: string | null;
  metadata: Prisma.JsonValue | null;
}

export interface RespuestaAuditLogs {
  logs: AuditLogItem[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  dbConfigured: boolean;
}

export async function registrarAuditLog(input: AuditLogInput): Promise<void> {
  const payload = {
    timestamp: new Date().toISOString(),
    ...input,
  };

  if (input.status === "FAILED") {
    console.error("[AUDIT]", JSON.stringify(payload));
  } else {
    console.info("[AUDIT]", JSON.stringify(payload));
  }

  const prisma = getPrismaClient();
  if (!prisma) return;

  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        status: input.status,
        errorMsg: input.errorMsg,
        metadata: input.metadata as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (error) {
    console.error("No se pudo persistir el AuditLog en PostgreSQL:", error);
  }
}

export async function obtenerAuditLogs(params: {
  page?: number;
  limit?: number;
  q?: string;
  targetType?: string;
} = {}): Promise<RespuestaAuditLogs> {
  await requireAdmin();

  const page = pageSchema.parse(params.page);
  const limit = Math.min(Math.max(params.limit ?? 15, 1), 100);
  const q = searchQuerySchema.parse(params.q);
  const targetType =
    params.targetType && params.targetType !== "todos"
      ? params.targetType
      : undefined;

  const prisma = getPrismaClient();
  if (!prisma || !isDatabaseConfigured()) {
    return {
      logs: [],
      totalCount: 0,
      totalPages: 1,
      currentPage: page,
      dbConfigured: false,
    };
  }

  const where: Prisma.AuditLogWhereInput = {
    ...(targetType ? { targetType } : {}),
    ...(q
      ? {
          OR: [
            { actorUserId: { contains: q, mode: "insensitive" } },
            { action: { contains: q, mode: "insensitive" } },
            { targetId: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, totalCount] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    logs: rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      actorUserId: row.actorUserId,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      status: row.status,
      errorMsg: row.errorMsg,
      metadata: row.metadata,
    })),
    totalCount,
    totalPages: Math.ceil(totalCount / limit) || 1,
    currentPage: page,
    dbConfigured: true,
  };
}
