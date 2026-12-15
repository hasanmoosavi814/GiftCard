import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Provider } from "react-redux";

import { loadMessages } from "@i18n/helpers/load-messages";
import type { AppLocale } from "@i18n/types/locale.types";
import { createStore } from "@store/helpers/create-store";

import type { ReactElement } from "react";

export const renderApp = async (
  element: ReactElement,
  locale: AppLocale = "en",
) => {
  const store = createStore();
  const messages = await loadMessages(locale);
  render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Provider store={store}>{element}</Provider>
    </NextIntlClientProvider>,
  );
  return { store, messages };
};
