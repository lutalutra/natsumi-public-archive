/* ---- A project's page at /projects/<slug>/ (2026-12-06, her brief: Hearsay Landscapes). Everything comes from the
   temporary file content/projects-temp.json (the project with that slug, its "page"), to be replaced by the project
   bank's data. views.js shows this section when the address is /projects/<slug>/ (tools/pages.py writes those pages).
   From top to bottom: ← Projects (always at the top) · status, title, subtitle, one line, description; facts on the right
   (status, started, what it collects, methods) · the collection (square specimen photographs; captions = facts only) ·
   the works · Records (rows; a record with photos is a block; filter by kind) · what came out of it (Inventory), origin,
   neighbours. One language per page: nothing falls back to the other language.
   Her rules for showing this project (kept in the data as page._rules): no national emblem whole and alone as the main
   picture — broken, mixed, or several sources side by side; specimens in flat light on a plain ground; no tourism words. ---- */
(() => {
  const sec = document.getElementById("project"); if (!sec) return;
  const A = window.ARCHIVE || {};
  const byId = Object.fromEntries((A.works || []).map(w => [w.id, w]));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ja = () => (document.documentElement.lang || "").startsWith("ja");
  // v51 (her 「日本語タイトル未定 とかも削除」 2026-12-08): a text that is only a bracketed placeholder — ［日本語タイトル未定］,
  // [Title to be decided], [Notes on …] — is not shown; the data keeps it. SHOW_TBD = true shows them again
  const SHOW_TBD = false, tbd = s => !SHOW_TBD && /^\s*[［\[][^］\]]*[］\]]\s*$/.test(s || "");
  const L = o => { const v = (o && (ja() ? o.ja : o.en)) || ""; return tbd(v) ? "" : v; };
  const sp = t => esc(t).replace(/ {2,}/g, m => "\u00a0".repeat(m.length));   // several spaces stay: "Portraits of (        )"
  const it = t => /[　-ヿ㐀-鿿＀-￯]/.test(t) ? `<span class="tt">${sp(t)}</span>` : `<i>${sp(t)}</i>`;   // Japanese never slanted
  const W = {
    back: { en: "← Back to Projects", ja: "← Projects に戻る" },
    status: { en: "Status", ja: "状態" }, started: { en: "Started", ja: "始まり" }, forms: { en: "Form", ja: "形" },
    collects: { en: "Collecting", ja: "集めるもの" }, methods: { en: "Methods", ja: "手法" },
    untitled: { en: "Title to be decided", ja: "タイトル未定" },
    all: { en: "All", ja: "すべて" }, research: { en: "Research", ja: "リサーチ" }, experiment: { en: "Experiment", ja: "実験" }, note: { en: "Note", ja: "メモ" },
    mass: { en: "Mass-produced", ja: "量産" }, hand: { en: "Handmade", ja: "手仕事" },
    outputs: { en: "Presented from this project · Inventory", ja: "ここから生まれた発表 · Inventory" },
    origin: { en: "From ↖", ja: "由来 ↖" }, neighbours: { en: "Next to it ↔", ja: "隣 ↔" },
    project: { en: "Project", ja: "Project" }, gallery: { en: "Gallery", ja: "Gallery" },
    none: { en: "None yet.", ja: "まだありません。" },
    filter: { en: "Filter by kind", ja: "種類で絞り込み" },
  };
  // the projects: /projects.json on the site (publish_site.sh writes it without the working notes); in the source tree
  // the temporary file itself. Loaded once and shared by home.js and project.js
  const projectsData = () => window.NS_PROJECTS || (window.NS_PROJECTS = fetch("/projects.json", { cache: "no-cache" })
    .then(r => r.ok ? r : fetch("/content/projects-temp.json", { cache: "no-cache" })).then(r => r.ok ? r.json() : null).catch(() => null));
  const KINDS = ["research", "experiment", "note"];
  let data = null, kind = "all";
  const load = () => data ? Promise.resolve(data)
    : projectsData().then(j => (data = (j && j.projects) || [])).catch(() => (data = []));
  // v51 (her request 2026-12-08): until projects can be posted — no "From", no record dates, no empty photo frames.
  // The data keeps everything; true brings each back
  const SHOW_ORIGIN = false, SHOW_DATES = false, PHOTOS_FULL = false, SHOW_KINDS = false, SHOW_RECORDS = false, SHOW_STATUS = false;   // status label hidden (her 「製作中とかの表記もいらん」); Records hidden too (her 「再制作を開始 とかも削除で」 2026-12-08)   // kinds = Note / Research … and their filter (her 「note も隠して」)
  const slug = () => { const m = location.pathname.match(/\/projects\/([^/]+)\/$/); return m ? decodeURIComponent(m[1]) : ""; };
  const pic = (m, cls) => m && m.src && m.w && m.h
    ? `<img class="${cls || ""}" src="${esc(m.src)}" alt="${esc(L(m.alt))}" width="${m.w}" height="${m.h}" loading="lazy" decoding="async">` : "";
  const head = (name, sub, extra) => `<div class="pj-h"><h2>${esc(name)}</h2>${sub ? `<span class="pj-hs">${esc(sub)}</span>` : ""}${extra || ""}</div>`;

  // one specimen: a square photograph (a plain frame until there is one); the caption only states facts
  const specimen = m => {
    const facts = [L(m.material), L(m.made), L(m.acquired), m.making && W[m.making] ? L(W[m.making]) : ""].filter(Boolean).join(" · ");
    return `<figure class="pj-spec"><span class="pj-sq">${pic(m)}</span>${L(m.motif) || facts
      ? `<figcaption>${L(m.motif) ? `${esc(L(m.motif))}` : ""}${facts ? `<span class="f">${esc(facts)}</span>` : ""}</figcaption>` : ""}</figure>`;
  };
  const work = w => `<div class="pj-work"><span class="pj-no">No.${esc(w.no)}${L(w.status) ? ` · ${esc(L(w.status))}` : ""}</span>`
    + `<span class="pj-wt">${L(w.title) ? `<span class="t">${it(L(w.title))}</span>` : (SHOW_TBD ? `<span class="t quiet">${esc(L(W.untitled))}</span>` : "")}`
    + `${L(w.text) ? `<span class="d">${esc(L(w.text))}</span>` : ""}</span></div>`;
  // a record: a row (date, kind, title, the start of the text) that opens to the text; with photos, a block
  const record = r => {
    const k = KINDS.includes(r.kind) ? r.kind : "note", txt = L(r.text), ims = (r.images || []).filter(m => m && m.src);
    const meta = `<span class="pj-rm">${SHOW_DATES ? `<span class="d">${esc(r.date)}</span>` : ""}${SHOW_KINDS ? `<span>${esc(L(W[k]))}</span>` : ""}</span>`;
    if (ims.length) return `<div class="pj-rec block" data-kind="${k}">${meta}<div class="pj-rb"><span class="t">${esc(L(r.title))}</span>`
      + `${txt ? `<p>${esc(txt)}</p>` : ""}<div class="pj-rp">${ims.map(m => pic(m)).join("")}</div></div></div>`;
    const row = `${meta}<span class="pj-rt"><span class="t">${esc(L(r.title))}</span>${txt ? `<span class="peek">${esc(txt)}</span>` : ""}</span>`;
    return txt ? `<details class="pj-rec" data-kind="${k}"><summary>${row}<span class="pm" aria-hidden="true"></span></summary><p>${esc(txt)}</p></details>`
      : `<div class="pj-rec" data-kind="${k}"><div class="pj-row">${row}</div></div>`;
  };
  const link = (href, inner) => `<a href="${esc(href)}">${inner}</a>`;
  const outputs = ids => ids.map(id => { const w = byId[id]; return `<li>${link((ja() ? "/ja/inventory/#" : "/inventory/#") + id, w ? `${it(L(w.title))}, ${esc(w.year)}` : esc(id))}</li>`; }).join("");
  const origins = list => list.map(o => { const w = o && o.id && byId[o.id];
    return `<li>${w ? link(w.page || "#work=" + w.id, `${it(L(w.title))}, ${esc(w.year)}`) : esc(o && o.text || "")}</li>`; }).join("");
  // neighbours: { slug } = another project (its page), { id } = a work in the Gallery (its work page); a plain string = a slug
  const neighbours = (list, all) => list.map(x => { const o = typeof x === "string" ? { slug: x } : x || {};
    const n = o.slug && all.find(p => p.slug === o.slug), w = o.id && byId[o.id];
    if (n) return `<li><a href="/projects/${encodeURIComponent(o.slug)}/" data-nav>${it(L(n.title))}</a> <span class="k">${esc(L(W.project))}</span></li>`;
    if (w) return `<li>${link(w.page || "#work=" + w.id, `${it(L(w.title))}, ${esc(w.year)}`)} <span class="k">${esc(L(W.gallery))}</span></li>`;
    return ""; }).join("");

  function draw() {
    if (document.body.dataset.view !== "project") return;
    load().then(all => {
      const p = all.find(x => x.slug === slug()), g = (p && p.page) || {};
      const back = `<nav class="pj-back" aria-label="Projects"><a href="/" data-nav data-anchor="projects">${esc(L(W.back))}</a></nav>`;
      if (!p) { sec.innerHTML = back; return; }
      const facts = [[W.status, SHOW_STATUS ? L(p.status) : ""], [W.started, g.started], [W.forms, L(g.forms)], [W.collects, L(g.collects)], [W.methods, L(g.methods)]].filter(f => f[1]);
      const col = g.collection || {}, wk = g.works || {}, recs = g.records || [];
      const filt = `<div class="pj-filter" role="group" aria-label="${esc(L(W.filter))}">${["all", ...KINDS].map(k => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${esc(L(W[k]))}</button>`).join("")}</div>`;
      const orig = [].concat(p.origin || g.origin || []).filter(o => o && (o.id || o.text));
      const nb = neighbours(g.neighbours || [], all);
      sec.innerHTML = back
        + `<header class="pj-top"><div class="pj-intro">`
        + `${L(p.status) && SHOW_STATUS ? `<span class="hp-status">${esc(L(p.status))}</span>` : ""}`
        + `<h1 class="pj-title">${it(L(p.title))}${L(p.subtitle) ? `<span class="pj-sub">${esc(L(p.subtitle))}</span>` : ""}</h1>`
        + `${L(p.line) ? `<p class="pj-line">${L(p.line).split("\n").map(x => `<span class="lb">${esc(x)}</span>`).join(" ")}</p>` : ""}${L(g.text) ? `<p class="pj-text">${esc(L(g.text))}</p>` : ""}</div>`
        + `${facts.length ? `<dl class="pj-facts">${facts.map(([k, v]) => `<dt>${esc(L(k))}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : ""}</header>`
        + `${(col.items || []).length ? `<section class="pj-sec">${head(col.name || "", L(col.sub))}${PHOTOS_FULL || col.items.some(m => m && m.src) ? `<div class="pj-grid">${col.items.filter(m => PHOTOS_FULL || (m && m.src)).map(specimen).join("")}</div>` : ""}</section>` : ""}`   // v51: no empty frames until there are photos
        + `${(wk.items || []).length ? `<section class="pj-sec">${head(wk.name || "", L(wk.sub))}${wk.items.map(work).join("")}</section>` : ""}`
        + `${recs.length && SHOW_RECORDS ? `<section class="pj-sec pj-records">${head("Records", "", SHOW_KINDS ? filt : "")}<div class="pj-recs">${recs.map(record).join("")}</div></section>` : ""}`
        + `<section class="pj-foot">`
        + `<div><h2>${esc(L(W.outputs))}</h2>${(g.outputs || []).length ? `<ul>${outputs(g.outputs)}</ul>` : `<p class="quiet">${esc(L(W.none))}</p>`}</div>`
        + `${orig.length && SHOW_ORIGIN ? `<div><h2>${esc(L(W.origin))}</h2><ul>${origins(orig)}</ul></div>` : ""}`   // no origin: not shown at all (her rule)
        + `${nb ? `<div><h2>${esc(L(W.neighbours))}</h2><ul>${nb}</ul></div>` : ""}`   // no neighbours: not shown at all (her rule 12/6)
        + `</section>`;
      applyFilter();
      const name = ((window.NS_TITLES || {}).home || document.title).split(" — ")[0];   // the site name, as tools/pages.py writes it
      document.title = `${L(p.title)} — ${name}`;
    });
  }
  function applyFilter() {
    sec.querySelectorAll(".pj-filter button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    sec.querySelectorAll(".pj-recs > [data-kind]").forEach(r => { r.hidden = kind !== "all" && r.dataset.kind !== kind; });
  }
  sec.addEventListener("click", e => { const b = e.target.closest(".pj-filter button"); if (b) { kind = b.dataset.kind; applyFilter(); } });
  new MutationObserver(draw).observe(document.body, { attributes: true, attributeFilter: ["data-view"] });
  new MutationObserver(() => setTimeout(draw, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("popstate", () => setTimeout(draw, 0));
  draw();
})();
