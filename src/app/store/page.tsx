import { getCustomerSessionFromRequest } from "@/lib/customer-session";
import { storeService } from "@/modules/store/store.service";
import { cartService } from "@/modules/cart/cart.service";
import { bannerService } from "@/modules/banners/banner.service";
import { addressService } from "@/modules/address/address.service";
import { deliveryService } from "@/modules/delivery/delivery.service";
import { wishlistService } from "@/modules/wishlist/wishlist.service";
import { CatalogueClient } from "./catalogue-client";

export default async function StorePage({
  searchParams,
}: {
  searchParams?: {
    q?: string;
    companyId?: string;
    categoryId?: string;
  };
}) {
  const user = await getCustomerSessionFromRequest();

  const [catalogueData, filterOptions, banners, cartData, savedAddresses, deliveryZones, wishlistIds] =
    await Promise.all([
      storeService.getCatalogue({
        q: searchParams?.q,
        companyId: searchParams?.companyId,
        categoryId: searchParams?.categoryId,
        limit: 40,
        offset: 0,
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
      user?.id ? wishlistService.getWishlistProductIds(user.id) : Promise.resolve([]),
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
      categories={filterOptions.categories}
      companies={filterOptions.companies}
      banners={banners}
      savedAddresses={savedAddresses}
      deliveryZones={deliveryZones}
      initialCartQuantities={cartQuantities}
      initialCartTotalPieces={cartData.totalPieces}
      initialCartTotalPaise={cartData.totalPaise}
      initialWishlistIds={wishlistIds}
    />
  );
}
