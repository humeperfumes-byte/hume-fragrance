"use client";
import {
  stepsForQuiz,
  QUIZ_VERSION,
  type QuizReport,
} from "@/lib/quiz-analytics";
const number = (n: number) => Number(n || 0).toLocaleString("en-IN");
const percent = (a: number, b: number) =>
  b ? `${Math.round((a / b) * 100)}%` : "—";
const time = (ms: number) => `${Math.round(Number(ms || 0) / 1000)}s`;
function Grid({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="max-h-64 overflow-auto">
      <table className="w-full text-left text-[10px] leading-tight">
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="sticky top-0 whitespace-nowrap border-b border-white/10 bg-[#19191c] px-2 py-1.5 font-medium text-white/45"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-white/5">
              {r.map((c, j) => (
                <td
                  key={j}
                  className="max-w-40 break-words px-2 py-1.5 text-white/75"
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="py-3 text-center text-[10px] text-white/40">No data</p>
      )}
    </div>
  );
}
export function QuizAnalyticsPanel({
  report,
  version = QUIZ_VERSION,
  onVersionChange,
}: {
  report?: QuizReport;
  version?: string;
  onVersionChange?: (version: string) => void;
}) {
  const quizSteps = stepsForQuiz(version);
  const summary = report?.summary;
  const starts = summary?.starts || 0,
    completed = summary?.completed || 0;
  const metrics = [
    ["Started", number(starts)],
    ["Visitors", number(summary?.visitors || 0)],
    ["Completed", number(completed)],
    ["Completion", percent(completed, starts)],
    ["Median finish", time(summary?.medianMs || 0)],
    ["In progress", number(summary?.active || 0)],
    ["Dropped ≥30m", number(summary?.dropped || 0)],
    ["Retakes", number(summary?.retakes || 0)],
    ["Result click rate", percent(summary?.clicked || 0, completed)],
  ];
  return (
    <section
      aria-labelledby="quiz-analytics-title"
      className="min-w-0 rounded-lg border border-[#c9b3ff]/20 bg-[#c9b3ff]/[0.025] p-2.5"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="quiz-analytics-title"
          className="text-xs font-semibold text-white"
        >
          Find Your Perfume
        </h2>
        <select
          aria-label="Quiz report version"
          value={version}
          onChange={(e) => onVersionChange?.(e.target.value)}
          className="ml-auto rounded border border-white/10 bg-[#19191c] p-1 text-[10px] text-white"
        >
          <option value="pick-perfume-v5">Profile matching · v5</option>
          <option value="pick-perfume-v4">Photo quiz · 5 occasions</option>
          <option value="pick-perfume-v3">Previous 3-step quiz · v3</option>
          <option value="pick-perfume-v2">Previous photo quiz · v2</option>
          <option value="scent-quiz-v1">Original quiz · v1</option>
        </select>
        <a
          href="/scent-quiz"
          target="_blank"
          rel="noreferrer"
          className="text-[10px] text-[#c9b3ff] underline"
        >
          Open quiz ↗
        </a>
      </div>
      <div className="mb-3 grid grid-cols-3 gap-1.5 sm:grid-cols-5 xl:grid-cols-9">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="rounded border border-white/5 bg-white/[0.02] px-2 py-1.5"
          >
            <p className="text-sm font-medium text-white">{value}</p>
            <p className="mt-0.5 text-[9px] text-white/45">{label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0">
          <h3 className="mb-1 text-[10px] font-medium text-white/70">
            Question funnel
          </h3>
          <Grid
            headers={[
              "Question",
              "Seen",
              "Answered",
              "Next",
              "Back",
              "Drop",
              "Time",
            ]}
            rows={quizSteps.map((step, i) => {
              const r = report?.funnel.find((r) => r.step === i + 1);
              return [
                `${i + 1}. ${step.label}`,
                number(r?.viewed || 0),
                number(r?.answered || 0),
                number(r?.advanced || 0),
                number(r?.back || 0),
                number(r?.dropped || 0),
                time(r?.medianMs || 0),
              ];
            })}
          />
        </div>
        <div className="min-w-0">
          <h3 className="mb-1 text-[10px] font-medium text-white/70">
            Answer preferences · latest per attempt
          </h3>
          <Grid
            headers={["Question", "Answer", "Attempts", "Share"]}
            rows={quizSteps.flatMap((step) =>
              step.options.map((answer) => {
                const count =
                  report?.answers.find(
                    (r) => r.question === step.key && r.answer === answer,
                  )?.attempts || 0;
                const total =
                  report?.answers
                    .filter((r) => r.question === step.key)
                    .reduce((n, r) => n + r.attempts, 0) || 0;
                return [
                  step.label,
                  answer,
                  number(count),
                  percent(
                    count,
                    step.key === "notes"
                      ? report?.funnel.find((r) => r.step === 3)?.answered || 0
                      : total,
                  ),
                ];
              }),
            )}
          />
        </div>
        <div className="min-w-0 md:col-span-2 xl:col-span-1">
          <h3 className="mb-1 text-[10px] font-medium text-white/70">
            Recommendations · per attempt
          </h3>
          <Grid
            headers={["Perfume", "Shown", "Clicked", "CTR", "Add presses"]}
            rows={
              report?.recommendations.map((r) => [
                r.name,
                number(r.shown),
                number(r.clicks),
                percent(r.clicks, r.shown),
                number(r.adds),
              ]) || []
            }
          />
        </div>
      </div>
      {(report?.versions.length || 0) > 1 && (
        <div className="mt-2">
          <Grid
            headers={["Quiz version", "Starts", "Completed", "Completion"]}
            rows={report!.versions.map((v) => [
              v.version,
              number(v.starts),
              number(v.completed),
              percent(v.completed, v.starts),
            ])}
          />
        </div>
      )}
    </section>
  );
}
