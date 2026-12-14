import type { AppLocale } from "@/i18n/routing";
import type { Messages } from "./en";

const MESSAGE_LOADERS = {
  en: () => import("./en"),
  ar: () => import("./ar"),
} satisfies Record<AppLocale, () => Promise<{ default: Messages }>>;

export const loadMessages = async (locale: AppLocale): Promise<Messages> =>
  (await MESSAGE_LOADERS[locale]()).default;
