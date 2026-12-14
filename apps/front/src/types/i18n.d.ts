import type { AppLocale } from "@i18n/types/locale.types";
import type { Messages } from "@i18n/types/messages.types";

declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: Messages;
  }
}
