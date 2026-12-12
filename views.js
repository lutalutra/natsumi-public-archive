/* preview-nav only (2026-12-02): one page per menu item, and the Index switching between the chart and the inventory.
   Loaded after site.js; the live site does not use this file. */
(() => {
  // each menu page has its own address (her decision 2026-12-03, 「ページ分けがいる」): / · /bookshelf/ · /about/ · /inventory/
  // (ja: /ja/inventory/). The pages are copies of index.html (tools/pages.py) with <base href="/">; moving between them
  // stays on the page (pushState), so nothing reloads. Old #bookshelf / #info / #chronology / #records links forward here.
  const isJa = () => (document.documentElement.lang || "").startsWith("ja");
  // v49 (her OK 2026-12-05): "/" = Home (a map of the entrances), the Gallery at /gallery/; only when data.js has "v49"
  const V49 = !!(window.ARCHIVE && window.ARCHIVE.v49);
  if (V49) { document.body.classList.add("v49"); document.querySelectorAll('.menu a[href="/"], .dmenu a[href="/"]').forEach(a => a.setAttribute("href", "/gallery/")); }
  const PATH = v => v === "bookshelf" ? "/bookshelf/" : v === "info" ? "/about/" : v === "chronology" ? (isJa() ? "/ja/inventory/" : "/inventory/") : v === "archive" && V49 ? "/gallery/" : "/";
  const OLD = { "#archive": "archive", "#bookshelf": "bookshelf", "#info": "info", "#chronology": "chronology", "#records": "chronology" };
  const fromPath = (p = location.pathname) => /\/bookshelf\/$/.test(p) ? "bookshelf" : /\/about\/$/.test(p) ? "info" : /\/inventory\/$/.test(p) ? "chronology" : /\/gallery\/$/.test(p) ? "archive" : /\/projects\/[^/]+\/$/.test(p) ? "project" : V49 ? "home" : "archive";   // project pages (2026-12-06, new Home)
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
    const a = e.target.closest(".menu a, .dmenu a, a.home, .top .name, a.door, #home a[data-nav], #project a[data-nav]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;   // a new tab / window opens the address itself
    const v = a.matches("a.home, .top .name") ? (V49 ? "home" : "archive") : viewOf(a);
    if (!v) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const to = v === "project" ? a.getAttribute("href") : PATH(v);   // a project page (2026-12-06): its own address, /projects/<slug>/
    if (location.pathname !== to || location.hash) history.pushState(null, "", to + location.search);
    setView(v);
    if (a.dataset.anchor) requestAnimationFrame(() => { const t = document.getElementById(a.dataset.anchor); if (t) t.scrollIntoView({ behavior: "instant" }); });   // e.g. ← Projects
    const bg = document.querySelector(".burger");   // close the hamburger menu the site's own way
    if (bg && bg.getAttribute("aria-expanded") === "true") bg.click();
  }, true);
  addEventListener("popstate", () => { const v = OLD[location.hash] || fromPath(); if (v !== document.body.dataset.view || v === "project") setView(v); });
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
    // the work page link in a record (her request 2026-12-08): a little stronger, and under it one small dot per photo the
    // work has on the site (data.js images, shown ones), so records with pictures stand out; the dots grow as photos are added
    {
      const W = {}; ((window.ARCHIVE || {}).works || []).forEach(w => { W[w.id] = w; });
      const st2 = document.createElement("style");
      st2.textContent = `dd.wp a{font-weight:600;color:#161616;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
dd.wp a:hover{text-decoration-thickness:2px}
.wp-dots{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;max-width:16em}.wp-dots i{width:5px;height:5px;border-radius:50%;background:#8a8a8a;display:block}`;
      root.appendChild(st2);
      root.querySelectorAll("details[id]").forEach(d => {
        const dt = [...d.querySelectorAll("dt")].find(x => /^(Work page|作品ページ)$/.test(x.textContent.trim())); if (!dt) return;
        const dd = dt.nextElementSibling; if (!dd) return; dd.classList.add("wp");
        const n = ((W[d.id] || {}).images || []).filter(m => !m.hide && !m.video && (m.thumb || m.src)).length; if (!n) return;
        const s = document.createElement("span"); s.className = "wp-dots"; s.setAttribute("role", "img");
        s.setAttribute("aria-label", ja ? `写真 ${n} 枚` : `${n} photo${n > 1 ? "s" : ""}`); s.innerHTML = "<i></i>".repeat(n); dd.appendChild(s);
      });
      // the inventory's order (as filtered now) goes with the visitor to the work page, for its previous / next (2026-12-08)
      root.addEventListener("click", e => { const a = e.target.closest && e.target.closest("dd.wp a[href]"); if (!a) return;
        const list = [...root.querySelectorAll("details[id]")].filter(d => !d.closest("[hidden]") && getComputedStyle(d).display !== "none")
          .map(d => d.querySelector("dd.wp a[href]")).filter(Boolean).map(x => new URL(x.getAttribute("href"), location.origin).pathname);
        try { sessionStorage.setItem("ns-trail", JSON.stringify({ src: "inventory", list: [...new Set(list)] })); } catch (err) {} }, true);
    }
    // arriving with #RECORD_ID (from a work page's 「活動目録で記録を見る →」, her request 2026-12-05): open that record and
    // land its top under the bar once the list has settled (the list's own jump runs before the top is compacted)
    const rid = decodeURIComponent((location.hash || "").slice(1));
    const rec = rid && /^[A-Z]_[A-Z]{3}\d+$/.test(rid) && root.getElementById(rid);
    if (rec) { if (rec.tagName === "DETAILS") rec.open = true; [60, 300, 900].forEach(ms => setTimeout(() => window.toFrameEl(rec), ms)); }
  }
  window.ixOff = () => 56 + (bar ? bar.offsetHeight : 64) + 12;   // where a jump lands (also the "you are here" line)
  window.toFrameEl = el => { const off = window.ixOff();   // below the header and the bar (taller on phones)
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
      const g = document.createElement("optgroup"); g.label = btn.innerText.replace(/\s+\d+$/, "").trim(); g.dataset.area = g.label;
      const tp = d.getElementById(btn.getAttribute("aria-controls"));
      // the area itself can be chosen too: it jumps to the start of that area (its black band) — her request 2026-12-05
      const sid = (btn.getAttribute("aria-controls") || "").replace(/^tp/, "side");
      if (d.getElementById(sid)) { const so = document.createElement("option"); so.value = sid; so.className = "ix-side"; so.textContent = g.label; sec.appendChild(so);
        if (!matchMedia("(min-width: 761px) and (pointer: fine)").matches) g.label = "\u00a0"; }   // phones' own picker: the area once, as a choice, not again as a heading
      (tp ? [...tp.querySelectorAll(".tl a")] : []).forEach(a => { const o = document.createElement("option"); o.value = decodeURIComponent(a.getAttribute("href").slice(1)); o.textContent = a.innerText.trim(); g.appendChild(o); });
      sec.appendChild(g);
    });
    sec.addEventListener("change", () => { const t = d.getElementById(sec.value); if (t) toFrameEl(t); here(); });
    // breadcrumb while scrolling (her request 2026-12-02): the selector shows where you are, "Area › Section"
    const first = sec.options[0], marks = [...sec.querySelectorAll("option.ix-side, optgroup option")].map(o => ({ o, el: d.getElementById(o.value), area: o.classList.contains("ix-side") ? "" : (o.parentElement.dataset.area || o.parentElement.label) }))
      .sort((a, b) => (a.el && b.el) ? (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1) : 0);   // in page order: an area's band comes before its sections
    function here() {
      let cur = null;
      const line = (window.ixOff ? window.ixOff() : 132) + 8;   // the same line a jump lands on, so phones (taller bar) name the right place
      marks.forEach(m => { if (m.el && m.el.getBoundingClientRect().top <= line) cur = m; });
      first.textContent = cur ? (cur.area ? `${cur.area} › ${cur.o.textContent}` : cur.o.textContent) : (ja ? "区分" : "Section");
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
        if (it.proj) return `<span class="cmark ${name} proj" role="img" style="left:${xp(it.y0)}%;width:${ys.length / NY * 100}%;top:${10 + it._row * 14}px" title="${esc(L(it.title))}" aria-label="${esc(`${it.y0}, ${L(it.title)}`)}">${dots}</span>`;   // a project that started (2026-12-08): faint, opens nothing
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
  // the projects in progress (her request 2026-12-08): a faint grey dot in the year they started, in the Artistic practice
  // lanes already there (no new lane) — the lane of the work they grew from, otherwise "Other works"; from projects.json
  fetch("/projects.json").then(r => r.ok ? r.json() : null).catch(() => null).then(j => {
    const ps = (j && j.projects) || []; if (!ps.length) return;
    ps.forEach(p => { const g = p.page || {}, y = parseInt(String(g.started || "").slice(0, 4), 10); if (!y) return;
      const o = (Array.isArray(p.origin) ? p.origin[0] : p.origin) || {}, from = o.id && C.items.find(i => i.id === o.id && i.band === "art");
      const set = C.lanes.art.findIndex(l => p.chart_lane && (l.ja === p.chart_lane || l.en === p.chart_lane));   // a lane she chose (chart_lane), e.g. Hearsay Landscapes 2026-12-08
      if (set < 0 && !from) return;   // no lane of its own: not shown — never opens "Other works" just for a project (her 2026-12-08)
      C.items.push({ id: "proj:" + p.slug, band: "art", lane: set >= 0 ? set : from.lane, y0: y, y1: y, title: p.title || {}, proj: true }); });
    const a = chart.querySelector(".band-art[data-mine]"); if (a) a.outerHTML = band("art", "band-art"); else apply();
  });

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
    if (A.v49) { list.innerHTML = store(h, ja, books, groups, heads); fold(list); wholeBook(list); return; }
    list.innerHTML = groups.map(g => `<section class="bk-g bk-${esc(g)}"><h3 class="bk-gh">${esc(heads[g] || g)}</h3>${books.filter(w => w.book.category === g).map(card).join("")}</section>`).join("");
  }
  /* v49 (her OK 2026-12-05, after the bookstore mock): the shelves as tables in an art-book shop — covers face-out at
     their real height (books.csv size, mm) and their picture's own proportions (never cropped), at most three in a row,
     centred; under each cover, left-aligned: title (+ byline), the facts line, the description (longer than three lines
     folds with "…"), and the Reading room as an open-book button. Layout design: Danica Dakić's catalogue and
     YOU SAY ART I SAY WHAT first, then the other three as a quieter row. Nothing left out of what the list showed. */
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.4C10.2 5.9 7.3 5.3 3.5 5.6V18.2C7.3 17.9 10.2 18.5 12 20Z"/><path d="M12 7.4C13.8 5.9 16.7 5.3 20.5 5.6V18.2C16.7 17.9 13.8 18.5 12 20Z"/></svg>';
  const LAYOUT_ROWS = [["D_DES016", "D_DES006"]];   // her order 2026-12-05; the rest follow as a quiet row
  function store(h, ja, books, groups, heads) {
    const book = (w, quiet) => {
      const f = w.book.front, cv = h.cover(w), z = w.book.size || { w: 210, h: 297 };
      const img = (f && (f.src || f.thumb)) || h.bookCut(w) || (cv && (cv.thumb || cv.src)) || "";
      const ratio = f && f.w && f.h ? f.w / f.h : (z.w / z.h);
      const d = h.firstSentence(h.L(w.book.about) || h.gist(w)), read = h.onShelf(w);
      const name = ja ? "リーディングルーム" : "Reading room";
      // v49.5 (her request 2026-12-05): the whole book opens — the Reading room where there is one, else a window with the
      // book's information and its pictures on the site. Cover, title and facts are one button (keyboard: Tab, Enter / Space).
      // every book opens its information window first (her 「はい」 2026-12-05); a readable one goes on from there to the
      // Reading room. The round book button under it still goes straight in.
      const opens = `data-binfo="${esc(w.id)}" aria-haspopup="dialog"`;
      return `<div class="st-b${quiet ? " q" : ""}${read ? " rd" : " inf"}" style="--h:${z.h};--w:${(z.h * ratio).toFixed(1)}">`
        + `<button type="button" class="st-open" ${opens}>`
        + (img ? `<img class="st-c" src="${esc(img)}" alt="${read ? "" : esc(h.L(w.title))}" loading="lazy" decoding="async">` : `<span class="st-c ph"></span>`)
        + `<span class="st-t">${esc(h.L(w.title))}${w.book.byline ? `, ${esc(w.book.byline)}` : ""}</span><span class="st-f">${esc(h.shelfFacts(w).replace(/\s+·\s+/g, " · "))}</span></button>`
        + (d ? `<p class="st-d">${esc(d)}</p>` : "")
        + (read ? `<button type="button" class="st-go${h.partial(w) ? " part" : ""}" data-book="${esc(w.id)}" aria-label="${name}" title="${name}">${ICON}</button>` : "")
        + `</div>`;
    };
    const row = (ws, quiet) => `<div class="st-row${quiet ? " q" : ""}">${ws.map(w => book(w, quiet)).join("")}</div>`;
    return groups.map(g => {
      const ws = books.filter(w => w.book.category === g);
      let rows = [];
      if (g === "layout_design") {
        const first = LAYOUT_ROWS[0].map(id => ws.find(w => w.id === id)).filter(Boolean), rest = ws.filter(w => !first.includes(w));
        rows = [row(first)].concat(rest.length ? [row(rest, true)] : []);
      } else for (let i = 0; i < ws.length; i += 3) rows.push(row(ws.slice(i, i + 3)));
      const nm = (A.shelfNames || {})[g], label = (nm && (ja ? nm.ja : nm.en)) || heads[g] || g;   // master first (2026-12-05)
      return `<section class="st-table"><h3 class="st-label"><span>${esc(label)}</span><small>${ws.length}</small></h3>${rows.join("")}</section>`;
    }).join("");
  }
  // v49.5: a click anywhere on a book (not on its own buttons) acts like its cover button
  function wholeBook(root) {
    if (root.__wb) return; root.__wb = true;
    root.addEventListener("click", e => { if (e.target.closest("button, a")) return; const b = e.target.closest(".st-b"); const o = b && b.querySelector(".st-open"); if (o) o.click(); });
    root.addEventListener("click", e => { const o = e.target.closest(".st-open[data-binfo]"); if (o) { e.preventDefault(); bookInfo(o.dataset.binfo, o); } });
  }
  // v49.5: the information window of a book without page images — its title, facts and text from the master, and the
  // book's pictures that are on the site (data.js; the image register decides which). Close with ×, Esc or outside.
  function bookInfo(id, opener) {
    const h = H(), w = A.works.find(x => x.id === id); if (!h || !w) return;
    const ja = (document.documentElement.lang || "").startsWith("ja"), close = ja ? "閉じる" : "Close";
    const pics = (w.images || []).filter(m => m && (m.src || m.thumb));
    const about = h.L(w.book.about) || h.gist(w) || "";
    const box = document.createElement("div"); box.className = "st-info";
    box.innerHTML = `<div class="st-in" role="dialog" aria-modal="true" aria-labelledby="stiT"><button type="button" class="st-x" aria-label="${close}" title="${close}">×</button>`
      + (pics.length ? `<div class="st-ph">${pics.map(m => `<img src="${esc(m.src || m.thumb)}" alt="${esc(h.L(w.title))}" loading="lazy" decoding="async">`).join("")}</div>` : "")
      + `<h2 id="stiT">${esc(h.L(w.title))}${w.book.byline ? `, ${esc(w.book.byline)}` : ""}</h2>`
      + (h.onShelf(w) ? `<p class="st-rd"><button type="button" class="st-read" data-book="${esc(w.id)}">${ICON}<span>${ja ? "リーディングルーム" : "Reading room"}</span></button></p>` : "")
      + `<p class="st-if">${esc(h.shelfFacts(w).replace(/\s+·\s+/g, " · "))}</p>`
      + (about ? `<div class="st-ia">${about.split(/\n\s*\n/).map(p => `<p>${esc(p.trim())}</p>`).join("")}</div>` : "") + `</div>`;
    document.body.appendChild(box); document.body.classList.add("st-info-open");
    const x = box.querySelector(".st-x"), shut = () => { box.remove(); document.body.classList.remove("st-info-open"); removeEventListener("keydown", key, true); if (opener) opener.focus(); };
    const key = e => { if (e.key === "Escape") { e.preventDefault(); shut(); } else if (e.key === "Tab") {   // keep the keyboard inside the window, through its links
      const f = [...box.querySelectorAll("button, a[href]")], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } };
    const rd = box.querySelector(".st-read"); if (rd) rd.addEventListener("click", () => setTimeout(() => { box.remove(); document.body.classList.remove("st-info-open"); removeEventListener("keydown", key, true); }, 0));   // the room opens (site.js, data-book); the window goes
    x.onclick = shut; box.addEventListener("click", e => { if (e.target === box) shut(); }); addEventListener("keydown", key, true); x.focus();
    // the book's full record from the inventory (her request 2026-12-05 「本の情報がもっとインベントリにあるはず」): the same rows
    // as the inventory shows, read from the published list, so nothing is written twice
    invRecord(id, ja).then(dl => { if (!dl || !box.isConnected) return;
      // nothing twice (her 「重複が多すぎる」 2026-12-05): the facts line and short text are on the shelf card already, and the
      // record holds the facts in full — so the window keeps only its pictures, the title and the record (the two stay only
      // when the record cannot be read)
      box.querySelectorAll(".st-if, .st-ia").forEach(el => el.remove());
      // the rows and order she chose for this window (2026-12-05, window only — the inventory keeps every row): year, kind,
      // role, the publication line, artists / authors, collaborators, description. Japanese row names in her words.
      const ROWS = [["Year", "年"], ["Kind", "種類・形式"], ["Role", "役割"], ["Publication", "出版", ""], ["Participants", "参加作家・執筆者", "作家・執筆者"], ["Text", "テキスト"], ["With", "協働者・制作協力", "協働者"], ["Description", "説明"], ["Work page", "作品ページ"]];   // the work page link stays: a way on, not a repeat
      const pairs = [...dl.querySelectorAll("dt")].map(dt => [dt, dt.nextElementSibling]);
      const keep = document.createElement("dl"); keep.className = dl.className;
      ROWS.forEach(([en, jaName, show]) => { const p = pairs.find(([dt]) => dt.textContent.trim() === (ja ? jaName : en)); if (!p) return;
        const [dt, dd] = p; if (show !== undefined && ja) { if (show) dt.textContent = show; else { dt.classList.add("st-sr"); } }
        if (show === "" && !ja) dt.classList.add("st-sr");
        keep.append(dt, dd); });
      dl = keep;
      // a part of the publication line that the description already says is left out in the window (her 2026-12-05:
      // 「東京藝術大学大学院美術研究科デザイン専攻 視覚・伝達研究室／」 — 「これも文中にあるから削除」)
      const desc = (() => { const d = [...dl.querySelectorAll("dt")].find(x => /^(Description|説明)$/.test(x.textContent.trim())); return d && d.nextElementSibling ? d.nextElementSibling.textContent.replace(/\s+/g, "") : ""; })();
      const pub = [...dl.querySelectorAll("dt")].find(x => /^(Publication|出版)$/.test(x.textContent.trim()));
      if (pub && desc && pub.nextElementSibling) { const dd = pub.nextElementSibling, parts = dd.textContent.split("／");
        const left = parts.filter(p => !desc.includes(p.replace(/\s+/g, "")));
        if (left.length && left.length < parts.length && !dd.querySelector("a, i, em, cite")) dd.textContent = left.join("／"); }
      // nothing twice: a title row that only repeats the window's heading is left out
      //    (「日本語・英語：Notation of Topos Phase. 0」 repeats it; 「日本語：…／英語：…」 with two different titles adds to it and stays)
      const names = [w.title.en, w.title.ja].filter(Boolean).map(x => x.trim());
      dl.querySelectorAll("dt").forEach(dt => { const dd = dt.nextElementSibling; if (!/^(Title|作品名)$/.test(dt.textContent.trim()) || !dd) return;
        const parts = dd.textContent.split(/[／\/]/).map(p => p.replace(/^[^：:]{1,20}[：:]\s*/, "").replace(/\s*\(the same in every language\)$/, "").trim()).filter(Boolean);
        if (parts.length && parts.every(p => names.includes(p))) { dd.remove(); dt.remove(); } }); const wrap = document.createElement("div"); wrap.className = "st-rec"; wrap.appendChild(dl); box.querySelector(".st-in").appendChild(wrap); });
  }
  const invDocs = {};
  function invRecord(id, ja) {
    const src = ja ? "/ja/inventory/list/" : "/inventory/list/";
    invDocs[src] = invDocs[src] || fetch(src).then(r => r.text()).then(t => new DOMParser().parseFromString(t, "text/html")).catch(() => null);
    return invDocs[src].then(doc => {
      const rec = doc && doc.getElementById(id); const dl = rec && rec.querySelector(ja ? "dl.l-ja" : "dl.l-en"); if (!dl) return null;
      const c = document.importNode(dl, true);
      c.querySelectorAll(".lt-more").forEach(b => b.remove()); c.querySelectorAll("dd.fold").forEach(d => d.classList.remove("fold"));
      c.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute("href", (ja ? "/ja/inventory/" : "/inventory/") + a.getAttribute("href")));
      return c;
    });
  }
  function fold(root) {
    const more = (document.documentElement.lang || "").startsWith("ja") ? ["続きを読む", "閉じる"] : ["more", "Close"];   // the site's own words (gist.more, close.panel)
    root.querySelectorAll(".st-d").forEach(d => { d.classList.add("fold"); requestAnimationFrame(() => {
      if (d.scrollHeight <= d.clientHeight + 1) { d.classList.remove("fold"); return; }
      const b = document.createElement("button"); b.type = "button"; b.className = "st-more"; b.textContent = more[0];   // the same words as the inventory (2026-12-10), no more 「…」
      b.setAttribute("aria-expanded", "false");
      b.onclick = () => { const open = !d.classList.toggle("fold"); b.setAttribute("aria-expanded", String(open)); b.textContent = more[open ? 1 : 0]; };
      d.after(b); }); });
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
      + `<p class="lp-lead">${tx("info.lead", l).split("\n").map(x => l === "ja" ? esc(x).replace(/([、。])(?=[^<\s])/g, "$1<wbr>") : esc(x)).join("<br> ")}</p></div>`).join("");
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
    const src = document.getElementById("sources"); if (src) box.appendChild(src);   // the outside sources from the master under the exhibitions (2026-12-08)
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
    if (s.classList.contains("ix-go")) { const t = s.options[0].textContent; return [...s.querySelectorAll("option.ix-side")].find(o => o.textContent === t) || [...s.querySelectorAll("optgroup option")].find(o => `${o.parentElement.dataset.area || o.parentElement.label} › ${o.textContent}` === t) || null; }
    return s.options[s.selectedIndex] || null;
  };
  const move = i => { if (!items.length) return; at = (i + items.length) % items.length; items.forEach((b, k) => b.classList.toggle("on", k === at)); items[at].focus({ preventScroll: true }); items[at].scrollIntoView({ block: "nearest" }); };
  function open(s, kb = false) {
    close(false); sel = s;
    const cur = current(s);
    panel = document.createElement("div"); panel.className = "ix-menu" + (kb ? " kb" : "");   /* kb: opened from the keyboard, so the focus ring shows */ panel.setAttribute("role", "listbox");
    panel.setAttribute("aria-label", s.getAttribute("aria-label") || "");
    const add = o => { if (o.value === "" ) return;
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "option"); b.className = "ix-opt" + (o.classList.contains("ix-side") ? " ix-gh" : "") + (o === cur ? " cur" : "");
      b.setAttribute("aria-selected", String(o === cur)); b.textContent = o.textContent; b._o = o; panel.appendChild(b); };
    [...s.children].forEach(c => {
      if (c.tagName === "OPTGROUP") { const pv = c.previousElementSibling;
        if (!(pv && pv.classList.contains("ix-side"))) { const h = document.createElement("p"); h.className = "ix-gh"; h.textContent = c.dataset.area || c.label; panel.appendChild(h); }
        [...c.children].forEach(add); }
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

/* ---- v49 Home (her OK 2026-12-05, after the Home mock): a map of the four entrances. Only with data.js "v49".
   Texts: the about text's name line and first sentence (profile 8,
   as About shows it), the inventory's band names and counts (window.NS_HOME, tools/pages.py). The one-line texts for
   Gallery and Bookshelf come later from the master (asked from the 全目録 chat); until then there is no line. ---- */
(() => {
  const A = window.ARCHIVE || {};
  if (!A.v49) return;
  const main = document.getElementById("main"); if (!main) return;
  // the new Home (home.js, 2026-12-06) owns #home in index.html: then only the About parts below run (opening sentence
  // into About, the reading in small, the Studio heading); the entrance cards are built off the page and never shown
  const NEW_HOME = !!document.getElementById("home");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ja = () => (document.documentElement.lang || "").startsWith("ja");
  const L = o => (o && (ja() ? o.ja : o.en)) || (o && o.en) || "";
  const sec = document.createElement("section"); sec.className = "home"; sec.id = "home"; sec.setAttribute("aria-label", "Natsumi Sugiyama");
  if (!NEW_HOME) main.prepend(sec);
  // the opening sentence (profile 7) opens About, not Home (her request 2026-12-05: 「About の冒頭に移植」)
  const head = document.querySelector(".lp-head"), it = document.getElementById("infoTitle");
  if (head && it) it.after(head);
  // ... and also at the top of Home, so a first visitor reads what the site is (her request 2026-12-05 「show it in both」)
  if (head) {
    const hl = head.cloneNode(true); hl.classList.add("home-lead"); sec.appendChild(hl);
    const syncL = () => { const j = (document.documentElement.lang || "").startsWith("ja"); hl.querySelectorAll(".lp-l").forEach(d => d.hidden = (d.lang === "ja") !== j); };
    syncL(); new MutationObserver(syncL).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  // 2026-12-05 (her choice "one collage on top"): the opening of Home is one picture made of fragments of the works and
  // close-ups of the books' paper, layered (multiply), drifting a little with the pointer. Decoration only (aria-hidden):
  // the entrances below carry the links and the words.
  const col = document.createElement("div"); col.className = "hcollage"; col.setAttribute("aria-hidden", "true");
  const COLLAGE = false;   // off (her request 2026-12-05 「サムネイル群をホームに表示しないで」); true brings the collage back
  if (COLLAGE) sec.appendChild(col);
  const doors = document.createElement("div"); doors.className = "doors"; sec.appendChild(doors);
  const pic = w => { const m = (w.images || []).find(m => !m.hide && (m.thumb || m.src)); return m ? (m.thumb || m.src) : ""; };
  const byId = id => (A.works || []).find(w => w.id === id);
  const year = w => w.y1 || w.y0 || 0;
  const works = (A.works || []).filter(w => w.area === "art" && w.visibility !== "private" && w.visibility !== "index" && !w.indexOnly && pic(w)).sort((a, b) => year(b) - year(a));
  const books = (A.works || []).filter(w => w.book && (w.book.pages || []).length > 1).sort((a, b) => year(b) - year(a));
  const bookPic = w => { const c = w.book.cover || w.book.front; return (c && (c.cut || c.acut || c.thumb || c.src)) || pic(w); };
  // 2026-12-05 (her request ①, "not thumbnails, a reactive effect"): the pictures as one abstract band of soft colour
  // fields; the one under the pointer opens up and comes into focus. Pictures are decoration here (alt ""): the door's name is the link text
  const thumbs = (list, f, cls) => `<span class="hstrip${cls ? " " + cls : ""}" aria-hidden="true">${list.slice(0, 4).map(w => `<span class="hs"><img src="${esc(f(w))}" alt="" loading="lazy" decoding="async"></span>`).join("")}</span>`;
  const door = (href, label, inner) => `<a class="door" href="${href}"><span class="h">${label}<span class="arr" aria-hidden="true"></span></span>${inner}</a>`;
  // About: the reading in brackets after the name, small and grey like 「経歴など →」 (her request 2026-12-05); the text itself is unchanged
  const yomi = () => document.querySelectorAll('#info .info-text .about p:first-child:not(:only-child)').forEach(p => {
    if (p.querySelector(".yomi")) return;
    const m = p.textContent.match(/^(.*?)([（(][^）)]*[）)])\s*$/); if (!m) return;
    p.textContent = m[1]; const sp = document.createElement("span"); sp.className = "yomi"; sp.textContent = m[2]; p.appendChild(sp);
  });
  yomi(); setTimeout(yomi, 300);
  // About's Studio heading from the master (「About の見出し（スタジオ）」, 2026-12-05)
  const studioH = () => { const h = A.studioHead || {}, v = (ja() ? h.ja : h.en) || ""; if (v) document.querySelectorAll("#info .studio h3").forEach(e => { e.textContent = v; }); };
  studioH(); setTimeout(studioH, 300); new MutationObserver(() => setTimeout(studioH, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  new MutationObserver(() => setTimeout(yomi, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  function draw() {
    const ps = [...document.querySelectorAll(`#info .info-text[lang="${ja() ? "ja" : "en"}"] .about p`)].map(p => p.textContent.trim()).filter(Boolean);
    const about = ps.length > 1 ? ps : ["", ps[0] || ""];   // ja: name line + text; en: the text only
    const first = (about[1] || "").match(/^.*?(。|\.(?=\s|$))/);   // the first sentence
    const bands = ((window.NS_HOME || {}).bands || []);
    const LN = (window.NS_HOME || {}).lines || {}, line = k => L(LN[k]) ? `<span class="tx">${esc(L(LN[k]))}</span>` : "";   // master profile lines
    // 2026-12-05 (her request): each entrance's line sits right under its name; the Inventory as an abstract field of
    // dots, one per record, a tone per band (names and counts stay in the label for screen readers)
    const TONES = ["hd0", "hd1", "hd2"];
    const field = `<span class="hfield" role="img" aria-label="${esc(bands.map(b => L(b) + " " + b.n).join(", "))}">`
      + bands.map((b, k) => Array.from({ length: b.n }, () => `<i class="hd ${TONES[k % 3]}"></i>`).join("")).join("") + "</span>";
    const big = w => { const m = (w.images || []).find(m => !m.hide && m.src); return m ? m.src : pic(w); };
    const g = works.slice(0, 4), b = books.filter(x => !g.includes(x)).slice(0, 3);
    // slot: left, top, width, height (%), depth (pointer drift), kind: w = work, p = paper close-up; one fixed composition
    const SLOTS = [[3, 10, 36, 66, 6, "w"], [28, 34, 24, 52, 14, "w f"], [50, 4, 22, 46, 4, "p"], [60, 38, 31, 54, 10, "w g"],
                   [79, 8, 17, 34, 18, "p"], [13, 64, 17, 30, 20, "w f2"], [42, 66, 14, 28, 8, "p"]];
    const srcs = [big(g[0]), big(g[1]), b[0] && bookPic(b[0]), big(g[2]), b[1] && bookPic(b[1]), big(g[3]), b[2] && bookPic(b[2])];
    if (COLLAGE) col.innerHTML = SLOTS.map((s, i) => srcs[i] ? `<span class="fr ${s[5]}" style="left:${s[0]}%;top:${s[1]}%;width:${s[2]}%;height:${s[3]}%;--d:${s[4]}"><img src="${esc(srcs[i])}" alt="" decoding="async"></span>` : "").join("");
    doors.innerHTML = door("/gallery/", "Gallery", line("gallery"))
      + door("/bookshelf/", "Bookshelf", line("bookshelf"))
      + door("/about/", "About", "")   // no text in the About card (her 「このアバウトの説明文全部非表示に」 2026-12-05); was: name line + first sentence
      + door(ja() ? "/ja/inventory/" : "/inventory/", "Inventory", line("inventory"));   // dot field removed (her 「トル」 2026-12-05)
    // colour inside the cards (her request 2026-12-05): Gallery = a blurred close-up of part of a work picture; Bookshelf,
    // About, Inventory = one tone each, taken from a book cover (its rim colour in the site data), kept translucent
    const rim = id => ((byId(id) || {}).book || {}).front && byId(id).book.front.rim;
    const TONE = { 1: rim("A_ART009"), 2: rim("A_ART008"), 3: rim("B_COL001") };
    const [dg, ...rest] = doors.children, gw = works[0], gm = gw && (gw.images || []).find(m => !m.hide && m.src);
    if (dg && gm) { dg.classList.add("has-pic"); dg.style.setProperty("--pic", `url("${gm.src}")`); }
    rest.forEach((d, i) => { const c = TONE[i + 1]; if (c) { d.classList.add("has-tone"); d.style.setProperty("--tone", c); } });
  }
  draw();
  if (COLLAGE && matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let rq = 0;
    col.parentElement.addEventListener("pointermove", e => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0;
      const r = col.getBoundingClientRect(); col.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      col.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3)); }); });
  }
  // the Inventory's dots answer the pointer: the ones near it grow a little (pointer devices, no reduced motion)
  if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let raf = 0;
    doors.addEventListener("pointermove", e => {
      const f = e.target.closest && e.target.closest(".hfield"); if (!f || raf) return;
      raf = requestAnimationFrame(() => { raf = 0;
        f.querySelectorAll(".hd").forEach(d => { const r = d.getBoundingClientRect(), dx = r.left + 4 - e.clientX, dy = r.top + 4 - e.clientY;
          d.style.transform = `scale(${(1 + 0.9 * Math.max(0, 1 - Math.hypot(dx, dy) / 56)).toFixed(2)})`; }); });
    });
    doors.addEventListener("pointerleave", () => doors.querySelectorAll(".hd").forEach(d => d.style.transform = ""), true);
  }
  new MutationObserver(() => setTimeout(draw, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  setTimeout(draw, 300);   // About's text is written by site.js; draw again once it is there
})();

/* ---- v49 Gallery (her request 2026-12-05): the short text of the work under the pointer appears small, away from the
   pictures, in one fixed window at the lower left; only for that work, only while the pointer (or keyboard focus) is on
   it. Pointer devices only; the same words as before (the work's own short text), nothing new. ---- */
(() => {
  const A = window.ARCHIVE || {}; if (!A.v49 || !matchMedia("(hover: hover)").matches) return;
  return;   // (her request 2026-12-05: the side note is gone; the short text sits under each picture in the list) — the code below is kept but not run
  const box = document.createElement("div"); box.className = "v49note"; box.setAttribute("aria-hidden", "true"); box.hidden = true;
  box.innerHTML = '<p class="nt-t"></p><p class="nt-l"></p>'; document.body.appendChild(box);
  const show = w => { if (!w || !w.dataset.wl || document.body.dataset.view !== "archive") { box.hidden = true; return; }
    box.querySelector(".nt-t").textContent = w.dataset.wt || ""; box.querySelector(".nt-l").textContent = w.dataset.wl; box.hidden = false; };
  document.addEventListener("mouseover", e => { const w = e.target.closest && e.target.closest("#sheet .v49w"); show(w); });
  document.addEventListener("focusin", e => { const w = e.target.closest && e.target.closest("#sheet .v49w"); show(w); });
  document.addEventListener("scroll", () => { if (!box.hidden) { const h = document.querySelector("#sheet .v49w:hover"); if (!h) box.hidden = true; } }, { passive: true });
})();
/* v49 gallery (her OK 2026-12-05): in the full view the same fixed title window shows the work in the middle of the screen;
   the sheet fades softly when the view changes. */
(function () {
  const box = () => document.querySelector(".v49note");
  const sync = () => { const b = box(); if (!b || !document.body.classList.contains("gv-full") || document.body.dataset.view !== "archive") return;
    const secs = [...document.querySelectorAll(".v49full .fv[data-w]")]; if (!secs.length) return;
    const mid = innerHeight / 2; let best = secs[0], d = 1e9;
    secs.forEach(s => { const r = s.getBoundingClientRect(), dd = Math.abs(r.top + r.height / 2 - mid); if (dd < d) { d = dd; best = s; } });
    b.querySelector(".nt-t").textContent = (best.querySelector(".fv-t") || {}).textContent || "";
    b.querySelector(".nt-l").textContent = (best.querySelector(".fv-m") || {}).textContent || ""; b.hidden = false; };
  document.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
  let was = null; new MutationObserver(() => { const now = document.body.classList.contains("gv-full"); if (now === was) return; was = now; const sh = document.getElementById("sheet"); if (sh) { sh.classList.remove("gv-fade"); void sh.offsetWidth; sh.classList.add("gv-fade"); }
    const b = box(); if (b && !document.body.classList.contains("gv-full")) b.hidden = true; setTimeout(sync, 450); })
    .observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
