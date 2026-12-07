import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { getBike, getProduct, products } from "@/lib/catalog";
import { completeTheKit } from "@/lib/recommend";
import { genderLabel, titleCase } from "@/lib/format";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { Accordion } from "@/components/product/Accordion";
import { PageContext } from "@/components/assistant/PageContext";
import { ProductCard } from "@/components/shop/ProductCard";
import { Rail } from "@/components/shop/Rail";
import { Stars } from "@/components/shop/bits";
import { AskButton } from "@/components/assistant/AskButton";
import { categorySlug } from "@/lib/catalog";

export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = getProduct(id);
  return { title: p ? p.name : "Product not found", description: p?.description };
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-[1760px] px-4 pt-6 md:px-12" aria-busy="true" aria-label="Loading product">
      <div className="skeleton h-4 w-56" />
      <div className="mt-4 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="skeleton aspect-[4/5]" />
        <div className="space-y-4"><div className="skeleton h-10 w-3/4" /><div className="skeleton h-5 w-1/2" /><div className="skeleton h-8 w-40" /><div className="skeleton h-12 w-full" /></div>
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = getProduct(id);
  if (!p) notFound();
  const kit = completeTheKit(p, 4);
  const fit = p.fitment === "universal" ? null : p.compatibleBikes.map((b) => getBike(b)?.name ?? b);

  return (
    <div className="mx-auto max-w-[1760px] px-4 pt-6 md:px-12">
      <PageContext productId={p.id} category={p.category} />
      <nav aria-label="Breadcrumb" className="font-condensed flex flex-wrap items-center gap-1 text-[16px] text-mute">
        <Link href="/" className="hover:text-ink">Home</Link>
        <ChevronRight className="size-4" />
        <Link href={`/shop?dept=${p.department}`} className="hover:text-ink">{p.department}</Link>
        <ChevronRight className="size-4" />
        <Link href={`/shop?cat=${categorySlug(p.category)}`} className="hover:text-ink">{p.category}</Link>
      </nav>

      <div className="mt-4 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <Gallery images={p.images} name={p.name} />
        <div className="min-w-0">
          <p className="t-eyebrow text-mute">{p.subcategory} · {genderLabel(p.gender)}</p>
          <h1 className="font-condensed mt-2 text-[36px] leading-[1.05] font-semibold md:text-[44px]">{p.name}</h1>
          <p className="font-condensed mt-3 text-[18px]">{p.description}</p>
          <p className="font-condensed mt-2 text-[15px] text-mute">{p.features.slice(0, 3).join("  •  ")}</p>
          <div className="mt-3 flex items-center gap-4">
            <Stars rating={p.rating} count={p.reviewCount} />
            {p.certification && <span className="font-condensed border border-ink px-2 py-0.5 text-[14px]">{p.certification}</span>}
          </div>
          <BuyBox p={p} />
          <div className="mt-6 flex flex-wrap items-center gap-3 border border-line bg-mist/60 px-4 py-3">
            <span className="text-[14px]">Not sure about size or fit?</span>
            <AskButton className="chip" prompt="What goes with this?">What goes with this?</AskButton>
            <AskButton className="chip" prompt="Which size should I take?">Help with size</AskButton>
          </div>
        </div>
      </div>

      <div className="mt-14 max-w-4xl">
        <Accordion title="Product Details" defaultOpen>
          <ul className="list-disc space-y-1.5 pl-5">
            {p.features.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </Accordion>
        <Accordion title="Product Information">
          <dl className="grid grid-cols-[160px_1fr] gap-y-2">
            <dt className="text-mute">Material</dt><dd>{p.material}</dd>
            <dt className="text-mute">Season</dt><dd>{p.season.map(titleCase).join(", ")}</dd>
            <dt className="text-mute">Rider type</dt><dd>{p.riderType.map(titleCase).join(", ")}</dd>
            <dt className="text-mute">Waterproof</dt><dd>{p.waterproof ? "Yes" : "No"}</dd>
            {p.certification && (<><dt className="text-mute">Certification</dt><dd>{p.certification}</dd></>)}
            <dt className="text-mute">Product code</dt><dd>{p.id}</dd>
          </dl>
        </Accordion>
        <Accordion title="Bike Compatibility" defaultOpen={!!fit}>
          {fit ? (
            <div className="flex flex-wrap gap-2">
              {fit.map((b) => <span key={b} className="font-condensed border border-ink px-3 py-1 text-[16px]">{b}</span>)}
            </div>
          ) : (
            <p>Universal - works with any bike.</p>
          )}
        </Accordion>
        <Accordion title={`Reviews (${p.reviewCount})`}>
          {p.reviewCount ? (
            <div className="flex items-center gap-6">
              <p className="font-condensed text-[48px] leading-none font-semibold">{p.rating.toFixed(1)}</p>
              <div>
                <Stars rating={p.rating} />
                <p className="mt-1 text-[14px] text-mute">Based on {p.reviewCount} ratings. Review text isn&apos;t included in this demo.</p>
              </div>
            </div>
          ) : (
            <p className="text-mute">No reviews yet.</p>
          )}
        </Accordion>
      </div>

      {kit.length > 0 && (
        <section className="mt-16" aria-labelledby="kit-h">
          <h2 id="kit-h" className="t-section">Complete the kit</h2>
          <Rail label="Complete the kit" className="mt-6" slideClass="basis-[72%] sm:basis-[42%] lg:basis-[24%]">
            {kit.map((k) => <ProductCard key={k.id} p={k} />)}
          </Rail>
        </section>
      )}
    </div>
  );
}
