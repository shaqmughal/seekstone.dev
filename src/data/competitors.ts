/**
 * Competitor-capture pages (SHA-221) — the single source for /vs/[slug].
 * One entry per benchmarked competitor; every figure is read from
 * src/data/benchmarks.json (SHA-327), the vendored copy of the main repo's
 * generated source of truth, so the prose below interpolates numbers rather
 * than quoting them. Fairness is the strategy: each entry names real
 * strengths of the competitor ("edge") — honest pages rank better and
 * backfire less.
 */
import {
	type AdapterKey,
	adapter,
	BIG,
	fmtBytesShort,
	fmtKB0,
	fmtMB1,
	fmtMillions,
	fmtMsUnit,
	GUARANTEES,
	HEADLINE,
	multiplier,
	numberWord,
	SCALING,
	SEEKSTONE,
	TOOLS,
} from "./benchmarks";

const seekMs = fmtMsUnit(SEEKSTONE.warmMs[BIG]); // "5.6 ms"
const seekKB = fmtBytesShort(SEEKSTONE.payloadBytes[BIG]); // "2.0 KB"
const payloadKB = fmtKB0(HEADLINE.payloadBytes10k); // "2"
const tax = multiplier(HEADLINE.contextTax.display); // "47,000×"
// mcp-obsidian's OWN worst broad query at 10k (not the field-wide headline, which
// merely happens to be the same server today).
const moWorst = adapter("mcp-obsidian").worst10k;
if (!moWorst) throw new Error("benchmarks.json: mcp-obsidian has no worst-query figure at 10k notes");
const worstQuery = `${fmtMB1(moWorst.bytes)} (~${fmtMillions(moWorst.tokens)} tokens)`;
const worstQueryShort = `${fmtMB1(moWorst.bytes)} / ~${(moWorst.tokens / 1e6).toFixed(1)}M tokens`;

/** Per-competitor figures, formatted the way the README formats them. */
function vs(key: AdapterKey) {
	const a = adapter(key);
	return {
		payload: a.payloadBytes.map(fmtBytesShort),
		latency: a.warmMs.map(fmtMsUnit),
		payload10k: fmtBytesShort(a.payloadBytes[BIG]),
		payload1k: fmtBytesShort(a.payloadBytes[0]),
		ms10k: fmtMsUnit(a.warmMs[BIG]),
		ms1k: fmtMsUnit(a.warmMs[0]),
		slower: `~${a.vsSeekstone10k?.display}×`,
		/** how much its own latency grows from 1k to 10k notes */
		growth: `~${Math.round(a.warmMs[BIG] / a.warmMs[0])}×`,
		/** its 10k payload over Seekstone's */
		payloadRatio: `~${Math.round(a.payloadBytes[BIG] / SEEKSTONE.payloadBytes[BIG])}×`,
	};
}
const MO = vs("mcp-obsidian");
const OMS = vs("obsidian-mcp-server");
const MV = vs("mcpvault");

export interface VsRow {
	label: string;
	seekstone: string;
	them: string;
}

export interface VsFaq {
	q: string;
	a: string;
}

export interface Competitor {
	/** URL segment: /vs/<slug> */
	slug: string;
	/** Package/repo name as users search it */
	name: string;
	author: string;
	repo: string;
	/** <title> — competitor name + "alternative" up front for the query */
	metaTitle: string;
	metaDescription: string;
	/** Hero paragraph — the verdict, honest and specific */
	verdict: string;
	/** At-a-glance table rows */
	rows: VsRow[];
	/** Per-size scaling (one cell per benchmarks.json `scaling.sizes` entry) — payload then latency, competitor values */
	payload: string[];
	latency: string[];
	/** Seekstone's values are constant across pages (from the same report) */
	/** "Where <name> has the edge" — genuine strengths, 3 cards */
	edge: { title: string; body: string }[];
	/** "Why the numbers differ" — architecture prose paragraphs */
	why: string[];
	/** On-page FAQ; also emitted as FAQPage JSON-LD */
	faq: VsFaq[];
}

export const SEEKSTONE_SCALE = {
	payload: SEEKSTONE.payloadBytes.map(fmtBytesShort),
	latency: SEEKSTONE.warmMs.map(fmtMsUnit),
};

export const COMPETITORS: Competitor[] = [
	{
		slug: "mcp-obsidian",
		name: "mcp-obsidian",
		author: "MarkusPfundstein",
		repo: "https://github.com/MarkusPfundstein/mcp-obsidian",
		metaTitle: "mcp-obsidian alternative — Seekstone vs mcp-obsidian benchmark | Seekstone",
		metaDescription:
			`Looking for an mcp-obsidian alternative? Head-to-head benchmark on a 10,000-note vault: ${payloadKB} KB vs ${MO.payload10k} search payloads, ${seekMs} vs ${MO.ms10k} warm latency, no Local REST API plugin required. Reproducible with an open-source harness.`,
		verdict:
			`mcp-obsidian connects Claude to your vault by proxying Obsidian's Local REST API plugin — which returns full note content for every search hit. On our committed 10,000-note benchmark vault that meant ${MO.payload10k} per search on average, and one broad query returned ${worstQuery} in a single tool call. Seekstone reads the vault from disk and returns ranked excerpts instead: ~${payloadKB} KB for the same queries, with Obsidian closed.`,
		rows: [
			{
				label: "Architecture",
				seekstone: "Filesystem-direct, warm in-process index",
				them: "REST proxy via Local REST API plugin",
			},
			{ label: "Local REST API plugin", seekstone: "Not needed", them: "Required" },
			{
				label: "Obsidian app running",
				seekstone: "Not needed — works with Obsidian closed",
				them: "Required",
			},
			{ label: "Search payload @ 10k notes (mean)", seekstone: seekKB, them: MO.payload10k },
			{
				label: "Worst single query @ 10k notes",
				seekstone: `~${payloadKB} KB`,
				them: worstQueryShort,
			},
			{
				label: "Warm search latency @ 10k notes",
				seekstone: seekMs,
				them: `${MO.ms10k} (${MO.slower} slower)`,
			},
		],
		payload: MO.payload,
		latency: MO.latency,
		edge: [
			{
				title: "No index in memory.",
				body: "mcp-obsidian keeps no state of its own — search runs inside the Obsidian app you already have open. Seekstone holds a warm index in its own process (under ~100 MB of memory on the 10,000-note benchmark vault); mcp-obsidian offloads that to Obsidian.",
			},
			{
				title: "It sees the app's live view.",
				body: "Every call goes through the running app, so results reflect exactly what Obsidian itself sees at that moment. Seekstone reads from disk, so an edit is visible once Obsidian autosaves it (typically within a couple of seconds).",
			},
			{
				title: "Familiar if you already run the plugin.",
				body: "If the Local REST API plugin is already part of your setup, mcp-obsidian slots into it without introducing a second way of reading the vault.",
			},
		],
		why: [
			`The payload gap is architectural, not a tuning issue. Obsidian's REST API returns the full content of every matching note, and mcp-obsidian forwards that to the model — so payload grows with your vault. At 1,000 notes it's ${MO.payload1k} per search; at 10,000 notes it's ${MO.payload10k}. Seekstone returns short ranked excerpts, so it stays ~${payloadKB} KB at every size. That's up to a ~${tax} difference in what your context window has to absorb.`,
			`Latency follows the same logic: every mcp-obsidian query is an HTTP round-trip into the app, while Seekstone serves queries from a warm in-process full-text index kept live by a file watcher. At 10,000 notes that's ${MO.ms10k} vs ${seekMs} warm — and the gap widens as the vault grows.`,
		],
		faq: [
			{
				q: "Is Seekstone a drop-in alternative to mcp-obsidian?",
				a: "For typical use, yes. Both are standard MCP stdio servers, so any MCP client that runs mcp-obsidian can run Seekstone — npx -y seekstone init sets it up for Claude Desktop, Claude Code, Cursor, and VS Code. The difference is that Seekstone reads your vault from disk, so it needs no Local REST API plugin and works with Obsidian closed.",
			},
			{
				q: "Why is mcp-obsidian's search payload so large?",
				a: `It proxies Obsidian's Local REST API, which returns the full content of every matching note. On a 10,000-note vault that averaged ${MO.payload10k} per search in our benchmark, with one broad query returning ${worstQuery} in a single tool call. Seekstone returns ranked excerpts instead — ~${payloadKB} KB for the same queries.`,
			},
			{
				q: "Do I need to uninstall anything to switch?",
				a: "No. Seekstone runs alongside whatever you have installed and never requires the Local REST API plugin. Point SEEKSTONE_VAULT at your vault folder and it works — whether Obsidian is running or not.",
			},
		],
	},
	{
		slug: "obsidian-mcp-server",
		name: "obsidian-mcp-server",
		author: "cyanheads",
		repo: "https://github.com/cyanheads/obsidian-mcp-server",
		metaTitle:
			"obsidian-mcp-server alternative — Seekstone vs obsidian-mcp-server | Seekstone",
		metaDescription:
			`Seekstone vs obsidian-mcp-server, benchmarked on a 10,000-note vault: ${payloadKB} KB vs ${OMS.payload10k} search payloads, ${seekMs} vs ${OMS.ms10k} warm latency — and no Local REST API plugin or running Obsidian app required. Reproducible with an open-source harness.`,
		verdict:
			`obsidian-mcp-server is the most-downloaded Obsidian MCP server and the strongest REST-proxy option we benchmarked — its payloads stay bounded where other proxies balloon. Seekstone's difference is structural: it reads the vault from disk, so there's no Local REST API plugin to install, no running Obsidian app to depend on, ${OMS.slower} faster warm search, and ${OMS.payloadRatio} smaller search payloads on the 10,000-note benchmark vault.`,
		rows: [
			{
				label: "Architecture",
				seekstone: "Filesystem-direct, warm in-process index",
				them: "REST proxy via Local REST API plugin",
			},
			{ label: "Local REST API plugin", seekstone: "Not needed", them: "Required" },
			{
				label: "Obsidian app running",
				seekstone: "Not needed — works with Obsidian closed",
				them: "Required",
			},
			{ label: "Search payload @ 10k notes (mean)", seekstone: seekKB, them: OMS.payload10k },
			{
				label: "Warm search latency @ 10k notes",
				seekstone: seekMs,
				them: `${OMS.ms10k} (${OMS.slower} slower)`,
			},
			{
				label: "Structured frontmatter queries",
				seekstone: "Built-in (query_notes) — property/date/size predicates, answers in a few hundred bytes",
				them: "JSONLogic via REST",
			},
		],
		payload: OMS.payload,
		latency: OMS.latency,
		edge: [
			{
				title: "The most-downloaded option.",
				body: "obsidian-mcp-server is #1 by npm downloads among Obsidian MCP servers — a real signal of maturity, documentation, and community testing that a newer server has to earn.",
			},
			{
				title: "Bounded payloads for a REST proxy.",
				body: `Unlike other REST proxies, its search responses hold roughly flat (~${OMS.payload10k}) as the vault grows — the best payload discipline of any proxy we benchmarked.`,
			},
			{
				title: "Leans on Obsidian's plugin ecosystem.",
				body: "Running inside the app's REST API lets it integrate app-side capabilities — such as Omnisearch-backed relevance ranking — that a filesystem-direct server has to reimplement itself.",
			},
		],
		why: [
			`obsidian-mcp-server is the REST proxy done well: it caps what it returns, so the payload story is bounded rather than catastrophic. The remaining ${OMS.payloadRatio} payload gap and the dependency chain are structural — it can only answer while Obsidian is open with the Local REST API plugin installed, configured with an API key, and reachable over local HTTPS. Seekstone reads the vault directly from disk: nothing to install inside Obsidian, nothing that has to be running.`,
			`Latency is where the round-trips show: ${OMS.ms10k} warm search at 10,000 notes vs ${seekMs} from Seekstone's warm in-process index — and its latency grows ${OMS.growth} from a 1k-note vault to a 10k-note vault, while Seekstone's barely moves. For an agent making many tool calls per task, milliseconds-vs-seconds compounds quickly.`,
		],
		faq: [
			{
				q: "Is Seekstone a good alternative to obsidian-mcp-server?",
				a: `If you want vault access without installing the Local REST API plugin or keeping Obsidian running, yes — that's the structural difference. On the 10,000-note benchmark vault Seekstone also returns ${OMS.payloadRatio} smaller search payloads (${payloadKB} KB vs ${OMS.payload10k}) and answers ${OMS.slower} faster warm (${seekMs} vs ${OMS.ms10k}). Both are standard MCP stdio servers, so switching is a config change.`,
			},
			{
				q: "What does obsidian-mcp-server do better?",
				a: "It's the most-downloaded Obsidian MCP server, it has the best payload discipline of any REST proxy we benchmarked, and running inside the app lets it use app-side features like Omnisearch-backed relevance ranking. If your workflow depends on plugin-side capabilities, that's a genuine advantage.",
			},
			{
				q: "Do both servers edit notes safely?",
				a: `Seekstone's write path is verified byte-for-byte by its open-source harness — the Write-Safety Contract's ${numberWord(GUARANTEES)} guarantees each link to the code and the test that proves them, and the same suite runs against other filesystem-direct servers (the comparison matrix is committed in the repo). obsidian-mcp-server is REST-based and outside that suite, so we make no claim about its write safety — the harness is public if you want to run that comparison.`,
			},
		],
	},
	{
		slug: "mcpvault",
		name: "mcpvault",
		author: "bitbonsai",
		repo: "https://github.com/bitbonsai/mcpvault",
		metaTitle: "mcpvault alternative — Seekstone vs mcpvault benchmark | Seekstone",
		metaDescription:
			`Seekstone vs mcpvault, benchmarked on a 10,000-note vault: both return ~${payloadKB} KB excerpt payloads, but Seekstone's warm in-process index answers in ${seekMs} vs ${MV.ms10k} — and adds structured queries, backlinks, and outline tools. Reproducible with an open-source harness.`,
		verdict:
			`mcpvault gets the most important thing right: like Seekstone, it's filesystem-direct and returns excerpts, so its search payloads stay ~${payloadKB} KB at any vault size — no Local REST API plugin, no running app. The gap is latency and depth: mcpvault re-scans the vault in a subprocess per query (${MV.ms10k} warm at 10,000 notes), while Seekstone serves the same queries from a warm in-process index in ${seekMs}, and adds structured frontmatter queries plus backlink, outline, and tag tools that no other benchmarked server exposes.`,
		rows: [
			{
				label: "Architecture",
				seekstone: "Filesystem-direct, warm in-process index",
				them: "Filesystem-direct, subprocess scan per query",
			},
			{ label: "Local REST API plugin", seekstone: "Not needed", them: "Not needed" },
			{
				label: "Obsidian app running",
				seekstone: "Not needed",
				them: "Not needed",
			},
			{ label: "Search payload @ 10k notes (mean)", seekstone: seekKB, them: MV.payload10k },
			{
				label: "Warm search latency @ 10k notes",
				seekstone: seekMs,
				them: `${MV.ms10k} (${MV.slower} slower)`,
			},
			{
				label: "Backlinks, outlines, tags, structured queries",
				seekstone: "Built-in (get_backlinks, outline_note, list_tags, query_notes)",
				them: "Not offered",
			},
		],
		payload: MV.payload,
		latency: MV.latency,
		edge: [
			{
				title: "Payload discipline.",
				body: `mcpvault is the only other server we benchmarked in the ~${payloadKB} KB class — it returns excerpts, not documents, and stays flat as the vault grows. On the metric that matters most for context tax, it's genuinely good.`,
			},
			{
				title: "The same no-plugin story.",
				body: "Like Seekstone, it reads the vault from disk: no Local REST API plugin, no API key, and it works with Obsidian closed. The deployment story is equally simple.",
			},
			{
				title: "Stateless simplicity.",
				body: "It holds nothing in memory between queries — no resident index, no file watcher. If you query your vault rarely and RAM matters more than latency, that trade-off is defensible.",
			},
		],
		why: [
			`Seekstone and mcpvault agree on the big architectural call — filesystem-direct, excerpts-not-documents — which is why both sit in the ~${payloadKB} KB payload class while REST proxies climb into the megabytes. The difference is what happens per query: mcpvault spawns a subprocess and scans the vault each time, so its warm latency grows ${MV.growth} from a 1k-note vault (${MV.ms1k}) to a 10k-note vault (${MV.ms10k}). Seekstone builds its full-text index once, keeps it live with a file watcher, and answers from memory: ${seekMs} at 10,000 notes, barely moving with scale.`,
			`The second difference is tool depth. Seekstone ships ${TOOLS.total} tools, among them query_notes for structured frontmatter queries that answer in a few hundred bytes and context_pack for one-call byte-budgeted context assembly, plus four no other benchmarked server exposes: get_backlinks and get_links for graph navigation, outline_note for section-level reads, and list_tags — plus periodic-notes support that works with Obsidian closed, and (since 0.15.0) fully-local semantic search through an in-process embedding model — the only benchmarked server that offers it offline (our head-to-head semantic comparison, losses included, is committed in the repo).`,
		],
		faq: [
			{
				q: "Why choose Seekstone over mcpvault if payloads are similar?",
				a: `Latency and tools. Both return ~${payloadKB} KB excerpt payloads, but mcpvault re-scans the vault per query — ${MV.ms10k} warm at 10,000 notes vs ${seekMs} from Seekstone's warm in-process index, a gap that widens with vault size. Seekstone also adds structured frontmatter queries, backlinks, outlines, and tag tools that mcpvault doesn't offer.`,
			},
			{
				q: "Is mcpvault's approach ever preferable?",
				a: "If you query rarely and want zero resident memory, its stateless design is a fair trade — nothing stays warm between calls. Seekstone keeps its index resident (under ~100 MB of memory on the 10,000-note benchmark vault) to make every query millisecond-fast; mcpvault spends nothing and pays per query instead.",
			},
			{
				q: "Are these numbers reproducible?",
				a: `Yes — every figure comes from an open-source harness run against committed 1,000 / 5,000 / 10,000-note vaults generated from public-domain text, ${SCALING.runs} runs per query, cold and warm reported separately. Clone the Seekstone repo and re-run it.`,
			},
		],
	},
];
