import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Sparkles, Wind } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { SpacesCta, SpacesShell } from "@/components/spaces/SpacesShell";
import SpacesProductCard from "@/components/spaces/SpacesProductCard";
import { SPACES_PRODUCTS } from "@/lib/spaces";
import { SPACE_FRAGRANCE_OILS } from "@/lib/spaces-oils";
import { HOTEL_SEO_PAGES } from "@/lib/hotel-seo-pages";
import { GYM_SEO_PAGES } from "@/lib/gym-seo-pages";
import { OFFICE_SEO_PAGES } from "@/lib/office-seo-pages";
import { AEO_PAGES } from "@/lib/aeo-pages";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "HUME Spaces | Luxury Reed Diffusers, Room Fresheners & Scent Machines",
  description: "Shop luxury reed diffusers, ambient room freshener sprays, waterless cold-air scent machines and spatial oils for homes, hotels, offices & retail in India.",
  alternates: { canonical: `${SITE_URL}/spaces` },
};

export default function SpacesPage() {

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "HUME Spaces",
      provider: { "@type": "Organization", name: "HUME Fragrance", url: SITE_URL },
      areaServed: "India",
      serviceType: [
        "Luxury reed diffusers",
        "Ambient room fresheners",
        "Waterless scent machines",
        "Commercial scenting",
        "Signature scent design",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "HUME Spaces", item: `${SITE_URL}/spaces` },
      ],
    },
  ];

  return (
    <SpacesShell>
      <JsonLd data={schema} />

      {/* Hero Section: Bespoke Architectural Scenting Hero */}
      <section className="relative flex min-h-[78svh] w-full flex-col justify-end overflow-hidden bg-[#171713] text-white sm:min-h-[85svh]">
        <Image
          src="/images/spaces/hume-spaces-hero-v2.jpg"
          alt="HUME Spaces luxury commercial scent diffuser in a sunlit travertine atrium"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />

        {/* Editorial Gradient Vignette for Readability */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/35" />

        {/* Hero Typography & CTAs */}
        <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-col items-center px-5 pb-12 pt-36 text-center sm:pb-16 md:px-10 md:pb-20">
          <p className="text-[10px] font-semibold uppercase tracking-[0.38em] text-[#e0cda8]">
            HUME Spaces
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-light leading-[1.04] tracking-tight text-white sm:mt-4 sm:text-6xl md:text-7xl">
            Scent architecture for every space.
          </h1>
          <div className="mt-7 flex w-full max-w-sm flex-col gap-3 sm:mt-9 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4">
            <a
              href="#shop-collection"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#171713] shadow-xl transition-all hover:bg-[#f0e6d2] sm:w-auto"
            >
              Explore Machines <ArrowDown size={14} />
            </a>
            <Link
              href="/spaces/selector"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-white/50 bg-stone-950/60 px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white backdrop-blur-md transition-all hover:border-white hover:bg-white/15 sm:w-auto"
            >
              Plan My Space <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured E-Commerce Shop Section */}
      <section id="shop-collection" className="bg-[#FAF7F2] py-14 md:py-24 border-y border-black/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-5 md:px-10">
          <div className="mb-8 flex flex-col md:mb-12 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-black/50">HUME Spaces Shop</p>
              <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl md:mt-3 md:text-6xl text-[#171713]">
                Scent Machines for Every Space
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {SPACES_PRODUCTS.filter((product) => product.category !== "reed-diffuser").map((product) => (
              <SpacesProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Third Section: WHERE IT CAN BE USED / SPATIAL ENVIRONMENTS */}
      <section className="bg-white px-4 py-14 sm:px-5 md:px-10 md:py-24 border-t border-black/10">
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-8 md:mb-12">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#8C7654]">
                SPATIAL APPLICATIONS
              </span>
              <span className="h-px w-10 bg-[#8C7654]/40" />
            </div>

            <h2 className="mt-2 font-serif text-3xl font-light leading-tight sm:text-4xl md:mt-3 md:text-5xl text-[#171713]">
              Where It Can Be Used
            </h2>

            <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-black/60 sm:mt-3 sm:text-sm">
              Tailored scenting plans for hospitality, wellness, commercial, and luxury residential environments. Tap any environment to explore its custom setup.
            </p>
          </div>

          {/* Applications Grid: 2 columns mobile, 4 columns desktop */}
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {[
              {
                title: "Hotels & Hospitality",
                tag: "Lobbies & Corridors",
                href: "/spaces/hotels",
                image: "/images/spaces/hotels-app.jpg",
              },
              {
                title: "Resorts & Retreats",
                tag: "Villas & Pavilions",
                href: "/spaces/resorts",
                image: "/images/spaces/resorts-app.jpg",
              },
              {
                title: "Gyms & Wellness",
                tag: "Studios & Lockers",
                href: "/spaces/gyms",
                image: "/images/spaces/gyms-app.png",
              },
              {
                title: "Bedrooms & Suites",
                tag: "Residential Rooms",
                href: "/spaces/rooms",
                image: "/images/spaces/rooms-app.png",
              },
              {
                title: "Bathrooms & Powder Rooms",
                tag: "Flameless Reeds",
                href: "/spaces/bathrooms",
                image: "/images/spaces/bathrooms-app.png",
              },
              {
                title: "Receptions & Lounges",
                tag: "Corporate Touches",
                href: "/spaces/receptions",
                image: "/images/spaces/receptions-app.jpg",
              },
              {
                title: "HVAC System Integration",
                tag: "Whole Building",
                href: "/spaces/hvac-integration",
                image: "/images/spaces/hvac-diffuser-v2.png",
              },
              {
                title: "Retail & Showrooms",
                tag: "Customer Journeys",
                href: "/spaces/retail-stores",
                image: "/images/spaces/retail-stores-app.jpg",
              },
            ].map((app) => (
              <Link
                key={app.title}
                href={app.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-black/8 bg-[#FAF8F5] transition-all hover:border-black/25 hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)]"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#EFECE6]">
                  <Image
                    src={app.image}
                    alt={app.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute left-2 top-2 backdrop-blur-md bg-black/60 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-white rounded-md sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[9px] sm:tracking-[0.14em]">
                    {app.tag}
                  </div>
                </div>

                <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-5">
                  <h3 className="font-serif text-sm sm:text-xl font-light text-[#171713] leading-snug">
                    {app.title}
                  </h3>
                  <span className="shrink-0 text-[#171713] transition-transform group-hover:translate-x-1">
                    <ArrowUpRight size={15} className="sm:h-[18px] sm:w-[18px]" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Fourth Section: 100+ FRAGRANCES CONTINUOUS MARQUEE TICKER */}
      <section className="relative overflow-hidden bg-[#171713] py-12 md:py-24 text-white border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-5 md:px-10 mb-7 md:mb-12 text-center">
          <h2 className="font-serif text-3xl font-light md:text-5xl text-white">
            100+ Fragrances
          </h2>
        </div>

        {/* Marquee Row 1 (Moving Left) */}
        <div className="relative flex overflow-hidden py-3">
          <div className="animate-marquee-custom flex shrink-0 items-center gap-4">
            {[
              { name: "Ivory Lobby", notes: "Bergamot · White Tea · Cedar" },
              { name: "Santal Residence", notes: "Sandalwood · Iris · Amber" },
              { name: "Verdant Courtyard", notes: "Neroli · Fig Leaf · Vetiver" },
              { name: "Midnight Suite", notes: "Saffron · Rosewood · Oud" },
              { name: "Coastal Gallery", notes: "Mineral Air · Sage · Driftwood" },
              { name: "Quiet Library", notes: "Black Tea · Leather · Suede" },
              { name: "Amber Horizon", notes: "Golden Amber · Bourbon Vanilla" },
              { name: "Tubéreuse Royale", notes: "White Tuberose · Night Jasmine" },
              { name: "Vétiver Architectural", notes: "Smoky Vetiver · Dry Cedarwood" },
              { name: "Cardamom Foyer", notes: "Green Cardamom · Italian Bergamot" },
              { name: "Tabac & Cuir", notes: "Blonde Tobacco · Aged Leather" },
              { name: "Neroli Botanical", notes: "Bitter Orange Blossom · Petals" },
            ].map((scent, i) => (
              <div
                key={`r1-a-${i}`}
                className="flex items-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 backdrop-blur-md transition-all hover:border-amber-300 hover:bg-white/15 shrink-0 sm:gap-3 sm:px-6 sm:py-3.5"
              >
                <Sparkles size={13} className="text-amber-300 shrink-0" />
                <span className="font-serif text-base font-light text-white sm:text-lg">{scent.name}</span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-white/60 font-mono">
                  {scent.notes}
                </span>
              </div>
            ))}
          </div>

          {/* Duplicate set for smooth infinite loop */}
          <div className="animate-marquee-custom flex shrink-0 items-center gap-4" aria-hidden="true">
            {[
              { name: "Ivory Lobby", notes: "Bergamot · White Tea · Cedar" },
              { name: "Santal Residence", notes: "Sandalwood · Iris · Amber" },
              { name: "Verdant Courtyard", notes: "Neroli · Fig Leaf · Vetiver" },
              { name: "Midnight Suite", notes: "Saffron · Rosewood · Oud" },
              { name: "Coastal Gallery", notes: "Mineral Air · Sage · Driftwood" },
              { name: "Quiet Library", notes: "Black Tea · Leather · Suede" },
              { name: "Amber Horizon", notes: "Golden Amber · Bourbon Vanilla" },
              { name: "Tubéreuse Royale", notes: "White Tuberose · Night Jasmine" },
              { name: "Vétiver Architectural", notes: "Smoky Vetiver · Dry Cedarwood" },
              { name: "Cardamom Foyer", notes: "Green Cardamom · Italian Bergamot" },
              { name: "Tabac & Cuir", notes: "Blonde Tobacco · Aged Leather" },
              { name: "Neroli Botanical", notes: "Bitter Orange Blossom · Petals" },
            ].map((scent, i) => (
              <div
                key={`r1-b-${i}`}
                className="flex items-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 backdrop-blur-md transition-all hover:border-amber-300 hover:bg-white/15 shrink-0 sm:gap-3 sm:px-6 sm:py-3.5"
              >
                <Sparkles size={13} className="text-amber-300 shrink-0" />
                <span className="font-serif text-base font-light text-white sm:text-lg">{scent.name}</span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-white/60 font-mono">
                  {scent.notes}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Marquee Row 2 (Moving Right) */}
        <div className="relative flex overflow-hidden py-3 mt-3">
          <div className="animate-marquee-reverse flex shrink-0 items-center gap-4">
            {[
              { name: "Cacao & Saffron", notes: "Warm Spice · Dark Chocolate" },
              { name: "Oud Wood Villa", notes: "Rare Agarwood · Damask Rose" },
              { name: "Bergamot Horizon", notes: "Calabrian Bergamot · Lemon Leaf" },
              { name: "White Cedar Lounge", notes: "Pale Cedarwood · Cashmere Musk" },
              { name: "Figue Sauvage", notes: "Wild Fig · Green Leaves · Bark" },
              { name: "Iris & Powder", notes: "Florentine Orris · Violet Root" },
              { name: "Smoked Tonka", notes: "Roasted Tonka Bean · Oak Ash" },
              { name: "Patchouli Mineral", notes: "Earthy Terracotta · Wet Stone" },
              { name: "Palissandre Royal", notes: "Exotic Hardwoods · Warm Resin" },
              { name: "Linen & Cotton", notes: "Fresh Air Mist · Clean Accord" },
              { name: "Black Tea Estate", notes: "Darjeeling Leaves · Smoked Cardamom" },
              { name: "Soleil D'Or", notes: "Golden Citrus · Solar Musk" },
            ].map((scent, i) => (
              <div
                key={`r2-a-${i}`}
                className="flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 backdrop-blur-md transition-all hover:border-amber-300 hover:bg-white/15 shrink-0 sm:gap-3 sm:px-6 sm:py-3.5"
              >
                <Wind size={13} className="text-amber-300 shrink-0" />
                <span className="font-serif text-base font-light text-white sm:text-lg">{scent.name}</span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-white/60 font-mono">
                  {scent.notes}
                </span>
              </div>
            ))}
          </div>

          {/* Duplicate set for smooth infinite loop */}
          <div className="animate-marquee-reverse flex shrink-0 items-center gap-4" aria-hidden="true">
            {[
              { name: "Cacao & Saffron", notes: "Warm Spice · Dark Chocolate" },
              { name: "Oud Wood Villa", notes: "Rare Agarwood · Damask Rose" },
              { name: "Bergamot Horizon", notes: "Calabrian Bergamot · Lemon Leaf" },
              { name: "White Cedar Lounge", notes: "Pale Cedarwood · Cashmere Musk" },
              { name: "Figue Sauvage", notes: "Wild Fig · Green Leaves · Bark" },
              { name: "Iris & Powder", notes: "Florentine Orris · Violet Root" },
              { name: "Smoked Tonka", notes: "Roasted Tonka Bean · Oak Ash" },
              { name: "Patchouli Mineral", notes: "Earthy Terracotta · Wet Stone" },
              { name: "Palissandre Royal", notes: "Exotic Hardwoods · Warm Resin" },
              { name: "Linen & Cotton", notes: "Fresh Air Mist · Clean Accord" },
              { name: "Black Tea Estate", notes: "Darjeeling Leaves · Smoked Cardamom" },
              { name: "Soleil D'Or", notes: "Golden Citrus · Solar Musk" },
            ].map((scent, i) => (
              <div
                key={`r2-b-${i}`}
                className="flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 backdrop-blur-md transition-all hover:border-amber-300 hover:bg-white/15 shrink-0 sm:gap-3 sm:px-6 sm:py-3.5"
              >
                <Wind size={13} className="text-amber-300 shrink-0" />
                <span className="font-serif text-base font-light text-white sm:text-lg">{scent.name}</span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-white/60 font-mono">
                  {scent.notes}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Gradient edge fades */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 bg-gradient-to-r from-[#171713] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 bg-gradient-to-l from-[#171713] to-transparent z-10" />
      </section>

      {/* Fragrance Oils Showcase */}
      <section className="bg-[#19231E] px-4 py-14 text-[#F4F0E6] sm:px-5 md:px-10 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-3 md:mb-12 md:flex-row md:items-end md:justify-between md:gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-[#B9C6BB]">Fragrance Oils</p>
              <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl md:mt-3 md:text-6xl text-white">
                Signature Spatial Oils
              </h2>
            </div>
            <Link
              href="/spaces/selector"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c8b18a] hover:text-white transition-colors shrink-0"
            >
              Request Scent Pairing <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {SPACE_FRAGRANCE_OILS.map((oil) => (
              <article
                key={oil.slug}
                className="group flex min-w-0 items-center gap-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-3 transition-all hover:border-[#c8b18a]/50 hover:bg-white/[0.07] sm:gap-5 sm:p-3.5"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#121915] sm:h-24 sm:w-24">
                  <Image
                    src={oil.image}
                    alt={`${oil.name} fragrance oil`}
                    fill
                    sizes="96px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <h3 className="font-serif text-lg sm:text-xl font-light text-white group-hover:text-[#c8b18a] transition-colors leading-snug">
                      {oil.name}
                    </h3>
                    <span className="shrink-0 rounded-full border border-white/15 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#B9C6BB]">
                      {oil.family}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/70 line-clamp-2">
                    {oil.subtitle}
                  </p>
                  <p className="mt-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-[#c8b18a] sm:truncate">
                    {oil.notes}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Hotel & Hospitality Scenting Guides (SEO Topic Cluster) */}
      <section className="bg-[#FAF7F2] px-4 py-14 sm:px-5 md:px-10 md:py-24 border-t border-black/10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center md:mb-12">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8C7654] font-semibold">Specialized Industry Guides</p>
            <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl md:mt-3 md:text-6xl text-[#171713]">
              Hotel &amp; Resort Scent Architecture
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-xs sm:text-sm text-black/60 font-light leading-relaxed md:mt-4">
              Explore in-depth technical guides on hotel lobby scenting, commercial cold-air micro-nebulizers, sensory branding, and custom olfactory identity design.
            </p>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C7654] sm:hidden">
              Swipe to explore &rarr;
            </p>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {HOTEL_SEO_PAGES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/spaces/${guide.slug}`}
                className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-black/10 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all hover:border-[#8C7654] hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] sm:w-auto sm:max-w-none md:p-8"
              >
                <div>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-[#8C7654] font-semibold">{guide.eyebrow}</span>
                  <h3 className="mt-2 font-serif text-lg sm:text-xl text-[#171713] group-hover:text-[#8C7654] transition-colors leading-snug">
                    {guide.title}
                  </h3>
                  <p className="mt-2.5 text-xs text-black/65 line-clamp-3 leading-relaxed sm:mt-3">
                    {guide.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#171713] group-hover:text-[#8C7654] sm:mt-6">
                  Read Guide <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Gym & Fitness Scenting Guides (SEO Topic Cluster) */}
      <section className="bg-white px-4 py-14 sm:px-5 md:px-10 md:py-24 border-t border-black/10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center md:mb-12">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8C7654] font-semibold">Fitness &amp; Wellness Protocols</p>
            <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl md:mt-3 md:text-6xl text-[#171713]">
              Gym &amp; Fitness Scent Architecture
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-xs sm:text-sm text-black/60 font-light leading-relaxed md:mt-4">
              Engineering high-output cold-air micro-nebulization, active odor neutralization, and invigorating sensory zones for commercial gyms, pilates studios, and boutique athletic clubs.
            </p>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C7654] sm:hidden">
              Swipe to explore &rarr;
            </p>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {GYM_SEO_PAGES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/spaces/${guide.slug}`}
                className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-black/10 bg-[#FAF8F5] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.02)] transition-all hover:border-[#8C7654] hover:bg-white hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] sm:w-auto sm:max-w-none sm:p-6"
              >
                <div>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-[#8C7654] font-semibold">{guide.eyebrow}</span>
                  <h3 className="mt-2 font-serif text-lg text-[#171713] group-hover:text-[#8C7654] transition-colors leading-snug">
                    {guide.title}
                  </h3>
                  <p className="mt-2.5 text-xs text-black/65 line-clamp-3 leading-relaxed sm:mt-3">
                    {guide.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#171713] group-hover:text-[#8C7654]">
                  Read Guide <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Corporate & Office Scenting Guides (SEO Topic Cluster) */}
      <section className="bg-[#FAF7F2] px-4 py-14 sm:px-5 md:px-10 md:py-24 border-t border-black/10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center md:mb-12">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8C7654] font-semibold">Corporate Workplace Protocols</p>
            <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl md:mt-3 md:text-6xl text-[#171713]">
              Office &amp; Workplace Scent Architecture
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-xs sm:text-sm text-black/60 font-light leading-relaxed md:mt-4">
              Explore specialized corporate scenting guides covering central HVAC integration, reception first impressions, cognitive focus research, and hypoallergenic air quality standards.
            </p>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C7654] sm:hidden">
              Swipe to explore &rarr;
            </p>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {OFFICE_SEO_PAGES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/spaces/${guide.slug}`}
                className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-black/10 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all hover:border-[#8C7654] hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] sm:w-auto sm:max-w-none md:p-8"
              >
                <div>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-[#8C7654] font-semibold">{guide.eyebrow}</span>
                  <h3 className="mt-2 font-serif text-lg sm:text-xl text-[#171713] group-hover:text-[#8C7654] transition-colors leading-snug">
                    {guide.title}
                  </h3>
                  <p className="mt-2.5 text-xs text-black/65 line-clamp-3 leading-relaxed sm:mt-3">
                    {guide.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#171713] group-hover:text-[#8C7654] sm:mt-6">
                  Read Guide <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Scent Architecture & Engineering Answers (AEO Knowledge Base) */}
      <section className="bg-white px-4 py-14 sm:px-5 md:px-10 md:py-24 border-t border-black/10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 text-center md:mb-12">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8C7654] font-semibold">Engineering &amp; Science Answers</p>
            <h2 className="mt-2 font-serif text-3xl font-light sm:text-4xl md:mt-3 md:text-6xl text-[#171713]">
              Scent Architecture Knowledge Base
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-xs sm:text-sm text-black/60 font-light leading-relaxed md:mt-4">
              Clear, data-backed answers to the most critical technical questions regarding cold-air micro-nebulization, HVAC integration, hotel scenting secrets, pricing, and olfactory ROI.
            </p>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C7654] sm:hidden">
              Swipe to explore &rarr;
            </p>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {AEO_PAGES.map((guide) => (
              <Link
                key={guide.slug}
                href={`/spaces/${guide.slug}`}
                className="group flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-black/10 bg-[#FAF8F5] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.02)] transition-all hover:border-[#8C7654] hover:bg-white hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)] sm:w-auto sm:max-w-none md:p-8"
              >
                <div>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-[#8C7654] font-semibold">{guide.eyebrow}</span>
                  <h3 className="mt-2 font-serif text-lg text-[#171713] group-hover:text-[#8C7654] transition-colors leading-snug">
                    {guide.title}
                  </h3>
                  <p className="mt-2.5 text-xs text-black/65 line-clamp-3 leading-relaxed sm:mt-3">
                    {guide.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#171713] group-hover:text-[#8C7654] sm:mt-6">
                  Read Answer <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <SpacesCta />
    </SpacesShell>
  );
}
