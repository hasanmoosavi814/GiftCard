import { MAIN_BUTTON_STYLE } from "@components/utils/style.constants";
import { QUIET_BUTTON_STYLE } from "@components/utils/style.constants";
import { BUTTON_STYLE } from "@components/utils/style.constants";
import { cn } from "@giftcard/ui";

import type { ButtonProps } from "@components/types/component.types";

export const Button = ({
  isPending = false,
  isQuiet = false,
  type = "button",
  className,
  disabled,
  children,
  ...props
}: ButtonProps) => (
  <button
    type={type}
    disabled={disabled || isPending}
    aria-busy={isPending}
    className={cn(
      BUTTON_STYLE,
      isQuiet ? QUIET_BUTTON_STYLE : MAIN_BUTTON_STYLE,
      className,
    )}
    {...props}
  >
    {isPending ? (
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
      />
    ) : null}
    {children}
  </button>
);
