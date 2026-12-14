"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

import { type AppLocale } from "@/i18n/routing";

const getLanguageName = (locale: AppLocale) =>
  new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;

export const LocaleSwitcher = () => {
  const activeLocale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("localeSwitcher");

  return (
    <nav aria-label={t("label")}>
      <ul className="flex gap-3">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              lang={locale}
              href={pathname}
              locale={locale}
              hrefLang={locale}
              aria-current={locale === activeLocale ? "true" : undefined}
              className="rounded-sm px-2 py-1 underline-offset-4 hover:underline aria-[current=true]:font-semibold"
            >
              {getLanguageName(locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};
