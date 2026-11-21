import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { QUIZ_VERSION, type QuizEvent } from "../lib/quiz-analytics";
import {
  analyticsInsert,
  type StoredAnalyticsEvent,
} from "../lib/visitor-analytics-insert";
async function main() {
  const { getQuizAnalytics } = await import("../lib/quiz-analytics-server");
  const client = postgres(process.env.DATABASE_URL!, {
    max: 1,
    prepare: false,
  });
  const db = drizzle(client);
  const visitor = randomUUID(),
    session = randomUUID(),
    complete = randomUUID(),
    drop = randomUUID(),
    active = randomUUID(),
    partial = randomUUID();
  const data: StoredAnalyticsEvent[] = [];
  const sequences = new Map<string, number>();
  function event(
    attempt: string,
    action: QuizEvent["action"],
    extra: Partial<QuizEvent> = {},
  ) {
    const sequence = (sequences.get(attempt) || 0) + 1;
    sequences.set(attempt, sequence);
    data.push({
      id: randomUUID(),
      session_id: session,
      event_type: "quiz",
      path: "/scent-quiz",
      element_text: action,
      section_name: "scent-quiz",
      scroll_depth: null,
      dwell_time_ms: null,
      payload: {
        v: 2,
        visitorId: visitor,
        device: "mobile",
        time: Date.now(),
        quiz: { version: QUIZ_VERSION, attempt, sequence, action, ...extra },
      },
    });
  }
  event(complete, "start");
  for (const [i, question] of [
    "gender",
    "vibe",
    "occasion",
    "sillage",
  ].entries()) {
    event(complete, "step_view", {
      step: i + 1,
      question: question as QuizEvent["question"],
    });
    event(complete, "answer", {
      step: i + 1,
      question: question as QuizEvent["question"],
      answer: ["Men", "Fresh", "Daily", "Strong"][i],
    });
    if (i === 1)
      event(complete, "answer", { step: 2, question: "vibe", answer: "Woody" });
    event(complete, "next", {
      step: i + 1,
      question: question as QuizEvent["question"],
      elapsedMs: 5000,
    });
  }
  event(complete, "complete", {
    elapsedMs: 60000,
    products: [{ id: "analytics-test-only", name: "Fixture perfume" }],
  });
  event(complete, "recommendation_click", {
    productId: "analytics-test-only",
    rank: 1,
  });
  event(complete, "recommendation_add", {
    productId: "analytics-test-only",
    rank: 1,
  });
  event(complete, "restart");
  event(drop, "start");
  event(drop, "step_view", { step: 1, question: "gender" });
  event(drop, "step_view", { step: 2, question: "vibe" });
  event(active, "start");
  event(active, "step_view", { step: 1, question: "gender" });
  event(partial, "complete", { elapsedMs: 99999, products: [] });
  try {
    try {
      await db.transaction(async (tx) => {
        await tx.execute(
          sql`update site_settings set value='{"enabled":true,"retentionDays":30}' where key='visitor_analytics_collection'`,
        );
        for (let i = 0; i < data.length; i += 25)
          await tx.execute(analyticsInsert(data.slice(i, i + 25)));
        await tx.execute(
          sql`update behavioral_events set created_at=now()-interval '31 minutes' where payload->'quiz'->>'attempt'=${drop}`,
        );
        const report = await getQuizAnalytics(
          sql`payload->>'visitorId'=${visitor}`,
          tx,
        );

        assert.equal(report.summary.starts, 3);
        assert.equal(report.summary.completed, 1);
        assert.equal(report.summary.dropped, 1);
        assert.equal(report.summary.active, 1);
        assert.equal(report.summary.retakes, 1);
        assert.equal(report.summary.clicked, 1);
        assert.equal(Number(report.summary.medianMs), 60000);
        assert.equal(
          report.answers.find(
            (r) => r.question === "vibe" && r.answer === "Woody",
          )?.attempts,
          1,
        );
        assert.equal(
          report.answers.some(
            (r) => r.question === "vibe" && r.answer === "Fresh",
          ),
          false,
        );
        assert.equal(report.funnel[1].dropped, 1);
        assert.equal(report.funnel[1].viewed, 2);
        assert.equal(report.recommendations[0].shown, 1);
        assert.equal(report.recommendations[0].clicks, 1);
        assert.equal(report.recommendations[0].adds, 1);
        throw new Error("ROLLBACK_VERIFIED");
      });
    } catch (e) {
      if (!(e instanceof Error) || e.message !== "ROLLBACK_VERIFIED") throw e;
    }
    const rows = await db.execute(
      sql`select count(*)::int as n from behavioral_events where session_id=${session}`,
    );
    assert.equal(rows[0].n, 0);
    console.log(
      "PASS: quiz funnel, latest answers, completed/active/drop-off cohorts, retakes, product impressions and clicks; fixtures and settings rolled back.",
    );
  } finally {
    await client.end();
  }
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(
      "Quiz integration failed:",
      e instanceof Error ? e.message : "unknown error",
    );
    process.exit(1);
  });
