import { TEXT_LINK_STYLE } from "@components/utils/style.constants";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@i18n/helpers/resolve-locale";
import { AuthForm } from "@components/auth-form";
import { AuthMode } from "@components/enums/auth-mode.enum";
import { AppRoute } from "@app/enums/app-route.enum";
import { Link } from "@i18n/navigation";

import type { LocalePageProps } from "@app/types/page.types";
import type { Metadata } from "next";

export const generateMetadata = async ({
  params,
}: LocalePageProps): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "auth.register" });

  return { title: t("title") };
};

const RegisterPage = async ({ params }: LocalePageProps) => {
  await resolveLocale(params);
  const t = await getTranslations("auth.register");

  return (
    <>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p>{t("description")}</p>
      <AuthForm mode={AuthMode.REGISTER} />
      <p>
        {t("otherQuestion")}{" "}
        <Link href={AppRoute.LOGIN} className={TEXT_LINK_STYLE}>
          {t("otherAction")}
        </Link>
      </p>
    </>
  );
};

export default RegisterPage;
