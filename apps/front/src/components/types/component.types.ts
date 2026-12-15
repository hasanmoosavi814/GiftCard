import type { AuthMode } from "@components/enums/auth-mode.enum";
import type { MoneyReceipt } from "@services/types/money.types";
import type { HistoryItemDto } from "@giftcard/api-client";
import type { ComponentProps, ReactNode } from "react";

export type ChildrenProps = { children: ReactNode };

export type ButtonProps = ComponentProps<"button"> & {
  isPending?: boolean;
  isQuiet?: boolean;
};

export type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  action?: ReactNode;
};

export type AuthFormProps = { mode: AuthMode };

export type MoneyState = {
  receipt: MoneyReceipt | null;
  error: unknown;
  isUncertain: boolean;
  isPending: boolean;
  retry: () => Promise<boolean>;
  discard: () => void;
};

export type MoneyFeedbackProps = {
  money: MoneyState;
  successMessage: string;
  pendingMessage: string | null;
};

export type HistoryRowProps = { entry: HistoryItemDto };
