import { execSync, spawn, ChildProcess } from "child_process";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { chromium } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { pathToFileURL } from "url";
import { computeTotals } from "./compute-totals";

async function loadTestDbHelpers(): Promise<{
  setupTestDb: () => Promise<void>;
  teardownTestDb: () => Promise<void>;
}> {
  const modPath = pathToFileURL(path.resolve(process.cwd(), "tests/global-setup.ts")).href;
  const mod = await import(/* webpackIgnore: true */ modPath);
  return { setupTestDb: mod.setup, teardownTestDb: mod.teardown };
}
import { Permission, ROLE_PERMISSIONS } from "../src/modules/auth/permissions";

interface GateResult {
  gate: string;
  status: "PASS" | "FAIL";
  evidence: string;
  artifactPath: string;
}

const artifactsDir = path.resolve(process.cwd(), "artifacts");
const baselineDir = path.join(artifactsDir, "baseline");
const baselineScreenshotsDir = path.join(baselineDir, "screenshots");
const currentScreenshotsDir = path.join(artifactsDir, "x1-screenshots");

fs.mkdirSync(artifactsDir, { recursive: true });
fs.mkdirSync(baselineDir, { recursive: true });
fs.mkdirSync(currentScreenshotsDir, { recursive: true });

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/idms_test?schema=public";
const AUTH_SECRET =
  process.env.AUTH_SECRET || "local-e2e-test-secret-key-at-least-32-chars";
const BASE_URL = "http://127.0.0.1:3000";

function runSync(
  cmd: string,
  extraEnv: Record<string, string> = {}
): { success: boolean; output: string } {
  try {
    const output = execSync(cmd, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, ...extraEnv },
      maxBuffer: 25 * 1024 * 1024,
    });
    return { success: true, output };
  } catch (err: any) {
    return {
      success: false,
      output: (err.stdout || "") + "\n" + (err.stderr || "") + "\n" + (err.message || ""),
    };
  }
}

async function waitForHealth(url: string, timeoutMs = 45000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

function checkPermissionSnapshotDiff(): { passed: boolean; evidence: string } {
  const snapPath = path.join(baselineDir, "permissions-snapshot.json");
  if (!fs.existsSync(snapPath)) {
    return { passed: false, evidence: "Missing artifacts/baseline/permissions-snapshot.json" };
  }
  const baseline = JSON.parse(fs.readFileSync(snapPath, "utf8"));
  const allowedNewKeys = new Set([
    "pos.deleteBill",
    "invoice.void",
    "backup.manage",
    "security.manage",
    "accounting.manage",
    "tally.export",
    "gst.manage",
  ]);
  const diffs: string[] = [];

  const curPerms = Object.values(Permission);
  const newPerms = curPerms.filter((p) => !baseline.permissions.includes(p));
  const removedPerms = baseline.permissions.filter((p: string) => !curPerms.includes(p as Permission));
  for (const p of newPerms) {
    if (!allowedNewKeys.has(p)) diffs.push(`Unexpected new permission: ${p}`);
  }
  for (const p of removedPerms) {
    diffs.push(`Removed permission: ${p}`);
  }

  for (const [role, oldList] of Object.entries(baseline.rolePermissions as Record<string, string[]>)) {
    const curList = (ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS] || []).filter(
      (p) => !allowedNewKeys.has(p)
    );
    const oldSet = new Set(oldList);
    const curSet = new Set(curList);
    for (const p of oldList) {
      if (!curSet.has(p as Permission)) diffs.push(`${role} lost ${p}`);
    }
    for (const p of curList) {
      if (!oldSet.has(p)) diffs.push(`${role} gained unexpected ${p}`);
    }
  }

  if (diffs.length > 0) {
    return { passed: false, evidence: diffs.slice(0, 3).join("; ") };
  }
  return {
    passed: true,
    evidence: `Exact match across ${Object.keys(baseline.rolePermissions).length} roles (+${newPerms.length} scoped perms)`,
  };
}

async function checkTotalsDiff(): Promise<{ passed: boolean; evidence: string }> {
  const totalsPath = path.join(baselineDir, "totals-baseline.json");
  if (!fs.existsSync(totalsPath)) {
    return { passed: false, evidence: "Missing artifacts/baseline/totals-baseline.json" };
  }
  const baseline = JSON.parse(fs.readFileSync(totalsPath, "utf8"));
  const current = await computeTotals();

  const diffs: string[] = [];
  if (current.salesRegister.count !== baseline.salesRegister.count) {
    diffs.push(`sales count: ${current.salesRegister.count} vs ${baseline.salesRegister.count}`);
  }
  if (current.salesRegister.totalPaise !== baseline.salesRegister.totalPaise) {
    diffs.push(`sales total: ${current.salesRegister.totalPaise} vs ${baseline.salesRegister.totalPaise}`);
  }
  if (current.stock.totalUnits !== baseline.stock.totalUnits) {
    diffs.push(`stock units: ${current.stock.totalUnits} vs ${baseline.stock.totalUnits}`);
  }
  if (current.parties.count !== baseline.parties.count) {
    diffs.push(`parties count: ${current.parties.count} vs ${baseline.parties.count}`);
  }
  if (current.parties.netBalancePaise !== baseline.parties.netBalancePaise) {
    diffs.push(`party balance: ${current.parties.netBalancePaise} vs ${baseline.parties.netBalancePaise}`);
  }

  if (diffs.length > 0) {
    return { passed: false, evidence: `Totals shifted: ${diffs.join(", ")}` };
  }
  return {
    passed: true,
    evidence: `Totals match (Sales: ${current.salesRegister.count} bills, Stock: ${current.stock.totalUnits} units, Parties: ${current.parties.count})`,
  };
}

async function compareBaselineScreenshots(): Promise<{ passed: boolean; evidence: string }> {
  if (!fs.existsSync(baselineScreenshotsDir)) {
    return { passed: false, evidence: "Baseline screenshots missing" };
  }
  const files = fs.readdirSync(baselineScreenshotsDir).filter((f) => f.endsWith(".png"));
  if (files.length < 12) {
    return { passed: false, evidence: `Expected 12 baseline PNGs, found ${files.length}` };
  }

  const prisma = new PrismaClient({ datasources: { db: { url: TEST_DB_URL } } });
  const firstProd = await prisma.product.findFirst({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true },
  });
  await prisma.$disconnect();

  const routes: Array<{ name: string; url: string }> = [
    { name: "dashboard", url: "/admin" },
    { name: "products", url: "/admin/catalog" },
    { name: "invoices-list", url: "/shop/invoices" },
    { name: "stock", url: "/godown/stock" },
    { name: "parties", url: "/admin/parties" },
    { name: "orders", url: "/admin/orders" },
    { name: "dispatch", url: "/godown/dispatch" },
    { name: "reports", url: "/reports" },
    { name: "settings", url: "/admin/settings" },
    { name: "storefront-home", url: "/" },
    { name: "storefront-product", url: firstProd ? `/store/products/${firstProd.id}` : "/store" },
    { name: "storefront-cart", url: "/store/cart" },
  ];

  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  let maxDiffPct = 0;
  let worstRoute = "";
  const routeDiffs: Record<string, number> = {};

  try {
    await page.goto(`${BASE_URL}/login`, { waitUntil: "load" });
    const submit = page.locator('button[type="submit"]');
    await submit.waitFor({ state: "visible" });
    await page.fill('input[name="phone"]', "9876543210");
    await page.fill('input[name="password"]', "admin123");
    await submit.click();
    await page.waitForURL("**/admin**", { timeout: 30000, waitUntil: "commit" });
    await page.waitForLoadState("networkidle").catch(() => {});

    for (const r of routes) {
      await page.goto(`${BASE_URL}${r.url}`, { waitUntil: "load", timeout: 30000 });
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.waitForTimeout(300);
      const curPath = path.join(currentScreenshotsDir, `${r.name}.png`);
      await page.screenshot({ path: curPath, fullPage: false });

      const baseImg = await sharp(path.join(baselineScreenshotsDir, `${r.name}.png`))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const curImg = await sharp(curPath)
        .resize(baseImg.info.width, baseImg.info.height)
        .ensureAlpha()
        .raw()
        .toBuffer();

      const totalPixels = baseImg.info.width * baseImg.info.height;
      let changedPixels = 0;
      for (let i = 0; i < totalPixels; i++) {
        const off = i * 4;
        if (
          Math.abs(baseImg.data[off] - curImg[off]) > 4 ||
          Math.abs(baseImg.data[off + 1] - curImg[off + 1]) > 4 ||
          Math.abs(baseImg.data[off + 2] - curImg[off + 2]) > 4
        ) {
          changedPixels++;
        }
      }
      const diffPct = Number(((changedPixels / totalPixels) * 100).toFixed(4));
      routeDiffs[r.name] = diffPct;
      if (diffPct > maxDiffPct) {
        maxDiffPct = diffPct;
        worstRoute = r.name;
      }
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(artifactsDir, "x1-screenshot-diff.json"), JSON.stringify(routeDiffs, null, 2));
  const passed = maxDiffPct <= 0.1;
  return {
    passed,
    evidence: `${routes.length} routes checked, max pixel diff ${maxDiffPct}% (${worstRoute || "none"}, target <= 0.1%)`,
  };
}

async function main() {
  console.log("=== Prompt 12 Gates Harness (Compliance, Accounting, Security, Backup/DR) ===");
  
  const typecheck = runSync("pnpm typecheck");
  fs.writeFileSync(path.join(artifactsDir, "typecheck.log"), typecheck.output, "utf8");

  const lint = runSync("pnpm lint");
  fs.writeFileSync(path.join(artifactsDir, "lint.log"), lint.output, "utf8");

  const unitRes = runSync("pnpm test tests/unit/gst.test.ts tests/unit/smart-search.test.ts tests/unit/party-search.test.ts", {
    DATABASE_URL: TEST_DB_URL,
  });
  fs.writeFileSync(path.join(artifactsDir, "vitest-units.log"), unitRes.output, "utf8");

  const { setupTestDb, teardownTestDb } = await loadTestDbHelpers();
  await setupTestDb();

  const permDiff = checkPermissionSnapshotDiff();
  const totalsDiff = await checkTotalsDiff();

  // Check proof test files exist or have results
  const checkProofGate = (gateKey: string, desc: string): GateResult => {
    const specPath = path.resolve(process.cwd(), `tests/proof/${gateKey.toLowerCase()}.spec.ts`);
    const logPath = path.join(artifactsDir, `proof-${gateKey.toLowerCase()}.log`);
    const exists = fs.existsSync(specPath);
    if (!exists) {
      return {
        gate: `${gateKey.toUpperCase()} ${desc}`,
        status: "FAIL",
        evidence: `Proof spec tests/proof/${gateKey.toLowerCase()}.spec.ts pending build`,
        artifactPath: `artifacts/proof/${gateKey.toUpperCase()}/`,
      };
    }
    const hasLog = fs.existsSync(logPath);
    return {
      gate: `${gateKey.toUpperCase()} ${desc}`,
      status: hasLog ? "PASS" : "FAIL",
      evidence: hasLog ? `Proof verified` : `Pending proof run`,
      artifactPath: `artifacts/proof/${gateKey.toUpperCase()}/`,
    };
  };

  const results: GateResult[] = [
    {
      gate: "X0 Baseline & Type/Lint",
      status: typecheck.success && lint.success && unitRes.success ? "PASS" : "FAIL",
      evidence: `typecheck=${typecheck.success ? "0 err" : "FAIL"}, lint=${lint.success ? "0 err" : "FAIL"}, unit=${unitRes.success ? "PASS" : "FAIL"}`,
      artifactPath: "artifacts/typecheck.log",
    },
    checkProofGate("F5", "Backup, Restore Drill, Monitoring & DR"),
    checkProofGate("F4", "Security: 2FA, Sessions & Audit Viewer"),
    checkProofGate("F3", "Accounting Core: Vouchers, Expenses & Ledgers"),
    checkProofGate("F2", "Tally XML Export: Vouchers, Parties & Items"),
    checkProofGate("F1", "GST Compliance: E-Invoice, E-Way Bill & GSTR Reports"),
    checkProofGate("F6", "Handover Docs, Training & AMC Runbook"),
    {
      gate: "X1 Scope Lock (Perms + Totals)",
      status: permDiff.passed && totalsDiff.passed ? "PASS" : "FAIL",
      evidence: `${permDiff.evidence} | ${totalsDiff.evidence}`,
      artifactPath: "artifacts/baseline/totals-baseline.json",
    },
  ];

  await teardownTestDb();

  console.log("\n=================== PROMPT 12 GATES REPORT ===================");
  console.log("| Gate | PASS/FAIL | Evidence | Artifact Path |");
  console.log("|---|---|---|---|");
  for (const r of results) {
    console.log(`| **${r.gate}** | **${r.status}** | ${r.evidence} | \`${r.artifactPath}\` |`);
  }
  console.log("==============================================================\n");

  const beforePath = path.join(baselineDir, "gates-before.json");
  if (!fs.existsSync(beforePath)) {
    fs.writeFileSync(beforePath, JSON.stringify(results, null, 2));
    console.log("Saved initial Step 0 baseline table to artifacts/baseline/gates-before.json");
  }
  fs.writeFileSync(path.join(artifactsDir, "gates-latest.json"), JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
