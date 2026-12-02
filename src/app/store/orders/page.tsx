import { redirect } from "next/navigation";
import { getCustomerSessionFromRequest } from "@/lib/customer-session";

export default async function BuyerOrdersPage() {
  const user = await getCustomerSessionFromRequest();

  if (!user?.id) {
    redirect("/store/auth/login");
  }

  redirect("/store/account?tab=orders");
}
