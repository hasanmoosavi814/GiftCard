"use client";

import { useGetCurrentUserQuery } from "@services/api";
import { useTranslations } from "next-intl";

export const AccountSummary = () => {
  const t = useTranslations("wallet");
  const { data: user } = useGetCurrentUserQuery();
  if (!user) return null;

  return (
    <div className="rounded-theme flex flex-col gap-2 border border-border-gray p-6">
      <p>
        {t.rich("signedInAs", {
          account: () => (
            <bdi className="inline-block max-w-full font-medium wrap-anywhere">
              {user.email}
            </bdi>
          ),
        })}
      </p>
      <p className="text-super-dark-gray">{t("pending")}</p>
    </div>
  );
};
