/**
 * FAQ content — the single source for both the visible accordion (Faq.astro)
 * and the FAQPage JSON-LD (SHA-113). Sharing one array guarantees the
 * structured data Google and AI engines read never drifts from what visitors
 * actually see. Answers trace to the README FAQ; every figure is read from
 * src/data/benchmarks.json (SHA-327).
 */
import {
	BIG,
	fmtKB0,
	fmtMsUnit,
	GUARANTEES,
	HEADLINE,
	multiplier,
	numberWord,
	SEEKSTONE,
	SEMANTIC_MS,
	SERVERS,
} from "./benchmarks";

const seekMs = fmtMsUnit(SEEKSTONE.warmMs[BIG]);
const payloadKB = fmtKB0(HEADLINE.payloadBytes10k);
export interface FaqItem {
	q: string;
	a: string;
}

export const FAQS: FaqItem[] = [
	{
		q: "Does it work when Obsidian is closed?",
		a: "Yes. Seekstone works when Obsidian is closed — it reads the vault folder directly from disk, so the app never has to be running.",
	},
	{
		q: "Can I use an Obsidian MCP server without the Local REST API plugin?",
		a: `Yes — that's exactly what Seekstone is. It reads the filesystem directly and bypasses the plugin entirely; no plugins are required at all. Skipping the REST round-trip is the source of the up-to-~${multiplier(HEADLINE.contextTax.display)} payload reduction.`,
	},
	{
		q: "What's the best Obsidian MCP server that doesn't need a plugin?",
		a: `Seekstone — it's filesystem-direct, so there's no plugin and no running Obsidian app, and it's the only Obsidian MCP server with published, reproducible benchmarks: the smallest search payloads (~${payloadKB} KB at 10,000 notes) and the fastest warm keyword search (${seekMs} mean) of the ${numberWord(SERVERS.length)} servers tested.`,
	},
	{
		q: "Can Claude query my Obsidian notes by frontmatter properties?",
		a: "Yes — Seekstone's query_notes tool filters notes by frontmatter key/value predicates (equals, contains, exists, greater/less-than on numbers and ISO dates), plus tag, folder, modified time, and file size. It returns compact rows rather than note content — a whole-vault answer costs a few hundred bytes of context.",
	},
	{
		q: "How do I connect Claude to my Obsidian vault?",
		a: "Run npx -y seekstone init — it auto-detects your Obsidian vault and configures Claude Desktop for you (use --client code for Claude Code). That's the fastest way to connect Claude to Obsidian: no Local REST API plugin, no running Obsidian app.",
	},
	{
		q: "Does it work with ChatGPT, Cursor, and Claude Code?",
		a: "Any client that speaks MCP over stdio works — Claude Desktop, Claude Code, Cursor, VS Code, Windsurf, Continue, and more. ChatGPT doesn't work yet, because it only connects to remote MCP servers and Seekstone runs on your machine.",
	},
	{
		q: "Does it work offline?",
		a: "Yes. Seekstone runs fully offline — your vault is read straight from local disk, with no network calls at runtime and no cloud services involved. (Enabling the optional semantic search downloads a small ~30 MB model once, checksum-verified; after that, semantic search is offline too.)",
	},
	{
		q: "Is it safe to use on my vault?",
		a: `Seekstone only changes files when you call one of its write tools, or when you ask get_periodic_note to create a periodic note that doesn't exist yet. Its Write-Safety Contract has ${numberWord(GUARANTEES)} named guarantees, each backed by a test that runs in CI. They cover atomic writes, recoverable deletes, byte-identical frontmatter, a write journal that makes every write reversible (undo_write), and an optional hash-verifiable audit log. Edits can also be compare-and-swap: pass the hash read_note gave you, and the write fails if the note changed in the meantime. The running server makes no network requests and the vault path is sandboxed. You can lock it down further: SEEKSTONE_READ_ONLY=1 removes the write tools entirely, SEEKSTONE_WRITE_PATHS limits writes to folders you allow, and SEEKSTONE_READ_PATHS hides everything outside the folders you list, so the agent never sees those notes at all.`,
	},
	{
		q: "Does it work on Windows?",
		a: "Yes. Seekstone is tested on macOS, Linux, and Windows in CI on every commit.",
	},
	{
		q: "Does search handle typos?",
		a: "Yes, small ones. Keyword search allows one typo per word of 3–7 letters and two for words of 8 or more, so \"benchamrk\" still finds \"benchmark\". One- and two-letter words must match exactly, and swapping two letters counts as two typos. It also matches word prefixes: \"kuber\" finds \"Kubernetes\". Tag filters work like Obsidian's: they ignore case and include nested tags, so \"project\" matches #Project/alpha, and a tag that no note has comes back with the closest existing tags suggested.",
	},
	{
		q: "How big a vault can it handle?",
		a: `It is benchmarked against committed vaults of 1,000, 5,000, and 10,000 notes; warm keyword search averages ${seekMs} at 10k (the shipped semantic pipeline, MaxSim rerank included, ~${SEMANTIC_MS} ms). At that scale the cold index build takes tens of seconds and the process stays under ~100 MB of memory; typical personal vaults index in a few seconds.`,
	},
];
