import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { incentiveService } from "@/modules/incentive/incentive.service";
import { IncentiveEntryType, UserRole } from "@prisma/client";

describe("Incentive Manual Adjustments (B3)", () => {
  let adminId: string;
  let staffId: string;

  beforeEach(async () => {
    const admin = await prisma.user.findFirst({
      where: { role: UserRole.SUPER_ADMIN },
    });
    if (!admin) throw new Error("Missing SUPER_ADMIN in test DB");
    adminId = admin.id;

    let staff = await prisma.user.findFirst({
      where: { role: UserRole.SALESPERSON },
    });
    if (!staff) {
      staff = await prisma.user.create({
        data: {
          name: "Test Salesperson B3",
          phone: "9999988877",
          passwordHash: "test_hash",
          role: UserRole.SALESPERSON,
          active: true,
        },
      });
    }
    staffId = staff.id;
  });

  it("creates standalone bonus and negative deduction even with 0 invoices in DB", async () => {
    // Clear invoices in test DB to prove 0-invoice safety
    await prisma.incentiveEntry.deleteMany({});
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "invoices" CASCADE');
    const invoiceCount = await prisma.invoice.count();
    expect(invoiceCount).toBe(0);

    const period = "2026-12";
    const bonus = await incentiveService.recordAdjustment({
      agentUserId: staffId,
      period,
      amountPaise: 50000,
      reason: "Festival target bonus",
      actorId: adminId,
      actorRole: UserRole.SUPER_ADMIN,
    });
    expect(bonus.invoiceId).toBeNull();
    expect(bonus.type).toBe(IncentiveEntryType.ADJUSTMENT);
    expect(bonus.amountPaise).toBe(50000);

    const deduction = await incentiveService.recordAdjustment({
      agentUserId: staffId,
      period,
      amountPaise: -15000,
      reason: "Damaged stock recovery",
      actorId: adminId,
      actorRole: UserRole.ADMIN,
    });
    expect(deduction.invoiceId).toBeNull();
    expect(deduction.amountPaise).toBe(-15000);

    const statement = await incentiveService.getMonthlyStatement(staffId, period);
    expect(statement.totalAdjustmentsPaise).toBe(35000);
    expect(statement.netPayablePaise).toBe(35000);
    expect(statement.entries.length).toBe(2);
  });

  it("rejects missing reason and blocks non-admin roles", async () => {
    await expect(
      incentiveService.recordAdjustment({
        agentUserId: staffId,
        period: "2026-12",
        amountPaise: 10000,
        reason: " ",
        actorId: adminId,
        actorRole: UserRole.SUPER_ADMIN,
      })
    ).rejects.toThrow("Adjustment reason is required");

    await expect(
      incentiveService.recordAdjustment({
        agentUserId: staffId,
        period: "2026-12",
        amountPaise: 10000,
        reason: "Unauthorized bonus attempt",
        actorId: staffId,
        actorRole: UserRole.DELIVERY,
      })
    ).rejects.toThrow("Only Administrators");
  });
});
