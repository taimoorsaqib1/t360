"use client";

import React from "react";
import { Button } from "@/components/core/Button";
import { compressImageToDataUrl, type CompressOpts } from "@/lib/image";

/* Secondary-styled button that opens a file picker, compresses the chosen
   image in the browser, and hands back a data URL. No cloud storage needed. */

interface Props {
  onPicked: (dataUrl: string) => void;
  label?: string;
  compressOpts?: CompressOpts;
  onError?: (msg: string) => void;
}

export function ImageUploadButton({ onPicked, label = "Upload image", compressOpts, onError }: Props) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      onPicked(await compressImageToDataUrl(file, compressOpts));
    } catch (ex) {
      onError?.(ex instanceof Error ? ex.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <>
      <input ref={ref} type="file" accept="image/*" onChange={pick} style={{ display: "none" }} />
      <Button
        variant="secondary"
        size="sm"
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
        iconLeft={<i className="fa-solid fa-arrow-up-from-bracket" />}
      >
        {busy ? "Uploading…" : label}
      </Button>
    </>
  );
}
