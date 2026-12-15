import { FOCUS_STYLE } from "@components/utils/style.constants";
import { CircleAlert } from "lucide-react";
import { cn } from "@giftcard/ui";

import type { TextFieldProps } from "@components/types/component.types";

export const TextField = ({
  id,
  label,
  name,
  hint,
  error,
  action,
  className,
  ...props
}: TextFieldProps) => {
  const fieldId = id ?? name;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint && hintId, error && errorId]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldId} className="font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={fieldId}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={cn(
            "min-h-11 w-full min-w-0 rounded-sm border border-darkest-gray bg-input px-3 text-base aria-invalid:border-error",
            FOCUS_STYLE,
            className,
          )}
          {...props}
        />
        {action}
      </div>
      {hint ? (
        <p id={hintId} className="text-sm text-super-dark-gray">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-center gap-1 text-sm text-error">
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
};
