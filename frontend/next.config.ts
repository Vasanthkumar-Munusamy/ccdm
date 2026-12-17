import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/common-qa",
        destination: "/hindus-questions",
        permanent: true,
      },
      {
        source: "/common-qa/:id",
        destination: "/hindus-questions/:id",
        permanent: true,
      },
      {
        source: "/admin/common-qa",
        destination: "/admin/hindus-questions",
        permanent: true,
      },
      {
        source: "/caste-denial-qa",
        destination: "/caste-denial-questions",
        permanent: true,
      },
      {
        source: "/caste-denial-qa/:id",
        destination: "/caste-denial-questions/:id",
        permanent: true,
      },
      {
        source: "/admin/qa",
        destination: "/admin/caste-denial-questions",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
