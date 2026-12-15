import { TextDirection } from "@i18n/enums/text-direction.enum";

import type { AppLocale } from "@i18n/types/locale.types";
import type { Messages } from "@i18n/types/messages.types";

export const LOCALE_DIRECTION = {
  en: TextDirection.LTR,
  ar: TextDirection.RTL,
} as const satisfies Record<AppLocale, TextDirection>;

export const MESSAGE_LOADERS = {
  en: () => import("@i18n/messages/en"),
  ar: () => import("@i18n/messages/ar"),
} satisfies Record<AppLocale, () => Promise<{ default: Messages }>>;

export const LEFT_TO_RIGHT_ISOLATE = "⁦";
export const POP_DIRECTIONAL_ISOLATE = "⁩";
