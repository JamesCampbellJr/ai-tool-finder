// Central registry of affiliate links (spec §3.2). This is the single swap point
// for affiliate IDs — components MUST route through getAffiliateLink(), never build
// URLs inline.
//
// URLs themselves are injected at build time from an EXTERNAL, MCP-writable config
// so this file stays committable while per-deployment referral IDs live outside
// source control (see MONETIZATION.md):
//   1. affiliate-links.local.json  (written by the filesystem/MCP agent)
//   2. AFFILIATE_LINKS_OVERRIDE env var (JSON) — for CI / secret injection
// Resolution order: defaults < local file < env. Every URL is validated as an
// absolute http(s) URL; anything else falls back to placeholder mode ("#") so a
// bad/malicious override can never break the build or inject javascript:.
import type { AffiliateProgram } from "../lib/types";

export interface AffiliateLink {
  key: string; // matches tools.affiliateKey, e.g. "jasper"
  program: AffiliateProgram;
  url: string; // full affiliate URL w/ ID; "" = placeholder mode
  label: string; // CTA text, e.g. "Try Jasper Free"
}

// Default registry. `url: ''` = placeholder mode (CTA renders disabled until a
// real URL is supplied via the external config above).
export const affiliateLinks: Record<string, AffiliateLink> = {
  jasper: {
    key: "jasper",
    program: "recurring",
    url: "",
    label: "Try Jasper Free",
  },
  "copy-ai": {
    key: "copy-ai",
    program: "recurring",
    url: "",
    label: "Try Copy.ai Free",
  },
  writesonic: {
    key: "writesonic",
    program: "recurring",
    url: "",
    label: "Try Writesonic",
  },
  rytr: { key: "rytr", program: "one-time", url: "", label: "Try Rytr" },
  midjourney: {
    key: "midjourney",
    program: "recurring",
    url: "",
    label: "Join Midjourney",
  },
  "stable-diffusion": {
    key: "stable-diffusion",
    program: "cpa",
    url: "",
    label: "Get Stable Diffusion",
  },
  runway: { key: "runway", program: "recurring", url: "", label: "Try Runway" },
  "github-copilot": {
    key: "github-copilot",
    program: "recurring",
    url: "",
    label: "Try GitHub Copilot",
  },
  cursor: { key: "cursor", program: "recurring", url: "", label: "Try Cursor" },
  elevenlabs: {
    key: "elevenlabs",
    program: "recurring",
    url: "",
    label: "Try ElevenLabs",
  },
  murf: { key: "murf", program: "one-time", url: "", label: "Try Murf" },
  notion: {
    key: "notion",
    program: "recurring",
    url: "",
    label: "Try Notion AI",
  },
  mem: { key: "mem", program: "recurring", url: "", label: "Try Mem" },
  jasperchat: {
    key: "jasperchat",
    program: "recurring",
    url: "",
    label: "Try Jasper",
  },
  perplexity: {
    key: "perplexity",
    program: "recurring",
    url: "",
    label: "Try Perplexity",
  },
  elicit: { key: "elicit", program: "cpa", url: "", label: "Try Elicit" },
};

// ---------------------------------------------------------------------------
// External, configurable URL injection (production-ready)
// ---------------------------------------------------------------------------

type LinkOverride = { url?: string; label?: string };

// Loads affiliate-links.local.json if present (written by the filesystem/MCP
// agent). Missing file -> {} (graceful; build still works in placeholder mode).
const localMods = import.meta.glob("./affiliate-links.local.json", {
  eager: true,
  import: "default",
}) as Record<string, Record<string, LinkOverride> | undefined>;
const localOverrides: Record<string, LinkOverride> =
  Object.values(localMods)[0] ?? {};

// Optional JSON env override (CI / secret injection). Set AFFILIATE_LINKS_OVERRIDE
// to a JSON object keyed by affiliate key. This runs at build time (server), so we
// read it from process.env (not import.meta.env, which only exposes PUBLIC_ vars).
// e.g.  AFFILIATE_LINKS_OVERRIDE='{"jasper":{"url":"https://..."}}'
function loadEnvOverrides(): Record<string, LinkOverride> {
  const raw = process.env.AFFILIATE_LINKS_OVERRIDE;
  if (!raw || typeof raw !== "string") return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, LinkOverride>)
      : {};
  } catch {
    console.warn(
      "[monetization] AFFILIATE_LINKS_OVERRIDE is not valid JSON; ignoring.",
    );
    return {};
  }
}
const envOverrides = loadEnvOverrides();

// Later sources win: defaults < local file < env.
const overrides: Record<string, LinkOverride> = {
  ...localOverrides,
  ...envOverrides,
};

// Only allow safe, absolute http(s) URLs. Anything else falls back to placeholder
// so a bad/malicious override can never break the build or inject javascript:.
function isSafeUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** True when a real (non-placeholder) URL is configured for `key`. */
export function isConfigured(key: string): boolean {
  const base = affiliateLinks[key];
  const o = overrides[key];
  const url = o?.url && o.url.length ? o.url : base?.url;
  return Boolean(url && url.length > 0 && url !== "#");
}

/** Components call this, never build URLs inline (spec §3.2). */
export function getAffiliateLink(key: string): AffiliateLink {
  const base = affiliateLinks[key] ?? {
    key,
    program: "recurring" as AffiliateProgram,
    url: "#",
    label: "Visit site",
  };
  const o = overrides[key];
  let url = o?.url && o.url.length ? o.url : base.url;
  const label = o?.label ?? base.label;
  if (url && url !== "#" && !isSafeUrl(url)) {
    console.warn(
      `[monetization] affiliate "${key}" resolved to unsafe URL "${url}"; using placeholder.`,
    );
    url = "";
  }
  return { ...base, url: url && url.length ? url : "#", label };
}

/** Ops/monitoring helper: how many links are live vs still in placeholder mode. */
export function affiliateConfigStatus() {
  const keys = Object.keys(affiliateLinks);
  const configured = keys.filter((k) => isConfigured(k));
  return {
    total: keys.length,
    configured: configured.length,
    pending: keys.filter((k) => !isConfigured(k)),
  };
}
