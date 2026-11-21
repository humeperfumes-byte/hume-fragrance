import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { OCCASIONS_LIST } from "@/data/occasions";

const occasionCaptions: Record<string, string> = {
  "date-night": "A little closer",
  "college-school": "Everyday ease",
  "gym-sports": "A fresh start",
  "office-daily": "Quiet confidence",
  "night-out": "After hours",
  "first-impression": "Make it memorable",
};

export default function HomeOccasionSection() {
  return (
    <section
      id="occasions-section"
      aria-labelledby="home-occasions-title"
      className="pb-3 pt-12 md:pb-10 md:pt-24"
    >
      <div className="container-luxury">
        <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
          <div>
            <p className="mb-2 text-[9px] font-medium uppercase tracking-[0.22em] text-[#8b7551]">A scent for every moment</p>
            <h2 id="home-occasions-title" className="font-serif text-[28px] font-light italic leading-tight tracking-tight md:text-5xl">
              Shop by occasion
            </h2>
          </div>
          <Link
            href="/occasions"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b border-border text-[10px] uppercase tracking-[0.15em] text-muted-foreground transition-colors hover:text-foreground"
          >
            View all <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        <ul aria-label="Browse occasions" className="grid grid-cols-3 gap-x-3 gap-y-5 md:gap-5 lg:grid-cols-6">
          {OCCASIONS_LIST.map((occasion) => (
            <li key={occasion.slug} className="min-w-0">
              <Link
                href={`/occasions/${occasion.slug}`}
                className="group block rounded-2xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#a58c60]"
              >
                <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-secondary md:aspect-[4/5]">
                  <Image
                    src={`/images/occasions/home/editorial/${occasion.slug}.webp`}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 16vw, 30vw"
                    className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                  />
                </div>
                <div className="pt-2.5 md:pt-3">
                  <span className="flex items-start justify-between gap-1 font-serif text-[15px] font-light leading-tight text-foreground md:items-center md:text-[18px]">
                    {occasion.shortTitle === "GYM" ? "Gym" : occasion.shortTitle}
                    <ArrowUpRight aria-hidden="true" className="mt-0.5 size-3 shrink-0 text-[#a18b69] md:mt-0 md:size-3.5" />
                  </span>
                  <span className="mt-1 block text-[9px] leading-relaxed text-muted-foreground md:text-[10px]">{occasionCaptions[occasion.slug]}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
