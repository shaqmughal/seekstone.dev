#!/usr/bin/env node
/**
 * Staleness guard for public/llms.txt, which is a copy of the seekstone
 * repo's llms.txt. Fails when the copy differs from the one on `main`.
 *
 * GitHub Actions only, like check-benchmarks-sync.mjs: the Vercel build must
 * never depend on the network. Exit 2 means the fetch failed, exit 1 means
 * the copy is stale.
 */
import { readFileSync } from "node:fs";

const SOURCE = "https://raw.githubusercontent.com/shaqmughal/seekstone/main/llms.txt";
const vendored = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8");

let canonical;
try {
	const res = await fetch(SOURCE, { signal: AbortSignal.timeout(10_000) });
	if (!res.ok) throw new Error(`${SOURCE} responded ${res.status}`);
	canonical = await res.text();
} catch (err) {
	console.error(`could not fetch canonical llms.txt: ${err instanceof Error ? err.message : err}`);
	process.exit(2);
}

if (vendored === canonical) {
	console.log("public/llms.txt is in sync with the seekstone repo.");
	process.exit(0);
}
console.error(`public/llms.txt is out of sync with the seekstone repo. Re-sync with:\n  curl -fsSL ${SOURCE} -o public/llms.txt`);
process.exit(1);
