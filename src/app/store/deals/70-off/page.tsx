import Link from "next/link";
import { ArrowLeft, BadgePercent } from "lucide-react";
import { storeService } from "@/modules/store/store.service";
import { qcColors, qcTypography } from "@/design-system/video-tokens";
import { QcProductCard, BottomStack } from "@/components/qcommerce";

export const dynamic = "force-dynamic";

export default async function Min70OffDealsPage() {
  const { products } = await storeService.getCatalogue({ limit: 30 });
  const sorted = [...products].sort((a, b) => {
    const discA = a.mrpPaise > 0 ? (a.mrpPaise - (a.unitPricePaise ?? a.mrpPaise)) / a.mrpPaise : 0;
    const discB = b.mrpPaise > 0 ? (b.mrpPaise - (b.unitPricePaise ?? b.mrpPaise)) / b.mrpPaise : 0;
    return discB - discA;
  });

  return (
    <div
      className="min-h-screen max-w-[480px] mx-auto bg-white pb-28"
      style={{ fontFamily: qcTypography.fontFamily, color: qcColors.text1 }}
    >
      <header
        className="px-4 py-4 text-white space-y-2"
        style={{
          background: `linear-gradient(135deg, ${qcColors.dealPurpleDark} 0%, ${qcColors.heroViolet} 100%)`,
        }}
      >
        <div className="flex items-center justify-between">
          <Link
            href="/store"
            aria-label="Back"
            className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span
            className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase"
            style={{ backgroundColor: qcColors.dangerRed }}
          >
            LIVE
          </span>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <BadgePercent className="w-5 h-5 text-yellow-300" />
          <h1 className="text-[22px] font-extrabold">Top Deals &amp; Mega Savings</h1>
        </div>
        <p className="text-[12px] text-white/85">
          Highest markdowns on groceries, snacks, and household essentials.
        </p>
      </header>

      <main className="p-4">
        <div className="grid grid-cols-3 gap-2">
          {sorted.map((p) => (
            <QcProductCard
              key={p.id}
              id={p.id}
              variant="magenta"
              name={p.name}
              imageUrl={p.imageUrl}
              weightLabel={p.weight?.trim() || p.packLabel || "1 unit"}
              pricePaise={p.unitPricePaise ?? p.mrpPaise}
              mrpPaise={p.mrpPaise}
              isAvailable={p.isAvailable}
            />
          ))}
        </div>
      </main>

      <BottomStack />
    </div>
  );
}
