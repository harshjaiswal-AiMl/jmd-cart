import Link from "next/link";
import { ArrowLeft, Tag, Sparkles } from "lucide-react";
import { storeService } from "@/modules/store/store.service";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";
import { QcProductCard, BottomStack } from "@/components/qcommerce";

export const dynamic = "force-dynamic";

export default async function FreebieJunctionPage() {
  const { products } = await storeService.getCatalogue({ inStockOnly: true, limit: 18 });

  return (
    <div
      className="min-h-screen max-w-[480px] mx-auto bg-white pb-28"
      style={{ fontFamily: qcTypography.fontFamily, color: qcColors.text1 }}
    >
      <header
        className="px-4 py-4 text-white space-y-2"
        style={{
          background: `linear-gradient(135deg, ${qcColors.heroViolet} 0%, ${qcColors.promoMagenta} 100%)`,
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
          <Tag className="w-5 h-5 text-yellow-300" />
          <h1 className="text-[22px] font-extrabold">Freebie Junction</h1>
        </div>
        <p className="text-[12px] text-white/85">
          Unlock bonus savings &amp; free delivery perks on orders above ₹199 and ₹499.
        </p>
      </header>

      <main className="p-4 space-y-4">
        <div
          className="p-3.5 flex items-center gap-3 border"
          style={{
            backgroundColor: qcColors.deliveryStripMint,
            borderColor: "#A7F3D0",
            borderRadius: qcRadii.card,
          }}
        >
          <Sparkles className="w-5 h-5 shrink-0" style={{ color: qcColors.starGreen }} />
          <p className="text-[12px] font-bold" style={{ color: qcColors.text1 }}>
            Add items below to qualify for Free Delivery + Partner Combo Savings.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {products.map((p) => (
            <QcProductCard
              key={p.id}
              id={p.id}
              name={p.name}
              imageUrl={p.imageUrl}
              weightLabel={p.weight?.trim() || p.packLabel || "1 unit"}
              pricePaise={p.unitPricePaise ?? p.mrpPaise}
              mrpPaise={p.mrpPaise}
              tag="BESTSELLER"
              isAvailable={p.isAvailable}
            />
          ))}
        </div>
      </main>

      <BottomStack />
    </div>
  );
}
