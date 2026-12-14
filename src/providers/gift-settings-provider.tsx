"use client";

import { createContext, useContext, type ReactNode } from "react";

import { DEFAULT_GIFT_SETTINGS, type GiftSettings } from "@/src/lib/gift";

/**
 * The gifting switches (Admin → Settings → Gifting), from the `[locale]`
 * layout — the same shape as `DeliveryProvider`. Every gift surface reads it:
 * the product page, the bag, checkout.
 */
const GiftSettingsContext = createContext<GiftSettings>(DEFAULT_GIFT_SETTINGS);

export function GiftSettingsProvider({
  settings,
  children,
}: {
  settings: GiftSettings;
  children: ReactNode;
}) {
  return (
    <GiftSettingsContext.Provider value={settings}>{children}</GiftSettingsContext.Provider>
  );
}

export function useGiftSettings(): GiftSettings {
  return useContext(GiftSettingsContext);
}
