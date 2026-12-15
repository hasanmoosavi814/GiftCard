import type { AuthMode } from "@components/enums/auth-mode.enum";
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
