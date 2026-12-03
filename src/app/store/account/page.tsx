import { Metadata } from "next";
import { getCustomerSessionFromRequest } from "@/lib/customer-session";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addressService } from "@/modules/address/address.service";
import { orderService } from "@/modules/order/order.service";
import { cartService } from "@/modules/cart/cart.service";
import { storeService } from "@/modules/store/store.service";
import { wishlistService } from "@/modules/wishlist/wishlist.service";
import { AccountClient } from "./account-client";

export const metadata: Metadata = {
  title: "My Account & Orders | JMD Cart Saharsa",
  description:
    "Manage your profile, delivery addresses, GST credentials, wishlist, and track live Saharsa grocery orders.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams?: {
    tab?: "orders" | "addresses" | "profile" | "wishlist" | "security";
  };
}) {
  const sessionUser = await getCustomerSessionFromRequest();

  if (!sessionUser?.id) {
    redirect("/store/auth/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: { party: true },
  });

  if (!user) {
    redirect("/store/auth/login");
  }

  const [initialAddresses, initialOrders, cart, filterOptions, wishlistItems] =
    await Promise.all([
      addressService.getUserAddresses(user.id),
      orderService.listUserOrders(user.id),
      cartService.getCartSummary(user.id),
      storeService.getFilterOptions(),
      wishlistService.getUserWishlist(user.id),
    ]);

  const addresses = initialAddresses;

  const accountUser = {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    buyerType: user.buyerType || "CUSTOMER",
    buyerApproved: user.buyerApproved ?? false,
    partyGstin: user.party?.gstin || null,
    createdAt: user.createdAt,
  };

  const validTabs = ["orders", "addresses", "profile", "wishlist", "security"] as const;
  const initialTab =
    searchParams?.tab && validTabs.includes(searchParams.tab)
      ? searchParams.tab
      : "overview";

  return (
    <AccountClient
      user={accountUser}
      initialAddresses={addresses}
      initialOrders={initialOrders}
      initialWishlistItems={wishlistItems}
      cartCount={cart.itemsCount}
      cartTotalRupees={cart.totalPaise / 100}
      wishlistCount={wishlistItems.length}
      categories={filterOptions.categories}
      initialTab={initialTab}
    />
  );
}
