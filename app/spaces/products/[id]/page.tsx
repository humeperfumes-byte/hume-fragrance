import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Compass, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import SpacesProductCard from "@/components/spaces/SpacesProductCard";
import { SpacesColdAirCraft, SpacesKeyFeaturesShowcase } from "@/components/spaces/SpacesProductFeatures";
import SpacesProductGallery from "@/components/spaces/SpacesProductGallery";
import SpacesProductInterest from "@/components/spaces/SpacesProductInterest";
import { SpacesCta, SpacesShell } from "@/components/spaces/SpacesShell";
import { getSpacesProduct, SPACES_PRODUCTS } from "@/lib/spaces";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return SPACES_PRODUCTS.map((product) => ({ id: product.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = getSpacesProduct(id);
  if (!product) return {};
  return {
    title: `${product.name} | HUME Spaces`,
    description: product.description,
    alternates: { canonical: `${SITE_URL}/spaces/products/${product.id}` },
  };
}

export default async function SpacesProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = getSpacesProduct(id);
  if (!product) notFound();

  const savingsPercent =
    product.price !== null && product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  const relatedProducts = SPACES_PRODUCTS.filter((p) => p.id !== product.id).slice(0, 3);

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: `${SITE_URL}${product.image}`,
    sku: product.id,
    brand: { "@type": "Brand", name: "HUME Spaces" },
    ...(product.price !== null
      ? {
          offers: {
            "@type": "Offer",
            price: product.price,
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: `${SITE_URL}/spaces/products/${product.id}`,
          },
        }
      : {}),
  };

  return (
    <SpacesShell>
      <JsonLd data={productSchema} />
      <main className="bg-[#faf8f4] pt-24 sm:pt-28 md:pt-28">
        {/* Hero Section */}
        <section className="mx-auto grid max-w-7xl gap-6 px-4 pb-12 sm:gap-8 sm:px-5 md:grid-cols-2 md:gap-12 md:px-10 md:pb-20 lg:gap-16">
          <div className="md:sticky md:top-28 md:self-start">
            <SpacesProductGallery product={product} />
          </div>

          <div className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[.26em] text-[#8c7654] sm:tracking-[.32em]">
                HUME Spaces · {product.categoryLabel}
              </p>
              {savingsPercent !== null && savingsPercent > 0 && (
                <span className="border border-[#19231e]/15 bg-[#19231e] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[.16em] text-[#e8d5b3]">
                  Save {savingsPercent}%
                </span>
              )}
            </div>

            <h1 className="mt-2.5 font-serif text-3xl font-light leading-[1.04] text-[#171713] sm:mt-4 sm:text-4xl md:text-5xl lg:text-6xl lg:leading-[.95]">
              {product.name}
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-black/65 sm:mt-4 sm:text-base sm:leading-7">
              {product.description}
            </p>

            {/* Quick spec metrics */}
            {product.metrics && product.metrics.length > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-px border border-black/10 bg-black/10 sm:mt-6">
                {product.metrics.map((metric) => (
                  <div key={metric.label} className="bg-[#f4efe6] px-3 py-3 sm:px-4 sm:py-3.5">
                    <p className="text-[9px] font-semibold uppercase tracking-[.16em] text-black/45 sm:text-[10px]">
                      {metric.label}
                    </p>
                    <p className="mt-1 font-serif text-base font-normal leading-tight text-[#171713] sm:text-xl">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Character / Tech summary */}
            <div className="mt-5 border-y border-black/10 py-4 sm:mt-6 sm:py-5">
              <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-black/45">
                {product.category === "scent-machine" ? "System Profile" : "Fragrance Character"}
              </p>
              <p className="mt-1.5 font-serif text-lg leading-tight text-[#171713] sm:mt-2 sm:text-xl">
                {product.mood}
              </p>
              <p className="mt-1.5 text-xs leading-5 text-black/60 sm:mt-2 sm:text-sm sm:leading-6">
                {product.notes}
              </p>
            </div>

            {/* Pricing */}
            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3 sm:mt-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-black/45">
                  {product.price === null ? "Pricing" : "Starting at"}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                  <p className="font-serif text-3xl text-[#171713] sm:text-4xl">
                    {product.price === null ? (
                      "Price on enquiry"
                    ) : (
                      <>
                        ₹{product.price.toLocaleString("en-IN")}{" "}
                        <span className="font-sans text-xs font-medium text-black/45">INR</span>
                      </>
                    )}
                  </p>
                  {product.originalPrice && (
                    <p className="text-sm text-black/40 line-through">
                      ₹{product.originalPrice.toLocaleString("en-IN")}
                    </p>
                  )}
                </div>
              </div>
              <p className="text-[10px] font-medium uppercase tracking-[.16em] text-black/45">
                {product.size}
              </p>
            </div>

            {/* CTAs */}
            <div className="mt-5 grid gap-2.5 sm:mt-6 sm:grid-cols-[1.25fr_1fr] sm:gap-3">
              <SpacesProductInterest product={product} fullWidth />
              <Link
                href="/spaces/selector"
                className="inline-flex h-12 w-full items-center justify-center gap-2 border border-[#19231e]/25 bg-transparent px-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#19231e] transition hover:border-[#19231e] hover:bg-[#19231e]/5 sm:text-[11px]"
              >
                <Compass size={14} /> Check Space Fit
              </Link>
            </div>

            {/* Factual trust micro-strip */}
            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-black/10 pt-4 text-[11px] text-black/60 sm:grid-cols-3 sm:gap-3">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} className="shrink-0 text-[#8c7654]" />
                Scent consultation included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="shrink-0 text-[#8c7654]" />
                Approved oil refills
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ArrowUpRight size={13} className="shrink-0 text-[#8c7654]" />
                {product.category === "scent-machine" ? "Commercial support" : "Direct order"}
              </span>
            </div>
          </div>
        </section>

        {/* Dark Editorial Key Features Showcase */}
        <SpacesKeyFeaturesShowcase product={product} />

        {/* Cold-Air Technology Craft Section (for scent machines) */}
        {product.category === "scent-machine" && <SpacesColdAirCraft />}

        {/* Ideal Spaces & Technical Specifications */}
        <section className="border-b border-black/10 bg-[#e8e1d6] px-4 py-12 sm:px-5 sm:py-16 md:px-10 md:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Ideal Spaces */}
            <div className={product.specifications ? "lg:col-span-5" : "lg:col-span-12"}>
              <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[#8c7654]">
                Ideal For
              </p>
              <h2 className="mt-2.5 font-serif text-2xl font-light leading-[1.02] text-[#171713] sm:mt-4 sm:text-4xl">
                Spaces designed to<br />
                <em>linger in memory.</em>
              </h2>

              <div className="mt-6 grid grid-cols-2 gap-px border border-black/10 bg-black/10">
                {product.roomSuitability.map((space, index) => (
                  <div key={space} className="flex flex-col justify-between bg-[#e8e1d6] p-4 sm:p-5">
                    <span className="font-mono text-[10px] text-black/40">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="mt-5 text-xs font-medium leading-5 text-[#171713]/85 sm:mt-7 sm:text-sm">
                      {space}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Specifications Table */}
            {product.specifications && (
              <div className="lg:col-span-7">
                <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[#8c7654]">
                  Engineering
                </p>
                <h2 className="mt-2.5 font-serif text-2xl font-light leading-[1.02] text-[#171713] sm:mt-4 sm:text-4xl">
                  Technical specifications
                </h2>

                <dl className="mt-6 divide-y divide-black/10 border-y border-black/15 bg-[#faf8f4]/70">
                  {product.specifications.map(({ label, value }) => (
                    <div
                      key={label}
                      className="grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] items-baseline gap-3 px-4 py-3 sm:px-6 sm:py-3.5"
                    >
                      <dt className="text-[10px] font-semibold uppercase tracking-[.14em] text-black/50 sm:text-[11px]">
                        {label}
                      </dt>
                      <dd className="text-xs font-medium leading-5 text-[#171713] sm:text-sm">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </section>

        {/* Reed Diffuser Setup Ritual */}
        {product.category === "reed-diffuser" && (
          <section className="mx-auto max-w-7xl px-4 py-12 sm:px-5 sm:py-16 md:px-10 md:py-20">
            <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[#8c7654]">
              Setup Ritual
            </p>
            <div className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
              {[
                ["01", "Open gently", "Remove the stopper and arrange the reeds only once the vessel is on its final surface."],
                ["02", "Set the intensity", "Start with four reeds. Add more once the fragrance has had time to settle into the room."],
                ["03", "Refresh the presence", "Turn the reeds every one to two weeks, and wipe the vessel before moving it."],
              ].map(([number, title, text]) => (
                <div key={title} className="border-t border-black/15 pt-4 sm:pt-5">
                  <p className="font-mono text-[10px] text-black/40">{number}</p>
                  <h2 className="mt-3 font-serif text-xl sm:mt-5 sm:text-2xl md:text-3xl">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-black/60 sm:mt-3 sm:leading-7">
                    {text}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Compare Other HUME Spaces Systems */}
        {relatedProducts.length > 0 && (
          <section className="bg-[#faf8f4] px-4 py-12 sm:px-5 sm:py-16 md:px-10 md:py-20">
            <div className="mx-auto max-w-7xl">
              <div className="mb-6 flex flex-col justify-between gap-2 sm:mb-10 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[#8c7654]">
                    Compare Systems
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-light text-[#171713] sm:text-4xl">
                    More from HUME Spaces
                  </h2>
                </div>
                <Link
                  href="/spaces#shop-collection"
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-black/60 transition hover:text-black"
                >
                  View all systems <ArrowUpRight size={13} />
                </Link>
              </div>

              <p className="mb-2 text-[10px] uppercase tracking-[.2em] text-black/45 sm:hidden">
                Swipe to compare →
              </p>
              <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                {relatedProducts.map((item) => (
                  <div
                    key={item.id}
                    className="w-[78vw] max-w-[290px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                  >
                    <SpacesProductCard product={item} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <SpacesCta compact />
      </main>
    </SpacesShell>
  );
}
