import { redirect, notFound } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getCustomerSessionFromRequest } from "@/lib/customer-session";
import { orderService } from "@/modules/order/order.service";
import { OrderTrackingClient } from "./order-tracking-client";

interface OrderTrackingPageProps {
  params: { id: string };
}

export default async function OrderTrackingPage({
  params,
}: OrderTrackingPageProps) {
  const user = await getCustomerSessionFromRequest();

  if (!user?.id) {
    redirect("/store/auth/login");
  }

  const order = await orderService.getOrderById(params.id);

  if (!order) {
    notFound();
  }

  const isOwner = order.userId === user.id;
  const isSuperAdmin = user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN;

  if (!isOwner && !isSuperAdmin) {
    redirect("/store");
  }

  const mapsApiKey =
    process.env.NEXT_PUBLIC_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    "";

  return (
    <OrderTrackingClient
      order={order}
      isOwnerOrAdmin={isOwner || isSuperAdmin}
      mapsApiKey={mapsApiKey}
    />
  );
}
