// Job: Next.js configuration for the Calliope Clew app; stops `next dev` from writing into our AGENTS.md.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next 16 rewrites AGENTS.md during `next dev` and `next build`. That file is ours (Shara and Claude own it).
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
