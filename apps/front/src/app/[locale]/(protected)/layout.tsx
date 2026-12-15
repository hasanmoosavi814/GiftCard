import { LogoutButton } from "@components/logout-button";
import { SessionGate } from "@components/session-gate";
import { AppHeader } from "@components/app-header";
import { PageFrame } from "@components/page-frame";
import { resolveLocale } from "@i18n/helpers/resolve-locale";

import type { LocaleLayoutProps } from "@app/types/page.types";

const ProtectedLayout = async ({ children, params }: LocaleLayoutProps) => {
  await resolveLocale(params);

  return (
    <>
      <AppHeader>
        <LogoutButton />
      </AppHeader>
      <PageFrame>
        <SessionGate>{children}</SessionGate>
      </PageFrame>
    </>
  );
};

export default ProtectedLayout;
