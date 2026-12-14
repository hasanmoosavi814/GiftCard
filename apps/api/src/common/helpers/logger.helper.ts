import { ConsoleLogger } from "@nestjs/common";
import { LOG_LEVELS } from "@common/utils/log.constants";

import type { LogLevel } from "@nestjs/common";

export const createLogger = (logLevels: LogLevel[] = LOG_LEVELS) =>
  new ConsoleLogger({ json: true, flattenParams: true, logLevels });
