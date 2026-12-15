import { configureStore } from "@reduxjs/toolkit";
import { sessionSlice } from "@store/session.slice";
import { api } from "@services/api";

export const createStore = () =>
  configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      [sessionSlice.name]: sessionSlice.reducer,
    },
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
