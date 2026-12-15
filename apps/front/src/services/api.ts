import { createApi } from "@reduxjs/toolkit/query/react";
import { AuthEndpoint } from "@services/enums/auth-endpoint.enum";
import { WalletEndpoint } from "@services/enums/wallet-endpoint.enum";
import { IDEMPOTENCY_HEADER } from "@services/utils/api.constants";
import { MONEY_ENDPOINTS } from "@services/utils/api.constants";
import { sessionQuery } from "@services/helpers/session-query";
import { readReceipt } from "@services/helpers/read-receipt";
import { ApiTag } from "@services/enums/api-tag.enum";

import type { CurrentUserDto, LoginDto } from "@giftcard/api-client";
import type { HistoryPageDto, WalletDto } from "@giftcard/api-client";
import type { MoneyReceipt } from "@services/types/money.types";
import type { MoneyRequest } from "@services/types/money.types";
import type { RegisterDto } from "@giftcard/api-client";

export const api = createApi({
  reducerPath: "api",
  baseQuery: sessionQuery,
  tagTypes: Object.values(ApiTag),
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
    getWallet: build.query<WalletDto, void>({
      query: () => WalletEndpoint.WALLET,
      providesTags: [ApiTag.WALLET],
    }),
    getHistory: build.infiniteQuery<HistoryPageDto, void, string>({
      infiniteQueryOptions: {
        initialPageParam: "",
        getNextPageParam: (page) => page.nextCursor,
        refetchCachedPages: false,
      },
      query: ({ pageParam }) => ({
        url: WalletEndpoint.HISTORY,
        params: pageParam ? { cursor: pageParam } : undefined,
      }),
      providesTags: [ApiTag.HISTORY],
    }),
    moveMoney: build.mutation<MoneyReceipt, MoneyRequest>({
      query: ({ operation, key, body }) => ({
        url: MONEY_ENDPOINTS[operation],
        method: "POST",
        body,
        headers: { [IDEMPOTENCY_HEADER]: key },
      }),
      transformResponse: readReceipt,
      invalidatesTags: (receipt) =>
        receipt ? [ApiTag.WALLET, ApiTag.HISTORY] : [],
    }),
  }),
});

export const {
  useGetCurrentUserQuery,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetWalletQuery,
  useGetHistoryInfiniteQuery,
  useMoveMoneyMutation,
} = api;
