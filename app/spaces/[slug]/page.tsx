import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUpRight, Check } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { SpacesCta, SpacesShell } from "@/components/spaces/SpacesShell";
import SpacesProductCard from "@/components/spaces/SpacesProductCard";
import { getSpacePage, SPACE_PAGES, SPACES_PRODUCTS, type SpacesProduct } from "@/lib/spaces";
import { HOTEL_SEO_PAGES } from "@/lib/hotel-seo-pages";
import { GYM_SEO_PAGES } from "@/lib/gym-seo-pages";
import { OFFICE_SEO_PAGES } from "@/lib/office-seo-pages";
import { AEO_PAGES } from "@/lib/aeo-pages";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return SPACE_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getSpacePage(slug);
  if (!page) return {};
  return {
    title: page.metaTitle || `${page.title} | HUME Spaces`,
    description: page.metaDescription || page.summary,
    alternates: { canonical: `${SITE_URL}/spaces/${slug}` },
  };
}

function ReedDiffuserCollection({ products }: { products: SpacesProduct[] }) {
  return (
    <>
      <section className="overflow-hidden bg-[#1a2922] text-[#f6f1e8]">
        <div className="mx-auto grid max-w-7xl md:grid-cols-[1.05fr_.95fr]">
          <div className="flex min-h-0 flex-col justify-between gap-6 px-4 pb-8 pt-24 sm:px-5 sm:pb-12 sm:pt-32 md:min-h-[680px] md:px-10 md:pb-16 md:pt-44">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[#c8b18a] sm:tracking-[.38em]">HUME Spaces · Reed diffuser collection</p>
              <h1 className="mt-4 max-w-xl font-serif text-3xl font-light leading-[1.02] sm:mt-7 sm:text-5xl md:text-7xl md:leading-[.9]">A room, <em>held softly.</em></h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-white/70 sm:mt-7 sm:leading-7 md:text-base">Flameless fragrance for the intimate spaces that make a home feel considered—crafted in a quietly proportioned format.</p>
              <Link href="#collection" className="mt-6 inline-flex items-center gap-3 border-b border-white/35 pb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-white transition-colors hover:border-white sm:mt-8">Explore the collection <ArrowDown size={14} /></Link>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-[10px] font-semibold uppercase tracking-[.2em] text-white/70">
              <span>50ml · Personal spaces</span>
            </div>
          </div>
          <div className="relative min-h-[260px] bg-[#d9d0c1] sm:min-h-[380px] md:min-h-0">
            <Image src="/images/spaces/decorative-diffuser.png" alt="HUME reed diffuser in a considered interior" fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            <p className="absolute bottom-4 left-4 max-w-[15rem] text-[10px] font-medium uppercase leading-5 tracking-[.16em] text-white/85 sm:bottom-7 sm:left-7 sm:tracking-[.18em]">An enduring gesture for the rooms closest to you</p>
          </div>
        </div>
      </section>

      <section id="collection" className="bg-[#f8f5ef] px-4 py-12 sm:px-5 sm:py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-4 border-b border-black/10 pb-6 sm:gap-6 sm:pb-10 md:grid-cols-[.65fr_1.35fr] md:items-end">
            <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-black/45 sm:tracking-[.32em]">The Vessel</p>
            <div>
              <h2 className="font-serif text-3xl font-light leading-[.98] text-[#171713] sm:text-4xl sm:leading-[.95] md:text-6xl">Designed for quiet,<br /><em>daily living.</em></h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-black/60 sm:mt-5 sm:leading-7">Uses natural rattan reeds and gradual, alcohol-free diffusion for intimate personal spaces.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-7 md:gap-10 lg:grid-cols-3">
            {products.map((product, index) => (
              <div key={product.id}>
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[.22em] text-black/40 sm:mb-3 sm:tracking-[.25em]">0{index + 1} · For intimate rituals</p>
                <SpacesProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-black/10 bg-[#e9e2d7] px-4 py-12 sm:px-5 sm:py-16 md:px-10 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-[.85fr_1.15fr] md:items-center md:gap-10">
          <div><p className="text-[10px] font-semibold uppercase tracking-[.28em] text-black/45 sm:tracking-[.32em]">The first 24 hours</p><h2 className="mt-3 font-serif text-3xl font-light leading-none sm:mt-4 sm:text-4xl md:text-5xl">Let the room<br /><em>find its rhythm.</em></h2></div>
          <div className="grid gap-5 sm:grid-cols-3">
            {["Uncap the vessel and arrange the reeds.", "Begin with four reeds; add to increase presence.", "Turn the reeds every one to two weeks."].map((step, index) => <div key={step} className="border-t border-black/20 pt-3.5 sm:pt-4"><span className="text-[10px] font-mono text-black/40">0{index + 1}</span><p className="mt-3 text-sm leading-6 text-black/70 sm:mt-7">{step}</p></div>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-5 sm:py-20 md:px-10 md:py-28">
        <div className="grid gap-6 md:grid-cols-[.65fr_1.35fr] md:gap-12"><div><p className="text-[10px] font-semibold uppercase tracking-[.28em] text-black/45 sm:tracking-[.32em]">Placement, considered</p><h2 className="mt-3 font-serif text-3xl font-light leading-[.98] sm:mt-5 sm:text-4xl sm:leading-[.95] md:text-5xl">The right surface makes the scent.</h2></div><div className="grid gap-px bg-black/10 sm:grid-cols-2">{[["50ml Format", "Bedside tables, powder rooms, wardrobes and intimate work desks."], ["Always", "Keep away from direct sun, strong AC vents, children and pets on a stable surface."]].map(([title, text]) => <div key={title} className="bg-white p-4 sm:p-6"><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-black/45">{title}</p><p className="mt-3 text-sm leading-6 text-black/70 sm:mt-7">{text}</p></div>)}</div></div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-12 sm:px-5 sm:pb-20 md:pb-28"><p className="mb-6 text-center text-[10px] font-semibold uppercase tracking-[.28em] text-black/45 sm:mb-8 sm:tracking-[.32em]">Questions, answered</p>{["How long will a reed diffuser last?", "Can I adjust the fragrance intensity?", "Where should I not place a diffuser?"].map((question, index) => <details key={question} className="group border-t border-black/15 py-4 sm:py-5"><summary className="cursor-pointer list-none font-serif text-lg sm:text-2xl">{question}</summary><p className="mt-3 max-w-2xl text-sm leading-6 text-black/60 sm:leading-7">{index === 0 ? "Longevity depends on room temperature, airflow and the number of reeds used. The 50ml format is designed for smaller personal spaces and gradual evaporation over several weeks." : index === 1 ? "Yes. Start with four reeds and add one or two at a time when you would like a stronger presence. Turning the reeds provides a gentler refresh." : "Avoid direct sunlight, heat sources, strong AC vents and any surface where spills could damage a finish. Keep the vessel out of reach of children and pets."}</p></details>)}</section>
      <SpacesCta compact />
    </>
  );
}

export default async function SpaceDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getSpacePage(slug);
  if (!page) notFound();

  // Filter e-commerce products matching the category slug
  const matchingProducts = SPACES_PRODUCTS.filter((p) => {
    if (slug === "reed-diffusers") return p.category === "reed-diffuser";
    if (slug === "room-fresheners") return p.category === "room-freshener";
    if (slug === "scent-machines") return p.category === "scent-machine";
    if (slug === "fragrance-oils") return p.category === "fragrance-oil";
    return true; // Return all for home, for-business, or industry pages
  });

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  if (slug === "reed-diffusers") {
    return <SpacesShell><JsonLd data={[faq, { "@context": "https://schema.org", "@type": "ProductGroup", name: "HUME Reed Diffusers", description: page.summary, hasVariant: matchingProducts.map((product) => ({ "@type": "Product", name: product.name, sku: product.id, size: product.size, offers: { "@type": "Offer", price: product.price, priceCurrency: "INR", availability: "https://schema.org/InStock" } })) }]} /><ReedDiffuserCollection products={matchingProducts} /></SpacesShell>;
  }

  return (
    <SpacesShell>
      <JsonLd
        data={[
          faq,
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: page.title,
            description: page.summary,
            provider: { "@type": "Organization", name: "HUME Fragrance" },
            areaServed: "India",
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: SITE_URL,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "HUME Spaces",
                item: `${SITE_URL}/spaces`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: page.title,
                item: `${SITE_URL}/spaces/${slug}`,
              },
            ],
          },
        ]}
      />

      {/* Hero Section */}
      <section className="bg-[#19231E] px-4 pb-12 pt-24 text-[#F4F0E6] sm:px-5 sm:pb-20 sm:pt-32 md:px-10 md:pb-28 md:pt-40">
        <div className="mx-auto max-w-7xl">
          {/* Breadcrumb Links */}
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/50 sm:mb-6 sm:gap-2 sm:text-[11px] sm:tracking-[0.2em]">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/spaces" className="text-[#c8b18a] hover:underline font-semibold">HUME Spaces</Link>
            <span>/</span>
            <span className="max-w-[180px] truncate text-white/80 sm:max-w-none">{page.title}</span>
          </nav>

          <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#B9C6BB] sm:tracking-[0.4em]">
            {page.eyebrow}
          </p>
          <h1 className="mt-3 max-w-5xl font-serif text-3xl font-light leading-[1.06] sm:mt-5 sm:text-5xl md:text-6xl md:leading-[0.94] lg:text-[5.5rem]">
            {page.title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm font-light leading-6 text-white/75 sm:mt-8 sm:leading-7 md:text-base">
            {page.summary}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              href="/spaces"
              className="inline-flex w-full items-center justify-center gap-2 bg-[#8C7654] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-black sm:w-auto"
            >
              Explore HUME Spaces <ArrowUpRight size={14} />
            </Link>
            <Link
              href="/spaces/selector"
              className="inline-flex w-full items-center justify-center gap-2 border border-white/30 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-black sm:w-auto"
            >
              Get Custom Recommendation <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Answer / Insight Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-16 md:px-10 md:py-24">
        <div className="grid items-center gap-4 border-b border-black/10 pb-10 sm:gap-8 sm:pb-16 md:grid-cols-[0.4fr_1fr]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-black/50 sm:tracking-[0.35em]">
            Spatial Guidance
          </p>
          <p className="font-serif text-xl leading-snug text-[#171713] sm:text-2xl sm:leading-tight md:text-4xl">
            {page.answer}
          </p>
        </div>
      </section>

      {/* Key Takeaways Section for SEO & Hospitality Decision Makers */}
      {page.keyTakeaways && page.keyTakeaways.length > 0 && (
        <section className="border-b border-black/10 bg-[#FAF7F2] px-4 py-8 sm:px-5 sm:py-12 md:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] md:p-10">
              <div className="mb-4 flex items-center gap-3 sm:mb-6">
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#8C7654] sm:tracking-[0.3em]">
                  Key Strategic Insights
                </span>
                <span className="h-px flex-1 bg-black/10" />
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                {page.keyTakeaways.map((takeaway, i) => (
                  <div key={i} className="flex items-start gap-2.5 sm:gap-3">
                    <Check size={16} className="mt-0.5 shrink-0 text-[#8C7654] sm:h-[18px] sm:w-[18px]" />
                    <p className="text-xs leading-relaxed text-black/75 sm:text-sm">{takeaway}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Deep Content Sections for In-Depth Hospitality Scenting */}
      {page.contentSections && page.contentSections.length > 0 && (
        <section className="mx-auto max-w-5xl border-b border-black/10 px-4 py-10 sm:px-5 sm:py-16 md:px-10 md:py-20">
          <div className="space-y-8 md:space-y-12">
            {page.contentSections.map((section, idx) => (
              <article key={idx} className="border-b border-black/10 pb-8 last:border-b-0 last:pb-0 md:pb-12">
                <h2 className="font-serif text-xl leading-snug text-[#171713] sm:text-2xl md:text-3xl">
                  {section.heading}
                </h2>
                <p className="mt-3 text-sm font-light leading-relaxed text-black/70 sm:mt-4 sm:text-base">
                  {section.body}
                </p>
              </article>
            ))}
          </div>

          {/* Direct Internal Link Box to HUME Spaces Overview */}
          <div className="mt-10 flex flex-col justify-between gap-5 rounded-2xl border border-[#8C7654]/30 bg-[#F4EFE6] p-5 shadow-sm sm:mt-14 sm:flex-row sm:items-center sm:gap-6 sm:p-8">
            <div className="max-w-xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8C7654] sm:tracking-[0.25em]">HUME Spaces Architecture</p>
              <h3 className="mt-1 font-serif text-xl text-[#171713] sm:text-2xl">Explore the Complete HUME Spaces Collection</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-black/65">
                Discover cold-air micro-nebulizers, whole-building central HVAC scenting, and over 50 IFRA-certified spatial fragrance oils engineered for Indian hospitality.
              </p>
            </div>
            <Link
              href="/spaces"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-none bg-[#171713] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#8C7654] sm:w-auto"
            >
              Back to HUME Spaces <ArrowUpRight size={14} />
            </Link>
          </div>
        </section>
      )}

      {/* Products Grid for this Category */}
      {matchingProducts.length > 0 && (
        <section className="border-y border-black/10 bg-[#FAF7F2] py-12 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-5 md:px-10">
            <div className="mb-6 flex items-center justify-between sm:mb-12">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-black/50 sm:tracking-[0.35em]">
                  Featured Products
                </p>
                <h2 className="mt-2 font-serif text-2xl font-light text-[#171713] sm:text-3xl md:text-5xl">
                  Available for Direct Order
                </h2>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
              {matchingProducts.map((product) => (
                <SpacesProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recommendations & Placement Cards */}
      <section className="border-b border-black/10 bg-[#E5DFD4]">
        <div className="mx-auto grid max-w-7xl md:grid-cols-3">
          {page.recommendations.map((item, i) => (
            <article
              key={item.title}
              className="flex min-h-[150px] flex-col justify-between border-b border-black/10 p-5 last:border-b-0 sm:min-h-[220px] sm:p-8 md:min-h-[280px] md:border-b-0 md:border-r md:p-10 md:last:border-r-0"
            >
              <span className="text-[10px] font-mono text-black/40">0{i + 1}</span>
              <div className="mt-4 md:mt-0">
                <h2 className="font-serif text-xl text-[#171713] sm:text-2xl">{item.title}</h2>
                <p className="mt-2 text-xs leading-6 text-black/65 sm:mt-3">{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Spatial Scents List if Fragrance Oils */}
      {slug === "fragrance-oils" && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-5 sm:py-20 md:px-10">
          <div className="mb-6 sm:mb-10">
            <p className="text-[10px] uppercase tracking-[0.28em] text-black/50 sm:tracking-[0.35em]">
              Scent Catalog
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-4xl">50+ Spatial Fragrance Oils Library</h2>
            <p className="mt-2 text-xs text-black/60">Choose from nearly 50 signature scent formulations designed for continuous cold-air and HVAC diffusion.</p>
          </div>
        </section>
      )}

      {/* Execution Standards */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-5 sm:py-20 md:px-10">
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-black/45 sm:tracking-[0.35em]">
              The HUME Standard
            </p>
            <h2 className="mt-3 font-serif text-2xl font-light text-[#171713] sm:mt-4 sm:text-4xl">
              Measured, subtle and continuous.
            </h2>
          </div>
          <div className="space-y-3 sm:space-y-4">
            {[
              "Review the space, volume, airflow, and occupancy",
              "Select vessel format: Reeds vs. Room Spray vs. Cold-Air Machine",
              "Calibrate intensity and placement for optimum sillage",
              "Maintain with approved spatial refills and scheduled care",
            ].map((x) => (
              <p key={x} className="flex items-start gap-3 border-t border-black/15 pt-3.5 text-xs font-medium leading-5 text-black/80 sm:items-center sm:pt-4">
                <Check size={16} className="mt-0.5 shrink-0 text-emerald-800 sm:mt-0" /> {x}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-5 sm:py-20 md:py-28">
        <p className="mb-6 text-center text-[10px] uppercase tracking-[0.28em] text-black/45 sm:mb-10 sm:tracking-[0.35em]">
          Frequently Asked Questions
        </p>
        {page.faqs.map((x) => (
          <details key={x.question} className="group border-t border-black/15 py-4 sm:py-6">
            <summary className="cursor-pointer list-none font-serif text-lg leading-snug text-[#171713] sm:text-2xl">
              {x.question}
            </summary>
            <p className="mt-3 max-w-2xl text-xs leading-6 text-black/65 sm:mt-4">{x.answer}</p>
          </details>
        ))}
      </section>

      {/* Related Topic Cluster Guides */}
      {(page.kind === "seo" || slug === "hotels" || slug === "resorts" || slug === "gyms" || slug === "corporate-offices" || slug === "scent-machines") && (
        <section className="border-t border-white/10 bg-[#19231E] px-4 py-12 text-white sm:px-5 sm:py-16 md:px-10 md:py-24">
          <div className="mx-auto max-w-7xl">
            {AEO_PAGES.some((p) => p.slug === slug) ? (
              <>
                <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[#B9C6BB] sm:tracking-[0.35em]">AEO Knowledge Base</p>
                    <h2 className="mt-2 font-serif text-2xl font-light text-white sm:text-3xl md:text-5xl">
                      Scent Architecture &amp; Engineering Answers
                    </h2>
                    <p className="mt-2 text-xs text-white/60">
                      Authoritative, data-backed answers to essential commercial scenting, HVAC micro-nebulization, and olfactory branding questions.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/spaces/scent-machines"
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c8b18a] hover:underline shrink-0"
                    >
                      Scent Machines &rarr;
                    </Link>
                    <Link
                      href="/spaces"
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70 hover:underline shrink-0"
                    >
                      HUME Spaces Hub &rarr;
                    </Link>
                  </div>
                </div>

                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/45 sm:hidden">Swipe to explore &rarr;</p>
                <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                  {AEO_PAGES.filter((p) => p.slug !== slug).map((guide) => (
                    <Link
                      key={guide.slug}
                      href={`/spaces/${guide.slug}`}
                      className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-all hover:border-[#c8b18a] hover:bg-white/10 sm:w-auto sm:max-w-none sm:p-6"
                    >
                      <div>
                        <span className="text-[9px] uppercase tracking-[0.2em] text-[#c8b18a] font-semibold">{guide.eyebrow}</span>
                        <h3 className="mt-2 font-serif text-lg text-white group-hover:text-[#c8b18a] transition-colors leading-snug">
                          {guide.title}
                        </h3>
                        <p className="mt-2 text-xs text-white/60 line-clamp-2 leading-relaxed">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/80 group-hover:text-white">
                        Read Answer <ArrowUpRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            ) : slug.includes("gym") || slug.includes("fitness") ? (
              <>
                <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[#B9C6BB] sm:tracking-[0.35em]">Topic Cluster</p>
                    <h2 className="mt-2 font-serif text-2xl font-light text-white sm:text-3xl md:text-5xl">
                      Gym &amp; Fitness Scenting Guides
                    </h2>
                    <p className="mt-2 text-xs text-white/60">
                      Explore commercial diffuser specs, active sweat odor control, and member retention strategies for fitness clubs.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/spaces/gyms"
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c8b18a] hover:underline shrink-0"
                    >
                      HUME Gym Solutions &rarr;
                    </Link>
                    <Link
                      href="/spaces"
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70 hover:underline shrink-0"
                    >
                      HUME Spaces Hub &rarr;
                    </Link>
                  </div>
                </div>

                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/45 sm:hidden">Swipe to explore &rarr;</p>
                <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                  {GYM_SEO_PAGES.filter((p) => p.slug !== slug).map((guide) => (
                    <Link
                      key={guide.slug}
                      href={`/spaces/${guide.slug}`}
                      className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-all hover:border-[#c8b18a] hover:bg-white/10 sm:w-auto sm:max-w-none sm:p-6"
                    >
                      <div>
                        <span className="text-[9px] uppercase tracking-[0.2em] text-[#c8b18a] font-semibold">{guide.eyebrow}</span>
                        <h3 className="mt-2 font-serif text-lg text-white group-hover:text-[#c8b18a] transition-colors leading-snug">
                          {guide.title}
                        </h3>
                        <p className="mt-2 text-xs text-white/60 line-clamp-2 leading-relaxed">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/80 group-hover:text-white">
                        Read Guide <ArrowUpRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            ) : slug.includes("office") || slug === "corporate-offices" || slug.includes("workplace") ? (
              <>
                <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[#B9C6BB] sm:tracking-[0.35em]">Topic Cluster</p>
                    <h2 className="mt-2 font-serif text-2xl font-light text-white sm:text-3xl md:text-5xl">
                      Office &amp; Workplace Scenting Guides
                    </h2>
                    <p className="mt-2 text-xs text-white/60">
                      Explore corporate HVAC scenting, reception olfactory branding, productivity science, and employee comfort protocols.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/spaces/corporate-offices"
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c8b18a] hover:underline shrink-0"
                    >
                      HUME Office Solutions &rarr;
                    </Link>
                    <Link
                      href="/spaces"
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70 hover:underline shrink-0"
                    >
                      HUME Spaces Hub &rarr;
                    </Link>
                  </div>
                </div>

                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/45 sm:hidden">Swipe to explore &rarr;</p>
                <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                  {OFFICE_SEO_PAGES.filter((p) => p.slug !== slug).map((guide) => (
                    <Link
                      key={guide.slug}
                      href={`/spaces/${guide.slug}`}
                      className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-all hover:border-[#c8b18a] hover:bg-white/10 sm:w-auto sm:max-w-none sm:p-6"
                    >
                      <div>
                        <span className="text-[9px] uppercase tracking-[0.2em] text-[#c8b18a] font-semibold">{guide.eyebrow}</span>
                        <h3 className="mt-2 font-serif text-lg text-white group-hover:text-[#c8b18a] transition-colors leading-snug">
                          {guide.title}
                        </h3>
                        <p className="mt-2 text-xs text-white/60 line-clamp-2 leading-relaxed">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/80 group-hover:text-white">
                        Read Guide <ArrowUpRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[#B9C6BB] sm:tracking-[0.35em]">Topic Cluster</p>
                    <h2 className="mt-2 font-serif text-2xl font-light text-white sm:text-3xl md:text-5xl">
                      Hospitality &amp; Hotel Scenting Guides
                    </h2>
                    <p className="mt-2 text-xs text-white/60">
                      Explore specialized architectural guides for hotel lobbies, luxury resorts, and bespoke olfactory branding.
                    </p>
                  </div>
                  <Link
                    href="/spaces"
                    className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c8b18a] hover:underline shrink-0"
                  >
                    View HUME Spaces Overview &rarr;
                  </Link>
                </div>

                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-white/45 sm:hidden">Swipe to explore &rarr;</p>
                <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                  {HOTEL_SEO_PAGES.filter((p) => p.slug !== slug).map((guide) => (
                    <Link
                      key={guide.slug}
                      href={`/spaces/${guide.slug}`}
                      className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-all hover:border-[#c8b18a] hover:bg-white/10 sm:w-auto sm:max-w-none sm:p-6"
                    >
                      <div>
                        <span className="text-[9px] uppercase tracking-[0.2em] text-[#c8b18a] font-semibold">{guide.eyebrow}</span>
                        <h3 className="mt-2 font-serif text-lg text-white group-hover:text-[#c8b18a] transition-colors leading-snug">
                          {guide.title}
                        </h3>
                        <p className="mt-2 text-xs text-white/60 line-clamp-2 leading-relaxed">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/80 group-hover:text-white">
                        Read Guide <ArrowUpRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <SpacesCta compact />
    </SpacesShell>
  );
}
