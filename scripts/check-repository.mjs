import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const root = JSON.parse(readFileSync("package.json", "utf8"));
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
assert.equal(root.name, "giftcard");
assert.equal(lock.name, root.name);
assert.equal(lock.packages[""].name, root.name);

const files = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);
assert(files.length > 0, "No versioned files to inspect.");

const formerIdentity = new RegExp(
  ["sell", "tory"].join("[-_]?") + "|" + ["st", "front"].join("-"),
  "i",
);
const failures = [];

for (const file of files) {
  const isPrivateEnv =
    /(^|\/)\.env(?:\.|$)/.test(file) && file !== ".env.example";
  if (
    /\.md$/i.test(file) ||
    isPrivateEnv ||
    /(^|\/)\.(?:neon|aws)(?:\/|$)/.test(file)
  ) {
    failures.push(file + ": local-only file");
  }
  if (
    formerIdentity.test(file) ||
    formerIdentity.test(readFileSync(file, "utf8"))
  ) {
    failures.push(file + ": former project identity");
  }
  if (/^(apps|packages)\/[^/]+\/package\.json$/.test(file)) {
    const workspace = JSON.parse(readFileSync(file, "utf8"));
    if (!workspace.name.startsWith("@giftcard/")) {
      failures.push(file + ": incorrect workspace namespace");
    }
  }
}

assert.equal(failures.length, 0, failures.join("\n"));
console.log(
  "Repository publication checks passed for " + files.length + " files.",
);
