"use client";

import { useEffect, useState } from "react";
import { defaultAdminControls, normalizeAdminControls, type AdminControls } from "@/lib/admin-settings";

type SiteControls = AdminControls & { magicCheckoutPreview: boolean };
const defaults: SiteControls = { ...defaultAdminControls, magicCheckoutPreview: false };
let cachedSettings: SiteControls | null = null;
let settingsPromise: Promise<SiteControls> | null = null;

function loadSettings() {
  if (cachedSettings) return Promise.resolve(cachedSettings);
  if (settingsPromise) return settingsPromise;

  settingsPromise = fetch("/api/settings", { cache: "no-store", signal: AbortSignal.timeout(10000) })
    .then(async (response) => {
      if (!response.ok) return defaults;
      const data = await response.json();
      return { ...normalizeAdminControls(data), magicCheckoutPreview: data.magicCheckoutPreview === true };
    })
    .then((settings) => {
      cachedSettings = settings;
      return settings;
    })
    .catch(() => { settingsPromise = null; return defaults; });

  return settingsPromise;
}

export function useSiteControls() {
  const [settings, setSettings] = useState<SiteControls>(defaults);

  useEffect(() => {
    let active = true;

    loadSettings()
      .then((nextSettings) => {
        if (active) setSettings(nextSettings);
      })
      .catch(() => {
        if (active) setSettings(defaults);
      });

    return () => {
      active = false;
    };
  }, []);

  return settings;
}
