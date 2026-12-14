import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "always",
});

export type AppLocale = (typeof routing.locales)[number];

export type TextDirection = "ltr" | "rtl";

export const LOCALE_DIRECTION = {
  en: "ltr",
  ar: "rtl",
} as const satisfies Record<AppLocale, TextDirection>;
