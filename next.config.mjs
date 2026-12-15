/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Docker image uses the standalone server; Render's native Node runtime
  // builds normally and starts with `next start`.
  ...(process.env.BUILD_STANDALONE === "true" ? { output: "standalone" } : {}),
};

export default nextConfig;
