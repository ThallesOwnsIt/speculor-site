// Builds the site into public/.
//
//   node build.mjs
//
// Sources:
//   pages/<name>.<lang>.html   page bodies (home, demo), one file per language
//   docs/<lang>/<slug>.md      documentation, one file per language; the build fails if a page lacks its pair
//   assets/                    copied as is
//   the speculor repository    ARCHITECTURE.md and ARCHITECTURE.pt-BR.md, fetched at SPECULOR_REF (default: main),
//                              rendered as the architecture page; the commit is shown on that page
//
// SPECULOR_DIR=<path> reads the architecture files from a local checkout instead (offline builds, tests).
import { marked } from "marked";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "public");
const REPO = "ThallesOwnsIt/Speculor";
const REF = process.env.SPECULOR_REF || "main";
const LANGS = ["en", "pt"];
const SITE = "https://speculor.pro";
const DEMO_API = process.env.DEMO_API || "https://demo.speculor.pro/api";

const T = {
  en: {
    how: "How it works", demo: "Demo", docs: "Docs", other: "Português", otherLang: "pt",
    live: "See it live", skip: "Skip to content",
    footer: "Free software under the AGPL-3.0. Security issues: ",
    commercial: "Proprietary use: ",
    docsTitle: "Documentation", archFrom: "From the speculor repository, commit",
    edit: "Source of this page",
  },
  pt: {
    how: "Como funciona", demo: "Demo", docs: "Docs", other: "English", otherLang: "en",
    live: "Ver ao vivo", skip: "Pular para o conteúdo",
    footer: "Software livre sob a AGPL-3.0. Falhas de segurança: ",
    commercial: "Uso proprietário: ",
    docsTitle: "Documentação", archFrom: "Do repositório do speculor, commit",
    edit: "Fonte desta página",
  },
};

// Order of the docs sidebar. Every slug must exist in docs/en and docs/pt.
const DOCS = [
  ["index", { en: "Overview", pt: "Visão geral" }],
  ["install", { en: "Install", pt: "Instalar" }],
  ["first-steps", { en: "First steps", pt: "Primeiros passos" }],
  ["run-it-yourself", { en: "Run it yourself", pt: "Rode você mesmo" }],
  ["how-it-works", { en: "How it works", pt: "Como funciona" }],
  ["architecture", { en: "Architecture", pt: "Arquitetura" }],
  ["contributing", { en: "Contributing", pt: "Contribuir" }],
  ["security", { en: "Security", pt: "Segurança" }],
  ["status", { en: "Status", pt: "Estado" }],
  ["evidence", { en: "Evidence", pt: "Evidências" }],
];

const prefix = (lang) => (lang === "en" ? "" : "/pt");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const MARK = `<svg class="mark" viewBox="-12 -12 704 174" aria-hidden="true"><path d="M130 0 H12 Q0 0 0 12 V138 Q0 150 12 150 H270 L312 105 M368 45 L410 0 H668 Q680 0 680 12 V138 Q680 150 668 150 H550" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><text x="340" y="76" text-anchor="middle" dominant-baseline="central" fill="currentColor" font-family="Martian Mono, JetBrains Mono, monospace" font-size="40" textLength="214" lengthAdjust="spacingAndGlyphs">speculor</text><rect class="cursor-mark" x="531" y="136" width="13" height="26"/></svg>`;

function layout({ lang, title, description, route, body, active }) {
  const t = T[lang];
  const other = t.otherLang;
  const here = `${prefix(lang)}${route}`;
  const there = `${prefix(other)}${route}`;
  const nav = (href, label, key) =>
    `<a href="${prefix(lang)}${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<!doctype html>
<html lang="${lang === "en" ? "en" : "pt-BR"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${here}">
<link rel="alternate" hreflang="en" href="${SITE}${prefix("en")}${route}">
<link rel="alternate" hreflang="pt-BR" href="${SITE}${prefix("pt")}${route}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}/assets/social.png">
<meta name="theme-color" content="#0B0D10">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Martian+Mono:wght@400;600&family=Hanken+Grotesk:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body data-lang="${lang}">
<a class="skip" href="#main">${t.skip}</a>
<header class="top">
  <div class="wrap top-row">
    <a class="brand" href="${prefix(lang)}/" aria-label="speculor">${MARK}</a>
    <nav class="nav" aria-label="main">
      ${nav("/#how", t.how, "how")}
      ${nav("/demo/", t.demo, "demo")}
      ${nav("/docs/", t.docs, "docs")}
      <a href="https://github.com/${REPO}">GitHub</a>
      <a class="lang" href="${there}" hreflang="${other === "en" ? "en" : "pt-BR"}" data-lang-switch="${other}">${t.other}</a>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="wrap foot-row">
    <span>${MARK}</span>
    <p>${t.footer}<a href="mailto:security@speculor.pro">security@speculor.pro</a>. ${t.commercial}<a href="mailto:licensing@speculor.pro">licensing@speculor.pro</a>.</p>
    <p><a href="https://github.com/${REPO}">github.com/${REPO}</a></p>
  </div>
</footer>
<script src="/assets/app.js" defer></script>
</body>
</html>
`;
}

// The "how it works" diagram: one drawing, four states. CSS shows the state of the step the flow is on
// (data-step on .flow); without JS it stays on "observe" and every step's text is shown below it.
function flowSvg(lang) {
  const L = {
    en: { user: "user space", kernel: "kernel", daemon: "speculor daemon", progs: "programs", progsSub: "nginx · postgres · cron",
      hook: "security hook", hookSub: "(LSM)", bpf: "speculor BPF", bpfSub: "T1 or T1b", maps: "cuts + allow rules", mapsSub: "kernel maps",
      journal: "journal", learn: "learning", learnSub: "who uses what", policy: "policy", policySub: "/etc/speculor",
      syscall: "syscall", events: "events", proposes: "proposes", rules: "rules", checks: "checks", allowed: "allowed, logged", title: "How a decision flows through speculor" },
    pt: { user: "espaço de usuário", kernel: "kernel", daemon: "daemon do speculor", progs: "programas", progsSub: "nginx · postgres · cron",
      hook: "hook de segurança", hookSub: "(LSM)", bpf: "speculor BPF", bpfSub: "T1 ou T1b", maps: "cortes + regras", mapsSub: "mapas do kernel",
      journal: "journal", learn: "aprendizado", learnSub: "quem usa o quê", policy: "política", policySub: "/etc/speculor",
      syscall: "syscall", events: "eventos", proposes: "propõe", rules: "regras", checks: "consulta", allowed: "permitido, registrado", title: "Como uma decisão passa pelo speculor" },
  }[lang];
  const box = (x, y, w, h, main, sub, cls) =>
    `<g class="g ${cls}"><rect class="box" x="${x}" y="${y}" width="${w}" height="${h}"/><text class="t" x="${x + w / 2}" y="${y + (sub ? 21 : 29)}" text-anchor="middle">${main}</text>${sub ? `<text class="s" x="${x + w / 2}" y="${y + 38}" text-anchor="middle">${sub}</text>` : ""}</g>`;
  const head = (x, y, dir) => {
    const d = { r: `${x},${y} ${x - 7},${y - 4} ${x - 7},${y + 4}`, l: `${x},${y} ${x + 7},${y - 4} ${x + 7},${y + 4}`, d: `${x},${y} ${x - 4},${y - 7} ${x + 4},${y - 7}`, u: `${x},${y} ${x - 4},${y + 7} ${x + 4},${y + 7}` }[dir];
    return `<polygon class="head" points="${d}"/>`;
  };
  const arrow = (d, hx, hy, dir, cls, label, lx, ly, anchor = "start") =>
    `<g class="g ${cls}"><path class="line" d="${d}"/>${head(hx, hy, dir)}${label ? `<text class="t s2" x="${lx}" y="${ly}" text-anchor="${anchor}">${label}</text>` : ""}</g>`;
  const all = "on-observe on-propose on-rehearse on-apply";
  return `<div class="diagram"><svg class="dg" viewBox="0 0 680 290" role="img" aria-label="${L.title}">
<rect class="region" x="243" y="28" width="194" height="250"/>
<text class="rl" x="20" y="20">${L.user}</text><text class="rl" x="255" y="20">${L.kernel}</text><text class="rl" x="490" y="20">${L.daemon}</text>
${box(20, 110, 170, 60, L.progs, L.progsSub, all)}
${box(255, 40, 170, 50, L.hook, L.hookSub, all)}
${box(255, 125, 170, 50, L.bpf, L.bpfSub, all)}
${box(255, 210, 170, 50, L.maps, L.mapsSub, "on-rehearse on-apply")}
${box(490, 40, 170, 50, L.journal, `<tspan class="only-rehearse">AUDIT</tspan><tspan class="only-apply">DENY</tspan>`, "on-rehearse on-apply")}
${box(490, 125, 170, 50, L.learn, L.learnSub, "on-observe on-propose")}
${box(490, 210, 170, 50, L.policy, L.policySub, "on-propose on-rehearse on-apply")}
${arrow("M190 125 H222 V65 H249", 255, 65, "r", all, L.syscall, 196, 117)}
${arrow("M340 90 V119", 340, 125, "d", all)}
${arrow("M425 150 H470 V65 H484", 490, 65, "r", "on-rehearse on-apply", "", 0, 0)}
${arrow("M425 150 H484", 490, 150, "r", "on-observe", L.events, 432, 143)}
${arrow("M575 175 V204", 575, 210, "d", "on-propose", L.proposes, 583, 197)}
${arrow("M490 235 H431", 425, 235, "l", "on-rehearse on-apply", L.rules, 438, 228)}
${arrow("M340 175 V204", 340, 210, "d", "on-rehearse on-apply", L.checks, 348, 197)}
<g class="only-apply">${arrow("M255 160 H196", 190, 160, "l", "deny", "EPERM", 200, 186)}</g>
<g class="only-rehearse">${arrow("M255 160 H196", 190, 160, "l", "allow", L.allowed, 186, 186)}</g>
</svg></div>`;
}

function write(rel, html) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// Front matter: the first "# Title" line is the page title; a line "> summary" right after it is the description.
function parseDoc(md) {
  const m = md.match(/^#\s+(.+)\n+(?:>\s*(.+)\n)?/);
  if (!m) throw new Error("a doc must start with '# Title'");
  return { title: m[1].trim(), description: (m[2] || m[1]).trim(), body: md.slice(m[0].length) };
}

// Links inside docs are written for the English site ("/docs/install/"); the Portuguese build prefixes them.
function localize(html, lang) {
  if (lang === "en") return html;
  return html.replace(/href="\/(?!pt\/|assets\/)/g, 'href="/pt/');
}

function docsPage(lang, slug, doc, extra = "") {
  const t = T[lang];
  const side = DOCS.map(
    ([s, names]) =>
      `<a href="${prefix(lang)}/docs/${s === "index" ? "" : s + "/"}"${s === slug ? ' aria-current="page"' : ""}>${names[lang]}</a>`
  ).join("\n");
  const body = `<div class="wrap docs">
<nav class="docs-nav" aria-label="${t.docsTitle}"><span class="label">${t.docsTitle}</span>
${side}
</nav>
<article class="prose">
<h1>${esc(doc.title)}</h1>
${extra}
${localize(marked.parse(doc.body), lang)}
</article>
</div>`;
  const route = `/docs/${slug === "index" ? "" : slug + "/"}`;
  return layout({ lang, title: `${doc.title} · speculor`, description: doc.description, route, body, active: "docs" });
}

async function demoSnapshot() {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch(`${DEMO_API}/state`, { signal: ctl.signal });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const state = await r.json();
    if (!state.status) throw new Error("no status");
    console.log(`demo snapshot from ${DEMO_API} (${state.at})`);
    return { kind: "snapshot", state };
  } catch (e) {
    console.log(`demo server not reachable (${e.message}); the demo page starts from example data`);
    return { kind: "example", state: JSON.parse(fs.readFileSync(path.join(ROOT, "demo-example.json"), "utf8")) };
  }
}

async function fetchArchitecture() {
  const files = { en: "ARCHITECTURE.md", pt: "ARCHITECTURE.pt-BR.md" };
  const out = {};
  if (process.env.SPECULOR_DIR) {
    for (const l of LANGS) out[l] = fs.readFileSync(path.join(process.env.SPECULOR_DIR, files[l]), "utf8");
    return { docs: out, commit: "local" };
  }
  const api = await fetch(`https://api.github.com/repos/${REPO}/commits/${REF}`, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "speculor-site-build" },
  });
  if (!api.ok) throw new Error(`GitHub API ${api.status} for ${REF}`);
  const commit = (await api.json()).sha;
  for (const l of LANGS) {
    const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${commit}/${files[l]}`);
    if (!r.ok) throw new Error(`${files[l]} at ${commit}: HTTP ${r.status}`);
    out[l] = await r.text();
  }
  return { docs: out, commit };
}

// Relative links in ARCHITECTURE.md point into the repository; make them absolute at the same commit.
function repoLinks(md, commit) {
  return md.replace(/\]\((?!https?:|#|mailto:)([^)]+)\)/g, (_, p) => `](https://github.com/${REPO}/blob/${commit}/${p.replace(/^\.\//, "")})`);
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  copyDir(path.join(ROOT, "assets"), path.join(OUT, "assets"));
  for (const f of ["favicon.ico", "robots.txt"]) {
    const p = path.join(ROOT, "assets", f);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(OUT, f));
  }

  // The demo page starts from a real reading of the demo server taken at build time; if the server does not
  // answer, from example data, labelled as such on the page.
  const snapshot = await demoSnapshot();
  const snapshotTag = `<script type="application/json" id="demo-snapshot">${JSON.stringify(snapshot).replace(/</g, "\\u003c")}</script>`;

  // Pages with their own body.
  const pages = [
    { name: "home", route: "/", active: "home" },
    { name: "demo", route: "/demo/", active: "demo" },
  ];
  for (const p of pages) {
    for (const lang of LANGS) {
      const src = fs.readFileSync(path.join(ROOT, "pages", `${p.name}.${lang}.html`), "utf8");
      const m = src.match(/^<!--\s*title:\s*(.+?)\s*\|\s*description:\s*(.+?)\s*-->\n/);
      if (!m) throw new Error(`pages/${p.name}.${lang}.html: first line must be <!-- title: ... | description: ... -->`);
      const body = src.slice(m[0].length).replace("<!-- flow-diagram -->", flowSvg(lang)).replace("<!-- demo-snapshot -->", snapshotTag);
      write(`${prefix(lang).slice(1)}${p.route}index.html`.replace(/^\//, ""), layout({ lang, title: m[1], description: m[2], route: p.route, body, active: p.active }));
    }
  }

  // Docs: every page in both languages.
  for (const [slug] of DOCS) {
    if (slug === "architecture") continue;
    for (const lang of LANGS) {
      const file = path.join(ROOT, "docs", lang, `${slug}.md`);
      if (!fs.existsSync(file)) throw new Error(`missing docs/${lang}/${slug}.md (every page needs both languages)`);
    }
  }
  for (const lang of LANGS) {
    for (const f of fs.readdirSync(path.join(ROOT, "docs", lang))) {
      const slug = f.replace(/\.md$/, "");
      if (!DOCS.some(([s]) => s === slug)) throw new Error(`docs/${lang}/${f} is not in the DOCS list of build.mjs`);
    }
  }
  for (const [slug] of DOCS) {
    if (slug === "architecture") continue;
    for (const lang of LANGS) {
      const doc = parseDoc(fs.readFileSync(path.join(ROOT, "docs", lang, `${slug}.md`), "utf8"));
      const dir = `${prefix(lang).slice(1)}/docs/${slug === "index" ? "" : slug + "/"}`.replace(/^\//, "");
      write(path.join(dir, "index.html"), docsPage(lang, slug, doc));
    }
  }

  // Architecture: the speculor repository's own document, at a known commit.
  const arch = await fetchArchitecture();
  for (const lang of LANGS) {
    const doc = parseDoc(repoLinks(arch.docs[lang], arch.commit));
    const short = arch.commit.slice(0, 7);
    const src = lang === "en" ? "ARCHITECTURE.md" : "ARCHITECTURE.pt-BR.md";
    const link = arch.commit === "local" ? short : `<a href="https://github.com/${REPO}/blob/${arch.commit}/${src}">${short}</a>`;
    const extra = `<p class="provenance label">${T[lang].archFrom} ${link}</p>`;
    const dir = `${prefix(lang).slice(1)}/docs/architecture/`.replace(/^\//, "");
    write(path.join(dir, "index.html"), docsPage(lang, "architecture", doc, extra));
  }


  write("404.html", layout({ lang: "en", title: "Not found · speculor", description: "Not found", route: "/404.html", body: `<section class="wrap section"><h1>404</h1><p><a href="/">speculor.pro</a></p></section>`, active: "" }));
  console.log(`built public/ (speculor ${arch.commit.slice(0, 7)})`);
}

main().catch((e) => {
  console.error(`build failed: ${e.message}`);
  process.exit(1);
});
