import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

async function loadTestDbHelpers(): Promise<{
  setup: () => Promise<void>;
  teardown: () => Promise<void>;
}> {
  const modPath = pathToFileURL(path.resolve(process.cwd(), "tests/global-setup.ts")).href;
  const mod = await import(/* webpackIgnore: true */ modPath);
  return { setup: mod.setup, teardown: mod.teardown };
}

const dbUrl =
  process.env.TEST_DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/idms_test?schema=public";

export async function computeTotals() {
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  try {
    const invoiceAgg = await prisma.invoice.aggregate({
      _count: { _all: true },
      _sum: {
        totalPaise: true,
        taxablePaise: true,
        cgstPaise: true,
        sgstPaise: true,
        igstPaise: true,
      },
    });
    const stockAgg = await prisma.stockBalance.aggregate({
      _count: { _all: true },
      _sum: { qty: true },
    });
    const partyAgg = await prisma.party.aggregate({
      _count: { _all: true },
    });
    const ledgerAgg = await prisma.ledgerEntry.aggregate({
      _count: { _all: true },
      _sum: {
        debitPaise: true,
        creditPaise: true,
      },
    });
    const movementsAgg = await prisma.stockMovement.aggregate({
      _count: { _all: true },
      _sum: { qty: true },
    });

    const cgst = invoiceAgg._sum.cgstPaise || 0;
    const sgst = invoiceAgg._sum.sgstPaise || 0;
    const igst = invoiceAgg._sum.igstPaise || 0;
    const debit = ledgerAgg._sum.debitPaise || 0;
    const credit = ledgerAgg._sum.creditPaise || 0;

    return {
      salesRegister: {
        count: invoiceAgg._count._all,
        totalPaise: invoiceAgg._sum.totalPaise || 0,
        taxablePaise: invoiceAgg._sum.taxablePaise || 0,
        totalTaxPaise: cgst + sgst + igst,
        cgstPaise: cgst,
        sgstPaise: sgst,
        igstPaise: igst,
      },
      stock: {
        balanceRows: stockAgg._count._all,
        totalUnits: stockAgg._sum.qty || 0,
        movementRows: movementsAgg._count._all,
        totalMovementUnits: movementsAgg._sum.qty || 0,
      },
      parties: {
        count: partyAgg._count._all,
        ledgerEntries: ledgerAgg._count._all,
        totalDebitPaise: debit,
        totalCreditPaise: credit,
        netBalancePaise: debit - credit,
      },
    };
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  console.log("Setting up isolated test database with fixtures...");
  const { setup, teardown } = await loadTestDbHelpers();
  await setup();
  try {
    const totals = await computeTotals();
    const outPath = path.resolve(process.cwd(), "artifacts/baseline/totals-baseline.json");
    fs.writeFileSync(outPath, JSON.stringify(totals, null, 2), "utf8");
    console.log("Totals baseline captured successfully in artifacts/baseline/totals-baseline.json:");
    console.log(JSON.stringify(totals, null, 2));
  } finally {
    await teardown();
    console.log("Cleaned up isolated test database.");
  }
}

if (require.main === module || process.argv[1]?.endsWith("compute-totals.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
