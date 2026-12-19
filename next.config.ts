import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfmake / unpdf / mammoth touch Node APIs; keep them out of the bundler.
  serverExternalPackages: ["pdfmake", "unpdf", "mammoth"],
};

export default nextConfig;
