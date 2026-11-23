import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopSkeleton, ShopView } from "@/components/shop/ShopView";

export const metadata: Metadata = { title: "Shop" };

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopView />
    </Suspense>
  );
}
