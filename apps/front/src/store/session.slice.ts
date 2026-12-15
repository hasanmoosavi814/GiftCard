import { createSlice } from "@reduxjs/toolkit";
import { SessionStatus } from "@store/enums/session-status.enum";

import type { PayloadAction } from "@reduxjs/toolkit";
import type { SessionState } from "@store/types/session.types";

const initialState: SessionState = { status: SessionStatus.UNKNOWN };

export const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    statusChanged: (state, { payload }: PayloadAction<SessionStatus>) => {
      state.status = payload;
    },
  },
});

export const { statusChanged } = sessionSlice.actions;
