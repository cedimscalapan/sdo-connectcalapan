import { useMemo } from "react";

import { qrPath } from "@/lib/qr";

/** Draws a QR code that holds only the opaque token, and prints the token under it. */
export function QrCode({
  token,
  size = 168,
  label,
}: {
  token: string;
  size?: number;
  label: string;
}) {
  const { size: n, d } = useMemo(() => qrPath(token), [token]);
  return (
    <figure className="flex flex-col items-center gap-2">
      <svg
        role="img"
        aria-label={label}
        width={size}
        height={size}
        viewBox={`-2 -2 ${n + 4} ${n + 4}`}
        className="rounded-xl bg-qr-light text-qr-dark"
        shapeRendering="crispEdges"
      >
        <path d={d} fill="currentColor" />
      </svg>
      <figcaption className="break-all font-mono text-sm tracking-wider text-muted-foreground">
        {token}
      </figcaption>
    </figure>
  );
}
