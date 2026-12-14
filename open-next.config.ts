import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page is dynamic (auth on each request), so no R2 incremental cache is needed.
export default defineCloudflareConfig();
