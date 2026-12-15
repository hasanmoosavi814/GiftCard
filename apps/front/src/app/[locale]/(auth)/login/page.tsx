import { TEXT_LINK_STYLE } from "@components/utils/style.constants";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@i18n/helpers/resolve-locale";
import { AuthForm } from "@components/auth-form";
import { AuthMode } from "@components/enums/auth-mode.enum";
import { AppRoute } from "@app/enums/app-route.enum";
import { SignInReason } from "@app/enums/sign-in-reason.enum";
import { Link } from "@i18n/navigation";

import type { LocalePageProps, LoginPageProps } from "@app/types/page.types";
import type { Metadata } from "next";

export const generateMetadata = async ({
  params,
}: LocalePageProps): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "auth.login" });

  return { title: t("title") };
};

const LoginPage = async ({ params, searchParams }: LoginPageProps) => {
  await resolveLocale(params);
  const t = await getTranslations("auth.login");
  const { reason } = await searchParams;

  return (
    <>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      {reason === SignInReason.REQUIRED ? (
        <p role="status" className="rounded-sm bg-light-gray px-3 py-2">
          {t("required")}
        </p>
      ) : null}
      <AuthForm mode={AuthMode.LOGIN} />
      <p>
        {t("otherQuestion")}{" "}
        <Link href={AppRoute.REGISTER} className={TEXT_LINK_STYLE}>
          {t("otherAction")}
        </Link>
      </p>
    </>
  );
};

export default LoginPage;
