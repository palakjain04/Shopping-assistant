import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopSkeleton, ShopView } from "@/components/shop/ShopView";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopView mode="search" />
    </Suspense>
  );
}
