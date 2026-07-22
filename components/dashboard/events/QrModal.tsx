"use client";

import React from "react";
import QRCode from "qrcode";
import { Modal, BtnGhost } from "./ui";

/* Shows a scannable QR code for a URL, with a download button. Generated fully
   in the browser (no external service). */
export function QrModal({ url, label, onClose }: { url: string; label: string; onClose: () => void }) {
  const [dataUrl, setDataUrl] = React.useState("");

  React.useEffect(() => {
    QRCode.toDataURL(url, { width: 320, margin: 2, errorCorrectionLevel: "M" })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [url]);

  return (
    <Modal title={`QR code, ${label}`} onClose={onClose} width={380} footer={<BtnGhost onClick={onClose}>Close</BtnGhost>}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl} alt={`QR code for ${label}`} style={{ width: 240, height: 240, borderRadius: 12, border: "1px solid var(--border-subtle)" }} />
        ) : (
          <div style={{ width: 240, height: 240, display: "grid", placeItems: "center", color: "var(--text-muted)", fontFamily: "var(--font-body)", fontSize: 13 }}>Generating...</div>
        )}
        <p style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--text-muted)", margin: 0, textAlign: "center", wordBreak: "break-all", maxWidth: 300 }}>{url}</p>
        {dataUrl && (
          <a href={dataUrl} download={`${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-qr.png`} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "var(--t360-blue)", color: "#fff", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13.5, padding: "9px 18px", borderRadius: "var(--radius-pill)", textDecoration: "none" }}>
            <i className="fa-solid fa-download" style={{ fontSize: 12 }} /> Download PNG
          </a>
        )}
      </div>
    </Modal>
  );
}
