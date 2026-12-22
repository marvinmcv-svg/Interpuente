import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  // Send metadata in <head> to everyone instead of streaming it into the body:
  // browsers ignore a manifest link there, which makes installing the app unreliable.
  htmlLimitedBots: /.*/,
  experimental: {
    // Note pads (strokes with per-point timestamps) are saved through server actions.
    serverActions: { bodySizeLimit: "8mb" },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);

// Lets `next dev` use Cloudflare bindings (OpenNext adapter).
if (process.env.NODE_ENV === "development") {
  import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
}
