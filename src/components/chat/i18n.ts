import { createContext, useContext } from "react";
import { useTranslations, type Lang } from "@/i18n/ui";

export type T = ReturnType<typeof useTranslations>;

export const ChatI18n = createContext<{ lang: Lang; t: T } | null>(null);

export function useT() {
  const ctx = useContext(ChatI18n);
  if (!ctx) throw new Error("useT outside ChatI18n");
  return ctx;
}
