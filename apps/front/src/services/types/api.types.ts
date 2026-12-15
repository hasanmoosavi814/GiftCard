import type { FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { BaseQueryApi, BaseQueryFn } from "@reduxjs/toolkit/query";

export type ApiQuery = BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
>;

export type SendRequest = (args: string | FetchArgs) => ReturnType<ApiQuery>;

export type { BaseQueryApi };
