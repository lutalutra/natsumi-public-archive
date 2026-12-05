/* preview-nav only (2026-12-02): one page per menu item, and the Index switching between the chart and the inventory.
   Loaded after site.js; the live site does not use this file. */
(() => {
  // each menu page has its own address (her decision 2026-12-03, 「ページ分けがいる」): / · /bookshelf/ · /about/ · /inventory/
  // (ja: /ja/inventory/). The pages are copies of index.html (tools/pages.py) with <base href="/">; moving between them
  // stays on the page (pushState), so nothing reloads. Old #bookshelf / #info / #chronology / #records links forward here.
  const isJa = () => (document.documentElement.lang || "").startsWith("ja");
  const PATH = v => v === "bookshelf" ? "/bookshelf/" : v === "info" ? "/about/" : v === "chronology" ? (isJa() ? "/ja/inventory/" : "/inventory/") : "/";
  const OLD = { "#archive": "archive", "#bookshelf": "bookshelf", "#info": "info", "#chronology": "chronology", "#records": "chronology" };
  const fromPath = (p = location.pathname) => /\/bookshelf\/$/.test(p) ? "bookshelf" : /\/about\/$/.test(p) ? "info" : /\/inventory\/$/.test(p) ? "chronology" : "archive";
  const viewOf = a => { const h = a.getAttribute("href") || ""; return OLD[h] || (h.startsWith("/") ? fromPath(h) : null); };
  const menuLinks = () => [...document.querySelectorAll(".menu a, .dmenu a")];
  window.__menuLink = v => menuLinks().find(a => a.closest(".menu") && viewOf(a) === v);

  // the tab title of each page (tools/pages.py writes them into the page; titles in the HTML stay as they are)
  const setTitle = () => { const T = window.NS_TITLES, v = document.body.dataset.view; if (!T || !v) return;
    const t = T[v === "chronology" && isJa() ? "chronology_ja" : v]; if (t) { const d = document.createElement("textarea"); d.innerHTML = t; document.title = d.value; } };
  function setView(v, scroll = true) {
    document.body.dataset.view = v; setTitle();
    menuLinks().forEach(a => a.setAttribute("aria-current", viewOf(a) === v ? "page" : "false"));
    if (scroll) window.scrollTo({ top: 0, behavior: "instant" });
    if (v === "chronology" && document.body.dataset.index === "inventory") loadInventory();
  }

  // menu clicks switch the page in place and give it its address
  document.addEventListener("click", e => {
    const a = e.target.closest(".menu a, .dmenu a, a.home, .top .name");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;   // a new tab / window opens the address itself
    const v = a.matches("a.home, .top .name") ? "archive" : viewOf(a);
    if (!v) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (location.pathname !== PATH(v) || location.hash) history.pushState(null, "", PATH(v) + location.search);
    setView(v);
    const bg = document.querySelector(".burger");   // close the hamburger menu the site's own way
    if (bg && bg.getAttribute("aria-expanded") === "true") bg.click();
  }, true);
  addEventListener("popstate", () => { const v = OLD[location.hash] || fromPath(); if (v !== document.body.dataset.view) setView(v); });
  // other in-page links ("#main", a record in the inventory …): with <base href="/"> the browser would read them as "/#…"
  // and leave this page; keep them on it (only when no script of the site has taken the click already)
  addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || location.pathname === "/") return;
    e.preventDefault(); location.hash = a.getAttribute("href");
  });
  // the inventory's address follows the language (/inventory/ ⇄ /ja/inventory/)
  const invHref = () => menuLinks().forEach(a => { if (viewOf(a) === "chronology") a.setAttribute("href", PATH("chronology")); });
  invHref();
  new MutationObserver(() => {
    invHref();
    if (document.body.dataset.view === "chronology" && location.pathname !== PATH("chronology")) history.replaceState(null, "", PATH("chronology") + location.search + location.hash);
    setTitle();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // Index: a switch between the chart (as now) and the inventory, inside the same page
  const bar = document.querySelector("#chronology .bar");
  const inv = document.querySelector("#chronology .inv-link");
  if (inv) inv.remove();
  const sw = document.createElement("div");
  sw.className = "ix-switch"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Index view");
  sw.innerHTML = '<button type="button" data-ix="chart" aria-pressed="true">Index</button><button type="button" data-ix="inventory" aria-pressed="false">Inventory</button>';
  // one bar: title, the chart/inventory switch, then that view's own controls (chart filters, or open/close all records)
  const title = document.getElementById("chronoTitle");
  if (title && title.parentElement === bar) title.after(sw); else bar.prepend(sw);
  const tools = document.createElement("span");
  tools.className = "ix-tools";
  tools.innerHTML = '<button type="button" data-all="1">Open all</button><span aria-hidden="true"> / </span><button type="button" data-all="0">Close all</button>';
  const invTools = document.createElement("span"); invTools.className = "ix-invtools";
  tools.prepend(invTools);
  bar.appendChild(tools);
  // phones: one on/off switch instead of Open all / Close all (her request 2026-12-04, label "Details" / 「詳細」); PC keeps the two links
  const sw2 = document.createElement("button"); sw2.type = "button"; sw2.className = "ix-switch2"; sw2.setAttribute("role", "switch"); sw2.setAttribute("aria-checked", "false");
  const swLabel = () => { sw2.innerHTML = `<span class="sw-l">${isJa() ? "詳細" : "Details"}</span><span class="sw-t" aria-hidden="true"><i></i></span>`; };
  swLabel(); tools.appendChild(sw2);
  new MutationObserver(swLabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  sw2.addEventListener("click", () => {
    const on = sw2.getAttribute("aria-checked") !== "true";
    sw2.setAttribute("aria-checked", String(on));
    const inner = root && root.querySelector(`.tools [data-all="${on ? 1 : 0}"]`); if (inner) inner.click();
  });
  tools.addEventListener("click", e => {
    const b = e.target.closest("[data-all]"); if (!b || !root) return;
    const inner = root.querySelector(`.tools [data-all="${b.dataset.all}"]`); if (inner) inner.click();
  });
  const panel = document.createElement("div");
  panel.className = "ix-inventory";
  panel.innerHTML = '<div class="ix-host"></div>';
  document.getElementById("chronology").appendChild(panel);
  const host = panel.querySelector(".ix-host");

  /* the inventory list straight in the page (her decision 2026-12-04): no frame any more, so the page scrolls as one
     on phones (a tall frame made touch scrolling stall). The published list (inventory/list/, tools/pages.py) is read and
     placed in a shadow root: its own styles stay inside and cannot touch the site's, the site's cannot touch it.
     Its script runs against that root (a stand-in "document"); its window listeners are removed when the list is replaced. */
  const SANS = '"Helvetica Neue", Helvetica, Arial, "NS JP", "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif';
  let root = null, loaded = "", loading = "", ac = null;
  const scope = css => css.replace(/:root/g, ":host").replace(/\bhtml\b/g, ".ixh").replace(/\bbody\b/g, ".ixr");
  function standIn(r) {
    return new Proxy(document, { get(t, k) {
      if (k === "querySelector") return q => r.querySelector(q);
      if (k === "querySelectorAll") return q => r.querySelectorAll(q);
      if (k === "getElementById") return id => r.getElementById(id);
      if (k === "addEventListener") return (ty, fn, o) => r.addEventListener(ty, fn, o);
      if (k === "removeEventListener") return (ty, fn, o) => r.removeEventListener(ty, fn, o);
      if (k === "activeElement") return r.activeElement;
      if (k === "documentElement") return r.querySelector(".ixh");
      if (k === "body") return r.querySelector(".ixr");
      if (k === "head") return r;
      const v = Reflect.get(t, k); return typeof v === "function" ? v.bind(t) : v;
    } });
  }
  async function loadInventory() {
    const ja = (document.documentElement.lang || "").startsWith("ja");
    const src = ja ? "ja/inventory/list/" : "inventory/list/";   // the list itself (tools/pages.py); /inventory/ is this page
    if (loaded === src || loading === src) return;
    loading = src;
    let html; try { html = await (await fetch("/" + src)).text(); } catch (err) { loading = ""; return; }
    if (loading !== src) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    if (ac) ac.abort();   // the previous list's listeners on this page
    ac = new AbortController();
    const sig = ac.signal;
    if (!host.shadowRoot) host.attachShadow({ mode: "open" });
    root = host.shadowRoot;
    root.innerHTML = "";
    const st = document.createElement("style");
    st.textContent = [...doc.querySelectorAll("style")].map(x => scope(x.textContent)).join("\n") + `
.ixh,.ixr,.ixr *{font-family:${SANS} !important}
.ixr>main>header,h1.pt{display:none !important}   /* the site's bar is the only navigation */
.ixr{padding:0 !important;min-height:0 !important}.ixr>main{padding-top:8px !important;margin-top:0 !important}.ixr>main>.sidewrap{margin-top:0 !important}
.mbar,.msheet{display:none !important}
.ixr .foot{display:none !important}   /* the site's own footer is below already (her report 2026-12-04: doubled) */
main details,main h2,main h3{scroll-margin-top:var(--ixoff,140px)}`;
    root.appendChild(st);
    const h = document.createElement("div"); h.className = "ixh"; h.lang = doc.documentElement.lang || (ja ? "ja" : "en");
    const b = document.createElement("div"); b.className = "ixr";
    [...doc.body.children].forEach(el => { if (el.tagName !== "SCRIPT") b.appendChild(document.importNode(el, true)); });
    h.appendChild(b); root.appendChild(h);
    host.style.setProperty("--ixoff", (56 + (bar ? bar.offsetHeight : 64) + 12) + "px");
    // links inside the list point at records in it: with <base href="/"> the browser would leave for "/#…"
    root.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
      e.preventDefault(); const t = root.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
      if (t) { window.toFrameEl(t); history.replaceState(null, "", location.pathname + location.search + a.getAttribute("href")); }
    });
    // its own script, against the root; window listeners go with the signal
    // "#id" addresses stay on this page (with <base href="/"> they would point at the home page)
    const keep = u => typeof u === "string" && u.startsWith("#") ? location.pathname + location.search + u : u;
    const hist = { pushState: (st, t, u) => history.pushState(st, t, keep(u)), replaceState: (st, t, u) => history.replaceState(st, t, keep(u)),
                   back: () => history.back(), forward: () => history.forward(), go: n => history.go(n), get state() { return history.state; }, get length() { return history.length; } };
    const on = (ty, fn, o) => window.addEventListener(ty, fn, Object.assign(typeof o === "object" ? o : { capture: !!o }, { signal: sig }));
    [...doc.querySelectorAll("script:not([type]), script[type='text/javascript']")].forEach(x => {
      if (/localStorage\.setItem\("ns-lang"/.test(x.textContent)) return;   // the list's own language note: this page keeps its own
      try { new Function("document", "addEventListener", "history", x.textContent)(standIn(root), on, hist); } catch (err) { console.error(err); }
    });
    loaded = src; loading = "";
    compactTop(standIn(root), sig);
  }
  window.toFrameEl = el => { const off = 56 + (bar ? bar.offsetHeight : 64) + 12;   // below the header and the bar (taller on phones)
    scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - off) }); };
  // the inventory's filters live in the Records bar itself (her request 2026-12-02): section · form · (i); nothing above the list
  function compactTop(d, sig) {
    const ja = (d.documentElement.lang || "").startsWith("ja");
    const toc = d.querySelector("nav.toc"), filt = d.querySelector("nav.filters");
    const hide = el => el && el.style.setProperty("display", "none", "important");   // the page's CSS overrides [hidden]
    // (i): the description, last update and structure note, folded at the top of the list
    const info = d.createElement("div"); info.className = "cx-info"; hide(info);
    ["p.upd", "div.intro", "details.about"].forEach(q => { const el = d.querySelector(q); if (el) info.appendChild(el); });
    // Open all / Close all live inside the (i) note (her request 2026-12-02), not in the bar
    const oc = d.createElement("p"); oc.className = "cx-oc";
    oc.innerHTML = `<button type="button" data-cx="1">${ja ? "すべて開く" : "Open all"}</button> / <button type="button" data-cx="0">${ja ? "すべて閉じる" : "Close all"}</button>`;
    void oc;   // 2026-12-04 (her request): the bar's Open all / Close all is the only one
    const ab = info.querySelector("details.about");   // the structure, shown as it is (no second fold to open)
    if (ab) { ab.open = true; const sm = ab.querySelector("summary"); if (sm) { sm.tabIndex = -1; sm.addEventListener("click", e => e.preventDefault()); } }
    (toc || d.querySelector("main").firstElementChild).before(info);
    hide(toc); hide(filt);
    const st = d.createElement("style");
    st.textContent = `.cx-info{position:fixed;z-index:60;top:var(--ixtop,120px);right:16px;left:max(16px,calc(100vw - 16px - 720px));max-height:calc(100vh - var(--ixtop,120px) - 16px);overflow:auto;overscroll-behavior:contain;margin:0;padding:16px 20px;font-size:13px;background:#fff;border:1px solid #767676;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.08)}
.cx-info:focus{outline:none}.cx-x{float:right;width:44px;height:44px;margin:-10px -12px 0 8px;border:0;background:none;font:400 22px/1 inherit;color:#161616;cursor:pointer;border-radius:50%}.cx-x:hover{background:#f3f3f3}.cx-x:focus-visible{outline:2px solid #161616}
.cx-oc{margin:0 0 8px}.cx-oc button{font:inherit;color:#161616;background:none;border:0;padding:4px 0;min-height:32px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.cx-info details.about{display:block !important;margin:12px 0 0 !important}
.cx-info .about>summary{cursor:default;padding:4px 0 !important;background:none !important}.cx-info .about>summary::before{display:none !important}
.cx-info .about>summary:hover{background:none !important}
.cx-info .about dl{margin-left:0 !important;padding-left:0 !important;border-left:0 !important}
@media (max-width:760px){.cx-info .about dl{grid-template-columns:7rem minmax(0,1fr) !important}}`;   // the Records bar already has Section / Form on phones too   // no empty space above the list
    d.head.appendChild(st);

    // controls in the parent bar
    invTools.innerHTML = "";
    const sec = document.createElement("select"); sec.className = "ix-sel ix-go";   // moving within the list: looks like a link sec.setAttribute("aria-label", ja ? "区分へ移動" : "Go to section");
    sec.innerHTML = `<option value="">${ja ? "区分" : "Section"}</option>`;
    [...d.querySelectorAll(".tsr .tsb")].forEach(btn => {
      const g = document.createElement("optgroup"); g.label = btn.innerText.replace(/\s+\d+$/, "").trim();
      const tp = d.getElementById(btn.getAttribute("aria-controls"));
      (tp ? [...tp.querySelectorAll(".tl a")] : []).forEach(a => { const o = document.createElement("option"); o.value = decodeURIComponent(a.getAttribute("href").slice(1)); o.textContent = a.innerText.trim(); g.appendChild(o); });
      sec.appendChild(g);
    });
    sec.addEventListener("change", () => { const t = d.getElementById(sec.value); if (t) toFrameEl(t); here(); });
    // breadcrumb while scrolling (her request 2026-12-02): the selector shows where you are, "Area › Section"
    const first = sec.options[0], marks = [...sec.querySelectorAll("optgroup option")].map(o => ({ o, el: d.getElementById(o.value), area: o.parentElement.label }));
    function here() {
      let cur = null;
      marks.forEach(m => { if (m.el && m.el.getBoundingClientRect().top <= 140) cur = m; });
      first.textContent = cur ? `${cur.area} › ${cur.o.textContent}` : (ja ? "区分" : "Section");
      sec.value = ""; sec.classList.toggle("here", !!cur);
    }
    let raf = 0; addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(here); }, { passive: true, signal: sig });
    here();
    invTools.appendChild(sec);
    if (filt) {
      const btns = [...filt.querySelectorAll("button[data-f]")];
      const fs = document.createElement("select"); fs.className = "ix-sel ix-filter";   // narrowing the list: a filter pill, filled while active fs.setAttribute("aria-label", ja ? "形式で絞り込む" : "Filter by form");
      btns.forEach((x, i) => { const o = document.createElement("option"); o.value = i; o.textContent = x.innerText.trim(); if (x.getAttribute("aria-pressed") === "true") o.selected = true; fs.appendChild(o); });
      const mark = () => fs.classList.toggle("on", fs.value !== "0");
      fs.addEventListener("change", () => { btns[+fs.value].click(); mark(); }); mark();
      invTools.appendChild(fs);
    }
    const ib = document.createElement("button"); ib.type = "button"; ib.className = "ix-i"; ib.textContent = "i";
    ib.setAttribute("aria-label", ja ? "この目録について" : "About this inventory"); ib.setAttribute("aria-expanded", "false");
    // (i) opens the note as a panel just under the bar, wherever the page is; the page itself never moves (her request 2026-12-04)
    info.setAttribute("role", "dialog"); info.setAttribute("aria-label", ib.getAttribute("aria-label")); info.tabIndex = -1;
    const x = document.createElement("button"); x.type = "button"; x.className = "cx-x"; x.textContent = "×"; x.setAttribute("aria-label", ja ? "閉じる" : "Close");
    info.prepend(x);
    const isOpen = () => info.style.display !== "none";
    const shut = (back) => { if (!isOpen()) return; hide(info); ib.setAttribute("aria-expanded", "false"); if (back) ib.focus(); };
    const show = () => { host.style.setProperty("--ixtop", Math.round(bar.getBoundingClientRect().bottom + 6) + "px"); info.style.removeProperty("display"); ib.setAttribute("aria-expanded", "true"); info.focus({ preventScroll: true }); };
    ib.addEventListener("click", () => isOpen() ? shut(false) : show(), { signal: sig });
    x.addEventListener("click", () => shut(true));
    addEventListener("keydown", e => { if (e.key === "Escape" && isOpen()) shut(true); }, { signal: sig });
    addEventListener("click", e => { if (isOpen() && !e.composedPath().some(n => n === info || n === ib)) shut(false); }, { signal: sig });
    addEventListener("resize", () => shut(false), { signal: sig });
    invTools.appendChild(ib);
  }
  sw.addEventListener("click", e => {
    const b = e.target.closest("[data-ix]"); if (!b) return;
    document.body.dataset.index = b.dataset.ix;
    sw.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    if (b.dataset.ix === "inventory") loadInventory();
  });
  document.body.dataset.index = "inventory";   // 2026-12-03: the Records page is the Inventory only
  // language switch: the inventory follows
  new MutationObserver(() => { if (document.body.dataset.index === "inventory") loadInventory(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // the address decides the page; an old #link is forwarded to its address first
  { const old = OLD[location.hash]; if (old) history.replaceState(null, "", PATH(old) + location.search); }
  setView(fromPath(), false);
})();

/* ---- Records > Index chart from the inventory master (chart.js, tools/chart_data.py; her decision 2026-12-02) ----
   Each public record is its own line; Design practice by form; client-hidden records show year and kind only. */
(() => {
  const C = window.CHART; if (!C) return;
  const Y0 = 2013, NY = 15, ja = () => (document.documentElement.lang || "").startsWith("ja");
  const L = o => (o && (o.strict ? (ja() ? o.ja : o.en) : (ja() ? o.ja || o.en : o.en || o.ja))) || "";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const xp = y => (Math.max(Y0, Math.min(Y0 + NY - 1, y)) - Y0) / NY * 100;
  const grid = Array.from({ length: NY }, (_, i) => `<i style="left:${i / NY * 100}%"></i>`).join("");
  // Design practice (her decision 2026-12-03): no single records, one line per lane through the years with work,
  // broken where a year has none; no hover window. Artistic practice keeps its single dots.
  function designLane(lab, li) {
    const yrs = new Set();
    C.items.filter(i => i.band === "design" && i.lane === li).forEach(it => { for (let y = it.y0; y <= it.y1; y++) yrs.add(y); });
    if (!yrs.size) return "";
    const ys = [...yrs].sort((a, b) => a - b), segs = [];
    ys.forEach(y => { const s = segs[segs.length - 1]; if (s && y === s[1] + 1) s[1] = y; else segs.push([y, y]); });
    const pad = 0.18 / NY * 100;   // a little air at both ends of a segment, inside its year cells
    const lines = segs.map(([a, b]) => `<span class="dline" style="left:${xp(a) + pad}%;width:${(b - a + 1) / NY * 100 - 2 * pad}%"></span>`).join("");
    const said = segs.map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(", ");
    return `<div class="lane"><div class="lbl">${esc(L(lab))}</div><div class="marks dmarks" role="img" aria-label="${esc(L(lab))}: ${esc(said)}" style="height:34px"><div class="grid-lines">${grid}</div>${lines}</div></div>`;
  }
  function band(name, cls) {
    const lanes = C.lanes[name].map((lab, li) => {
      if (name === "design") return designLane(lab, li);
      // pack tightly: full bars first, then thin lines, then dots, each into the first line with free years;
      // a design lane never grows past CAP lines (her request 2026-12-02: compact, not everything has to show)
      const CAP = name === "design" ? 4 : 99, rank = it => !it.quiet ? 0 : it.y1 > it.y0 ? 1 : 2;
      const all = C.items.filter(i => i.band === name && i.lane === li).sort((a, b) => rank(a) - rank(b) || a.y0 - b.y0);
      const rows = [], its = [];   // rows[r] = set of taken years
      all.forEach(it => {
        const free = r => { for (let y = it.y0; y <= it.y1; y++) if (r.has(y)) return false; return true; };
        let r = rows.findIndex(free);
        if (r < 0) { if (rows.length >= CAP) return; r = rows.length; rows.push(new Set()); }
        for (let y = it.y0; y <= it.y1; y++) rows[r].add(y);
        it._row = r; its.push(it);
      });
      // every record as dots (her request 2026-12-02): one dot per year it runs; strong = larger and darker, small jobs lighter
      const marks = its.map(it => {
        const lbl = it.quiet ? `${it.y0}${it.ongoing ? "–" : it.y1 > it.y0 ? "–" + it.y1 : ""}, ${L(it.kind)}` : `${it.y0}, ${L(it.title)}`;
        const ys = Array.from({ length: it.y1 - it.y0 + 1 }, (_, k) => it.y0 + k);
        const dots = ys.map(y => `<i style="left:${(y - it.y0 + 0.5) / ys.length * 100}%"></i>`).join("");
        return `<button type="button" class="cmark ${name}${it.quiet ? " quiet" : " strong"}" data-cid="${esc(it.id)}" style="left:${xp(it.y0)}%;width:${ys.length / NY * 100}%;top:${10 + it._row * 14}px" aria-label="${esc(lbl)}">${dots}</button>`;
      }).join("");
      const theme = name === "art" && li < C.lanes.art.length - 1;   // the four themes; "Other works" and the media rows stay quiet
      return its.length ? `<div class="lane"><div class="lbl${theme ? " theme" : ""}">${esc(L(lab))}</div><div class="marks" style="height:${12 + Math.max(1, rows.length) * 14 + 8}px"><div class="grid-lines">${grid}</div>${marks}</div></div>` : "";
    }).join("");
    const head = name === "art" ? (ja() ? "作家活動" : "Artistic practice") : name === "spatial" ? (ja() ? "空間インスタレーション" : "Spatial installation") : (ja() ? "デザイン実践" : "Design practice");
    return `<div class="band ${cls}" data-mine="1"><div class="trackhead"><b>${esc(head)}</b></div>${lanes}</div>`;
  }
  const chart = document.getElementById("chart");
  function apply() {
    const a = chart.querySelector(".band-art"), d = chart.querySelector(".band-design");
    if (a && !a.dataset.mine) { a.insertAdjacentHTML("afterend", C.lanes.spatial ? band("spatial", "band-spatial") : ""); a.outerHTML = band("art", "band-art"); }
    if (d && !d.dataset.mine) d.outerHTML = band("design", "band-design");
  }
  new MutationObserver(() => apply()).observe(chart, { childList: true });
  apply();

  // the small window on pointing (or focus / tap); stays while the pointer is on the line or the window
  const pop = document.createElement("div"); pop.className = "peek pop cpop"; pop.hidden = true;
  chart.parentElement.appendChild(pop);
  let t = 0;
  const byId = {}; (window.ARCHIVE && window.ARCHIVE.works || []).forEach(w => byId[w.id] = w);
  function show(m) {
    const it = C.items.find(i => i.id === m.dataset.cid); if (!it) return;
    const w = byId[it.id], img = !it.quiet && w && w.images && w.images[0] ? (w.images[0].thumb || w.images[0].src) : "";
    const yr = `${it.y0}${it.ongoing ? "–" : it.y1 > it.y0 ? "–" + it.y1 : ""}`;
    pop.innerHTML = `<button type="button" class="pop-x" aria-label="Close">×</button>`
      + (img ? `<img src="${esc(img)}" alt="">` : "")
      + `<p class="s">${esc(yr)}</p>`
      + (it.quiet ? `<p class="t">${esc(L(it.kind))}</p>` : `<p class="t">${esc(L(it.title))}</p>${L(it.kind) ? `<p class="s">${esc(L(it.kind))}</p>` : ""}${L(it.place) ? `<p class="s">${esc(L(it.place))}</p>` : ""}`)
      + (!it.quiet && w && w.page ? `<a class="go" href="${esc(w.page)}">${ja() ? "詳細" : "Details"}</a>` : "");   // to the work's own page, not the gallery (her OK 2026-12-04)
    pop.hidden = false;
    const box = pop.parentElement.getBoundingClientRect(), r = m.getBoundingClientRect(), wd = pop.offsetWidth, h = pop.offsetHeight;
    let left = Math.max(0, Math.min(r.left - box.left, box.width - wd)), top = r.bottom - box.top + 8;
    if (r.bottom + 8 + h > innerHeight && r.top - h - 8 > 0) top = r.top - box.top - h - 8;
    pop.style.left = left + "px"; pop.style.top = top + "px";
    chart.querySelectorAll(".cmark").forEach(x => x.classList.toggle("is-on", x === m));
  }
  const hide = () => { pop.hidden = true; chart.querySelectorAll(".cmark.is-on").forEach(x => x.classList.remove("is-on")); };
  chart.addEventListener("pointerover", e => { const m = e.target.closest(".cmark"); if (m) { clearTimeout(t); show(m); } });
  chart.addEventListener("focusin", e => { const m = e.target.closest(".cmark"); if (m) show(m); });
  chart.addEventListener("click", e => { const m = e.target.closest(".cmark"); if (m) { e.stopPropagation(); show(m); } }, true);
  // only a mouse leaving closes it; on a phone the window stays until × , Esc or a tap elsewhere (her check 2026-12-02)
  const later = e => { if (e.pointerType !== "mouse") return; const to = e.relatedTarget; if (to && (to.closest(".cpop") || to.closest(".cmark"))) return; clearTimeout(t); t = setTimeout(hide, 350); };
  document.addEventListener("click", e => { if (!pop.hidden && !e.target.closest(".cpop, .cmark")) hide(); });
  chart.addEventListener("pointerout", later); pop.addEventListener("pointerout", later); pop.addEventListener("pointerover", () => clearTimeout(t));
  pop.addEventListener("click", e => { if (e.target.closest(".pop-x")) hide(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
  new MutationObserver(() => { chart.querySelectorAll(".band-spatial").forEach(b => b.remove()); chart.querySelectorAll(".band[data-mine]").forEach(b => b.remove()); apply(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();

/* ---- Bookshelf as a plain list (her request 2026-12-02): one book at a time with its summary;
   a readable book has a "Reading room" button beside it that opens the reader ---- */
(() => {
  const H = () => window.PREVIEW_BOOKS, A = window.ARCHIVE; if (!A) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sec = document.getElementById("bookshelf");
  function render() {
    const h = H(); if (!h) return;
    const ja = (document.documentElement.lang || "").startsWith("ja");
    const heads = {}; sec.querySelectorAll(".shelfrow").forEach(r => { const k = [...r.classList].find(c => c.startsWith("shelf-") && c !== "shelfrow")?.slice(6); const t = r.querySelector("h3, .shelf-h, [class*=title]"); if (k && t) heads[k] = t.textContent.trim(); });
    // layout design in her order (2026-12-02): Danica Dakić, Noor us Sabah Saeed, then the Bauhaus-related books as before
    const FIRST = ["D_DES016", "D_DES034"], pos = w => { const i = FIRST.indexOf(w.id); return i >= 0 ? i - 100 : (w.book.order || 99); };
    const books = A.works.filter(w => w.book).sort((a, b) => (a.book.category === b.book.category ? pos(a) - pos(b) : a.book.category === "authored" ? -1 : 1));
    const groups = [...new Set(books.map(w => w.book.category))];
    const card = w => {
      const c = w.book.front ? w.book.front : null, cv = h.cover(w);
      const img = (c && (c.src || c.thumb)) || h.bookCut(w) || (cv && (cv.thumb || cv.src)) || "";
      const d = h.firstSentence(h.L(w.book.about) || h.gist(w));
      const read = h.onShelf(w);
      return `<article class="bk">${img ? `<img class="bk-c" src="${esc(img)}" alt="" loading="lazy">` : `<span class="bk-c ph"></span>`}
        <div class="bk-i"><h4 class="bk-t">${esc(h.L(w.title))}${w.book.byline ? `<small>, ${esc(w.book.byline)}</small>` : ""}</h4>
        <p class="bk-f">${esc(h.shelfFacts(w))}</p>${d ? `<p class="bk-d">${esc(d)}</p>` : ""}</div>
        ${read ? `<button type="button" class="bk-go${h.partial(w) ? " part" : ""}" data-book="${esc(w.id)}">${ja ? "リーディングルーム" : "Reading room"} →</button>` : `<span class="bk-go none"></span>`}</article>`;
    };
    let list = sec.querySelector(".bk-list");
    if (!list) { list = document.createElement("div"); list.className = "bk-list"; sec.appendChild(list); }
    list.innerHTML = groups.map(g => `<section class="bk-g bk-${esc(g)}"><h3 class="bk-gh">${esc(heads[g] || g)}</h3>${books.filter(w => w.book.category === g).map(card).join("")}</section>`).join("");
  }
  const go = () => { render(); };
  setTimeout(go, 600);
  new MutationObserver(() => setTimeout(go, 50)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();

/* ---- About: the education list is folded away; a link opens Records > Inventory at Background (her request 2026-12-02) ---- */
(() => {
  const side = document.querySelector("#info .info-side"); if (!side) return;
  const ja = () => (document.documentElement.lang || "").startsWith("ja");
  const a = document.createElement("a"); a.href = "/inventory/"; a.className = "to-bg";
  const label = () => { a.textContent = ja() ? "経歴など →" : "Background →"; };
  label(); side.prepend(a);
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  a.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    window.__menuLink("chronology").click();                                            // the Inventory page
    const inv = document.querySelector('[data-ix="inventory"]'); if (inv) inv.click();  // its Inventory view
    const host = document.querySelector(".ix-inventory .ix-host");
    const jump = () => { const t = host && host.shadowRoot && host.shadowRoot.getElementById("side2"); if (t) { window.toFrameEl(t); return true; } return false; };
    if (!jump()) { let n = 0; const t = setInterval(() => { if (jump() || ++n > 40) clearInterval(t); }, 100); }   // the list is still loading
  }, true);
})();

/* ---- hamburger menu: sub-items under Bookshelf (the two shelves) and Records (Index / Inventory) — her request 2026-12-02 ---- */
(() => {
  const dm = document.querySelector(".dmenu"); if (!dm) return;
  const ja = () => (document.documentElement.lang || "").startsWith("ja");
  const close = () => { const bg = document.querySelector(".burger"); if (bg && bg.getAttribute("aria-expanded") === "true") bg.click(); };
  const open = v => { const a = document.querySelector(`.menu a[href="#${v}"]`); if (a) a.click(); };
  function build() {
    dm.querySelectorAll(".dsub").forEach(x => x.remove());
    const shelfHeads = [...document.querySelectorAll(".bk-g")].map(g => ({ g, t: g.querySelector(".bk-gh")?.textContent.trim() || "" })).filter(x => x.t);
    const sub = (after, items) => { const box = document.createElement("div"); box.className = "dsub";
      items.forEach(([label, fn]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.addEventListener("click", e => { e.preventDefault(); fn(); close(); }); box.appendChild(b); });
      after.after(box); };
    const shelf = dm.querySelector('a[href="#bookshelf"]'), rec = dm.querySelector('a[href="#chronology"]');
    if (shelf && shelfHeads.length) sub(shelf, shelfHeads.map(({ g, t }) => [t, () => { open("bookshelf"); setTimeout(() => scrollTo({ top: g.getBoundingClientRect().top + scrollY - 56 }), 60); }]));
    if (rec) sub(rec, [["Index", () => { open("chronology"); document.querySelector('[data-ix="chart"]')?.click(); }],
                      ["Inventory", () => { open("chronology"); document.querySelector('[data-ix="inventory"]')?.click(); }]]);
  }
  // switched off 2026-12-02 (her phone check): the hamburger menu shows only the four pages, no sub-items
  void build;
})();

/* ---- structure 2026-12-03 (her request): top = site title + summary headline; About = about text, Index chart,
   selected exhibitions, a link to the Inventory, contact; the Records page is the Inventory only ---- */
(() => {
  const A = window.ARCHIVE || {}, TX = A.texts || {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tx = (k, l) => ((TX[k] || {})[l] || (TX[k] || {}).en || "").trim();   // master texts only (profile 4 / 7 / 15)
  // (1) top of the Gallery page: the site title and the summary headline
  const arch = document.getElementById("archive");
  if (arch && !document.querySelector(".lp-head")) {
    const head = document.createElement("div"); head.className = "lp-head";
    head.innerHTML = ["en", "ja"].map(l => `<div class="lp-l" lang="${l}"${l === "ja" ? " hidden" : ""}>`   // no big title line (her request 2026-12-03): the headline only
      + `<p class="lp-lead">${tx("info.lead", l).split("\n").map(esc).join("<br> ")}</p></div>`).join("");
    arch.prepend(head);
    const sync = () => { const ja = (document.documentElement.lang || "").startsWith("ja"); head.querySelectorAll(".lp-l").forEach(d => d.hidden = (d.lang === "ja") !== ja); };
    sync(); new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  // (2) About: the chart and the selected exhibitions move in, then a link to the Inventory, before the contact form
  const info = document.getElementById("info"), chrono = document.getElementById("chronology");
  if (info && chrono && !info.querySelector(".ab-index")) {
    const box = document.createElement("div"); box.className = "ab-index";
    const body = chrono.querySelector(".chrono-body"), tracks = document.getElementById("tracks"), ex = document.getElementById("exhib");
    if (tracks) box.appendChild(tracks);
    if (body) box.appendChild(body);
    if (ex) box.appendChild(ex);
    const go = document.createElement("p"); go.className = "ab-inv";
    go.innerHTML = '<a href="/inventory/" data-t="nav.index">Inventory</a> →';
    box.appendChild(go);
    const contact = info.querySelector(".contact");
    contact ? contact.before(box) : info.appendChild(box);
  }
  // (3) the Records page shows the Inventory only (no Index / Inventory switch)
  document.body.dataset.index = "inventory";
  const sw = document.querySelector("#chronology .ix-switch"); if (sw) sw.remove();
  document.addEventListener("click", e => {   // the link inside About opens the Inventory page the way the menu does
    const a = e.target.closest(".ab-inv a"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const m = window.__menuLink("chronology"); if (m) m.click();
  });
})();

/* ---- the Section / form lists in the site's own style (her request 2026-12-04): on PC the browser's grey list is
   replaced by a white panel — 15px items, 44px rows, group names as small grey headings, the current one bold with ✓.
   The <select> stays the source (screen readers, the value, the change event); phones keep their own picker. ---- */
(() => {
  const pc = () => matchMedia("(min-width: 761px) and (pointer: fine)").matches;
  let panel = null, sel = null, items = [], at = -1;
  const close = (refocus) => { if (!panel) return; panel.remove(); panel = null; if (sel) { sel.setAttribute("aria-expanded", "false"); if (refocus) sel.focus(); } sel = null; };
  const current = s => {   // Section shows where you are ("Area › Section"); a filter shows its chosen option
    if (s.classList.contains("ix-go")) { const t = s.options[0].textContent; return [...s.querySelectorAll("optgroup option")].find(o => `${o.parentElement.label} › ${o.textContent}` === t) || null; }
    return s.options[s.selectedIndex] || null;
  };
  const move = i => { if (!items.length) return; at = (i + items.length) % items.length; items.forEach((b, k) => b.classList.toggle("on", k === at)); items[at].focus({ preventScroll: true }); items[at].scrollIntoView({ block: "nearest" }); };
  function open(s, kb = false) {
    close(false); sel = s;
    const cur = current(s);
    panel = document.createElement("div"); panel.className = "ix-menu" + (kb ? " kb" : "");   /* kb: opened from the keyboard, so the focus ring shows */ panel.setAttribute("role", "listbox");
    panel.setAttribute("aria-label", s.getAttribute("aria-label") || "");
    const add = o => { if (o.value === "" ) return;
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "option"); b.className = "ix-opt" + (o === cur ? " cur" : "");
      b.setAttribute("aria-selected", String(o === cur)); b.textContent = o.textContent; b._o = o; panel.appendChild(b); };
    [...s.children].forEach(c => {
      if (c.tagName === "OPTGROUP") { const h = document.createElement("p"); h.className = "ix-gh"; h.textContent = c.label; panel.appendChild(h); [...c.children].forEach(add); }
      else add(c);
    });
    document.body.appendChild(panel);
    const r = s.getBoundingClientRect();
    panel.style.left = Math.max(16, Math.min(r.left, innerWidth - panel.offsetWidth - 16)) + "px";
    panel.style.top = (r.bottom + 6) + "px";
    panel.style.minWidth = r.width + "px";
    panel.style.maxHeight = Math.max(200, innerHeight - r.bottom - 22) + "px";
    s.setAttribute("aria-expanded", "true");
    items = [...panel.querySelectorAll(".ix-opt")];
    move(Math.max(0, items.findIndex(b => b.classList.contains("cur"))));
    panel.addEventListener("click", e => { const b = e.target.closest(".ix-opt"); if (b) pick(b); });
    panel.addEventListener("keydown", e => {
      panel.classList.add("kb");
      if (e.key === "ArrowDown") { e.preventDefault(); move(at + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(at - 1); }
      else if (e.key === "Home") { e.preventDefault(); move(0); }
      else if (e.key === "End") { e.preventDefault(); move(items.length - 1); }
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") close(false);
    });
  }
  function pick(b) { const s = sel; s.value = b._o.value; close(true); s.dispatchEvent(new Event("change", { bubbles: true })); }
  document.addEventListener("mousedown", e => {
    const s = e.target.closest && e.target.closest(".ix-sel");
    if (s && pc()) { e.preventDefault(); s.focus(); panel && sel === s ? close(false) : open(s); return; }
    if (panel && !e.target.closest(".ix-menu")) close(false);
  }, true);
  document.addEventListener("keydown", e => {
    const s = e.target.closest && e.target.closest(".ix-sel");
    if (s && pc() && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); open(s, true); }
  }, true);
  addEventListener("resize", () => close(false));
  addEventListener("scroll", e => { if (panel && !(e.target.closest && e.target.closest(".ix-menu"))) close(false); }, { passive: true });
})();
