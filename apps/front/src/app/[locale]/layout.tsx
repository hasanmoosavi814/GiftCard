import { NextIntlClientProvider } from "next-intl";
import { LOCALE_DIRECTION } from "@i18n/utils/locale.constants";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@i18n/helpers/resolve-locale";
import { StoreProvider } from "@components/store-provider";
import { routing } from "@i18n/routing";

import type { LocaleLayoutProps, LocalePageProps } from "@app/types/page.types";
import type { Metadata } from "next";

import "@app/globals.css";

export const generateStaticParams = () =>
  routing.locales.map((locale) => ({ locale }));

export const generateMetadata = async ({
  params,
}: LocalePageProps): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    title: { default: t("title"), template: `%s | ${t("title")}` },
    description: t("description"),
  };
};

const LocaleLayout = async ({ children, params }: LocaleLayoutProps) => {
  const locale = await resolveLocale(params);

  return (
    <html lang={locale} dir={LOCALE_DIRECTION[locale]}>
      <body className="antialiased">
        <NextIntlClientProvider>
          <StoreProvider>{children}</StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
};

export default LocaleLayout;
