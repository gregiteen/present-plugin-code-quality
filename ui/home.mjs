/**
 * <code-quality-home> — the plugin\x27s Home: where this repository\x27s gates stand.
 *
 * Home reads the JSON printed by `code-quality report --json`
 * (core/report-data.mjs), the same view the plugin\x27s status command reads.
 * Nothing is computed here beyond formatting: every value is a field of that
 * view, and only status "clean" is ever shown in the success colour. With no
 * view, Home says there is no report instead of showing data.
 *
 * Write subcommands (snapshot, gate, config, detect, init) are listed with
 * their exact command and never fired from here.
 */
const STATUS_LABEL = {
  clean: "Clean",
  partial: "Partial coverage",
  "unknown-freshness": "Freshness unknown",
  stale: "Stale",
  "zero-scope": "Zero scope",
  failed: "Failed",
  "unparsed-failure": "Failed (unparsed)",
  infrastructure: "Infrastructure failure",
  unreadable: "Report unreadable",
  missing: "No report",
  foreign: "Different repository",
};

const TONE = {
  clean: "ok",
  partial: "warn", stale: "warn", "unknown-freshness": "warn", "zero-scope": "warn",
  failed: "bad", "unparsed-failure": "bad", infrastructure: "bad", unreadable: "bad", missing: "bad", foreign: "bad",
};

const OPERATIONS = [
  { name: "report", effect: "read", command: "present code-quality report --json", what: "Read the latest gate report. Never starts a check." },
  { name: "run", effect: "write", command: "present code-quality run --tier fast", what: "Run the configured gates and persist a new report." },
  { name: "snapshot", effect: "write", command: "present code-quality snapshot --node <name>", what: "Copy the exact source under test to the test node." },
  { name: "gate", effect: "write", command: "present code-quality gate list|add|remove", what: "Edit this repository\x27s gate list." },
  { name: "config", effect: "write", command: "present code-quality config get|set|validate|check", what: "Read or change the repo-layer config." },
  { name: "detect", effect: "write", command: "present code-quality detect [--apply]", what: "Propose gates from the repository." },
  { name: "init", effect: "write", command: "present code-quality init", what: "Create the repo-layer config." },
];

const STYLE = `
:host {
  --cq-bg: var(--ph-bg, var(--color-background, #ffffff));
  --cq-surface: var(--ph-surface, var(--color-surface, #f8fafc));
  --cq-border: var(--ph-border, var(--color-border, #cbd5e1));
  --cq-text: var(--ph-ink, var(--color-text, #0f172a));
  --cq-muted: var(--ph-muted, var(--color-muted, #475569));
  --cq-primary: var(--ph-accent, var(--color-primary, #eab308));
  --cq-primary-strong: var(--color-primary-strong, #facc15);
  --cq-on-primary: var(--color-on-primary, #0f172a);
  display: block;
  font: var(--font-body, inherit);
  color: var(--cq-text);
  overscroll-behavior: contain;
}
:host([data-theme="dark"]) {
  --cq-bg: var(--ph-bg, var(--color-background, #0f172a));
  --cq-surface: var(--ph-surface, var(--color-surface, #1e293b));
  --cq-border: var(--ph-border, var(--color-border, #334155));
  --cq-text: var(--ph-ink, var(--color-text, #f8fafc));
  --cq-muted: var(--ph-muted, var(--color-muted, #94a3b8));
}
.home { display: grid; gap: 14px; padding: 16px; border: 1px solid var(--cq-border); border-radius: 8px; background: var(--cq-bg); overscroll-behavior: contain; }
.mono { font-family: var(--font-mono, monospace); }
.verdict { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; }
.verdict h2 { margin: 0; font-size: 1.25em; }
.tone-ok { color: var(--color-success, #10b981); }
.tone-warn { color: var(--color-warning, #f59e0b); }
.tone-bad { color: var(--color-danger, #ef4444); }
.muted { color: var(--cq-muted); }
.reasons { margin: 0; padding-left: 18px; }
.panel { border: 1px solid var(--cq-border); border-radius: 8px; background: var(--cq-surface); padding: 12px; }
.panel h3 { margin: 0 0 8px; font-size: .8em; letter-spacing: .06em; text-transform: uppercase; color: var(--cq-muted); }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 14px; margin: 0; }
dt { color: var(--cq-muted); } dd { margin: 0; overflow-wrap: anywhere; }
.gates { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.gate { border: 1px solid var(--cq-border); border-radius: 6px; padding: 8px; display: grid; gap: 2px; }
.findings { margin: 0; padding-left: 18px; }
.ops { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
.ops li { display: grid; gap: 2px; }
.effect { font-size: .75em; text-transform: uppercase; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
button { font: inherit; min-height: 44px; padding: 8px 14px; border-radius: 6px; cursor: pointer; color: var(--cq-text); background: transparent; border: 1px solid var(--cq-border); }
button.primary { color: var(--cq-on-primary); background: var(--cq-primary); border-color: var(--cq-primary); }
button.primary:hover { background: var(--cq-primary-strong); }
:host([data-native]) {
  --cq-bg: transparent;
  --cq-surface: var(--ph-obj-bg,rgba(247,247,244,.85));
  --cq-border: var(--ph-obj-border,rgba(114,112,106,.24));
  --cq-text: var(--ph-obj-ink,#343841);
  --cq-muted: var(--ph-muted,var(--ph-obj-muted,#676a70));
  --cq-primary: #94731a;
  --cq-raised: var(--ph-raised,rgba(226,221,202,.5));
  font-family: var(--font-body,'Space Grotesk',system-ui,sans-serif);
}
:host([data-native][data-theme="dark"]) {
  --cq-surface: var(--ph-obj-bg,rgba(56,59,64,.86));
  --cq-border: var(--ph-obj-border,rgba(190,190,183,.24));
  --cq-text: var(--ph-obj-ink,#e9e9e6);
  --cq-muted: var(--ph-muted,var(--ph-obj-muted,#bfc2c8));
  --cq-primary:#e1c76d;
  --cq-raised:var(--ph-raised,rgba(103,100,81,.34));
}
.native { display:grid; gap:12px; padding:clamp(10px,2.5vw,22px); color:var(--cq-text); min-width:0; }
.native * { box-sizing:border-box; min-width:0; }
.native header { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.native h1 { margin:0; font-weight:650; font-size:clamp(21px,4vw,30px); letter-spacing:-.025em; }
.native h2 { margin:0; font-size:16px; font-weight:650; }
.native p { margin:0; overflow-wrap:anywhere; }
.native .panel { border-radius:var(--glass-radius-card,18px); background:var(--cq-surface); padding:14px; display:grid; gap:10px; box-shadow:0 5px 18px rgba(81,79,67,.07); backdrop-filter:blur(14px); }
.native button { border-radius:var(--glass-radius-button,12px); width:44px; height:44px; padding:0; display:grid; place-items:center; background:var(--cq-surface); color:var(--cq-primary); font-size:22px; touch-action:manipulation; }
.native button:disabled { opacity:.5; cursor:not-allowed; }
.native button:focus-visible,.native summary:focus-visible { outline:2px solid var(--cq-primary); outline-offset:2px; }
.native .hero { display:grid; gap:8px; }
.native .hero strong { font-size:clamp(24px,5vw,34px); font-weight:670; letter-spacing:-.035em; }
.native .metrics { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.native .metric { padding:11px; border-radius:var(--glass-radius-button,12px); background:var(--cq-raised); display:grid; gap:4px; }
.native .metric output { font-size:clamp(21px,4vw,30px); font-weight:650; color:var(--cq-text); font-variant-numeric:tabular-nums; }
.native .metric small { color:var(--cq-muted); }
.native details summary { min-height:44px; cursor:pointer; padding:10px 0; }
.native .tone-ok { color:#217452; }
.native .tone-warn { color:#856314; }
.native .tone-bad { color:#ac3d37; }
:host([data-native][data-theme="dark"]) .native .tone-ok {color:#7cdbac;}
:host([data-native][data-theme="dark"]) .native .tone-warn {color:#e1c76d;}
:host([data-native][data-theme="dark"]) .native .tone-bad {color:#f6a49e;}
@media(prefers-reduced-motion:no-preference){.native button{transition:transform .16s,background-color .16s}.native button:active{transform:scale(.96)}}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "text") node.textContent = v;
    else if (k.startsWith("data-")) node.setAttribute(k, v);
    else node[k] = v;
  }
  for (const c of children) if (c) node.append(c);
  return node;
}

function fmtMs(ms) {
  return typeof ms === "number" ? `${(ms / 1000).toFixed(1)}s` : "unknown";
}

function fmtAge(ms) {
  if (typeof ms !== "number") return "unknown";
  const min = Math.round(ms / 60000);
  return min < 1 ? "under a minute ago" : min < 120 ? `${min} min ago` : `${Math.round(min / 60)} h ago`;
}

function gateResult(g) {
  if (g.skipped) return { text: `skipped (${g.tier})`, tone: "warn" };
  if (g.spawnError) return { text: "spawn failed", tone: "bad" };
  if (g.timedOut) return { text: "timed out", tone: "bad" };
  if (g.ok === true) return { text: "passed", tone: "ok" };
  return { text: `failed (exit ${g.exitCode ?? "unknown"})`, tone: "bad" };
}

export class CodeQualityHome extends HTMLElement {
  #host = null;
  #unsubTheme = null;
  #view = null;
  #root = null;
  #readError = "";
  #reading = false;
  #unsubScope = null;
  #epoch = 0;
  #scope = null;

  get nativeMode() { return typeof this.#host?.onScopeChange === "function" && !!this.#host.scope; }

  get host() { return this.#host; }
  set host(value) {
    this.#epoch++;
    this.#reading = false;
    this.#view = null;
    if (typeof this.#unsubScope === "function") { this.#unsubScope(); this.#unsubScope=null; }
    this.#host = value || null;
    this.toggleAttribute("data-native", this.nativeMode);
    if (typeof this.#unsubTheme === "function") {
      try { this.#unsubTheme(); } catch {}
      this.#unsubTheme = null;
    }
    const initial = value?.surface?.theme?.();
    if (initial) this.#applyTheme(initial);
    if (typeof value?.surface?.onThemeChange === "function") {
      this.#unsubTheme = value.surface.onThemeChange(next => this.#applyTheme(next));
    }
    if (this.nativeMode) {
      this.#unsubScope = value.onScopeChange(next=>this.#scopeChanged(next));
      this.#scopeChanged(value.scope);
    } else if (this.isConnected && value) void this.#reload();
  }

  #scopeChanged(scope) {
    this.#epoch++;
    this.#view=null;
    this.#scope=scope;
    this.#readError="";
    this.#reading=false;
    if (this.#root) {
      this.#render();
      if (scope?.status==='ready') void this.#reload();
    }
  }

  #applyTheme(theme) {
    this.setAttribute("data-theme", theme === "dark" || theme?.darkMode === true ? "dark" : "light");
  }

  connectedCallback() {
    this.#root ||= this.attachShadow({ mode: "open" });
    if (!this.hasAttribute("data-theme")) {
      const dark = typeof globalThis.matchMedia === "function" && globalThis.matchMedia("(prefers-color-scheme: dark)").matches;
      this.#applyTheme(this.#host?.surface?.theme?.() || (dark ? "dark" : "light"));
    }
    this.#render();
    if (this.nativeMode && !this.#unsubScope) this.host=this.#host;
    else if (this.host) void this.#reload();
  }

  disconnectedCallback() {
    this.#epoch++;
    this.#reading=false;
    if (typeof this.#unsubScope==="function") { this.#unsubScope(); this.#unsubScope=null; }
    if (typeof this.#unsubTheme === "function") {
      try { this.#unsubTheme(); } catch {}
      this.#unsubTheme = null;
    }
  }

  get view() { return this.#view; }
  set view(value) {
    this.#view = value && typeof value === "object" ? value : null;
    if (this.#root) this.#render();
  }

  async #reload() {
    if (!this.host || this.#reading || (this.nativeMode&&this.#scope?.status!=="ready")) return;
    const epoch=this.#epoch;
    this.#reading = true;
    this.#readError = "";
    this.#render();
    try {
      const view = this.nativeMode ? await this.host.run('home-summary',['--json']) : await this.host.run('report', ["--json"]);
      if (epoch!==this.#epoch) return;
      if (this.nativeMode&&(!view||view.ok!==true||typeof view.status!=="string")) throw Error("Summary unavailable");
      this.view=view;
    } catch (error) {
      if (epoch!==this.#epoch) return;
      if (this.nativeMode) {
        this.#view=null;
        this.#readError="The selected repository summary could not be read.";
        return;
      }
      try {
        const report = JSON.parse(error.message);
        if (typeof report.status !== "string") throw error;
        this.view = report;
      } catch {
        this.#readError = "The latest gate report could not be read.";
      }
    } finally {
      if (epoch===this.#epoch) { this.#reading = false; this.#render(); }
    }
  }

  #verdict(v) {
    const status = v && typeof v.status === "string" ? v.status : null;
    const tone = status ? TONE[status] || "bad" : "bad";
    const label = status ? STATUS_LABEL[status] || `Unknown status: ${status}` : "No report data";
    const box = el("section", { className: "verdict", "data-design-component": "verdict" },
      el("h2", { className: `tone-${tone}`, text: label }),
      el("span", { className: "muted mono", text: status ? `tier ${v.tier ?? "unknown"}` : "" }));
    const reasons = status
      ? (v.reasons || [])
      : ["Reload to read the latest repository report."];
    return [box, reasons.length ? el("ul", { className: "reasons" }, ...reasons.map((r) => el("li", { text: r }))) : null];
  }

  #freshness(v) {
    const dl = el("dl");
    const row = (k, val, mono) => dl.append(el("dt", { text: k }), el("dd", { className: mono ? "mono" : "", text: String(val ?? "unknown") }));
    row("Revision at run", v.gitHead ? v.gitHead.slice(0, 12) : "unknown", true);
    row("Revision now", v.currentHead ? v.currentHead.slice(0, 12) : "unknown", true);
    row("Finished", `${v.finishedAt ?? "unknown"} (${fmtAge(v.ageMs)})`);
    row("Duration", fmtMs(v.durationMs));
    row("Changed since run", Array.isArray(v.changedSinceRun) ? (v.changedSinceRun.length ? v.changedSinceRun.join(", ") : "nothing") : "unknown");
    return el("section", { className: "panel", "data-design-component": "freshness" }, el("h3", { text: "Freshness" }), dl);
  }

  #coverage(v) {
    const dl = el("dl");
    const row = (k, val) => dl.append(el("dt", { text: k }), el("dd", { text: String(val ?? "unknown") }));
    row("Gates run", v.ranChecks?.length ? v.ranChecks.join(", ") : "none");
    row("Gates skipped", v.skippedChecks?.length ? v.skippedChecks.map((s) => `${s.id} (${s.tier})`).join(", ") : "none");
    row("Source files", v.sourceFileCount);
    const gates = (v.gates || []).map((g) => {
      const r = gateResult(g);
      return el("div", { className: "gate", "data-design-component": "gate" },
        el("span", { className: "mono", text: g.id }),
        el("span", { className: `tone-${r.tone}`, text: r.text }),
        el("span", { className: "muted", text: g.skipped ? "" : `${g.findings ?? 0} findings · ${fmtMs(g.durationMs)}` }));
    });
    return el("section", { className: "panel", "data-design-component": "coverage" },
      el("h3", { text: "Coverage" }), dl, gates.length ? el("div", { className: "gates" }, ...gates) : el("p", { className: "muted", text: "No gate rows in this report." }));
  }

  #findings(v) {
    const list = (v.findings || []).slice(0, 10).map((f) => el("li", { className: "mono", text: `${f.file ?? "(unknown file)"}:${f.line ?? "?"}  ${f.code ?? ""}  ${f.message ?? ""}` }));
    return el("section", { className: "panel", "data-design-component": "findings" },
      el("h3", { text: "Findings" }),
      el("p", { className: v.blockingFindings ? "tone-bad" : "muted", text: `${v.totalFindings ?? "unknown"} total, ${v.blockingFindings ?? "unknown"} blocking` }),
      list.length ? el("ul", { className: "findings" }, ...list) : null,
      (v.findings?.length > 10 || v.findingsTruncated) ? el("p", { className: "muted", text: `More in ${v.reportFile ?? "the report file"}.` }) : null);
  }

  #operations() {
    const items = OPERATIONS.map((op) => el("li", {},
      el("span", {}, el("span", { className: "mono", text: op.name }), el("span", { className: `effect ${op.effect === "read" ? "muted" : "tone-warn"}`, text: `  ${op.effect}` })),
      el("span", { className: "muted", text: op.what }),
      el("code", { className: "mono", text: op.command })));
    return el("section", { className: "panel", "data-design-component": "operations" }, el("h3", { text: "Operations" }), el("ul", { className: "ops" }, ...items));
  }

  #actions() {
    return el("section", { className: "actions", "data-design-component": "actions" },
      el("button", { type: "button", text: this.#reading ? "Reading…" : "Reload report",
        disabled: this.#reading, onclick: () => void this.#reload() }),
      this.#readError ? el("p", { role: "status", text: this.#readError }) : null);
  }

  #renderNative() {
    const ready=this.#scope?.status==="ready";
    const v=ready?this.#view:null;
    const status=v&&Object.hasOwn(STATUS_LABEL,v.status)?v.status:null;
    const label=ready?(status?STATUS_LABEL[status]:"No report data"):(this.#scope?.status==="resolving"?"Connecting…":"Workspace unavailable");
    const tone=status?TONE[status]||"bad":"muted";
    const count=n=>Number.isSafeInteger(n)&&n>=0?String(n):"—";
    const age=v&&Number.isSafeInteger(v.ageMs)&&v.ageMs>=0?fmtAge(v.ageMs):"";
    const metric=(label,n)=>el("div",{className:"metric"},el("output",{text:count(n)}),el("small",{text:label}));
    const header=el("header",{},el("h1",{text:"Quality"}),
      el("button",{type:"button",text:"↻",ariaLabel:"Refresh quality",title:"Refresh quality",disabled:!ready||this.#reading,onclick:()=>void this.#reload()}));
    const home=el("div",{className:"native","data-design-component":"home"},header,
      el("section",{className:"panel hero","data-design-component":"verdict"},
        el("strong",{className:tone==="muted"?"muted":"tone-"+tone,text:label}),
        age?el("p",{className:"muted",text:(v.tier==="full"?"Full":v.tier==="fast"?"Fast":"Unknown tier")+" · "+age}):null,
        this.#reading?el("p",{role:"status",text:"Reading…"}):null,
        this.#readError?el("p",{role:"alert",text:this.#readError}):null),
      ready&&v&&Number.isSafeInteger(v.passed)?el("section",{className:"panel","data-design-component":"coverage"},
        el("h2",{text:"Gate results"}),
        el("div",{className:"metrics"},metric("Passed",v.passed),metric("Failed",v.failed),metric("Skipped",v.skipped))):null,
      ready&&v&&Number.isSafeInteger(v.totalFindings)?el("section",{className:"panel","data-design-component":"findings"},
        el("h2",{text:"Findings"}),
        el("div",{className:"metrics"},metric("Total",v.totalFindings),metric("Blocking",v.blockingFindings),el("div",{className:"metric"},el("output",{text:Number.isSafeInteger(v.durationMs)?fmtMs(v.durationMs):"—"}),el("small",{text:"Duration"})))):null,
      ready?el("details",{className:"panel"},el("summary",{text:"Detailed quality work"}),el("p",{className:"muted",text:"Review diagnostics, configure and run gates through the owning CLI."})):null
    );
    this.#root.replaceChildren(el("style",{textContent:STYLE}),home);
  }

  #render() {
    if (!this.#root) return;
    if (this.nativeMode) { this.#renderNative(); return; }
    const v = this.#view && typeof this.#view.status === "string" ? this.#view : null;
    const home = el("div", { className: "home", "data-design-component": "home" }, ...this.#verdict(v));
    if (v?.startedAt) home.append(this.#freshness(v), this.#coverage(v), this.#findings(v));
    home.append(this.#actions(), this.#operations());
    this.#root.replaceChildren(el("style", { textContent: STYLE }), home);
  }
}

if (!customElements.get('code-quality-home')) customElements.define('code-quality-home', CodeQualityHome);
