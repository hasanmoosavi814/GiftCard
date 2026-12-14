import type { AppLocale } from "@i18n/types/locale.types";

export const getLanguageName = (locale: AppLocale): string =>
  new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;
