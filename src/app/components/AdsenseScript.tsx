"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";

// AdSense Auto Ads must not run on low-value utility screens (download
// steps, auth, dashboard, user pages, studio). Content pages keep ads.
const EXCLUDED = ["/download", "/login", "/checkout", "/dashboard", "/premium", "/u/", "/studio"];

export default function AdsenseScript({ publisherId }: { publisherId: string }) {
  const pathname = usePathname() || "/";
  if (!publisherId || EXCLUDED.some((p) => pathname.startsWith(p))) return null;
  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  );
}
