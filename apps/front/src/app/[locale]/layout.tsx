import { resolveLocale, type LocaleParams } from "@/i18n/resolve-locale";
import { LOCALE_DIRECTION, routing } from "@/i18n/routing";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";

import type { ReactNode } from "react";
import type { Metadata } from "next";

import "@/app/globals.css";

type LocaleLayoutProps = {
  children: ReactNode;
  params: LocaleParams;
};

export const generateStaticParams = () =>
  routing.locales.map((locale) => ({ locale }));

export const generateMetadata = async ({
  params,
}: Pick<LocaleLayoutProps, "params">): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    title: t("title"),
    description: t("description"),
  };
};

const LocaleLayout = async ({ children, params }: LocaleLayoutProps) => {
  const locale = await resolveLocale(params);

  return (
    <html lang={locale} dir={LOCALE_DIRECTION[locale]}>
      <body className="antialiased">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
};

export default LocaleLayout;
