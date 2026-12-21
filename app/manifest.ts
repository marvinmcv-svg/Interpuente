import type { MetadataRoute } from "next";

// TODO(marvin): logo — replace the placeholder icons in public/icons.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "InterPuente",
    short_name: "InterPuente",
    description: "Medical interpreter training, Spanish ⇄ English. Practice only.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#3fae2a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
