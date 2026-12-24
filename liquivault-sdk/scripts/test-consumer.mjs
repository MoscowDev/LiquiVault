import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "liquivault-consumer-"));
const npm = process.env.npm_execpath;
const run = (args) =>
  execFileSync(process.execPath, args, { cwd: dir, stdio: "inherit" });

try {
  execFileSync(process.execPath, [npm, "pack", "--pack-destination", dir], {
    stdio: "inherit",
  });
  const filename = readdirSync(dir).find((name) => name.endsWith(".tgz"));
  if (!filename) throw Error("npm pack produced no tarball");
  writeFileSync(join(dir, "package.json"), '{"private":true}');
  run([
    npm,
    "install",
    "--ignore-scripts",
    "--prefer-offline",
    "--no-audit",
    "--no-fund",
    "./" + filename,
  ]);
  for (const mode of ["m", "c"]) {
    const file = "consumer." + mode;
    const load =
      mode === "m"
        ? 'import * as sdk from "@liquivault/sdk";'
        : 'import sdk = require("@liquivault/sdk");';
    writeFileSync(
      join(dir, file + "ts"),
      load +
        "\nconst tier: sdk.RiskTier = sdk.RiskTier.TierA;\n" +
        'if (tier !== "TierA" || typeof sdk.LiquiVaultSDK !== "function" || typeof sdk.decodeLiquiVaultEvent !== "function") throw Error("Invalid SDK exports");',
    );
    run([
      resolve("node_modules/typescript/bin/tsc"),
      "--module",
      "NodeNext",
      "--target",
      "ES2022",
      "--strict",
      "--skipLibCheck",
      file + "ts",
    ]);
    run([file + "js"]);
  }
  console.log("Packed SDK passed ESM and CommonJS consumer checks.");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
