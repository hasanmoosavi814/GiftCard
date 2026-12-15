import type { ChildrenProps } from "@components/types/component.types";

export const PageFrame = ({ children }: ChildrenProps) => (
  <main
    id="main"
    tabIndex={-1}
    className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 outline-none md:pt-16"
  >
    {children}
  </main>
);
