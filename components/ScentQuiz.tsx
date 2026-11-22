"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import styles from "./ScentQuiz.module.css";
import type { CSSProperties } from "react";
import type { PerfumeData } from "@/data/perfumes";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/currency";
import { getProductPath } from "@/lib/product-route";
import { DISCOVERY_SET_PATH } from "@/lib/discovery-set";
import {
  emitQuizEvent,
  QUIZ_VERSION,
  quizSteps,
  type QuizEvent,
} from "@/lib/quiz-analytics";
import {
  emptyFinderAnswers,
  finderNatures,
  finderOccasions,
  recommendPerfumes,
  type FinderAnswers,
  type FinderGender,
  type FinderNature,
  type FinderOccasion,
} from "@/lib/perfume-finder";

type PhotoOption = {
  id: string;
  label: string;
  caption?: string;
  image: string;
};
function PhotoChoice({
  option,
  selected,
  onChoose,
  portrait = false,
  priority = false,
  disabled = false,
}: {
  option: PhotoOption;
  selected: boolean;
  onChoose: () => void;
  portrait?: boolean;
  priority?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={option.label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onChoose}
      className={`${styles.choice} group relative min-w-0 text-left transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9d8050] disabled:opacity-40 ${selected ? "" : "hover:opacity-90"}`}
    >
      <span
        className={`${styles.photo} relative block overflow-hidden rounded-[12px] bg-[#ebe6dd] ring-offset-4 ring-offset-[#fbfaf7] transition-shadow ${portrait ? "aspect-[3/4] md:aspect-[4/5]" : "aspect-[5/4]"} ${selected ? "ring-2 ring-[#a48650]" : "ring-1 ring-black/[0.05]"}`}
      >
        <Image
          src={option.image}
          unoptimized
          loading={priority ? undefined : "eager"}
          alt={option.label}
          fill
          sizes={
            portrait
              ? "(max-width:768px) 46vw, 360px"
              : "(max-width:640px) 46vw, 300px"
          }
          priority={priority}
          className={`object-cover transition-transform duration-700 motion-reduce:transition-none ${selected ? "scale-[1.035]" : "group-hover:scale-[1.035]"}`}
        />
        {portrait && (
          <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        )}
        <span
          aria-hidden="true"
          className={`absolute right-2.5 top-2.5 flex size-6 items-center justify-center rounded-full border shadow-sm transition-colors ${selected ? "border-[#ad8f58] bg-[#ad8f58] text-white" : "border-white/70 bg-white/70 text-transparent"}`}
        >
          <Check size={13} />
        </span>
        {portrait && (
          <span className="absolute inset-x-4 bottom-4 flex items-center justify-between font-serif text-2xl text-white md:text-3xl">
            {option.label}
            <ArrowRight size={19} />
          </span>
        )}
      </span>
      {!portrait && (
        <span className={`${styles.label} block pb-1 pt-2.5`}>
          <span className="block font-serif text-[19px] leading-tight text-[#211e19] md:text-[22px]">
            {option.label}
          </span>
          {option.caption && (
            <span className="mt-1 block text-[10px] leading-relaxed text-[#8b8171] md:text-[11px]">
              {option.caption}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
const headings = [
  "Who are you choosing for?",
  "What’s your scent nature?",
  "Where will you wear it?",
];
const hints = [
  "Start with a feeling. We’ll find the fragrance.",
  "Pick the world you’re drawn to.",
  "One last detail for your perfect everyday ritual.",
];
export default function ScentQuiz({ perfumes }: { perfumes: PerfumeData[] }) {
  const [answers, setAnswers] = useState<FinderAnswers>(emptyFinderAnswers),
    [step, setStep] = useState(0),
    [done, setDone] = useState(false),
    [added, setAdded] = useState<string | null>(null);
  const { addItem } = useCart();
  const reduced = useReducedMotion();
  const attempt = useRef(""),
    sequence = useRef(0),
    started = useRef(0),
    stepStarted = useRef(0),
    lastView = useRef(""),
    completed = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const track = useCallback(
    (action: QuizEvent["action"], extra: Partial<QuizEvent> = {}) => {
      if (!attempt.current) return;
      emitQuizEvent({
        version: QUIZ_VERSION,
        attempt: attempt.current,
        sequence: ++sequence.current,
        action,
        ...extra,
      });
    },
    [],
  );
  useEffect(() => {
    if (!attempt.current) {
      attempt.current = crypto.randomUUID();
      started.current = Date.now();
      track("start");
    }
    if (done) return;
    const view = attempt.current + ":" + step;
    if (lastView.current === view) return;
    lastView.current = view;
    stepStarted.current = Date.now();
    track("step_view", { step: step + 1, question: quizSteps[step].key });
  }, [step, done, track]);
  const [navHeight, setNavHeight] = useState(64);
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>("[data-finder-header]");
    if (!nav) return;
    const measure = () =>
      setNavHeight(Math.ceil(nav.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step, done]);
  const family = finderNatures.find((n) => n.id === answers.nature);
  const matches = useMemo(
    () => recommendPerfumes(perfumes, answers),
    [perfumes, answers],
  );
  const choices: PhotoOption[] =
    step === 0
      ? [
          { id: "Men", label: "Men", image: "/images/perfume-finder/men.webp" },
          {
            id: "Women",
            label: "Women",
            image: "/images/perfume-finder/women.webp",
          },
        ]
      : step === 1
        ? finderNatures
        : finderOccasions.map((o) => ({ ...o }));
  const selected = (id: string) =>
    step === 0
      ? answers.gender === id
      : step === 1
        ? answers.nature === id
        : answers.occasion === id;
  function choose(option: PhotoOption, index: number) {
    let updated = answers;
    if (step === 0) updated = { ...answers, gender: option.id as FinderGender };
    if (step === 1)
      updated = {
        ...answers,
        nature: option.id as FinderNature,
      };
    if (step === 2)
      updated = { ...answers, occasion: option.id as FinderOccasion };
    setAnswers(updated);
    track("answer", {
      step: step + 1,
      question: quizSteps[step].key,
      answer: option.label,
      imageId: option.image.split("/").pop(),
      position: index + 1,
    });
  }
  const ready =
    step === 0
      ? !!answers.gender
      : step === 1
        ? !!answers.nature
        : !!answers.occasion;
  function advance() {
    if (!ready || completed.current) return;
    track("next", {
      step: step + 1,
      question: quizSteps[step].key,
      elapsedMs: Math.min(86400000, Date.now() - stepStarted.current),
    });
    if (step < quizSteps.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    completed.current = true;
    track("complete", {
      elapsedMs: Math.min(86400000, Date.now() - started.current),
      products: matches.map((m) => ({
        id: m.perfume.id,
        name: m.perfume.name,
      })),
    });
    setDone(true);
  }
  function back() {
    if (!step) return;
    track("back", { step: step + 1, question: quizSteps[step].key });
    setStep((s) => s - 1);
  }
  function restart() {
    track("restart");
    attempt.current = "";
    sequence.current = 0;
    lastView.current = "";
    completed.current = false;
    setAnswers(emptyFinderAnswers);
    setAdded(null);
    setStep(0);
    setDone(false);
  }
  const selections = [
    answers.gender,
    family?.label,
    finderOccasions.find((o) => o.id === answers.occasion)?.label,
  ].filter(Boolean);
  return (
    <section
      data-analytics-section="perfume-finder"
      className={`${styles.screen} bg-[#fbfaf7] text-[#211e19]`}
      style={
        {
          "--finder-nav": `${navHeight}px`,
          "--finder-results": matches.length || 1,
        } as CSSProperties
      }
    >
      <div className={styles.content}>
        <header className={styles.hero}>
          <p className="mb-2 text-[9px] uppercase tracking-[.25em] text-[#a08659]">
            HUME · The fragrance edit
          </p>
          <h1 className="font-serif text-[36px] font-light leading-tight tracking-tight md:text-[52px]">
            Pick your perfume<span className="text-[#a08659]">.</span>
          </h1>
          <p className="mt-2 text-xs font-light text-[#8d8375]">
            A little instinct. A scent that feels like you.
          </p>
        </header>
        <div
          className={`${styles.progress} flex items-center gap-3`}
          aria-label={
            done ? "Quiz complete" : `Step ${step + 1} of ${quizSteps.length}`
          }
        >
          <span className="text-[10px] tabular-nums text-[#9c835b]">
            {done ? `0${quizSteps.length}` : `0${step + 1}`}
          </span>
          <div className="grid flex-1 grid-cols-3 gap-1.5">
            {quizSteps.map((s, i) => (
              <span
                key={s.key}
                className={`h-[2px] ${done || i <= step ? "bg-[#a58a5b]" : "bg-[#e6e0d5]"}`}
              />
            ))}
          </div>
          <span className="text-[10px] text-[#b2a692]">
            0{quizSteps.length}
          </span>
        </div>
        {selections.length > 0 && (
          <div
            className={`${styles.preferences} flex justify-center gap-1.5`}
            aria-label="Your preferences"
          >
            {selections.map((s) => (
              <span
                key={s}
                className="rounded-full border border-[#e4dccc] bg-white/70 px-2.5 py-1 text-[9px] text-[#8b7856]"
              >
                {s}
              </span>
            ))}
          </div>
        )}
        <h2
          ref={heading}
          tabIndex={-1}
          className={`${styles.question} text-center font-serif font-light outline-none`}
        >
          {done ? "Your next signature scent." : headings[step]}
        </h2>
        <p
          className={`${styles.hint} text-center text-[#8d8375]`}
          aria-live="polite"
        >
          {done
            ? matches.length
              ? "Handpicked from your choices. Ready to make it yours?"
              : "No close match for this combination."
            : hints[step]}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          {!done ? (
            <motion.div
              key={step}
              className={styles.stage}
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
            >
              <div
                role="group"
                aria-label={headings[step]}
                className={`${styles.choices} ${step === 0 ? styles.genderGrid : step === 1 ? styles.natureGrid : styles.occasionGrid}`}
              >
                {choices.map((option, i) => (
                  <PhotoChoice
                    key={option.id}
                    option={option}
                    selected={selected(option.id)}
                    onChoose={() => choose(option, i)}
                    portrait={step === 0}
                    priority={step === 0}
                  />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              className={styles.results}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className={styles.resultGrid} hidden={!matches.length}>
                {matches.map(({ perfume: p, reasons }, i) => (
                  <article
                    key={p.id}
                    className={`${styles.resultCard} overflow-hidden rounded-xl border border-[#e6dfd2] bg-white`}
                  >
                    <div className="flex items-center justify-between px-4 py-3 text-[9px] uppercase tracking-[.13em] text-[#9c835b]">
                      <span>
                        {
                          [
                            "Your best match",
                            "Another side of you",
                            "One to explore",
                          ][i]
                        }
                      </span>
                      <span>0{i + 1}</span>
                    </div>
                    <Link
                      href={getProductPath(p)}
                      onClick={() =>
                        track("recommendation_click", {
                          productId: p.id,
                          productName: p.name,
                          rank: i + 1,
                        })
                      }
                      className="relative block aspect-[4/3] overflow-hidden bg-[#efede8]"
                    >
                      <Image
                        src={p.images[0]}
                        alt={p.name}
                        fill
                        sizes="(max-width:640px) 90vw, 330px"
                        className="object-cover transition-transform duration-700 hover:scale-105 motion-reduce:transition-none"
                      />
                    </Link>
                    <div className={styles.resultDetails}>
                      <h3 className="font-serif text-2xl">
                        <Link
                          href={getProductPath(p)}
                          onClick={() =>
                            track("recommendation_click", {
                              productId: p.id,
                              productName: p.name,
                              rank: i + 1,
                            })
                          }
                        >
                          {p.name}
                        </Link>
                      </h3>
                      <p className="mt-1 line-clamp-1 text-[10px] italic text-[#8b8173]">
                        {p.inspiration}
                      </p>
                      <div className="my-3 flex flex-wrap gap-1">
                        {reasons.slice(0, 3).map((reason) => (
                          <span
                            key={reason}
                            className="rounded-full bg-[#f5f0e7] px-2 py-1 text-[9px] text-[#8d754e]"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm">{formatINR(p.price)}</p>
                      <Link
                        href={getProductPath(p)}
                        onClick={() =>
                          track("recommendation_click", {
                            productId: p.id,
                            productName: p.name,
                            rank: i + 1,
                          })
                        }
                        className="mt-4 flex min-h-11 items-center justify-between border-y border-[#eee7db] text-[10px] uppercase tracking-[.12em]"
                      >
                        Explore perfume
                        <ArrowRight size={13} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          track("recommendation_add", {
                            productId: p.id,
                            productName: p.name,
                            rank: i + 1,
                          });
                          addItem({
                            id: p.id,
                            name: p.name,
                            inspiration: p.inspiration,
                            category: p.category,
                            image: p.images[0],
                            price: p.price,
                            size: p.size,
                          });
                          setAdded(p.id);
                        }}
                        className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#201c16] text-[10px] uppercase tracking-[.12em] text-white"
                      >
                        {added === p.id ? (
                          <>
                            <Check size={13} />
                            Added to bag
                          </>
                        ) : (
                          "Add to bag"
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {!matches.length && (
                <div className={styles.emptyResults}>
                  <p className="text-sm leading-relaxed text-[#8d8375]">
                    Try a different occasion or scent nature to find a closer
                    match among the available perfumes.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      completed.current = false;
                      setDone(false);
                      setStep(1);
                    }}
                    className="mt-5 min-h-11 rounded-md bg-[#201c16] px-5 text-xs text-white"
                  >
                    Change scent nature
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      completed.current = false;
                      setDone(false);
                      setStep(2);
                    }}
                    className="ml-2 mt-3 min-h-11 rounded-md border border-[#ddd3c1] px-4 text-xs"
                  >
                    Change occasion
                  </button>
                </div>
              )}
              <div
                className={`${styles.discovery} border border-[#e6dfd2] bg-[#f3eee5]`}
              >
                <div>
                  <h3 className="font-serif text-xl">
                    Meet your scent before committing.
                  </h3>
                  <p className="mt-1 text-[11px] text-[#8d8375]">
                    Explore your favourites in the HUME Discovery Set.
                  </p>
                </div>
                <Link
                  href={DISCOVERY_SET_PATH}
                  className="inline-flex min-h-11 shrink-0 items-center gap-3 text-[10px] uppercase tracking-[.12em]"
                >
                  Build your set
                  <ArrowRight size={14} />
                </Link>
              </div>
              <p className={styles.concentration}>
                Extrait de Parfum · 30–40% perfume oil
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div
        className={`${styles.actions} border-t border-[#e6dfd2] bg-[#fbfaf7]`}
      >
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-5">
          {done ? (
            <>
              <button
                onClick={restart}
                type="button"
                className="inline-flex min-h-11 items-center gap-2 text-[11px] text-[#8d7856]"
              >
                <RotateCcw size={13} />
                Start again
              </button>
              <Link
                href="/shop"
                className="inline-flex min-h-11 items-center gap-3 text-[10px] uppercase tracking-[.12em]"
              >
                Shop all perfumes
                <ArrowRight size={14} />
              </Link>
            </>
          ) : (
            <>
              <button
                onClick={back}
                disabled={step === 0}
                type="button"
                className="inline-flex min-h-11 items-center gap-2 text-[11px] text-[#8d7856] disabled:opacity-30"
              >
                <ArrowLeft size={13} />
                Back
              </button>
              <button
                type="button"
                disabled={!ready}
                onClick={advance}
                className="inline-flex min-h-11 min-w-40 items-center justify-center gap-5 rounded-md bg-[#201c16] px-6 text-[10px] uppercase tracking-[.12em] text-white disabled:opacity-25"
              >
                {step === quizSteps.length - 1 ? "Find my perfume" : "Continue"}
                <ArrowRight size={14} />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
