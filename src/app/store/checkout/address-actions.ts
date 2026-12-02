"use server";

import { getCustomerSessionFromRequest } from "@/lib/customer-session";
import { addressService } from "@/modules/address/address.service";
import { UserAddressInput, SavedAddressDto } from "@/modules/address/address.types";
import { revalidatePath } from "next/cache";

export async function getUserAddressesAction(): Promise<SavedAddressDto[]> {
  const user = await getCustomerSessionFromRequest();
  if (!user?.id) return [];
  return addressService.getUserAddresses(user.id);
}

export async function saveUserAddressAction(
  input: UserAddressInput
): Promise<{ success: boolean; address?: SavedAddressDto; error?: string }> {
  try {
    const user = await getCustomerSessionFromRequest();
    if (!user?.id) {
      return { success: false, error: "Please sign in to save addresses" };
    }

    const saved = await addressService.saveAddress(user.id, input);
    revalidatePath("/store/checkout");
    revalidatePath("/store/cart");
    return { success: true, address: saved };
  } catch (err: any) {
    let friendlyMessage = "Failed to save address";
    if (err?.issues && Array.isArray(err.issues)) {
      friendlyMessage = err.issues.map((i: any) => i.message || "Invalid address field").join(" • ");
    } else if (typeof err?.message === "string") {
      try {
        const parsed = JSON.parse(err.message);
        if (Array.isArray(parsed)) {
          friendlyMessage = parsed.map((i: any) => i.message || "Invalid input").join(" • ");
        } else {
          friendlyMessage = err.message;
        }
      } catch {
        friendlyMessage = err.message;
      }
    }
    return { success: false, error: friendlyMessage };
  }
}

export async function deleteUserAddressAction(
  addressId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCustomerSessionFromRequest();
    if (!user?.id) {
      return { success: false, error: "Unauthorized" };
    }

    const ok = await addressService.deleteAddress(user.id, addressId);
    if (!ok) return { success: false, error: "Address not found" };

    revalidatePath("/store/checkout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to delete address" };
  }
}

export async function setDefaultAddressAction(
  addressId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCustomerSessionFromRequest();
    if (!user?.id) {
      return { success: false, error: "Unauthorized" };
    }

    const ok = await addressService.setDefaultAddress(user.id, addressId);
    if (!ok) return { success: false, error: "Address not found" };

    revalidatePath("/store/checkout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to set default address" };
  }
}
