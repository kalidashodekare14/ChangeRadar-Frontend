import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type UiState = {
  sidebarOpen: boolean;
  lastWorkspaceId: string | null;
};

const initialState: UiState = {
  sidebarOpen: true,
  lastWorkspaceId: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setLastWorkspaceId(state, action: PayloadAction<string | null>) {
      state.lastWorkspaceId = action.payload;
    },
  },
});

export const { setSidebarOpen, toggleSidebar, setLastWorkspaceId } = uiSlice.actions;
export default uiSlice.reducer;