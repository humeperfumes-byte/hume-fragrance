import { z } from "zod";
import {
  finderNatures,
  finderNotes,
  finderOccasions,
} from "@/lib/perfume-finder";
export const QUIZ_VERSION = "pick-perfume-v5";
export const quizVersions = [
  "scent-quiz-v1",
  "pick-perfume-v2",
  "pick-perfume-v3",
  "pick-perfume-v4",
  QUIZ_VERSION,
] as const;
export const legacyQuizSteps = [
  {
    key: "gender",
    label: "Shopping for",
    options: ["Men", "Women", "Unisex", "Any"],
  },
  {
    key: "vibe",
    label: "Scent vibe",
    options: ["Fresh", "Woody", "Sweet", "Smoky", "Floral"],
  },
  {
    key: "occasion",
    label: "Occasion",
    options: ["Daily", "Date Night", "Party", "Summer", "Winter"],
  },
  {
    key: "sillage",
    label: "Projection",
    options: ["Soft", "Moderate", "Strong"],
  },
] as const;
export const photoV2Steps = [
  { key: "gender", label: "Shopping for", options: ["Men", "Women"] },
  {
    key: "nature",
    label: "Scent nature",
    options: finderNatures.map((n) => n.label),
  },
  {
    key: "notes",
    label: "Ingredients",
    options: [...Object.values(finderNotes).map((n) => n.label), "Surprise me"],
  },
  {
    key: "occasion",
    label: "Occasion",
    options: ["Everyday", "Office", "Date night", "Night out"],
  },
] as const;
export const threeStageV3Steps = [
  photoV2Steps[0],
  photoV2Steps[1],
  photoV2Steps[3],
] as const;
export const quizSteps = [
  photoV2Steps[0],
  photoV2Steps[1],
  {
    key: "occasion",
    label: "Occasion",
    options: finderOccasions.map((o) => o.label),
  },
] as const;
export function stepsForQuiz(version: string) {
  return version === "scent-quiz-v1"
    ? legacyQuizSteps
    : version === "pick-perfume-v2"
      ? photoV2Steps
      : version === "pick-perfume-v3"
        ? threeStageV3Steps
        : quizSteps;
}
export const quizEventSchema = z
  .object({
    version: z.enum(quizVersions),
    attempt: z.string().uuid(),
    sequence: z.number().int().min(1).max(100000),
    action: z.enum([
      "start",
      "step_view",
      "answer",
      "next",
      "back",
      "complete",
      "restart",
      "recommendation_click",
      "recommendation_add",
    ]),
    step: z.number().int().min(1).max(4).optional(),
    question: z
      .enum(["gender", "vibe", "occasion", "sillage", "nature", "notes"])
      .optional(),
    answers: z.array(z.string().max(30)).max(2).optional(),
    imageId: z.string().max(80).optional(),
    position: z.number().int().min(1).max(6).optional(),
    answer: z.string().max(30).optional(),
    elapsedMs: z.number().int().min(0).max(86400000).optional(),
    productId: z.string().min(1).max(100).optional(),
    productName: z.string().max(120).optional(),
    rank: z.number().int().min(1).max(6).optional(),
    products: z
      .array(
        z.object({ id: z.string().min(1).max(100), name: z.string().max(120) }),
      )
      .max(6)
      .optional(),
  })
  .superRefine((event, ctx) => {
    const definitions = stepsForQuiz(event.version);
    const step = definitions.find((s) => s.key === event.question);
    if (
      event.step &&
      step &&
      definitions.findIndex((s) => s.key === step.key) + 1 !== event.step
    )
      ctx.addIssue({ code: "custom", message: "Question does not match step" });
    if (
      ["step_view", "answer", "next", "back"].includes(event.action) &&
      (!event.step || !step)
    )
      ctx.addIssue({ code: "custom", message: "Step and question required" });
    if (
      event.action === "answer" &&
      (!step ||
        !(step.options as readonly string[]).includes(event.answer || ""))
    )
      ctx.addIssue({ code: "custom", message: "Invalid answer" });
    if (
      event.answers &&
      (event.question !== "notes" ||
        event.version !== "pick-perfume-v2" ||
        event.answers.some(
          (a) => !(photoV2Steps[2].options as readonly string[]).includes(a),
        ) ||
        new Set(event.answers).size !== event.answers.length)
    )
      ctx.addIssue({ code: "custom", message: "Invalid note selection" });
    if (
      event.version === "pick-perfume-v2" &&
      event.action === "answer" &&
      event.question === "notes" &&
      !event.answers
    )
      ctx.addIssue({ code: "custom", message: "Selected notes required" });
    if (event.action === "complete" && !event.products)
      ctx.addIssue({ code: "custom", message: "Recommendations required" });
    if (
      event.action.startsWith("recommendation_") &&
      (!event.productId || !event.rank)
    )
      ctx.addIssue({ code: "custom", message: "Product and rank required" });
  });
export type QuizEvent = z.infer<typeof quizEventSchema>;
// Small in-memory handoff for the quiz mounting before the global collector.
let listener: ((event: QuizEvent) => void) | null = null;
let pending: QuizEvent[] = [];
export function emitQuizEvent(event: QuizEvent) {
  if (typeof window === "undefined") return;
  if (listener) listener(event);
  else pending = [...pending, event].slice(-20);
}
export function subscribeQuizEvents(next: (event: QuizEvent) => void) {
  listener = next;
  const queued = pending;
  pending = [];
  queued.forEach(next);
  return () => {
    if (listener === next) listener = null;
  };
}
export type QuizReport = {
  version?: string;
  summary: {
    starts: number;
    visitors: number;
    completed: number;
    active: number;
    dropped: number;
    retakes: number;
    clicked: number;
    medianMs: number;
  };
  funnel: {
    step: number;
    viewed: number;
    answered: number;
    advanced: number;
    back: number;
    dropped: number;
    medianMs: number;
  }[];
  answers: { question: string; answer: string; attempts: number }[];
  recommendations: {
    id: string;
    name: string;
    shown: number;
    clicks: number;
    adds: number;
  }[];
  versions: { version: string; starts: number; completed: number }[];
};
