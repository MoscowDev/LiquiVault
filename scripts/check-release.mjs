import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root));
const receipt = JSON.parse(read("liquivault-contracts/deployments/testnet.json"));
if (process.argv.includes("--wasm")) {
  for (const [name, expected] of Object.entries(receipt.provenance.wasmSha256)) {
    const file = name.replace(/[A-Z]/g, letter => "_" + letter.toLowerCase());
    const bytes = read(`liquivault-contracts/target/wasm32v1-none/release/${file}.wasm`);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, name);
  }
} else {
  const html = read("liquivault-frontend/out/setup.html").toString().split("<script>")[0];
  const sha = execFileSync("git", ["rev-parse", "HEAD"], {cwd:root, encoding:"utf8"}).trim();
  for (const value of [sha, receipt.runId]) {
    assert.ok(html.includes(">"+value+"</dd>"), "Missing or stale setup metadata for "+value);
  }
}
console.log("Release artifacts match", receipt.runId);
