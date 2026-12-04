"use client";
import React from "react";
import { scriptIsUrdu } from "@/lib/novelExtras";

export default function NovelBody({ novelText }: { novelText: string }) {
  const handleCopy = (e: React.ClipboardEvent) => {
    e.preventDefault();
  };

  // Episode bodies are Urdu story text; direction still follows the actual
  // script so an English body would never render from the Urdu side.
  const isUrdu = scriptIsUrdu(novelText);

  return (
    <div
      className={`px-5 lg:px-24 text-tertiary text-[19px] leading-9 whitespace-pre-wrap break-words overflow-hidden select-none ${
        isUrdu ? "text-right font-urdu" : "text-left"
      }`}
      dir={isUrdu ? "rtl" : "ltr"}
      lang={isUrdu ? "ur" : "en"}
      onCopy={handleCopy}
      onCut={handleCopy}
      style={{ userSelect: "none" }}
    >
      <p>{novelText}</p>
    </div>
  );
}
