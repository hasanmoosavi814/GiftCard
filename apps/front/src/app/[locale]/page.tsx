import { MAIN_BUTTON_STYLE } from "@components/utils/style.constants";
import { QUIET_BUTTON_STYLE } from "@components/utils/style.constants";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@i18n/helpers/resolve-locale";
import { BUTTON_STYLE } from "@components/utils/style.constants";
import { AppHeader } from "@components/app-header";
import { PageFrame } from "@components/page-frame";
import { AppRoute } from "@app/enums/app-route.enum";
import { Link } from "@i18n/navigation";
import { cn } from "@giftcard/ui";

import type { LocalePageProps } from "@app/types/page.types";

const HomePage = async ({ params }: LocalePageProps) => {
  await resolveLocale(params);
  const t = await getTranslations("home");

  return (
    <>
      <AppHeader />
      <PageFrame>
        <div className="flex max-w-xl flex-col gap-6">
          <h1 className="text-4xl font-bold text-balance">{t("title")}</h1>
          <p className="text-lg">{t("description")}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={AppRoute.REGISTER}
              className={cn(BUTTON_STYLE, MAIN_BUTTON_STYLE)}
            >
              {t("register")}
            </Link>
            <Link
              href={AppRoute.LOGIN}
              className={cn(BUTTON_STYLE, QUIET_BUTTON_STYLE)}
            >
              {t("login")}
            </Link>
          </div>
        </div>
      </PageFrame>
    </>
  );
};

export default HomePage;
