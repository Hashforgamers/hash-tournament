"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
declare global { interface Window { BarcodeDetector?: { new (options: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> } } }

/** Reads one frame. Uses the browser's own reader where there is one; iPhones and most laptops use jsQR. */
async function makeReader(): Promise<(video: HTMLVideoElement) => Promise<string | null>> {
  if (window.BarcodeDetector && (await window.BarcodeDetector.getSupportedFormats?.())?.includes("qr_code")) {
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    return async (video) => (await detector.detect(video))[0]?.rawValue || null;
  }
  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return async (video) => {
    const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" })?.data || null;
  };
}

/** The camera, reading QR codes until it is taken away. `onCode` gets every reading; the same code is not repeated while it stays in view. */
export function Scanner({ paused, onCode }: { paused: boolean; onCode: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const latest = useRef({ paused, onCode });
  latest.current = { paused, onCode };
  const [error, setError] = useState("");
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let stream: MediaStream | null = null, stopped = false, timer = 0, seen = "", misses = 0;
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setError("This browser cannot open the camera here. Type the code instead.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.current!.srcObject = stream;
        await video.current!.play();
        const read = await makeReader();
        const tick = async () => {
          if (stopped) return;
          const el = video.current;
          if (el && el.readyState >= 2 && !latest.current.paused) {
            const value = await read(el).catch(() => null);
            if (value && value !== seen) { seen = value; misses = 0; latest.current.onCode(value); } else if (!value && ++misses > 8) seen = "";
          }
          timer = window.setTimeout(tick, 150);
        };
        void tick();
      } catch (cause) {
        const name = (cause as DOMException)?.name;
        if (!stopped) setError(name === "NotAllowedError" ? "Allow the camera for this site in your browser settings, then try again." : name === "NotFoundError" ? "This device has no camera. Type the code instead." : "The camera could not start. Close other apps that use it and try again.");
      }
    };
    void start();
    return () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [turn]);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-rail sm:aspect-[4/3]">
      <video ref={video} muted playsInline aria-label="Camera" className="h-full w-full object-cover" />
      {error ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white"><p role="alert">{error}</p><Button variant="go" onClick={() => { setError(""); setTurn((n) => n + 1); }}>Try the camera again</Button></div>
        : <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 aspect-square h-[62%] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-4 border-go" />}
    </div>
  );
}
