import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { getOccasionAudience, getOccasionPicks, OCCASION_EDITS, type OccasionAudience } from "@/data/occasion-edits";
import { OCCASIONS_LIST, type OccasionCardConfig } from "@/data/occasions";
import { withCloudinaryTransforms } from "@/lib/cloudinary";
import { formatINR } from "@/lib/currency";
import { getAllPublicProducts } from "@/lib/db/products";
import { getProductPath } from "@/lib/product-route";

type QueryValue = string | string[] | undefined;
export type OccasionQuery = { selected?: QueryValue; id?: QueryValue; gender?: QueryValue };

export function findOccasion(value: QueryValue) {
  const slug = typeof value === "string" ? value.trim().toLowerCase() : undefined;
  return OCCASIONS_LIST.find((occasion) => occasion.slug === slug || occasion.id === slug);
}

const audiences: { value: OccasionAudience; label: string }[] = [
  { value: "all", label: "All" },
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
];

function occasionHref(path: string, audience: OccasionAudience) {
  return audience === "all" ? path : `${path}?gender=${audience}`;
}

export default async function OccasionView({ occasion, path, gender }: {
  occasion: OccasionCardConfig;
  path: string;
  gender?: QueryValue;
}) {
  const audience = getOccasionAudience(gender);
  const edit = OCCASION_EDITS[occasion.slug];
  const picks = getOccasionPicks(await getAllPublicProducts(), occasion.slug, audience);

  return (
    <>
      <Header />
      <main className="bg-[#f8f5ef] pb-14 pt-20 text-[#271f18] md:pb-20 md:pt-28">
        <div className="container-luxury">
          <div className="overflow-hidden rounded-2xl bg-[#30251d] text-[#fff8ee] md:grid md:grid-cols-[1.2fr_1fr] md:rounded-3xl">
            <div className="px-5 py-5 sm:px-8 md:px-10 md:py-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e6c7a8]">The occasion edit</p>
              <h1 className="mt-2 font-serif text-4xl font-light leading-tight md:text-6xl">
                {path === "/occasions" ? "Shop by occasion" : occasion.occasionTitle}
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#f4e8db] md:text-base">
                {path === "/occasions" ? "Find a fragrance for workdays, evenings out and everything in between." : edit.description}
              </p>
            </div>
            {occasion.bgImage && (
              <div className="relative hidden min-h-48 md:block">
                <Image
                  src={withCloudinaryTransforms(occasion.bgImage, { width: 850 })}
                  alt=""
                  fill
                  unoptimized
                  sizes="50vw"
                  className="object-cover object-center"
                />
              </div>
            )}
          </div>

          <nav aria-label="Shop by occasion" className="mt-4 md:mt-6">
            <ul className="grid grid-cols-3 gap-2 md:grid-cols-6">
              {OCCASIONS_LIST.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={occasionHref(`/occasions/${item.slug}`, audience)}
                    aria-current={item.slug === occasion.slug ? "true" : undefined}
                    className="flex min-h-11 items-center justify-center rounded-xl border border-[#d9cfc1] bg-white px-2 py-2 text-center text-xs font-medium leading-tight hover:border-[#725744] aria-current:border-[#30251d] aria-current:bg-[#30251d] aria-current:text-[#fff8ee] sm:text-sm"
                  >
                    {item.shortTitle === "GYM" ? "Gym" : item.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="occasion-picks" className="mt-6 md:mt-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-6">
              <div>
                <h2 id="occasion-picks" className="font-serif text-2xl md:text-4xl">
                  {occasion.shortTitle === "GYM" ? "Gym" : occasion.shortTitle} picks
                </h2>
                {path === "/occasions" && <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#65584c]">{edit.description}</p>}
              </div>
              <nav aria-label="Filter perfumes" className="flex gap-1 rounded-full border border-[#d9cfc1] bg-white p-1">
                {audiences.map(({ value, label }) => (
                  <Link
                    key={value}
                    href={occasionHref(path, value)}
                    aria-current={audience === value ? "true" : undefined}
                    className="inline-flex min-h-11 min-w-12 items-center justify-center rounded-full px-3 text-sm font-medium hover:bg-[#f3ebe1] aria-current:bg-[#30251d] aria-current:text-white"
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            </div>

            {picks.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
                {picks.map(({ product, reason }) => {
                  const image = product.images[0];
                  const notes = [...product.notes.top, ...product.notes.heart, ...product.notes.base].slice(0, 3);
                  return (
                    <li key={product.id} className="min-w-0">
                      <Link
                        href={getProductPath(product)}
                        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#ded5c9] bg-white hover:border-[#8a6e57] focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <div className="relative aspect-square overflow-hidden bg-[#eee7de]">
                          {image && (
                            <Image
                              src={withCloudinaryTransforms(image, { width: 520 })}
                              alt=""
                              fill
                              unoptimized
                              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                              className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
                            />
                          )}
                        </div>
                        <div className="flex flex-1 flex-col px-3 py-3 sm:p-4">
                          <p className="text-xs font-medium text-[#6e5746]">{product.gender} · {product.category}</p>
                          <h3 className="mt-1 break-words font-serif text-lg leading-tight sm:text-2xl">{product.name}</h3>
                          <p className="mb-3 mt-2 text-xs leading-relaxed text-[#65584c] sm:text-sm">
                            {reason || notes.join(" · ")}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 border-t border-[#eee7de] pt-2 text-sm font-semibold">
                            <span>{formatINR(product.price)}</span>
                            <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="rounded-2xl border border-[#ded5c9] bg-white p-5">
                <p className="text-sm text-[#65584c]">There are no available picks for this selection right now.</p>
                {audience !== "all" && (
                  <Link href={path} className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
                    Show all picks <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
