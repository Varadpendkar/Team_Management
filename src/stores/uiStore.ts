// src/stores/uiStore.ts
import { create } from "zustand";

interface UiState {
  isSidebarCollapsed: boolean;
  activeModal: string | null;
  modalData: any;
  isOnline: boolean;
  isReconnecting: boolean;

  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  openModal: (modalName: string, data?: any) => void;
  closeModal: () => void;
  setIsOnline: (online: boolean) => void;
  setIsReconnecting: (reconnecting: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isSidebarCollapsed: false,
  activeModal: null,
  modalData: null,
  isOnline: true,
  isReconnecting: false,

  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
  openModal: (modalName, data = null) => set({ activeModal: modalName, modalData: data }),
  closeModal: () => set({ activeModal: null, modalData: null }),
  setIsOnline: (online) => set({ isOnline: online }),
  setIsReconnecting: (reconnecting) => set({ isReconnecting: reconnecting }),
}));
