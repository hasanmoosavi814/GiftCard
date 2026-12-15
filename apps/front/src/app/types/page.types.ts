import type { LocaleParams } from "@i18n/types/locale.types";
import type { ReactNode } from "react";

export type LocalePageProps = { params: LocaleParams };

export type LoginPageProps = LocalePageProps & {
  searchParams: Promise<{ reason?: string | string[] }>;
};

export type LocaleLayoutProps = LocalePageProps & { children: ReactNode };
