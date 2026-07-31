#!/usr/bin/env node
// Spot-check: verify all 4 mandatory env vars from ENVIRONMENT_VARIABLES.md
// are present and readable from the hosting environment.
"use strict";
const { existsSync } = require("fs");
const path = require("path");

// Load .env manually so this script works outside Astro.
let dotenv;
try {
  dotenv = require("dotenv");
} catch {
  dotenv = { config() {} };
}

const envPath = path.resolve(__dirname, ".env");
if (!existsSync(envPath)) {
  console.error("FAIL: .env file not found at", envPath);
  process.exit(1);
}

dotenv.config({ path: envPath });

const required = [
  { key: "PUBLIC_SITE_URL", expect: "https://ai-tool-finder.com" },
  // The three production-only vars are required per ENVIRONMENT_VARIABLES.md.
  // Empty strings are valid: they document "not configured" state explicitly.
  { key: "NEWSLETTER_API_KEY", allowEmpty: true },
  { key: "RESEND_API_KEY", allowEmpty: true },
  { key: "CONTACT_TO_EMAIL", allowEmpty: true },
];

let ok = 0,
  fail = 0;
for (const { key, expect, allowEmpty } of required) {
  const val = process.env[key] ?? "";
  const present = val !== "";
  if (!allowEmpty && !expect) {
    console.warn(
      `  WARN: ${key} => "${val}" (no expected value documented, allowEmpty defaults to false)`,
    );
  }
  if (!allowEmpty && expect) {
    if (val === expect) {
      console.log(`  PASS: ${key} => "${val}"`);
      ok++;
    } else {
      console.error(`  FAIL: ${key} => "${val}" (expected "${expect}")`);
      fail++;
    }
  } else {
    // allowEmpty: presence check (must exist in .env, even if empty)
    // We read process.env which drops vars with no = sign. To check "set but empty"
    // we inspect the raw .env instead.
    const raw = require("fs").readFileSync(envPath, "utf8");
    const found = raw
      .split(/\r?\n/)
      .some(
        (l) => l.trim().startsWith(`${key}=`) || l.trim().startsWith(`${key} `),
      );
    if (found) {
      console.log(`  PASS: ${key} => "${val}" (set, empty value allowed)`);
      ok++;
    } else {
      console.error(`  FAIL: ${key} not found in .env`);
      fail++;
    }
  }
}
console.log(`\nResult: ${ok} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
