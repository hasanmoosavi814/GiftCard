"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@i18n/navigation";
import { getLanguageName } from "@i18n/helpers/get-language-name";
import { routing } from "@i18n/routing";

export const LocaleSwitcher = () => {
  const activeLocale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("localeSwitcher");

  return (
    <nav aria-label={t("label")}>
      <ul className="flex gap-1">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              lang={locale}
              href={pathname}
              locale={locale}
              hrefLang={locale}
              aria-current={locale === activeLocale ? "true" : undefined}
              className="inline-flex min-h-11 items-center rounded-sm px-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-[current=true]:font-bold aria-[current=true]:underline"
            >
              {getLanguageName(locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};
