import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { MobileSavedListService } from "@/modules/mobile/mobile-saved-list.service";
import { StoreListsClient } from "./lists-client";

export const dynamic = "force-dynamic";

export default async function StoreListsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/store/lists");
  }

  const lists = await MobileSavedListService.getUserLists(session.user.id);

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 sm:p-6 md:p-8">
      <StoreListsClient initialLists={lists} />
    </div>
  );
}
