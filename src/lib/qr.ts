import qrcode from "qrcode-generator";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Turns 12 numbers into a token such as "K7QM-2HXD-9RTB". */
export function tokenFrom(next: () => number): string {
  let out = "";
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) out += "-";
    out += ALPHABET[Math.floor(next() * ALPHABET.length)] ?? "A";
  }
  return out;
}

/**
 * A new opaque random token. QR codes hold only this: never a name, contact
 * detail or document content. Call it from event handlers, not at module scope.
 */
export function newToken(): string {
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  let i = 0;
  return tokenFrom(() => (bytes[i++] ?? 0) / 4294967296);
}

/** The QR matrix for a token as one SVG path, plus its size in modules. */
export function qrPath(token: string): { size: number; d: string } {
  const qr = qrcode(0, "M");
  qr.addData(token);
  qr.make();
  const size = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    }
  }
  return { size, d };
}
