import { z } from "zod";
export const QUIZ_VERSION = "scent-quiz-v1";
export const quizSteps = [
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
export const quizEventSchema = z
  .object({
    version: z.literal(QUIZ_VERSION),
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
    question: z.enum(["gender", "vibe", "occasion", "sillage"]).optional(),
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
    const step = quizSteps.find((s) => s.key === event.question);
    if (event.step && step && quizSteps.indexOf(step) + 1 !== event.step)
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
