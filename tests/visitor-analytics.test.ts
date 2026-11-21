import assert from "node:assert/strict";
import test from "node:test";
import {
  batchSchema,
  normalizeCollection,
  safePath,
} from "../lib/visitor-analytics";
import { randomUUID } from "node:crypto";
test("collection defaults off and retention is bounded", () => {
  assert.deepEqual(normalizeCollection(undefined), {
    enabled: false,
    retentionDays: 30,
  });
  assert.deepEqual(
    normalizeCollection({ enabled: "true", retentionDays: 999 }),
    { enabled: false, retentionDays: 30 },
  );
  assert.deepEqual(normalizeCollection({ enabled: true, retentionDays: 7 }), {
    enabled: true,
    retentionDays: 7,
  });
});
test("paths discard query tokens and redact private identifiers", () => {
  assert.equal(
    safePath("https://example.com/shop?email=private@example.com#token"),
    "/shop",
  );
  assert.equal(
    safePath("/checkout/secret-token?code=123"),
    "/checkout/[redacted]",
  );
});
test("event batches reject unbounded or malformed input and strip extra fields", () => {
  const event = {
    id: randomUUID(),
    type: "click",
    path: "/shop?token=secret",
    time: Date.now(),
    label: "Add to bag",
    email: "private",
  };
  const batch = {
    visitorId: randomUUID(),
    sessionId: randomUUID(),
    device: "mobile",
    events: [event],
  };
  const result = batchSchema.parse(batch);
  assert.equal(result.events[0].path, "/shop");
  assert.equal("email" in result.events[0], false);
  assert.equal(
    batchSchema.safeParse({ ...batch, events: Array(26).fill(event) }).success,
    false,
  );
  assert.equal(
    batchSchema.safeParse({ ...batch, sessionId: "bad" }).success,
    false,
  );
  assert.equal(
    batchSchema.safeParse({ ...batch, events: [{ ...event, scroll: 101 }] })
      .success,
    false,
  );
});
import { quizEventSchema, QUIZ_VERSION } from "../lib/quiz-analytics";
test("quiz analytics validates fixed answers and contextual event metadata", () => {
  const base = { version: QUIZ_VERSION, attempt: randomUUID(), sequence: 1 };
  const quiz = quizEventSchema.parse({
    ...base,
    action: "answer",
    step: 2,
    question: "vibe",
    answer: "Woody",
  });
  assert.equal(quiz.answer, "Woody");
  assert.equal(
    quizEventSchema.safeParse({ ...quiz, answer: "private free text" }).success,
    false,
  );
  assert.equal(quizEventSchema.safeParse({ ...quiz, step: 4 }).success, false);
  assert.equal(
    quizEventSchema.safeParse({ ...base, action: "recommendation_click" })
      .success,
    false,
  );
  assert.equal(
    quizEventSchema.safeParse({ ...base, action: "complete" }).success,
    false,
  );
  const batch = {
    visitorId: randomUUID(),
    sessionId: randomUUID(),
    device: "mobile",
    events: [
      {
        id: randomUUID(),
        time: Date.now(),
        path: "/scent-quiz",
        type: "quiz",
        quiz,
      },
    ],
  };
  assert.equal(batchSchema.safeParse(batch).success, true);
  assert.equal(
    batchSchema.safeParse({
      ...batch,
      events: [{ ...batch.events[0], quiz: undefined }],
    }).success,
    false,
  );
  assert.equal(
    batchSchema.safeParse({
      ...batch,
      events: [{ ...batch.events[0], type: "click" }],
    }).success,
    false,
  );
});
