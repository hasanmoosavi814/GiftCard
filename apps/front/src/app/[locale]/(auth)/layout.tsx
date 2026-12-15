import { SessionReset } from "@components/session-reset";
import { AppHeader } from "@components/app-header";
import { PageFrame } from "@components/page-frame";
import { resolveLocale } from "@i18n/helpers/resolve-locale";

import type { LocaleLayoutProps } from "@app/types/page.types";

const AuthLayout = async ({ children, params }: LocaleLayoutProps) => {
  await resolveLocale(params);

  return (
    <>
      <SessionReset />
      <AppHeader />
      <PageFrame>
        <div className="mx-auto flex max-w-sm flex-col gap-6">{children}</div>
      </PageFrame>
    </>
  );
};

export default AuthLayout;
