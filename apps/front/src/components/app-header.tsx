import { TEXT_LINK_STYLE } from "@components/utils/style.constants";
import { LocaleSwitcher } from "@components/locale-switcher";
import { useTranslations } from "next-intl";
import { AppRoute } from "@app/enums/app-route.enum";
import { Link } from "@i18n/navigation";
import { cn } from "@giftcard/ui";

import type { ChildrenProps } from "@components/types/component.types";

export const AppHeader = ({ children }: Partial<ChildrenProps>) => {
  const t = useTranslations("header");

  return (
    <header>
      <a
        href="#main"
        className="sr-only rounded-sm bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:start-4 focus:top-4"
      >
        {t("skip")}
      </a>
      <p className="bg-primary px-4 py-2 text-center text-sm text-primary-foreground">
        {t("demoNotice")}
      </p>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link
          href={AppRoute.HOME}
          className={cn(
            TEXT_LINK_STYLE,
            "me-auto inline-flex min-h-11 items-center text-xl font-bold no-underline",
          )}
        >
          GiftCard
        </Link>
        <LocaleSwitcher />
        {children}
      </div>
    </header>
  );
};
