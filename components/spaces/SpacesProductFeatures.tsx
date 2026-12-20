import {
  CalendarClock,
  Droplets,
  Fan,
  FlaskConical,
  Maximize2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Timer,
  Wind,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { SpacesFeatureIcon, SpacesProduct } from "@/lib/spaces";

const ICON_MAP: Record<SpacesFeatureIcon, LucideIcon> = {
  coverage: Maximize2,
  capacity: Droplets,
  refill: Timer,
  app: Smartphone,
  intensity: SlidersHorizontal,
  schedule: CalendarClock,
  waterless: Wind,
  mount: Wrench,
  hvac: Fan,
  design: Sparkles,
  oil: FlaskConical,
  maintenance: ShieldCheck,
};

export function SpacesKeyFeaturesShowcase({ product }: { product: SpacesProduct }) {
  if (!product.keyFeatures || product.keyFeatures.length === 0) return null;

  return (
    <section className="bg-[#141d18] px-4 py-12 text-[#f6f1e8] sm:px-5 sm:py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-4 pb-8 sm:pb-12 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#c8b18a]">
              Key Features
            </p>
            <h2 className="mt-2.5 font-serif text-3xl font-light leading-[1.02] sm:mt-4 sm:text-4xl md:text-5xl">
              Engineered for <em>effortless presence.</em>
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-6 text-white/60 sm:text-sm md:text-right">
            {product.subtitle}
          </p>
        </div>

        {/* Hairline 6-tile feature matrix */}
        <div className="grid grid-cols-2 gap-px border border-white/10 bg-white/10 lg:grid-cols-3">
          {product.keyFeatures.map((feature, index) => {
            const Icon = ICON_MAP[feature.icon] ?? Sparkles;
            return (
              <article
                key={feature.label}
                className="flex flex-col justify-between bg-[#141d18] p-4 transition-colors hover:bg-[#1b2720] sm:p-6 md:p-7"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center border border-[#c8b18a]/30 bg-[#c8b18a]/10 text-[#d6b273] sm:h-10 sm:w-10">
                    <Icon size={16} className="sm:h-[18px] sm:w-[18px]" strokeWidth={1.6} />
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.14em] text-white/30">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="mt-5 sm:mt-8">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#c8b18a]/90 sm:text-[10px]">
                    {feature.label}
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg font-light leading-tight text-white sm:text-2xl">
                    {feature.value}
                  </h3>
                  <p className="mt-1.5 text-[11px] leading-5 text-white/55 sm:mt-2 sm:text-xs sm:leading-6">
                    {feature.detail}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Highlights strip */}
        {product.highlights && product.highlights.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
            {product.highlights.map((item) => {
              const Icon = ICON_MAP[item.icon] ?? Sparkles;
              return (
                <div
                  key={item.label}
                  className="flex items-start gap-3 border border-white/10 bg-white/[0.03] px-4 py-3.5 sm:py-4"
                >
                  <Icon size={16} className="mt-0.5 shrink-0 text-[#d6b273]" strokeWidth={1.6} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90">
                      {item.label}
                    </p>
                    <p className="mt-1 text-[11px] leading-5 text-white/55">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function SpacesColdAirCraft() {
  const pillars = [
    {
      num: "01",
      title: "Pure Oil, Zero Dilution",
      text: "Cold-air nebulization atomises concentrated spatial oil directly without heat or water, keeping fragrance notes true from top to base.",
    },
    {
      num: "02",
      title: "Dry Mist, Zero Residue",
      text: "Ultra-fine dry diffusion suspends evenly in ambient airflow without dampness on furniture, floors, glass, or upholstery.",
    },
    {
      num: "03",
      title: "Consistent, Scheduled Care",
      text: "Set exact operating windows and output levels so spaces stay quietly fragrant during open hours without wasting oil overnight.",
    },
  ];

  return (
    <section className="border-b border-black/10 bg-[#f2ece1] px-4 py-10 sm:px-5 sm:py-16 md:px-10 md:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-6 md:grid-cols-[0.75fr_1.25fr] md:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#8c7654]">
              Why Cold-Air Technology
            </p>
            <h2 className="mt-2.5 font-serif text-2xl font-light leading-[1.05] text-[#171713] sm:mt-4 sm:text-4xl">
              Not a water diffuser.<br />
              <em>Architectural scenting.</em>
            </h2>
          </div>
          <p className="max-w-lg text-xs leading-6 text-black/60 sm:text-sm sm:leading-7 md:justify-self-end">
            Built for daily commercial reliability where conventional plug-ins and ultrasonic water units fall short on coverage and consistency.
          </p>
        </div>

        <div className="mt-7 grid gap-4 sm:mt-10 md:grid-cols-3 md:gap-8">
          {pillars.map((pillar) => (
            <div key={pillar.num} className="border-t border-black/15 pt-4 sm:pt-5">
              <span className="font-mono text-[10px] tracking-[0.14em] text-[#8c7654]">
                {pillar.num}
              </span>
              <h3 className="mt-2.5 font-serif text-xl text-[#171713] sm:mt-4 sm:text-2xl">
                {pillar.title}
              </h3>
              <p className="mt-2 text-xs leading-6 text-black/65 sm:text-sm sm:leading-7">
                {pillar.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
