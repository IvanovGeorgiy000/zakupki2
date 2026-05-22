import { useSyncExternalStore } from "react";
import type { ExcelSpecsResponse, RecommendResult } from "./api/client";

export type AppState = {
  excelData: ExcelSpecsResponse | null;
  result: RecommendResult | null;
  jobId: string | null;
};

const listeners = new Set<() => void>();
let state: AppState = {
  excelData: null,
  result: null,
  jobId: null,
};

const emit = () => {
  for (const listener of listeners) listener();
};

export const getState = () => state;

export const setState = (patch: Partial<AppState>) => {
  state = { ...state, ...patch };
  emit();
};

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
};

export const useAppState = () => useSyncExternalStore(subscribe, getState, getState);
