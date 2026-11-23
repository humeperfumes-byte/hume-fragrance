export const TRACKING_CARRIERS = {
  speed_post: {
    label: "India Post Speed Post",
    shortLabel: "Speed Post",
    codeLabel: "Consignment number",
    officialUrl: "https://www.indiapost.gov.in/home#trackandtrace",
    accent: "from-amber-400 to-orange-500",
    tone: "text-amber-200",
    envKeys: ["Official India Post Track N Trace"],
    hint: "Usually starts with two letters and ends with IN.",
  },
  delhivery: {
    label: "Delhivery",
    shortLabel: "Delhivery",
    codeLabel: "AWB / tracking ID",
    officialUrl: "https://www.delhivery.com/tracking",
    accent: "from-sky-400 to-cyan-500",
    tone: "text-sky-200",
    envKeys: ["DELHIVERY_API_TOKEN", "DELHIVERY_TRACKING_ENDPOINT optional"],
    hint: "Usually a 12-14 digit AWB number.",
  },
  shadowfax: {
    label: "Shadowfax",
    shortLabel: "Shadowfax",
    codeLabel: "AWB / tracking ID",
    officialUrl: "https://www.shadowfax.in/track",
    accent: "from-orange-400 to-rose-500",
    tone: "text-orange-200",
    envKeys: ["SHADOWFAX_API_TOKEN"],
    hint: "Use the Shadowfax AWB saved when booking the shipment.",
  },
  shiprocket: {
    label: "Shiprocket",
    shortLabel: "Shiprocket",
    codeLabel: "AWB / tracking ID",
    officialUrl: "https://www.shiprocket.in/shipment-tracking/",
    accent: "from-emerald-400 to-teal-500",
    tone: "text-emerald-200",
    envKeys: ["SHIPROCKET_API_EMAIL", "SHIPROCKET_API_KEY or SHIPROCKET_API_PASSWORD"],
    hint: "Use the AWB generated after booking shipment in Shiprocket.",
  },
  bluedart: {
    label: "Blue Dart",
    shortLabel: "Blue Dart",
    codeLabel: "Waybill / reference number",
    officialUrl: "https://www.bluedart.com/tracking",
    accent: "from-blue-500 to-indigo-500",
    tone: "text-blue-200",
    envKeys: ["BLUEDART_TRACKING_ENDPOINT", "BLUEDART_API_TOKEN"],
    hint: "Track by waybill or reference number.",
  },
} as const;

export type TrackingCarrier = keyof typeof TRACKING_CARRIERS;

export const TRACKING_STATUS_META = {
  delivered: {
    label: "Delivered",
    className: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  },
  out_for_delivery: {
    label: "Out for delivery",
    className: "border-cyan-400/25 bg-cyan-400/10 text-cyan-200",
  },
  in_transit: {
    label: "In transit",
    className: "border-blue-400/25 bg-blue-400/10 text-blue-200",
  },
  picked_up: {
    label: "Picked up",
    className: "border-violet-400/25 bg-violet-400/10 text-violet-200",
  },
  pending: {
    label: "Pending",
    className: "border-white/15 bg-white/[0.06] text-white/70",
  },
  exception: {
    label: "Needs attention",
    className: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  },
  returned: {
    label: "RTO / returned",
    className: "border-orange-400/30 bg-orange-400/10 text-orange-200",
  },
  manual_check: {
    label: "Open official tracker",
    className: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  },
  not_found: {
    label: "Not found yet",
    className: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  },
  needs_setup: {
    label: "API setup needed",
    className: "border-white/15 bg-white/[0.06] text-white/65",
  },
  unknown: {
    label: "Unknown",
    className: "border-white/15 bg-white/[0.04] text-white/55",
  },
} as const;

export type TrackingStatus = keyof typeof TRACKING_STATUS_META;

export type TrackingTimelineItem = {
  label: string;
  location?: string | null;
  time?: string | null;
  description?: string | null;
};

export type TrackingDestination = {
  source: "hume_order" | "carrier";
  label?: string | null;
  fullName?: string | null;
  phone?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;
};

export type TrackingResult = {
  carrier: TrackingCarrier;
  trackingNumber: string;
  status: TrackingStatus;
  statusLabel: string;
  source: "api" | "official_link" | "manual" | "setup";
  officialUrl: string;
  checkedAt: string;
  /** Explicit current delivery confirmation with a matching carrier AWB. */
  deliveryConfirmed?: boolean;
  lastScan?: string | null;
  location?: string | null;
  destination?: TrackingDestination | null;
  expectedDelivery?: string | null;
  timeline: TrackingTimelineItem[];
  message: string;
  nextAction?: string | null;
  rawSummary?: string | null;
};

export function isTrackingCarrier(value: unknown): value is TrackingCarrier {
  return typeof value === "string" && value in TRACKING_CARRIERS;
}

export function cleanTrackingNumber(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

export function getOfficialTrackingUrl(carrier: TrackingCarrier): string {
  return TRACKING_CARRIERS[carrier].officialUrl;
}

export function normalizeTrackingStatus(value: unknown): TrackingStatus {
  const status = String(value ?? "").toLowerCase();

  if (/(rto|return|returned)/.test(status)) return "returned";
  if (/(failed|unsuccessful|exception|hold|undelivered|not[ _-]*delivered|lost|damaged|delay|rejected)/.test(status)) return "exception";
  if (/(pending|ready|created|not[ _-]*found|awaiting|manifested|not[ _-]*picked|pickup[ _-]*scheduled)/.test(status)) return "pending";
  if (/\b(delivered|success|successful|complete|completed)\b/.test(status)) return "delivered";
  if (/(out[ _-]*for[ _-]*delivery|ofd|delivery[ _-]*out)/.test(status)) return "out_for_delivery";
  if (/(in[ _-]*transit|transit|dispatched|forwarded|arrived|departed|bagged)/.test(status)) return "in_transit";
  if (/(picked|pickup|collected|booked|accepted|received)/.test(status)) return "picked_up";

  return "unknown";
}
