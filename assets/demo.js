// The live demo page. It never shows an empty screen: it starts from the reading embedded at build time
// (or example data, labelled as such), then switches to the live server when it answers.
(() => {
  const API = "https://demo.speculor.pro/api";
  const lang = document.body.dataset.lang || "en";
  const S = {
    en: {
      snapshot: "last reading", live: "live", example: "example data", down: "offline",
      at: (t) => `as of ${t}`,
      readAgo: (s) => (s < 60 ? `read ${s} s ago` : s < 3600 ? `read ${Math.round(s / 60)} min ago` : `read ${Math.round(s / 3600)} h ago`),
      connecting: "Connecting to the demo server…",
      slow: (ago) => `The demo server is slow to answer. Showing the last reading${ago ? ` (${ago})` : ""}.`,
      downMsg: "The live server is unreachable right now. What you see is the last reading, not live. The same attempts run in the run-it-yourself guide, and every hook's deny test runs in CI on every push.",
      exampleMsg: "These are example numbers, shown until the live server answers. They are not measurements.",
      tryOffline: "The live server is unreachable, so tries are off for now.",
      running: "running…",
      denied: (e, m, ms) => `denied by the kernel: ${e} (${m}) · ${ms} ms`,
      allowed: (ms) => `allowed · ${ms} ms`,
      notDenied: "Not denied.",
      limit: (s) => `One try every 10 s per visitor. Ready again in ${s} s.`,
      failed: "That try didn't run (server error). Every hook's deny test also runs in CI on every push.",
      notEnforcing: "speculor is not enforcing on this server right now (it may be rehearsing), so tries are off. The reading above shows its mode.",
      repeat: "Same attempt within the last 10 seconds: speculor counts repeats in the kernel and reports them together. Its line:",
      notSpeculor: "The kernel refused, but speculor wrote no line for it: something else on this server refused it (on Ubuntu 24.04, AppArmor restricts user namespaces).",
      skipped: (m) => `Not run: ${m}.`,
      modes: { enforcing: "enforcing", observing: "rehearsing", "learning only": "learning" },
      modeNotes: { enforcing: "cuts are denied", observing: "would-be denials are logged, not denied", "learning only": "watching; nothing denied" },
      hooksNote: "each one tests itself every 5 minutes",
      tested: (ago) => `tested ${ago}`,
      cutNames: {
        "socket families": "socket types servers rarely use",
        "user namespace creation": "creating user namespaces",
        "sockets inside user namespaces": "firewall and IPsec settings from inside a user namespace",
        "mounts inside user namespaces": "mounting filesystems from inside a user namespace",
        "x_tables configuration inside user namespaces": "iptables rules from inside a user namespace",
        "transport protocols (SCTP, DCCP)": "the SCTP and DCCP protocols",
        "TCP upper-layer protocols (kTLS)": "TLS and other add-ons inside the kernel's TCP",
        "terminal line disciplines": "turning a terminal into a network link",
        "traffic control configuration inside user namespaces": "network traffic rules from inside a user namespace",
        "module autoload": "programs without privileges loading kernel modules",
        "module loads": "loading modules from files root does not own",
        "usermode-helper execs": "the kernel starting helper programs from files root does not own",
      },
      host: (h, v) => `${h.distro} · kernel ${h.kernel} · speculor ${v}`,
      noEvents: "No decisions yet.",
      ago: (m) => (m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`),
    },
    pt: {
      snapshot: "última leitura", live: "ao vivo", example: "dados de exemplo", down: "fora do ar",
      at: (t) => `de ${t}`,
      readAgo: (s) => (s < 60 ? `lido há ${s} s` : s < 3600 ? `lido há ${Math.round(s / 60)} min` : `lido há ${Math.round(s / 3600)} h`),
      connecting: "Conectando ao servidor de demonstração…",
      slow: (ago) => `O servidor de demonstração está demorando. Mostrando a última leitura${ago ? ` (${ago})` : ""}.`,
      downMsg: "O servidor ao vivo não responde agora. O que aparece é a última leitura, não o ao vivo. As mesmas tentativas rodam no guia para rodar você mesmo, e o teste de negação de cada hook roda no CI a cada push.",
      exampleMsg: "Estes são números de exemplo, mostrados até o servidor ao vivo responder. Não são medições.",
      tryOffline: "O servidor ao vivo não responde, então as tentativas estão desligadas por enquanto.",
      running: "rodando…",
      denied: (e, m, ms) => `negado pelo kernel: ${e} (${m}) · ${ms} ms`,
      allowed: (ms) => `permitido · ${ms} ms`,
      notDenied: "Não negado.",
      limit: (s) => `Uma tentativa a cada 10 s por visitante. Liberado de novo em ${s} s.`,
      failed: "A tentativa não rodou (erro no servidor). O teste de negação de cada hook também roda no CI a cada push.",
      notEnforcing: "O speculor não está aplicando neste servidor agora (pode estar ensaiando), então as tentativas estão desligadas. A leitura acima mostra o modo.",
      repeat: "A mesma tentativa nos últimos 10 segundos: o speculor conta as repetições no kernel e as informa juntas. A linha dele:",
      notSpeculor: "O kernel recusou, mas o speculor não escreveu linha para isso: outra coisa neste servidor recusou (no Ubuntu 24.04, o AppArmor restringe user namespaces).",
      skipped: (m) => `Não rodou: ${m}.`,
      modes: { enforcing: "aplicando", observing: "ensaiando", "learning only": "aprendendo" },
      modeNotes: { enforcing: "os cortes são negados", observing: "o que seria negado é registrado, não negado", "learning only": "observando; nada é negado" },
      hooksNote: "cada uma se testa a cada 5 minutos",
      tested: (ago) => `testado ${ago}`,
      cutNames: {
        "socket families": "tipos de socket que servidores quase nunca usam",
        "user namespace creation": "criar user namespaces",
        "sockets inside user namespaces": "configurar firewall e IPsec de dentro de um user namespace",
        "mounts inside user namespaces": "montar sistemas de arquivos de dentro de um user namespace",
        "x_tables configuration inside user namespaces": "regras de iptables de dentro de um user namespace",
        "transport protocols (SCTP, DCCP)": "os protocolos SCTP e DCCP",
        "TCP upper-layer protocols (kTLS)": "TLS e outros complementos dentro do TCP do kernel",
        "terminal line disciplines": "transformar um terminal num link de rede",
        "traffic control configuration inside user namespaces": "regras de tráfego de rede de dentro de um user namespace",
        "module autoload": "programas sem privilégio carregando módulos do kernel",
        "module loads": "carregar módulos de arquivos que não são do root",
        "usermode-helper execs": "o kernel iniciar programas auxiliares de arquivos que não são do root",
      },
      host: (h, v) => `${h.distro} · kernel ${h.kernel} · speculor ${v}`,
      noEvents: "Nenhuma decisão ainda.",
      ago: (m) => (m < 1 ? "agora" : m < 60 ? `há ${m} min` : `há ${Math.round(m / 60)} h`),
    },
  }[lang];

  const $ = (sel) => document.querySelector(sel);
  const set = (k, v) => { const el = document.querySelector(`[data-k="${k}"]`); if (el) el.textContent = v; };
  const minutesSince = (iso) => Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  let current = null;
  let liveOk = false;

  function badge(el, kind) {
    el.className = `badge ${kind === "snapshot" ? "recorded" : kind}`;
    el.textContent = S[kind];
  }

  function notice(text, bad) {
    const n = $("[data-notice]");
    if (!text) { n.hidden = true; return; }
    n.hidden = false;
    n.className = `notice${bad ? " bad" : ""}`;
    n.textContent = text;
  }

  function line(ev) {
    const row = document.createElement("div");
    const t = document.createElement("span"); t.className = "t-dim"; t.textContent = `${ev.at} `;
    const v = document.createElement("span");
    v.className = ev.verdict === "DENY" ? "t-crit" : ev.verdict === "AUDIT" ? "t-warn" : "t-ok";
    v.textContent = ev.verdict;
    row.append(t, v, document.createTextNode(`  ${ev.text}`));
    return row;
  }

  function render(state, kind) {
    current = state;
    const st = state.status || {};
    badge($("[data-state-badge]"), kind);
    tick();
    set("mode", S.modes[st.mode] || st.mode || "?");
    set("modeNote", S.modeNotes[st.mode] || "");
    const hooks = st.hooks || [];
    const working = hooks.filter((h) => h.working).length;
    set("hooks", hooks.length ? `${working}/${hooks.length}` : "?");
    set("hooksNote", hooks.length ? S.hooksNote : "");
    set("rules", st.allow_rules ?? "?");
    set("denied", st.decisions ? String(st.decisions.denied) : "?");
    if (state.host) set("host", S.host(state.host, st.version || "?"));

    const cuts = $("[data-cuts]");
    cuts.textContent = "";
    for (const c of st.cuts || []) { const li = document.createElement("li"); li.textContent = S.cutNames[c] || c; cuts.append(li); }

    const hl = $("[data-hooks]");
    hl.textContent = "";
    for (const h of hooks) {
      const d = document.createElement("div");
      const name = document.createElement("span"); name.textContent = h.hook;
      const tag = document.createElement("span");
      tag.className = h.working ? "t-ok" : "t-crit";
      tag.textContent = `${h.working ? "✓" : "✕"}${h.last_canary ? " " + S.tested(S.ago(minutesSince(h.last_canary))) : ""}`;
      d.append(name, tag);
      hl.append(d);
    }

    const feed = $("[data-feed]");
    feed.textContent = "";
    const evs = state.events || [];
    if (!evs.length) feed.textContent = S.noEvents;
    for (const ev of evs.slice(-40)) feed.append(line(ev));
    feed.scrollTop = feed.scrollHeight;
    badge($("[data-feed-state]"), kind);
  }

  function tick() {
    const el = $("[data-state-time]");
    if (!current || !current.at || Number.isNaN(Date.parse(current.at))) { el.textContent = ""; return; }
    el.textContent = S.readAgo(Math.max(0, Math.round((Date.now() - Date.parse(current.at)) / 1000)));
  }
  setInterval(tick, 1000);

  function fetchJson(url, opts = {}, ms = 10000) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    return fetch(url, { cache: "no-store", ...opts, signal: ctl.signal })
      .finally(() => clearTimeout(timer))
      .then(async (r) => ({ status: r.status, headers: r.headers, body: await r.json().catch(() => ({})) }));
  }

  // 1. The embedded reading (real, from build time) or example data.
  const embedded = document.getElementById("demo-snapshot");
  let start = null;
  try { start = JSON.parse(embedded.textContent); } catch (_) {}
  if (start) {
    render(start.state, start.kind);
    if (start.kind === "example") notice(S.exampleMsg);
  }

  // 2. The live server.
  notice(S.connecting);
  const slowTimer = setTimeout(() => {
    if (!liveOk) notice(S.slow(start && start.state.at ? S.ago(minutesSince(start.state.at)) : ""));
  }, 4000);

  function poll(first) {
    return fetchJson(`${API}/state`)
      .then((r) => {
        if (r.status !== 200 || !r.body.status) throw new Error(String(r.status));
        liveOk = true;
        clearTimeout(slowTimer);
        notice("");
        render(r.body, "live");
        setTryEnabled(true);
      })
      .catch(() => {
        if (first || liveOk) {
          liveOk = false;
          clearTimeout(slowTimer);
          notice(S.downMsg, true);
          badge($("[data-state-badge]"), start && start.kind === "example" ? "example" : "down");
          setTryEnabled(false);
        }
      });
  }
  poll(true);
  setInterval(() => { if (!document.hidden) poll(false); }, 10000);

  // 3. Tries.
  const tries = [...document.querySelectorAll("[data-try]")];
  function setTryEnabled(on) {
    for (const t of tries) {
      const b = t.querySelector("button");
      b.disabled = !on;
      b.title = on ? "" : S.tryOffline;
    }
  }
  setTryEnabled(false);

  for (const t of tries) {
    const btn = t.querySelector("button");
    const out = t.querySelector(".result");
    btn.addEventListener("click", () => {
      btn.disabled = true;
      out.className = "result t-dim";
      out.textContent = S.running;
      fetchJson(`${API}/try/${t.dataset.try}`, { method: "POST" }, 15000)
        .then((r) => {
          if (r.status === 429) {
            const s = Number(r.body.retry_after || r.headers.get("Retry-After") || 10);
            out.className = "result t-warn";
            out.textContent = S.limit(s);
            return;
          }
          if (r.status === 409) { out.className = "result t-warn"; out.textContent = S.notEnforcing; return; }
          if (r.status !== 200) throw new Error(String(r.status));
          const res = r.body;
          out.textContent = "";
          const head = document.createElement("div");
          const note = (text) => { const n = document.createElement("div"); n.className = "t-dim"; n.textContent = text; out.append(n); };
          if (res.skipped) { head.className = "t-dim"; head.textContent = S.skipped(res.skipped); }
          else if (res.denied) { head.className = "t-crit"; head.textContent = S.denied(res.errno || "—", res.message, res.ms); }
          else if (res.expect === "allowed") { head.className = "t-ok"; head.textContent = S.allowed(res.ms); }
          else { head.className = "t-warn"; head.textContent = `${S.notDenied} ${res.message || ""}`; }
          out.className = "result";
          out.append(head);
          if (res.denied && !res.by_speculor && !res.repeat) note(S.notSpeculor);
          if (res.repeat) note(S.repeat);
          for (const ev of res.lines || []) out.append(line(ev));
          poll(false);
        })
        .catch(() => { out.className = "result t-warn"; out.textContent = S.failed; })
        .finally(() => setTimeout(() => { btn.disabled = !liveOk; }, 1000));
    });
  }
})();
