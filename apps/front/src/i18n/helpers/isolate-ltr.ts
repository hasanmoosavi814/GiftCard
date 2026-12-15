import { LEFT_TO_RIGHT_ISOLATE } from "@i18n/utils/locale.constants";
import { POP_DIRECTIONAL_ISOLATE } from "@i18n/utils/locale.constants";

export const isolateLtr = (text: string): string =>
  `${LEFT_TO_RIGHT_ISOLATE}${text}${POP_DIRECTIONAL_ISOLATE}`;
