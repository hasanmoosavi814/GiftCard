import { fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { readErrorCode } from "@services/helpers/read-error-code";
import { AuthEndpoint } from "@services/enums/auth-endpoint.enum";
import { CSRF_HEADER, API_URL } from "@services/utils/api.constants";
import { ErrorCode } from "@giftcard/types";

import type { ApiQuery } from "@services/types/api.types";
import type { CsrfTokenDto } from "@giftcard/api-client";

const sendRequest: ApiQuery = fetchBaseQuery({
  baseUrl: API_URL,
  credentials: "include",
});

let csrfToken: string | null = null;

export const sendWithCsrf: ApiQuery = async (args, api, extraOptions) => {
  const request = typeof args === "string" ? { url: args } : args;
  if (!request.method || request.method === "GET")
    return sendRequest(request, api, extraOptions);

  const sendMutation = async () => {
    if (!csrfToken) {
      const issued = await sendRequest(AuthEndpoint.CSRF, api, extraOptions);
      if (issued.error) return issued;
      csrfToken = (issued.data as CsrfTokenDto).csrfToken;
    }
    const headers = { ...request.headers, [CSRF_HEADER]: csrfToken };
    return sendRequest({ ...request, headers }, api, extraOptions);
  };

  const result = await sendMutation();
  if (readErrorCode(result.error) !== ErrorCode.CSRF_INVALID) return result;

  csrfToken = null;
  return sendMutation();
};
