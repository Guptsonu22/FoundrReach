import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "unpdf",
    "mammoth",
    "nodemailer",
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
