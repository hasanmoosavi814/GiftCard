"use client";

import { useGetCurrentUserQuery } from "@services/api";
import { useTranslations } from "next-intl";

export const AccountSummary = () => {
  const t = useTranslations("wallet");
  const { data: user } = useGetCurrentUserQuery();
  if (!user) return null;

  return (
    <p className="text-super-dark-gray">
      {t.rich("signedInAs", {
        account: () => (
          <bdi className="inline-block max-w-full font-medium wrap-anywhere text-primary">
            {user.email}
          </bdi>
        ),
      })}
    </p>
  );
};
