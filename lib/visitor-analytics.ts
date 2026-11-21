import { z } from "zod";
import { quizEventSchema } from "@/lib/quiz-analytics";

export const COLLECTION_KEY = "visitor_analytics_collection";
export const retentionOptions = [7, 14, 30] as const;
export type CollectionSettings = { enabled: boolean; retentionDays: number };
export function normalizeCollection(value: unknown): CollectionSettings {
  const raw = (value || {}) as Partial<CollectionSettings>;
  return {
    enabled: raw.enabled === true,
    retentionDays: retentionOptions.includes(raw.retentionDays as 7 | 14 | 30)
      ? raw.retentionDays!
      : 30,
  };
}
export function safePath(value: string) {
  try {
    return new URL(value, "https://hume.local").pathname
      .replace(
        /(\/(?:pay|checkout|order|orders|track-order|account|access)\/)[^/]+/gi,
        "$1[redacted]",
      )
      .slice(0, 500);
  } catch {
    return "/";
  }
}
export const eventSchema = z
  .object({
    id: z.string().uuid(),
    type: z.enum([
      "page_view",
      "page_engagement",
      "click",
      "section_view",
      "commerce",
      "quiz",
    ]),
    path: z.string().max(2048).transform(safePath),
    time: z.number().finite(),
    quiz: quizEventSchema.optional(),
    label: z.string().max(120).optional(),
    target: z.string().max(2048).transform(safePath).optional(),
    section: z.string().max(100).optional(),
    scroll: z.number().int().min(0).max(100).optional(),
    activeMs: z.number().int().min(0).max(1800000).optional(),
  })
  .superRefine((event, ctx) => {
    if ((event.type === "quiz") !== !!event.quiz)
      ctx.addIssue({
        code: "custom",
        message: "Quiz metadata required only for quiz events",
      });
  });
export const batchSchema = z.object({
  visitorId: z.string().uuid(),
  sessionId: z.string().uuid(),
  device: z.enum(["mobile", "tablet", "desktop"]),
  referrer: z.string().max(255).optional(),
  source: z.string().max(100).optional(),
  medium: z.string().max(100).optional(),
  campaign: z.string().max(100).optional(),
  events: z.array(eventSchema).min(1).max(25),
});
export type AnalyticsBatch = z.infer<typeof batchSchema>;
