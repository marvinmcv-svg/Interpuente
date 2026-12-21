import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default OpenNext Cloudflare config. No incremental cache is needed:
// every page is rendered per request for the signed-in user.
export default defineCloudflareConfig();
