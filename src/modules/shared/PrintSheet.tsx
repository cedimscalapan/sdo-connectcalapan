import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** Content that appears only on paper. While mounted, printing shows just this sheet. */
export function PrintSheet({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="print-root bg-card text-foreground">{children}</div>,
    document.body,
  );
}
