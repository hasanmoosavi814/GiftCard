import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { resolveLocale } from "@/i18n/resolve-locale";

import { type LocaleParams } from "@/i18n/resolve-locale";

type HomePageProps = {
  params: LocaleParams;
};

const HomePage = async ({ params }: HomePageProps) => {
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
