"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { subscribeQuizEvents, type QuizEvent } from "@/lib/quiz-analytics";
import type { AnalyticsBatch } from "@/lib/visitor-analytics";
type Event = AnalyticsBatch["events"][number];
const VISITOR = "hume_analytics_visitor_v2";
const SESSION = "hume_analytics_session_v2";

export function BehavioralTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (/^\/(admin|api|bill)(\/|$)/.test(pathname)) return;
    let stopped = false,
      enabled = false,
      visitorId = "",
      sessionId = "";
    let queue: Event[] = [],
      activeMs = 0,
      visibleSince = document.hidden ? 0 : Date.now(),
      maxScroll = 0;
    let configLoaded = false;
    let pendingQuiz: QuizEvent[] = [];
    const unsubscribeQuiz = subscribeQuizEvents((event) => {
      if (!configLoaded) {
        pendingQuiz = [...pendingQuiz, event].slice(-20);
        return;
      }
      if (enabled)
        add({
          type: "quiz",
          label: event.action,
          section: "scent-quiz",
          quiz: event,
        });
    });
    const seenSections = new Set<string>();
    const attribution = new URLSearchParams(location.search);
    let referrer = "";
    try {
      referrer = document.referrer ? new URL(document.referrer).hostname : "";
    } catch {}
    if (referrer === location.hostname) referrer = "";
    const context = {
      device: (innerWidth < 768
        ? "mobile"
        : innerWidth < 1024
          ? "tablet"
          : "desktop") as AnalyticsBatch["device"],
      referrer,
      source: attribution.get("utm_source")?.slice(0, 100),
      medium: attribution.get("utm_medium")?.slice(0, 100),
      campaign: attribution.get("utm_campaign")?.slice(0, 100),
    };
    function identity() {
      try {
        visitorId = localStorage.getItem(VISITOR) || crypto.randomUUID();
        localStorage.setItem(VISITOR, visitorId);
        const saved = JSON.parse(localStorage.getItem(SESSION) || "null");
        sessionId =
          saved?.id && Date.now() - saved.last < 1800000
            ? saved.id
            : crypto.randomUUID();
        localStorage.setItem(
          SESSION,
          JSON.stringify({ id: sessionId, last: Date.now() }),
        );
      } catch {
        visitorId ||= crypto.randomUUID();
        sessionId ||= crypto.randomUUID();
      }
    }
    function add(event: Omit<Event, "id" | "time" | "path">) {
      if (!enabled || stopped) return;
      identity();
      queue.push({
        ...event,
        id: crypto.randomUUID(),
        time: Date.now(),
        path: pathname,
      });
      if (queue.length >= 20) flush();
    }
    function flush(beacon = false) {
      if (!enabled || !queue.length) return;
      const events = queue.splice(0, 25);
      const body = JSON.stringify({ ...context, visitorId, sessionId, events });
      if (
        beacon &&
        navigator.sendBeacon?.(
          "/api/analytics/behavior",
          new Blob([body], { type: "application/json" }),
        )
      )
        return;
      void fetch("/api/analytics/behavior", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      })
        .then((r) => {
          if (!r.ok && !stopped) queue = [...events, ...queue].slice(0, 50);
        })
        .catch(() => {
          if (!stopped) queue = [...events, ...queue].slice(0, 50);
        });
    }
    function engagement() {
      if (visibleSince) {
        activeMs += Date.now() - visibleSince;
        visibleSince = 0;
      }
      if (enabled)
        add({
          type: "page_engagement",
          activeMs: Math.min(1800000, activeMs),
          scroll: maxScroll,
        });
      activeMs = 0;
    }
    async function refresh() {
      try {
        const response = await fetch("/api/analytics/collection", {
          cache: "no-store",
        });
        const config = await response.json();
        if (stopped) return;
        configLoaded = true;
        const before = enabled;
        enabled = config.enabled === true;
        if (!enabled) {
          queue = [];
          pendingQuiz = [];
          return;
        }
        if (!before) {
          identity();
          activeMs = 0;
          visibleSince = document.hidden ? 0 : Date.now();
          add({ type: "page_view" });
          seenSections.clear();
          observer.disconnect();
          observeSections();
        }
        const quizEvents = pendingQuiz;
        pendingQuiz = [];
        quizEvents.forEach((quiz) =>
          add({
            type: "quiz",
            label: quiz.action,
            section: "scent-quiz",
            quiz,
          }),
        );
      } catch {
        enabled = false;
        configLoaded = true;
        pendingQuiz = [];
        queue = [];
      }
    }
    function click(event: MouseEvent) {
      const element =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              "button,a,[role=button],[data-analytics]",
            )
          : null;
      if (
        !element ||
        element.closest(
          "[data-analytics-ignore],input,textarea,[contenteditable=true]",
        )
      )
        return;
      const label = (
        element.dataset.analytics ||
        element.getAttribute("aria-label") ||
        element.textContent ||
        ""
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120);
      if (!label) return;
      const anchor = element.closest("a");
      const target = anchor?.getAttribute("href");
      add({
        type: "click",
        label,
        target: target?.startsWith("/") ? target.split(/[?#]/)[0] : undefined,
        section: sectionName(element),
      });
    }
    function sectionName(element: Element) {
      const section = element.closest("section,[data-analytics-section]");
      return (
        section?.getAttribute("data-analytics-section") ||
        section?.id ||
        section?.querySelector("h2")?.textContent ||
        "page"
      )
        .trim()
        .slice(0, 100);
    }
    function scroll() {
      const distance = document.documentElement.scrollHeight - innerHeight;
      maxScroll = Math.max(
        maxScroll,
        Math.min(
          100,
          Math.round(distance <= 0 ? 100 : (scrollY / distance) * 100),
        ),
      );
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting && enabled) {
            const section = sectionName(entry.target);
            if (!seenSections.has(section)) {
              seenSections.add(section);
              add({ type: "section_view", section });
            }
          }
      },
      { threshold: 0.35 },
    );
    const observeSections = () =>
      document
        .querySelectorAll("main section,section[id],[data-analytics-section]")
        .forEach((e) => observer.observe(e));
    observeSections();
    // Homepage sections may arrive after hydration/Suspense.
    const sectionTimer = setTimeout(observeSections, 3000);
    function visibility() {
      if (document.hidden) {
        engagement();
        flush(true);
      } else {
        visibleSince = Date.now();
        void refresh();
      }
    }
    function leave() {
      engagement();
      flush(true);
    }
    function commerce(event: globalThis.Event) {
      const detail = (event as CustomEvent).detail;
      const type = detail?.eventType;
      if (
        [
          "add_to_cart",
          "cart_open",
          "remove_from_cart",
          "update_cart_quantity",
          "checkout_start",
          "coupon_auto_applied",
        ].includes(type)
      )
        add({ type: "commerce", label: type });
    }
    document.addEventListener("click", click, true);
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", leave);
    window.addEventListener("hume:tracking", commerce);
    void refresh();
    const timer = setInterval(() => flush(), 5000);
    const configTimer = setInterval(() => void refresh(), 30000);
    return () => {
      engagement();
      flush(true);
      stopped = true;
      unsubscribeQuiz();
      observer.disconnect();
      clearTimeout(sectionTimer);
      clearInterval(timer);
      clearInterval(configTimer);
      document.removeEventListener("click", click, true);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("hume:tracking", commerce);
    };
  }, [pathname]);
  return null;
}
