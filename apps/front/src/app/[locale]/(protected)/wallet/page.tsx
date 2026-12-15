import { getTranslations } from "next-intl/server";
import { WalletDashboard } from "@components/wallet-dashboard";
import { AccountSummary } from "@components/account-summary";
import { resolveLocale } from "@i18n/helpers/resolve-locale";

import type { LocalePageProps } from "@app/types/page.types";
import type { Metadata } from "next";

export const generateMetadata = async ({
  params,
}: LocalePageProps): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "wallet" });

  return { title: t("title") };
};

const WalletPage = async ({ params }: LocalePageProps) => {
  await resolveLocale(params);
  const t = await getTranslations("wallet");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <AccountSummary />
      </div>
      <WalletDashboard />
    </div>
  );
};

export default WalletPage;
