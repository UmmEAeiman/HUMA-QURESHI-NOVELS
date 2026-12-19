"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";

// AdSense Auto Ads must not run on low-value utility screens (download
// steps, auth, dashboard, user pages, studio). Content pages keep ads.
const ALLOWED = ["/novel", "/pdf", "/about", "/contact", "/writer", "/privacypolicy", "/terms"];

export default function AdsenseScript({ publisherId }: { publisherId: string }) {
  const pathname = usePathname() || "/";
  if (!publisherId || !(pathname === "/" || ALLOWED.some((p) => pathname === p || pathname.startsWith(p + "/")))) return null;
  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  );
}
