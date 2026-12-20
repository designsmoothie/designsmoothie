import type { NextConfig } from "next";

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const journalRoutes: Record<string, string> = JSON.parse(
  readFileSync(join(process.cwd(), "journal-routes.json"), "utf8")
);

const media: Record<string, string> = JSON.parse(
  readFileSync(join(process.cwd(), "journal-media", "manifest.json"), "utf8")
);

// Keep the journal's original web files outside the Next.js bundle.
// Archives contain images, typefaces and their licences only.
function installJournalMedia() {
  const dest = join(process.cwd(), "public", "ds-journal", "assets");
  const stamp = join(dest, ".installed");
  const version = createHash("sha256").update(JSON.stringify(media)).digest("hex");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === version) return;
  mkdirSync(dest, { recursive: true });
  for (const [name, digest] of Object.entries(media)) {
    const file = join(process.cwd(), "journal-media", name);
    if (createHash("sha256").update(readFileSync(file)).digest("hex") !== digest) {
      throw new Error("Incomplete Design Smoothie media archive " + name);
    }
    execFileSync("tar", ["-xf", file, "-C", dest]);
  }
  writeFileSync(stamp, version);
}

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: "/admin/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }];
  },
  // Keep older links working after retiring the standalone inquiry form.
  async redirects() {
    return [
      { source: "/work/thief", destination: "/work/wolhwasu", permanent: true },
      { source: "/contact", destination: "/project-inquiry", permanent: true },
    ];
  },
  // Exact journal URLs only. The CMS, existing project links and APIs stay in Next.js.
  async rewrites() {
    installJournalMedia();
    return {
      beforeFiles: Object.entries(journalRoutes).map(([source, destination]) => ({ source, destination })),
      afterFiles: [],
      fallback: [],
    };
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "vkevvwmysuggbnkjdfis.supabase.co",
      },
    ],
  },
};

export default nextConfig;