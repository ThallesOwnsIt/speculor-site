// The "how it works" diagram: one drawing, four states. The page's CSS shows the state of the step the flow is on
// (data-step on .flow); without JS it stays on "observe" and every step's text is shown below it.
// Every label sits in its own clear space: no text crosses a line or a box (check with `node check-diagram.mjs`).

const L = {
  en: {
    user: "user space", kernel: "kernel", daemon: "speculor service",
    progs: "programs", progsSub: "nginx · postgres · cron",
    check: "kernel security check", checkSub: "LSM hook",
    bpf: "speculor (BPF)", bpfSub: "allows or denies",
    rules: "rules in the kernel", rulesSub: "cuts and allow rules",
    journal: "journal", journalSub: "one line per decision",
    learn: "learning", learnSub: "who uses what",
    policy: "policy file", policySub: "reviewed by you",
    syscall: "syscall", events: "events", proposes: "proposes", loads: "loads", checks: "checks",
    allowed: "allowed, logged", denied: "EPERM",
    title: "How a decision flows through speculor",
  },
  pt: {
    user: "espaço de usuário", kernel: "kernel", daemon: "serviço do speculor",
    progs: "programas", progsSub: "nginx · postgres · cron",
    check: "checagem de segurança", checkSub: "hook LSM do kernel",
    bpf: "speculor (BPF)", bpfSub: "permite ou nega",
    rules: "regras no kernel", rulesSub: "cortes e liberações",
    journal: "journal", journalSub: "uma linha por decisão",
    learn: "aprendizado", learnSub: "quem usa o quê",
    policy: "arquivo de política", policySub: "revisado por você",
    syscall: "syscall", events: "eventos", proposes: "propõe", loads: "carrega", checks: "consulta",
    allowed: "permitido, registrado", denied: "EPERM",
    title: "Como uma decisão passa pelo speculor",
  },
};

const ALL = "on-observe on-propose on-rehearse on-apply";

function box(x, y, w, h, main, sub, cls) {
  return `<g class="g ${cls}"><rect class="box" x="${x}" y="${y}" width="${w}" height="${h}"/>` +
    `<text class="t" x="${x + w / 2}" y="${y + 22}" text-anchor="middle">${main}</text>` +
    `<text class="s" x="${x + w / 2}" y="${y + 39}" text-anchor="middle">${sub}</text></g>`;
}

function head(x, y, dir) {
  const p = {
    r: [[x, y], [x - 7, y - 4], [x - 7, y + 4]],
    l: [[x, y], [x + 7, y - 4], [x + 7, y + 4]],
    d: [[x, y], [x - 4, y - 7], [x + 4, y - 7]],
    u: [[x, y], [x - 4, y + 7], [x + 4, y + 7]],
  }[dir];
  return `<polygon class="head" points="${p.map((q) => q.join(",")).join(" ")}"/>`;
}

function arrow(d, [hx, hy, dir], cls, label) {
  const text = label ? `<text class="lbl" x="${label[1]}" y="${label[2]}" text-anchor="${label[3] || "start"}">${label[0]}</text>` : "";
  return `<g class="g ${cls}"><path class="line" d="${d}"/>${head(hx, hy, dir)}${text}</g>`;
}

export function flowSvg(lang) {
  const t = L[lang];
  return `<div class="diagram"><svg class="dg" viewBox="0 0 700 300" role="img" aria-label="${t.title}">
<rect class="region" x="254" y="30" width="192" height="258"/>
<text class="rl" x="20" y="20">${t.user}</text><text class="rl" x="265" y="20">${t.kernel}</text><text class="rl" x="515" y="20">${t.daemon}</text>
${box(20, 40, 170, 64, t.progs, t.progsSub, ALL)}
${box(265, 40, 170, 52, t.check, t.checkSub, ALL)}
${box(265, 132, 170, 52, t.bpf, t.bpfSub, ALL)}
${box(265, 224, 170, 52, t.rules, t.rulesSub, "on-rehearse on-apply")}
${box(515, 40, 170, 52, t.journal, t.journalSub, "on-rehearse on-apply")}
${box(515, 132, 170, 52, t.learn, t.learnSub, "on-observe on-propose")}
${box(515, 224, 170, 52, t.policy, t.policySub, "on-propose on-rehearse on-apply")}
${arrow("M190 62 H259", [265, 62, "r"], ALL, [t.syscall, 227, 54, "middle"])}
${arrow("M350 92 V126", [350, 132, "d"], ALL)}
${arrow("M435 158 H509", [515, 158, "r"], "on-observe", [t.events, 480, 176, "middle"])}
${arrow("M435 142 H470 V66 H509", [515, 66, "r"], "on-rehearse on-apply")}
${arrow("M600 184 V218", [600, 224, "d"], "on-propose", [t.proposes, 608, 208])}
${arrow("M515 250 H441", [435, 250, "l"], "on-rehearse on-apply", [t.loads, 480, 243, "middle"])}
${arrow("M350 184 V218", [350, 224, "d"], "on-rehearse on-apply", [t.checks, 358, 208])}
<g class="only-apply">${arrow("M265 170 H105 V110", [105, 104, "u"], "deny", [t.denied, 244, 188, "end"])}</g>
<g class="only-rehearse">${arrow("M265 170 H105 V110", [105, 104, "u"], "allow", [t.allowed, 244, 188, "end"])}</g>
</svg></div>`;
}
