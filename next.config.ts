import type { NextConfig } from "next";

// Für Vorschau-Deployments: Seiten sollen nicht in Suchmaschinen erscheinen.
const noIndex = process.env.NOINDEX === "1";

const config: NextConfig = {
  poweredByHeader: false,
  // Das CSS ist klein. In der Seite selbst spart es eine Anfrage vor dem ersten Bild.
  experimental: { inlineCss: true },
  agentRules: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "geolocation=(), camera=(), microphone=()" },
          ...(noIndex ? [{ key: "X-Robots-Tag", value: "noindex" }] : []),
        ],
      },
    ];
  },
};

export default config;
