import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "unpdf",
    "mammoth",
    "nodemailer",
  ],
  outputFileTracingExcludes: {
    "/api/**": [
      "./node_modules/onnxruntime-node/**",
      "./node_modules/sharp/**",
    ],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
