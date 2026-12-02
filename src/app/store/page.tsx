import { prisma } from "@/lib/prisma";
import { getCustomerSessionFromRequest } from "@/lib/customer-session";
import { storeService } from "@/modules/store/store.service";
import { cartService } from "@/modules/cart/cart.service";
import { bannerService } from "@/modules/banners/banner.service";
import { addressService } from "@/modules/address/address.service";
import { deliveryService } from "@/modules/delivery/delivery.service";
import { CatalogueClient } from "./catalogue-client";

export default async function StorePage({
  searchParams,
}: {
  searchParams?: {
    q?: string;
    companyId?: string;
    categoryId?: string;
    page?: string;
  };
}) {
  const user = await getCustomerSessionFromRequest();

  const companyId = searchParams?.companyId;
  const categoryId = searchParams?.categoryId;
  const currentPage = Math.max(1, parseInt(searchParams?.page || "1", 10) || 1);
  const pageSize = 24;
  const offset = (currentPage - 1) * pageSize;

  const [catalogueData, filterOptions, banners, cartData, savedAddresses, deliveryZones, pickupLocations] =
    await Promise.all([
      storeService.getCatalogue({
        q: searchParams?.q,
        companyId,
        categoryId,
        limit: pageSize,
        offset,
        buyerType: user?.buyerType,
        buyerApproved: user?.buyerApproved,
      }),
      storeService.getFilterOptions(),
      bannerService.getActiveBanners(),
      user?.id
        ? cartService.getCartSummary(user.id)
        : Promise.resolve({
            id: "",
            userId: "",
            totalPieces: 0,
            itemsCount: 0,
            buyerTag: "CUSTOMER" as const,
            subtotalPaise: 0,
            lineDiscountPaise: 0,
            taxablePaise: 0,
            totalTaxPaise: 0,
            roundOffPaise: 0,
            totalPaise: 0,
            lines: [],
          }),
      user?.id ? addressService.getUserAddresses(user.id) : Promise.resolve([]),
      deliveryService.getDeliveryZones(),
      prisma.location.findMany({
        where: { type: "SHOP", active: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

  const cartQuantities: Record<string, number> = {};
  for (const line of cartData.lines) {
    cartQuantities[line.productId] = line.qty;
  }

  return (
    <CatalogueClient
      user={
        user
          ? { id: user.id, name: user.name, email: user.email, phone: user.phone }
          : null
      }
      initialProducts={catalogueData.products}
      totalProducts={catalogueData.total}
      categories={filterOptions.categories}
      banners={banners}
      savedAddresses={savedAddresses}
      deliveryZones={deliveryZones}
      pickupLocations={pickupLocations}
      initialSearch={searchParams?.q ?? ""}
      initialCategoryId={categoryId ?? ""}
      initialCartQuantities={cartQuantities}
      initialCartTotalPieces={cartData.totalPieces}
    />
  );
}
