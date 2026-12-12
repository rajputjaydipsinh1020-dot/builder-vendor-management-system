"use client";
import type { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { parseHouseCode } from "@/lib/house-code";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Opens the phone camera, reads a house QR code (bare House ID or this app's
 * /vendor/find link), then shows that house, or hands the House ID to onCode (the "New invoice" drawer).
 */
export function QrScanner({ onCode }: { onCode?: (code: string) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  // An effect event: a new onCode from the parent must not restart the camera.
  const found = useEffectEvent((code: string) => {
    if (onCode) onCode(code);
    else router.push(`/vendor/find?code=${code}`);
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let handled = false;
    let scanner: Html5Qrcode | null = null;

    async function start() {
      // Loaded only when needed, and only in the browser.
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      scanner = new Html5Qrcode("qr-reader");
      await scanner.start(
        { facingMode: "environment" }, // the back camera
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (text) => {
          if (handled) return; // the camera reports the same code many times
          const code = parseHouseCode(text, window.location.host);
          if (!code) {
            setMessage("This QR code is not a house QR code.");
            return;
          }
          handled = true;
          setOpen(false);
          found(code);
        },
        undefined,
      );
    }

    const started = start().catch(() => {
      setMessage("Could not open the camera. Allow camera access, use HTTPS, or type the House ID.");
    });

    // Cleanup: always release the camera when the scanner closes.
    return () => {
      cancelled = true;
      started
        .then(async () => {
          if (scanner?.isScanning) await scanner.stop();
          scanner?.clear();
        })
        .catch(() => {});
    };
  }, [open]);

  return (
    <div className="space-y-3">
      <Button type="button" variant={open ? "outline" : "default"} className="w-full sm:w-auto" aria-expanded={open}
        onClick={() => { setMessage(""); setOpen(!open); }}>
        {open ? <CameraOff aria-hidden /> : <Camera aria-hidden />}
        {open ? "Stop camera" : "Scan QR code"}
      </Button>
      {message && (
        <Alert variant="destructive" className="border-destructive/25 bg-danger-soft text-danger-ink">
          <CircleAlert aria-hidden />
          <AlertDescription className="text-danger-ink">{message}</AlertDescription>
        </Alert>
      )}
      {open && <div id="qr-reader" className="max-w-sm overflow-hidden rounded-xl border-2 border-dashed border-input bg-muted" />}
    </div>
  );
}
