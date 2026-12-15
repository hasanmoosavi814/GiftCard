import { CircleAlert } from "lucide-react";

import type { ChildrenProps } from "@components/types/component.types";

export const FormAlert = ({ children }: ChildrenProps) => (
  <p
    role="alert"
    className="flex items-start gap-2 rounded-sm border border-error px-3 py-2 text-error"
  >
    <CircleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
    {children}
  </p>
);
