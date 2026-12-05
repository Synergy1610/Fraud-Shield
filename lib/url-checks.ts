import { MAX_URLS } from "./constants";
import type { UrlCheck, UrlSignal } from "./schemas";

const SHORTENER_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "tiny.cc",
  "lnkd.in",
  "rebrand.ly",
]);

// TLDs with a high share of abuse in public reporting. This is a heuristic,
// not a statement that every site on the TLD is malicious.
const HIGH_ABUSE_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "live",
  "fit",
  "gq",
  "tk",
  "ml",
  "cf",
  "ga",
  "work",
  "zip",
  "mov",
  "icu",
  "cam",
  "rest",
  "buzz",
  "monster",
  "sbs",
  "cfd",
  "lat",
  "lol",
  "best",
  "buzz",
  "quest",
  "cyou",
]);

const CREDENTIAL_WORDS =
  /(login|signin|sign-in|verify|verification|secure|account|update|kyc|otp|wallet|gift|prize|claim|reward|refund|payment|invoice|delivery)/i;

function normalize(raw: string): string | null {
  let candidate = raw.trim().replace(/[),.;:!?'"\]}]+$/g, "");
  if (!candidate) return null;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const url = new URL(candidate);
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function extractUrls(text: string): string[] {
  const found: string[] = [];
  let working = text;

  const withScheme = /https?:\/\/[^\s<>"'`]+/gi;
  working = working.replace(withScheme, (match) => {
    found.push(match);
    return " ".repeat(match.length);
  });

  const withWww = /\bwww\.[^\s<>"'`]+/gi;
  working = working.replace(withWww, (match) => {
    found.push(match);
    return " ".repeat(match.length);
  });

  const bareDomain = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?:\/[^\s<>"'`]*)?/gi;
  for (const match of working.matchAll(bareDomain)) {
    const start = match.index ?? 0;
    const before = start > 0 ? working[start - 1] : "";
    if (before === "@" || before === "." || before === "/") continue;
    found.push(match[0]);
  }

  const seen = new Set<string>();
  const urls: string[] = [];

  for (const raw of found) {
    const normalized = normalize(raw);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    urls.push(normalized);
    if (urls.length >= MAX_URLS) break;
  }

  return urls;
}

export function checkUrl(rawUrl: string): UrlCheck {
  const signals: UrlSignal[] = [];

  const add = (code: string, label: string) => {
    if (!signals.some((signal) => signal.code === code)) {
      signals.push({ code, label });
    }
  };

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return {
      url: rawUrl,
      signals: [{ code: "INVALID_URL", label: "This link is not a valid URL." }],
    };
  }

  const host = url.hostname.toLowerCase();
  const labels = host.split(".");
  const tld = labels[labels.length - 1] ?? "";
  const address = `${host}${url.pathname}${url.search}`;

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    add("IP_ADDRESS_HOST", "Uses a raw IP address instead of a domain name.");
  }
  if (url.username || url.password) {
    add(
      "CREDENTIALS_IN_URL",
      "Contains an @ sign or embedded login details before the real domain.",
    );
  }
  if (host.includes("xn--")) {
    add(
      "PUNYCODE_HOST",
      "Uses an encoded international domain that can imitate a well-known name.",
    );
  }
  if (/[^\x00-\x7F]/.test(host)) {
    add(
      "NON_ASCII_HOST",
      "Uses non-English characters in the domain, which can imitate a familiar brand.",
    );
  }
  if (SHORTENER_HOSTS.has(host)) {
    add("URL_SHORTENER", "Uses a link shortener, so the real destination is hidden.");
  }
  if (HIGH_ABUSE_TLDS.has(tld)) {
    add(
      "UNUSUAL_TLD",
      `Uses the ".${tld}" top-level domain, which is common in scam links.`,
    );
  }
  if (url.protocol === "http:") {
    add("NO_HTTPS", "Does not use HTTPS, so the connection is not encrypted.");
  }
  if (labels.length > 4) {
    add(
      "EXCESSIVE_SUBDOMAINS",
      "Has many subdomains, which can disguise the real website.",
    );
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    add("NON_STANDARD_PORT", `Uses the unusual port ${url.port}.`);
  }
  if (rawUrl.length > 100) {
    add("LONG_URL", "The address is unusually long, which can hide its real destination.");
  }
  if (url.pathname.length + url.search.length > 75) {
    add(
      "LONG_PATH",
      "Has a long path or query string, often used to hide the destination.",
    );
  }
  if (CREDENTIAL_WORDS.test(address)) {
    add(
      "CREDENTIAL_KEYWORDS",
      "Uses words such as login, verify, KYC, OTP, or payment in the address.",
    );
  }
  if ((host.match(/-/g) ?? []).length >= 3) {
    add("MANY_HYPHENS", "Uses several hyphens in the domain, a common imitation pattern.");
  }
  if (/\.(apk|exe|scr|bat|cmd|msi|zip|rar)$/i.test(url.pathname)) {
    add("DANGEROUS_FILE", "Points directly to a downloadable file that could be harmful.");
  }

  return { url: rawUrl, signals };
}
