// Job: Next.js configuration for the Calliope Clew app; stops `next dev` from writing into our AGENTS.md and sets the Content-Security-Policy header.
import type { NextConfig } from "next";
import { cspHeader } from "./lib/csp.js";
const nextConfig: NextConfig = {
  // Next 16 rewrites AGENTS.md during `next dev` and `next build`. That file is ours (Shara and Claude own it).
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The backend URL is fixed when the app builds; Amplify and `local run` set it for the build.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: cspHeader(process.env.AMPLIFY_BACKEND_URL) }] }];
  },
};
export default nextConfig;
