import { useMemo } from "react";
import { encodeQr, qrSvgPath } from "@/lib/qr-code";

/** Black on white with a quiet zone, so every camera reads it. */
export function Qr({ value, label, className }: { value: string; label: string; className?: string }) {
  const qr = useMemo(() => encodeQr(value, "M"), [value]);
  return (
    <svg viewBox={`-3 -3 ${qr.size + 6} ${qr.size + 6}`} role="img" aria-label={label} className={className} shapeRendering="crispEdges">
      <rect x={-3} y={-3} width={qr.size + 6} height={qr.size + 6} fill="#fff" /><path d={qrSvgPath(qr)} fill="#000" />
    </svg>
  );
}
