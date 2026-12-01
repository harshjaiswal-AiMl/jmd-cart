import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import { formatLocationDisplay } from "@/lib/geo/detect-location";
import { DEFAULT_DELIVERY_SETTINGS } from "@/modules/settings/settings.service";

describe("Root Fixes Verification", () => {
  describe("1. WhatsApp Bill Share Link uses BillToken (not invoice.id)", () => {
    it("invoices-client.tsx does not hardcode /b/${inv.id} and uses getOrCreateBillShareUrlAction", () => {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/shop/invoices/invoices-client.tsx"),
        "utf8"
      );
      expect(content).not.toContain("/b/${inv.id}");
      expect(content).toContain("getOrCreateBillShareUrlAction");
    });
  });

  describe("2. Auth error swallowing removed", () => {
    it("src/auth.ts does not silently swallow ensureRolePermissionsLoaded failures", () => {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), "src/auth.ts"),
        "utf8"
      );
      expect(content).not.toContain("Fallback safely to static ROLE_PERMISSIONS");
      expect(content).toContain("Unexpected error during credentials authorization");
    });
  });

  describe("3. Checkout Quote, Cart Items, POS Pricing, Order Fulfillment", () => {
    it("checkout/quote/route.ts has no silent .catch fallbacks or hardcoded 49900/4000 fees", () => {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/api/store/v1/checkout/quote/route.ts"),
        "utf8"
      );
      expect(content).not.toContain(".catch(() => null)");
      expect(content).not.toContain(".catch(() => [])");
      expect(content).not.toContain("49900");
      expect(content).not.toContain("4000");
      expect(DEFAULT_DELIVERY_SETTINGS.freeDeliveryTownPaise).toBe(200000);
      expect(DEFAULT_DELIVERY_SETTINGS.deliveryChargeTownPaise).toBe(5000);
    });

    it("cart/items/route.ts does not cast cartService as any or call non-existent getCartItem", () => {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/api/store/v1/cart/items/route.ts"),
        "utf8"
      );
      expect(content).not.toContain("cartService as any");
      expect(content).not.toContain("getCartItem");
      expect(content).toContain("cartService.updateQuantity");
    });

    it("pos/actions.ts does not swallow pricing errors with return null", () => {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/shop/pos/actions.ts"),
        "utf8"
      );
      expect(content).not.toContain("calculateOrderPricingAction fallback");
    });

    it("order.service.ts does not fall back to hardcoded loc-godown-main or shop stock", () => {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), "src/modules/order/order.service.ts"),
        "utf8"
      );
      expect(content).not.toContain("loc-godown-main");
      expect(content).not.toContain("or Shop fallback");
    });
  });

  describe("4. Consolidated Geolocation Utility", () => {
    it("formats location display consistently", () => {
      expect(formatLocationDisplay("Purab Bazar", "Saharsa", "852201")).toBe(
        "Purab Bazar, Saharsa (852201)"
      );
      expect(formatLocationDisplay("Saharsa", "Saharsa", "852201")).toBe(
        "Saharsa, Saharsa (852201)"
      );
      expect(formatLocationDisplay("Patna", "Patna")).toBe("Patna, Patna");
    });

    it("StoreHeader, account-client, and checkout-client use shared detectDeviceLocation without duplicated fallbackIpCascade", () => {
      const files = [
        "src/components/store/StoreHeader.tsx",
        "src/app/store/account/account-client.tsx",
        "src/app/store/checkout/checkout-client.tsx",
      ];
      for (const file of files) {
        const content = fs.readFileSync(path.resolve(process.cwd(), file), "utf8");
        expect(content).toContain("@/lib/geo/detect-location");
        expect(content).not.toContain("fallbackIpCascade");
        expect(content).not.toContain("resolveRealLocationCascade");
        expect(content).not.toContain("fallbackTimer");
      }
    });
  });

  describe("5. Persistent Auth State & Remaining Patches Removed", () => {
    it("auth.service.ts and mobile-auth.service.ts use DB-backed auth-state-store instead of in-memory Maps or hardcoded JWT secret", () => {
      const authContent = fs.readFileSync(
        path.resolve(process.cwd(), "src/modules/auth/auth.service.ts"),
        "utf8"
      );
      expect(authContent).toContain("@/lib/auth-state-store");
      expect(authContent).not.toContain("const loginAttempts = new Map");
      expect(authContent).not.toContain("const otpStore = new Map");
      expect(authContent).not.toContain("const pendingRegistrations = new Map");
      expect(authContent).not.toContain("const passwordResetStore = new Map");

      const mobileContent = fs.readFileSync(
        path.resolve(process.cwd(), "src/modules/mobile/mobile-auth.service.ts"),
        "utf8"
      );
      expect(mobileContent).toContain("@/lib/auth-state-store");
      expect(mobileContent).not.toContain("const pendingOtps = new Map");
      expect(mobileContent).not.toContain("const rateLimitTracker = new Map");
      expect(mobileContent).not.toContain("jmd-cart-mobile-jwt-secret-production-stable-key");
    });

    it("checkout-client.tsx, bill-token.service.ts, and v1 routes have no fake payment delays, placeholder GSTINs, or silent catches", () => {
      const checkout = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/store/checkout/checkout-client.tsx"),
        "utf8"
      );
      expect(checkout).not.toContain("Payment Authorized ✓");

      const billToken = fs.readFileSync(
        path.resolve(process.cwd(), "src/modules/messaging/bill-token.service.ts"),
        "utf8"
      );
      expect(billToken).not.toContain("10XXXXX0000X1Z5");
      expect(billToken).not.toContain("1042XXXXXXXXXX");

      const homeRoute = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/api/store/v1/home/route.ts"),
        "utf8"
      );
      expect(homeRoute).not.toContain(".catch(() => [])");

      const prodRoute = fs.readFileSync(
        path.resolve(process.cwd(), "src/app/api/store/v1/products/[id]/route.ts"),
        "utf8"
      );
      expect(prodRoute).not.toContain(".catch(() => [])");
    });
  });
});
