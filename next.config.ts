import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't advertise the framework/version in every response.
  poweredByHeader: false,
  // @ffmpeg-installer/ffmpeg's index.js does a dynamic `require()` to pick
  // the platform binary package — Next's bundler can't statically resolve
  // that and fails the build (D-046). Opting it out of bundling falls back
  // to native Node `require`, which handles it fine.
  serverExternalPackages: ["@ffmpeg-installer/ffmpeg"],
  // Batas bawaan Server Action 1 MB: rekaman Speaking > 1 menit gagal terunggah.
  // Batas per berkas tetap diperiksa di masing-masing action (15 MB).
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
  async headers() {
    return [
      {
        // Listening MP3s (public/audio) are static and only change when the
        // content team regenerates them. Next serves public/ files with
        // `max-age=0` by default, which made the browser re-validate every
        // passage on every visit. One week + background revalidation keeps
        // replays instant while still picking up a regenerated file.
        source: "/audio/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
