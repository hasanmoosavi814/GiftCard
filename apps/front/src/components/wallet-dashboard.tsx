"use client";

import { useGetCurrentUserQuery } from "@services/api";
import { UserRole } from "@services/enums/user-role.enum";
import { useTranslations } from "next-intl";
import { TransferForm } from "@components/transfer-form";
import { BalanceCard } from "@components/balance-card";
import { HistoryList } from "@components/history-list";
import { TopUpForm } from "@components/top-up-form";

export const WalletDashboard = () => {
  const t = useTranslations("wallet");
  const { data: user } = useGetCurrentUserQuery();
  if (!user) return null;
  if (user.role === UserRole.ADMIN)
    return <p className="max-w-prose">{t("adminNotice")}</p>;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="md:col-span-2">
        <BalanceCard />
      </div>
      <TopUpForm />
      <TransferForm />
      <div className="md:col-span-2">
        <HistoryList />
      </div>
    </div>
  );
};
