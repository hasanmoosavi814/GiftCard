import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@components/locale-switcher";
import { resolveLocale } from "@i18n/helpers/resolve-locale";

import type { LocalePageProps } from "@app/types/page.types";

const HomePage = async ({ params }: LocalePageProps) => {
  await resolveLocale(params);
  const t = await getTranslations("home");

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6">
      <LocaleSwitcher />
      <h1 className="text-4xl font-semibold">{t("title")}</h1>
      <p className="text-lg">{t("description")}</p>
    </main>
  );
};

export default HomePage;
