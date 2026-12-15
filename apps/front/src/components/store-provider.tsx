"use client";

import { createStore } from "@store/helpers/create-store";
import { Provider } from "react-redux";
import { useState } from "react";

import type { ChildrenProps } from "@components/types/component.types";

export const StoreProvider = ({ children }: ChildrenProps) => {
  const [store] = useState(createStore);

  return <Provider store={store}>{children}</Provider>;
};
