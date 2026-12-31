import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const receipt = JSON.parse(
  readFileSync(
    new URL(
      "../liquivault-contracts/deployments/testnet.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
function revision() {
  try {
    const git = (...args) =>
      execFileSync("git", args, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    const sha = git("rev-parse", "HEAD");
    return (
      sha +
      (git(
        "status",
        "--porcelain",
        "--",
        ".",
        "../liquivault-sdk",
        ":(exclude)next-env.d.ts",
      )
        ? " (modified)"
        : "")
    );
  } catch {
    const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA;
    return sha && /^[a-f0-9]{40}$/.test(sha) ? sha : "Unavailable";
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_BUILD_REVISION: revision(),
    NEXT_PUBLIC_RECEIPT_ID: receipt.runId,
    NEXT_PUBLIC_RECEIPT_CONTRACTS: JSON.stringify(receipt.contracts),
  },
  reactStrictMode: true,
  output: "export",
  transpilePackages: ["@liquivault/sdk"],
  // Include the sibling SDK in the Turbopack project.
  turbopack: { root: fileURLToPath(new URL("..", import.meta.url)) },
};

export default nextConfig;
