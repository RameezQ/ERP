/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build will continue with warnings but fail on actual errors
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    optimizePackageImports: ["@heroui/react", "framer-motion", "lucide-react"],
    esmExternals: true,
  },
  // Core configuration
  serverExternalPackages: ["mongoose"],
  // Force static exports for problematic routes
  trailingSlash: false,

  // Turbopack configuration (moved to top level as now stable in Next.js 15)
  turbopack: {
    // Configuration for resolving aliases
    resolveAlias: {
      // Add any module aliases here if needed
    },
    // Rules for processing different file types
    rules: {
      // Example: "*.svg": ["@svgr/webpack", "url-loader"],
    },
  },
  // Image configuration for external domains
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "https",
        hostname: "spix-bucket.s3.ap-southeast-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "mar-gms.s3.ap-southeast-1.amazonaws.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: "/dashboard",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,OPTIONS,PATCH,DELETE,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
