// src/lib/metadata.mjs
// Project metadata store — a JSON file at the project root that holds
// key/value pairs for downstream tasks to reference.
//
// Exports:
//   - readMetadata() → the full metadata object
//   - writeMetadata(updates) → merges updates into the store and returns the new object
//   - getMetadataKey(key) → reads a single key from the store
//   - setMetadataKey(key, value) → writes a single key and returns the updated value

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const METADATA_PATH = join(
  fileURLToPath(new URL("../../", import.meta.url)),
  "project-metadata.json",
);

const DEFAULT_METADATA = {
  registrar_account_id: null,
};

/**
 * Read the project metadata store from disk.
 * Returns the parsed JSON object, or the default shape if the file
 * does not exist yet.
 */
export async function readMetadata() {
  try {
    const raw = await readFile(METADATA_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") {
      return { ...DEFAULT_METADATA };
    }
    throw err;
  }
}

/**
 * Write updates into the project metadata store.
 * Merges the provided keys into the existing metadata (or the defaults
 * if the file does not exist yet), then writes the result back to disk.
 *
 * @param {Record<string, unknown>} updates - key/value pairs to merge
 * @returns {Promise<Record<string, unknown>>} the full updated metadata object
 */
export async function writeMetadata(updates) {
  const current = await readMetadata();
  const next = { ...current, ...updates };
  await writeFile(METADATA_PATH, JSON.stringify(next, null, 2) + "\n", "utf-8");
  return next;
}

/**
 * Read a single key from the metadata store.
 * @param {string} key
 * @returns {Promise<unknown>}
 */
export async function getMetadataKey(key) {
  const meta = await readMetadata();
  return meta[key];
}

/**
 * Write a single key into the metadata store and return the written value.
 * @param {string} key
 * @param {unknown} value
 * @returns {Promise<unknown>}
 */
export async function setMetadataKey(key, value) {
  const meta = await writeMetadata({ [key]: value });
  return meta[key];
}
