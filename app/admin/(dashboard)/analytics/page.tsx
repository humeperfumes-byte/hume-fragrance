"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  MousePointer2,
  RefreshCw,
  Route,
  Users,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import type { CollectionSettings } from "@/lib/visitor-analytics";
import { QuizAnalyticsPanel } from "@/components/admin/QuizAnalyticsPanel";
import {
  QUIZ_VERSION,
  type QuizReport,
  type QuizEvent,
} from "@/lib/quiz-analytics";
type CountRow = { visitors: number; sessions: number };
type Session = {
  id: string;
  visitor: string;
  device: string;
  start: string;
  lastSeen: string;
  views: number;
  clicks: number;
  activeMs: number;
  entry: string;
  exit: string;
};
type JourneyEvent = {
  id: string;
  type: string;
  path: string;
  label: string;
  section: string;
  scroll: number | null;
  activeMs: number | null;
  target: string;
  quiz?: QuizEvent;
  time: string;
};
type Report = {
  quiz?: QuizReport;
  settings: CollectionSettings;
  days: number;
  page: number;
  overview: {
    visitors: number;
    sessions: number;
    views: number;
    clicks: number;
    activeMs: number;
    bounces: number;
    activeSessions: number;
  };
  daily: { day: string; visitors: number; views: number; clicks: number }[];
  pages: {
    path: string;
    views: number;
    visitors: number;
    activeMs: number;
    scroll: number;
  }[];
  clicks: {
    label: string;
    path: string;
    section: string;
    target: string;
    clicks: number;
    visitors: number;
  }[];
  sections: {
    section: string;
    views: number;
    clicks: number;
    visitors: number;
  }[];
  sources: ({ source: string; medium: string; campaign: string } & CountRow)[];
  devices: ({ device: string } & CountRow)[];
  sessions: Session[];
  storage: { events: number; bytes: number };
  transitions: { path: string; next: string; count: number }[];
};
const panel =
  "min-w-0 rounded-lg border border-white/10 bg-white/[0.025] p-2.5";
const button =
  "inline-flex min-h-7 items-center justify-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[10px] text-white/80 hover:bg-white/10 disabled:opacity-40";
const n = (value: number | string) =>
  Number(value || 0).toLocaleString("en-IN");
const duration = (ms: number) =>
  `${Math.floor(Number(ms) / 60000)}m ${Math.floor(Number(ms) / 1000) % 60}s`;
const date = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
function Table({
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
                className="sticky top-0 whitespace-nowrap border-b border-white/10 bg-[#19191c] px-2 py-1.5 font-medium text-white/40"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-white/5 last:border-0">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className="max-w-[240px] break-words px-2 py-1.5 align-top text-white/75"
                >
                  {cell}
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
function Heading({ title }: { title: string }) {
  return <h2 className="mb-2 text-[10px] font-semibold text-white">{title}</h2>;
}
export default function AnalyticsPage() {
  const [quizVersion, setQuizVersion] = useState<string>(QUIZ_VERSION);
  const [report, setReport] = useState<Report | null>(null),
    [days, setDays] = useState(7),
    [page, setPage] = useState(0),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const [session, setSession] = useState<Session | null>(null),
    [events, setEvents] = useState<JourneyEvent[]>([]),
    [journeyLoading, setJourneyLoading] = useState(false),
    [journeyError, setJourneyError] = useState(""),
    [truncated, setTruncated] = useState(false),
    [visitor, setVisitor] = useState("");
  const requestId = useRef(0),
    journeyRequest = useRef(0);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const r = await fetch(
        `/api/admin/analytics?days=${days}&page=${page}&quizVersion=${quizVersion}&visitor=${encodeURIComponent(visitor)}`,
        { cache: "no-store" },
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      if (id === requestId.current) setReport(data);
    } catch (e) {
      if (id === requestId.current)
        setError(e instanceof Error ? e.message : "Unable to load analytics");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [days, page, visitor, quizVersion]);
  useEffect(() => {
    void load();
  }, [load]);
  async function save(settings: CollectionSettings) {
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/admin/analytics", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setReport((prev) => (prev ? { ...prev, settings: data } : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save settings");
    } finally {
      setSaving(false);
    }
  }
  async function inspect(selected: Session) {
    const id = ++journeyRequest.current;
    setSession(selected);
    setEvents([]);
    setJourneyError("");
    setJourneyLoading(true);
    setTruncated(false);
    try {
      const r = await fetch(
        `/api/admin/analytics?days=${days}&session=${selected.id}`,
        { cache: "no-store" },
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      if (id === journeyRequest.current) {
        setEvents(data.events);
        setTruncated(data.truncated);
      }
    } catch (e) {
      if (id === journeyRequest.current)
        setJourneyError(
          e instanceof Error ? e.message : "Unable to load journey",
        );
    } finally {
      if (id === journeyRequest.current) setJourneyLoading(false);
    }
  }
  function exportData() {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hume-analytics-${days}days-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function cleanup() {
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/admin/analytics", { method: "DELETE" });
      if (!r.ok) throw new Error("Cleanup failed");
      await load();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }
  const overview = report?.overview;
  return (
    <div className="mx-auto w-full max-w-none space-y-2 p-1 text-[11px] text-white sm:p-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">Analytics</h1>
        </div>
        <div className="flex gap-2">
          <button
            className={button}
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            className={button}
            onClick={exportData}
            disabled={!report || loading}
          >
            <Download size={14} />
            Export report
          </button>
        </div>
      </div>
      <section className={`${panel} border-[#c9b3ff]/25 bg-[#c9b3ff]/[0.04]`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-1 text-[10px] font-medium">
              <Activity
                size={17}
                className={
                  report?.settings.enabled
                    ? "text-emerald-300"
                    : "text-white/40"
                }
              />
              {report?.settings.enabled
                ? "Analytics collection is on"
                : "Analytics collection is off"}
            </h2>
          </div>
          <Switch
            aria-label="Enable visitor analytics collection"
            checked={report?.settings.enabled ?? false}
            disabled={!report || saving}
            onCheckedChange={(enabled) =>
              report && void save({ ...report.settings, enabled })
            }
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
          <label
            className="text-[10px] text-white/60"
            htmlFor="analytics-retention"
          >
            Retention
          </label>
          <select
            id="analytics-retention"
            className="rounded-md border border-white/15 bg-[#19191c] px-2 py-1 text-[10px]"
            disabled={!report || saving}
            value={report?.settings.retentionDays ?? 30}
            onChange={(e) =>
              report &&
              void save({
                ...report.settings,
                retentionDays: Number(e.target.value),
              })
            }
          >
            {[7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {d} days
              </option>
            ))}
          </select>
          <button
            className={button}
            disabled={saving || !report}
            onClick={() => void cleanup()}
          >
            Clean expired
          </button>
          <span className="text-[10px] text-white/40">
            {n(report?.storage.events || 0)} stored events · ~
            {(Number(report?.storage.bytes || 0) / 1048576).toFixed(2)} MB row
            data
          </span>
        </div>
      </section>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-[11px] text-red-200"
        >
          {error}
          <button onClick={() => void load()} className="ml-4 underline">
            Retry
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[1, 7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => {
                setDays(d);
                setPage(0);
              }}
              aria-pressed={days === d}
              className={`${button} ${days === d ? "border-[#c9b3ff]/50 bg-[#c9b3ff]/15 text-[#dfd3ff]" : ""}`}
            >
              Last {d === 1 ? "24 hours" : `${d} days`}
            </button>
          ))}
        </div>
        <span className="text-[10px] text-white/40">
          IST · {loading ? "Updating…" : ""}
        </span>
      </div>
      {visitor && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#c9b3ff]/10 p-3 text-[10px]">
          Filtering anonymous visitor:{" "}
          <span className="break-all font-mono">{visitor}</span>
          <button
            className="underline"
            onClick={() => {
              setVisitor("");
              setPage(0);
            }}
          >
            Show all visitors
          </button>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
        {[
          [Users, "Unique visitors", n(overview?.visitors || 0)],
          [Route, "Sessions", n(overview?.sessions || 0)],
          [BarChart3, "Page views", n(overview?.views || 0)],
          [MousePointer2, "Button & link clicks", n(overview?.clicks || 0)],
          [
            Clock,
            "Avg. active / session",
            duration(
              Number(overview?.activeMs || 0) /
                Math.max(1, overview?.sessions || 0),
            ),
          ],
          [Activity, "Active in last 5 min", n(overview?.activeSessions || 0)],
        ].map(([Icon, label, value]) => {
          const MetricIcon = Icon as typeof Users;
          return (
            <div key={String(label)} className={panel}>
              <MetricIcon size={12} className="mb-1 text-[#c9b3ff]" />
              <p className="text-lg font-medium leading-tight">
                {String(value)}
              </p>
              <p className="mt-1 text-[9px] text-white/50">{String(label)}</p>
            </div>
          );
        })}
      </div>

      <QuizAnalyticsPanel
        report={report?.quiz}
        version={quizVersion}
        onVersionChange={setQuizVersion}
      />
      <section className={panel}>
        <Heading title="Traffic over time" />
        <div className="flex h-24 items-end gap-1 overflow-x-auto border-b border-white/10 pb-2">
          {report?.daily.map((row) => {
            const max = Math.max(1, ...report.daily.map((d) => d.views));
            return (
              <div
                key={row.day}
                className="flex h-full min-w-10 flex-1 flex-col justify-end gap-2 text-center"
                title={`${row.day}: ${row.visitors} visitors, ${row.views} views, ${row.clicks} clicks`}
              >
                <span className="text-[10px] text-white/50">
                  {row.visitors}
                </span>
                <div
                  className="mx-auto w-full max-w-10 rounded-t bg-[#c9b3ff]/60"
                  style={{
                    height: `${Math.max(2, (row.views / max) * 50)}px`,
                  }}
                />
                <span className="text-[9px] text-white/40">
                  {row.day.slice(5)}
                </span>
              </div>
            );
          })}
          {!report?.daily.length && (
            <p className="m-auto text-[10px] text-white/40">
              Traffic will appear when collection is enabled and visitors
              arrive.
            </p>
          )}
        </div>
        <Table
          headers={["Date (IST)", "Unique visitors", "Page views", "Clicks"]}
          rows={
            report?.daily.map((r) => [
              r.day,
              n(r.visitors),
              n(r.views),
              n(r.clicks),
            ]) || []
          }
        />
      </section>
      <section className={panel}>
        <Heading title="Visitor journeys" />
        <Table
          headers={[
            "Visitor / session",
            "Device",
            "First / last activity (IST)",
            "Entry → exit",
            "Views / clicks",
            "Active time",
            "Journey",
          ]}
          rows={
            report?.sessions.map((s) => [
              <div key="visitor">
                <button
                  onClick={() => {
                    setVisitor(s.visitor);
                    setPage(0);
                  }}
                  className="font-mono text-[#c9b3ff] underline"
                  title={s.visitor}
                >
                  {s.visitor.slice(0, 8)}
                </button>
                <p className="mt-1 font-mono text-[10px] text-white/30">
                  {s.id.slice(0, 8)}
                </p>
              </div>,
              s.device,
              <span key="dates">
                {date(s.start)}
                <br />
                {date(s.lastSeen)}
              </span>,
              <span key="paths">
                {s.entry || "—"}
                <ArrowDown size={12} className="my-1 text-white/30" />
                {s.exit || "—"}
              </span>,
              `${s.views} / ${s.clicks}`,
              duration(s.activeMs),
              <button
                key="open"
                onClick={() => void inspect(s)}
                className={button}
              >
                View journey <ArrowRight size={13} />
              </button>,
            ]) || []
          }
        />
        <div className="mt-2 flex items-center justify-end gap-2">
          <button
            className={button}
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft size={14} />
            Previous
          </button>
          <span className="text-[10px] text-white/40">Page {page + 1}</span>
          <button
            className={button}
            disabled={loading || !report || report.sessions.length < 25}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ChevronRight size={14} />
          </button>
        </div>
      </section>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        <section className={panel}>
          <Heading title="Pages & engagement" />
          <Table
            headers={["Page", "Views", "Visitors", "Active time", "Scroll"]}
            rows={
              report?.pages.map((r) => [
                r.path,
                n(r.views),
                n(r.visitors),
                duration(r.activeMs),
                `${r.scroll}%`,
              ]) || []
            }
          />
        </section>
        <section className={panel}>
          <Heading title="Major buttons & links" />
          <Table
            headers={[
              "Action / destination",
              "Page / section",
              "Presses",
              "Visitors",
            ]}
            rows={
              report?.clicks.map((r) => [
                <span key="action">
                  {r.label}
                  <span className="mt-1 block text-[10px] text-white/35">
                    {r.target}
                  </span>
                </span>,
                <span key="context">
                  {r.path}
                  <span className="mt-1 block text-[10px] text-white/35">
                    {r.section}
                  </span>
                </span>,
                n(r.clicks),
                n(r.visitors),
              ]) || []
            }
          />
        </section>

        <section className={panel}>
          <Heading title="Common paths" />
          <Table
            headers={["From", "To", "Transitions"]}
            rows={
              report?.transitions.map((r) => [r.path, r.next, n(r.count)]) || []
            }
          />
        </section>
        <section className={panel}>
          <Heading title="Section performance" />
          <Table
            headers={["Section", "Views", "Clicks", "Visitors"]}
            rows={
              report?.sections.map((r) => [
                r.section,
                n(r.views),
                n(r.clicks),
                n(r.visitors),
              ]) || []
            }
          />
        </section>

        <section className={panel}>
          <Heading title="Sources & campaigns" />
          <Table
            headers={["Source", "Medium / campaign", "Visitors", "Sessions"]}
            rows={
              report?.sources.map((r) => [
                r.source,
                [r.medium, r.campaign].filter(Boolean).join(" / ") || "—",
                n(r.visitors),
                n(r.sessions),
              ]) || []
            }
          />
        </section>
        <section className={panel}>
          <Heading title="Device breakdown" />
          <Table
            headers={["Device", "Visitors", "Sessions"]}
            rows={
              report?.devices.map((r) => [
                r.device,
                n(r.visitors),
                n(r.sessions),
              ]) || []
            }
          />
        </section>
      </div>
      {session && (
        <Sheet
          open
          onOpenChange={(open) => {
            if (!open) {
              journeyRequest.current++;
              setSession(null);
            }
          }}
        >
          <SheetContent
            aria-describedby={undefined}
            className="z-[150] flex h-full w-full flex-col gap-0 border-white/10 bg-[#141416] p-0 text-white sm:max-w-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-white/10 p-5 pr-20">
              <div>
                <SheetTitle id="journey-title" className="text-xl text-white">
                  Session journey
                </SheetTitle>
                <p className="mt-2 break-all font-mono text-[11px] text-white/40">
                  Visitor {session.visitor}
                </p>
                <p className="mt-1 text-[10px] text-white/50">
                  {session.device} · {date(session.start)} IST
                </p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {journeyLoading && (
                <p className="text-[11px] text-white/40">Loading journey…</p>
              )}
              {journeyError && (
                <p role="alert" className="text-red-200">
                  {journeyError}
                </p>
              )}
              {events.map((e) => (
                <div
                  key={e.id}
                  className="relative ml-2 border-l border-[#c9b3ff]/25 pb-3 pl-4"
                >
                  <span className="absolute -left-1 top-1 h-2 w-2 rounded-full bg-[#c9b3ff]" />
                  <p className="text-[10px] text-white/35">
                    {date(e.time)} IST
                  </p>
                  <p className="mt-1 text-[11px] font-medium">
                    {e.type === "quiz"
                      ? `Quiz: ${e.quiz?.action || e.label}`
                      : e.type === "page_view"
                        ? "Visited page"
                        : e.type === "page_engagement"
                          ? "Page engagement"
                          : e.type === "section_view"
                            ? "Viewed section"
                            : e.type === "commerce"
                              ? "Shopping action"
                              : "Pressed button / link"}
                  </p>
                  <p className="mt-1 break-words text-[11px] text-[#c9b3ff]">
                    {e.quiz
                      ? [e.quiz.question, e.quiz.answer, e.quiz.productName]
                          .filter(Boolean)
                          .join(" · ") || e.quiz.action
                      : e.label || e.section || e.path}
                  </p>
                  {e.type !== "page_view" && (
                    <p className="mt-1 break-all text-[10px] text-white/40">
                      {e.path}
                      {e.target ? ` → ${e.target}` : ""}
                    </p>
                  )}
                  {e.activeMs !== null && (
                    <p className="mt-2 text-[10px] text-white/50">
                      {duration(e.activeMs)} active · {e.scroll ?? 0}% maximum
                      scroll
                    </p>
                  )}
                </div>
              ))}
              {!journeyLoading && !journeyError && !events.length && (
                <p className="text-white/40">
                  No events remain in this period.
                </p>
              )}
              {truncated && (
                <p className="text-[10px] text-amber-200">
                  Showing the first 1,000 events in this session.
                </p>
              )}
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
