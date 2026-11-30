// speculor.pro: progressive enhancement only. Every page reads fine without this file.
(() => {
  document.documentElement.classList.add("js");
  const lang = document.body.dataset.lang || "en";

  // Remember the language the visitor chose with the switch (no automatic redirects).
  for (const a of document.querySelectorAll("[data-lang-switch]")) {
    a.addEventListener("click", () => { try { localStorage.setItem("speculor-lang", a.dataset.langSwitch); } catch (_) {} });
  }

  // "How it works": four steps, one diagram.
  for (const flow of document.querySelectorAll("[data-flow]")) {
    const buttons = [...flow.querySelectorAll("[data-step-btn]")];
    const show = (step, focus) => {
      flow.dataset.step = step;
      for (const b of buttons) {
        const on = b.dataset.stepBtn === step;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      }
      for (const p of flow.querySelectorAll("[data-panel]")) p.hidden = p.dataset.panel !== step;
    };
    buttons.forEach((b, i) => {
      b.addEventListener("click", () => show(b.dataset.stepBtn));
      b.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        show(buttons[(i + d + buttons.length) % buttons.length].dataset.stepBtn, true);
      });
    });
    show(flow.dataset.step || "observe");
  }

  // Copy buttons.
  for (const btn of document.querySelectorAll("[data-copy]")) {
    btn.addEventListener("click", async () => {
      const src = btn.parentElement.querySelector("[data-copy-src]");
      const text = src.innerText.split("\n").map((l) => l.replace(/\s+#.*$/, "")).join("\n").trim();
      try { await navigator.clipboard.writeText(text); btn.textContent = lang === "pt" ? "copiado" : "copied"; }
      catch (_) { btn.textContent = lang === "pt" ? "selecione e copie" : "select and copy"; }
      setTimeout(() => (btn.textContent = lang === "pt" ? "copiar" : "copy"), 2000);
    });
  }

  // Live data from the demo server, when it answers. The demo page has its own script (demo.js).
  window.SPECULOR_API = "https://demo.speculor.pro/api";
  const feed = document.querySelector("[data-live-feed]");
  const impact = document.querySelector("[data-impact]");
  if (!feed && !impact) return;
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), 6000);
  fetch(`${window.SPECULOR_API}/state`, { signal: ctl.signal, cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((s) => {
      if (impact && s.surfaces && Number.isFinite(s.surfaces.used)) {
        const u = s.surfaces;
        impact.textContent = lang === "pt"
          ? `No servidor de demonstração: ${u.used} de ${u.tracked} superfícies em uso; ${u.cut} cortadas.`
          : `On the demo server: ${u.used} of ${u.tracked} surfaces in use; ${u.cut} cut.`;
      }
      const lines = (s.events || []).slice(-4);
      if (feed && lines.length) {
        const pre = feed.querySelector("[data-feed-lines]");
        pre.textContent = "";
        for (const ev of lines) {
          const row = document.createElement("div");
          const t = document.createElement("span"); t.className = "t-dim"; t.textContent = ev.at + " ";
          const v = document.createElement("span"); v.className = ev.verdict === "DENY" ? "t-crit" : ev.verdict === "AUDIT" ? "t-warn" : "t-ok"; v.textContent = ev.verdict;
          row.append(t, v, document.createTextNode("  " + ev.text));
          pre.append(row);
        }
        const c = document.createElement("span"); c.className = "cursor"; pre.append(c);
        const badge = feed.querySelector("[data-feed-badge]");
        badge.className = "badge live"; badge.textContent = lang === "pt" ? "ao vivo" : "live";
        const note = feed.querySelector("[data-feed-note]");
        note.textContent = lang === "pt" ? "Linhas do servidor de demonstração, agora." : "Lines from the demo server, now.";
      }
    })
    .catch(() => {});
})();
