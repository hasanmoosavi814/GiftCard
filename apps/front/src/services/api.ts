import { createApi } from "@reduxjs/toolkit/query/react";
import { AuthEndpoint } from "@services/enums/auth-endpoint.enum";
import { sessionQuery } from "@services/helpers/session-query";

import type { CurrentUserDto, LoginDto } from "@giftcard/api-client";
import type { RegisterDto } from "@giftcard/api-client";

export const api = createApi({
  reducerPath: "api",
  baseQuery: sessionQuery,
  endpoints: (build) => ({
    getCurrentUser: build.query<CurrentUserDto, void>({
      query: () => AuthEndpoint.ME,
    }),
    register: build.mutation<CurrentUserDto, RegisterDto>({
      query: (body) => ({ url: AuthEndpoint.REGISTER, method: "POST", body }),
    }),
    login: build.mutation<CurrentUserDto, LoginDto>({
      query: (body) => ({ url: AuthEndpoint.LOGIN, method: "POST", body }),
    }),
    logout: build.mutation<null, void>({
      query: () => ({ url: AuthEndpoint.LOGOUT, method: "POST" }),
    }),
  }),
});

export const {
  useGetCurrentUserQuery,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
} = api;
