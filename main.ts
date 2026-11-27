// One-Line Office Jokes — entry program.
// Writes a single office joke (1-199 chars, one line) to /output/entry.txt
// and verifies it by reading it back and comparing sha256 digests.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "This meeting could have been an email, but the email would have needed a meeting to discuss it first.";

// Fail fast at module load: refuse to run at all if the entry line ever
// stops satisfying the gate, instead of writing a bad file first.
function validateGateEarly(text: string): void {
  if ([...text].length > 199 || text.trim().length === 0 || /\r|\n/.test(text)) {
    throw new Error("gate (early): entry line fails the 1-199 char single-line gate");
  }
}
validateGateEarly(ENTRY);

function gate(text: string): void {
  const chars = [...text];
  if (chars.length < 1 || chars.length > 199) {
    throw new Error(`gate: entry must be 1-199 characters, got ${chars.length}`);
  }
  if (text.trim().length === 0) {
    throw new Error("gate: entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("gate: entry must be a single line");
  }
  if (text.startsWith("\uFEFF")) {
    throw new Error("gate: entry must not start with a BOM");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0) as number;
    if (code < 0x20 && ch !== "\t") {
      throw new Error("gate: entry must not contain control characters");
    }
  }
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > 796) {
    throw new Error(`gate: entry must fit in 796 bytes, got ${bytes}`);
  }
  const roundTrip = Buffer.from(text, "utf8").toString("utf8");
  if (roundTrip !== text) {
    throw new Error("gate: entry is not a clean UTF-8 round-trip");
  }
}

function emptyOutputDir(dir: string): void {
  // /output is a mounted directory in the grader sandbox: empty its
  // CONTENTS only, never remove the directory itself.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const name of readdirSync(dir)) {
    rmSync(`${dir}/${name}`, { recursive: true, force: true });
  }
}

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function main(): void {
  gate(ENTRY);
  emptyOutputDir("/output");
  writeFileSync("/output/entry.txt", ENTRY, "utf8");
  const back = readFileSync("/output/entry.txt", "utf8");
  if (back !== ENTRY) {
    throw new Error("verify: read-back does not match the entry");
  }
  if (sha256(back) !== sha256(ENTRY)) {
    throw new Error("verify: sha256 mismatch after read-back");
  }
  console.log(`wrote /output/entry.txt (${[...ENTRY].length} chars, sha256 ${sha256(ENTRY)})`);
}

main();
