import { setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

import { type AppLocale } from "@/i18n/routing";

export type LocaleParams = Promise<{ locale: string }>;

export const resolveLocale = async (
  params: LocaleParams,
): Promise<AppLocale> => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return locale;
};
