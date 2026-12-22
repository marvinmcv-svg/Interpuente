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
  // Script files are named after their route, e.g. "app/(app)/page". Cloudflare's asset
  // server redirects paths with parentheses or brackets in a loop, so leave those out.
  webpack(config, { isServer, dev }) {
    if (!isServer && !dev) {
      for (const key of ["filename", "chunkFilename"] as const) {
        const template = config.output[key];
        if (typeof template !== "string") throw new Error(`next.config: output.${key} is no longer a string`);
        config.output[key] = ({ chunk }: { chunk?: { name?: string } }) =>
          chunk?.name ? template.replace("[name]", chunk.name.replace(/[()[\]]/g, "_")) : template;
      }
    }
    return config;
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
