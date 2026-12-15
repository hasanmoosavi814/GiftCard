import { MESSAGE_LOADERS } from "@i18n/utils/locale.constants";

import type { AppLocale } from "@i18n/types/locale.types";
import type { Messages } from "@i18n/types/messages.types";

export const loadMessages = async (locale: AppLocale): Promise<Messages> =>
  (await MESSAGE_LOADERS[locale]()).default;
