/* ---- Home (2026-12-06, her brief 「トップページの書き換え」): the page at "/".
   From top to bottom: the opening sentence (#intro, as build.py writes it from the master), Projects, Gallery,
   then Bookshelf on the left and Inventory + About on the right. The footer stays as it is (the update date only there).
   Everything except Projects is taken from data that already exists, nothing is written here by hand:
     Gallery   = the newest four works of the gallery (data.js works, art, public), pictures at their own proportions
     Bookshelf = the newest four of her own books / documentation (books.csv category authored), fronts on one shelf line
     Inventory = its one-line description, window.NS_HOME.lines (tools/pages.py; v49 fills it from the master profile)
     About     = the opening of the about text, as About shows it (#info, from the master)
   Projects for now come from a small temporary file, content/projects-temp.json, to be replaced by the project bank's
   data. No counts anywhere. Loaded after views.js; views.js shows this section when the address is "/". ---- */
(() => {
  const A = window.ARCHIVE || {};
  const sec = document.getElementById("home"); if (!sec) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ja = () => (document.documentElement.lang || "").startsWith("ja");
  // v51 (her 「日本語タイトル未定 とかも削除」 2026-12-08): a text that is only a bracketed placeholder — ［日本語タイトル未定］,
  // [Title to be decided], [Notes on …] — is not shown; the data keeps it. SHOW_TBD = true shows them again
  const SHOW_TBD = false, tbd = s => !SHOW_TBD && /^\s*[［\[][^］\]]*[］\]]\s*$/.test(s || "");
  const L = o => { const v = (o && (ja() ? o.ja : o.en)) || ""; return tbd(v) ? "" : v; };   // one language per page (her request 2026-12-06: English all English)
  const year = w => w.y1 || w.y0 || 0;
  // titles in italics, but Japanese is never slanted (the site's rule since v37)
  // several spaces in a row stay (her title "Portraits of (        )": the brackets keep their blank)
  const sp = t => esc(t).replace(/ {2,}/g, m => "\u00a0".repeat(m.length));
  const it = t => /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/.test(t) ? `<span class="tt">${sp(t)}</span>` : `<i>${sp(t)}</i>`;
  // link words (her brief); menu names stay English in both languages, as in the menu
  const T = {
    allWorks: { en: "Selected works →", ja: "一部の作品 →" },   // the Gallery shows a selection (her 「すべての〜ではなく、一部の（selected）」 2026-12-08)
    allBooks: { en: "Selected books →", ja: "一部の冊子 →" },   // the Bookshelf shows a selection too (her 「すべての本じゃなくて、一部！selected」 2026-12-08)
    allRecords: { en: "All records →", ja: "全記録へ →" },
    about: { en: "About →", ja: "About →" },   // the menu's own word; About is not a "Bio · CV" (her 2026-12-08: 「そういうの勝手に書かないで」)
    origin: { en: "From", ja: "由来" },
    image: { en: "Image", ja: "イメージ" },
    process: { en: "Process", ja: "プロセス" },
    research: { en: "Research", ja: "リサーチ" }, experiment: { en: "Experiment", ja: "実験" }, note: { en: "Note", ja: "メモ" },
  };
  const invPath = () => ja() ? "/ja/inventory/" : "/inventory/";
  const head = (name, link, href, big) =>
    `<div class="hm-head"><h2${big ? ' class="big"' : ""}>${name}</h2>${link ? `<a class="hm-more" href="${href}" data-nav>${esc(L(link))}</a>` : ""}</div>`;

  // the works and books, newest first
  // v51 (her request 2026-12-08): until projects can be posted, the "From" line and the record dates stay hidden; the
  // data keeps them. true brings each back (with the full photo display, when posting works)
  // v51.1 (her 「中身の準備中には、プロジェクトをクリックしても飛べないようにする」 2026-12-08): the Home rows do not link to
  // the project pages for now; the pages stay where they are. true brings the links back
  const PROJECT_LINKS = false, PROJECTS_FIRST = false;
  // the latest record line (「再制作を開始」…) is hidden too (her 「再制作を開始 とかも削除で」 2026-12-08); true shows it again
  const SHOW_RECORDS = false;
  // no status label (制作中 / 構想 / 調査) for now (her 「製作中とかの表記もいらん」 2026-12-08); true shows it again
  const SHOW_STATUS = false;
  const SHOW_ORIGIN = false, SHOW_DATES = false, SHOW_KINDS = false;   // kinds = Note / Research … (her 「note も隠して」)
  const off = new Set(A.imagesOff || []);
  // Home picture when it is not the work's first one: index among the shown pictures (A_ART014: the colour video still, 2026-12-11)
  const HOME_PIC = {};   // A_ART014 back to its first picture, the black video still (her request 2026-12-11)
  const pic = w => { const ok = (w.images || []).filter(m => !m.hide && !m.video && m.src && m.w && m.h); return ok[HOME_PIC[w.id] || 0] || ok[0]; };
  const works = (A.works || []).filter(w => w.area === "art" && w.visibility !== "private" && w.visibility !== "index"
    && !w.indexOnly && !w.archiveHidden && !off.has(w.id) && pic(w)).sort((a, b) => year(b) - year(a));
  // her own books and project documentation only (the "authored" shelf); layout design for others stays on the Bookshelf page
  const books = (A.works || []).filter(w => w.book && w.book.category === "authored" && w.book.front && w.book.front.src && w.visibility !== "private" && !off.has(w.id))
    .sort((a, b) => year(b) - year(a) || (a.book.order || 0) - (b.book.order || 0));
  const byId = Object.fromEntries((A.works || []).map(w => [w.id, w]));
  // the works Home shows, chosen by her as representative, in her order (2026-12-10); not the Gallery's order.
  // Any of them without a picture is skipped; with none left, the newest four as before
  // A_ART014 back first with its video still (her choice IBPH_shot2, 2026-12-10; the AI-made picture is hidden in the register)
  const HOME_WORKS = ["A_ART014", "A_ART015", "A_ART007", "A_ART011", "A_ART001"];
  const homeWorks = () => { const ws = HOME_WORKS.map(id => works.find(w => w.id === id)).filter(Boolean); return ws.length ? ws : works.slice(0, 4); };
  const workHref = w => w.page || "#work=" + w.id;

  // the projects: /projects.json on the site (publish_site.sh writes it without the working notes); in the source tree
  // the temporary file itself. Loaded once and shared by home.js and project.js
  const projectsData = () => window.NS_PROJECTS || (window.NS_PROJECTS = fetch("/projects.json", { cache: "no-cache" })
    .then(r => r.ok ? r : fetch("/content/projects-temp.json", { cache: "no-cache" })).then(r => r.ok ? r.json() : null).catch(() => null));
  let projects = [];
  // a project row: text on the left, its pictures on the right. Work in progress is shown differently from finished work
  // (her request 2026-12-06): all of one project's photos — images and process photos of different kinds — are printed in
  // that project's own colour (two tones: its colour for the darks, the page colour for the lights) and gathered in one
  // loose, overlapping group. The Gallery keeps finished works in their own colours. images[]: at most four; tint = the
  // project's colours (optional; otherwise one from TINTS by its place in the list). No pictures yet = no frame at all.
  const TINTS = ["#5B4A3A", "#3E5560", "#5E4450", "#4C5A3E"];   // muted brown, blue-grey, plum, olive (dark enough for the duotone)
  const pics = (p, i) => {
    const ims = (p.images || []).filter(m => m && m.src && m.w && m.h).slice(0, 4);
    if (!ims.length) return "";
    // tint: "#hex" (darks; lights = a pale version) or { dark, light } (her choice 2026-12-06: e.g. grey darks on cream lights)
    const hex = v => /^#[0-9a-f]{6}$/i.test(v || "") ? v : "";
    const tn = p.tint && typeof p.tint === "object" ? p.tint : { dark: p.tint };
    const tint = hex(tn.dark) || TINTS[i % TINTS.length], light = hex(tn.light);
    const kinds = [...new Set(ims.map(m => m.kind).filter(k => T[k]))].map(k => L(T[k])).join(" · ");
    return `<figure class="hp-pics" style="--tint:${tint}${light ? `;--tint-l:${light}` : ""}"><span class="hp-stack">${ims.map((m, k) =>
      `<span class="hp-pic" style="--r:${(m.w / m.h).toFixed(4)};--k:${k}"><img src="${esc(m.src)}" alt="${esc(L(m.alt))}" width="${m.w}" height="${m.h}" loading="lazy" decoding="async"></span>`).join("")}</span>`
      + `${kinds ? `<figcaption>${esc(kinds)}</figcaption>` : ""}</figure>`;
  };
  const proj = (p, i) => {
    const o = (Array.isArray(p.origin) ? p.origin[0] : p.origin) || {}, ow = o.id && byId[o.id];
    const origin = ow ? `<a href="${esc(workHref(ow))}">${it(L(ow.title))}, ${esc(ow.year)}</a>` : o.text ? esc(o.text) : "";
    // the latest record: the first of the project page's Records (newest first), so it is written only once
    const r0 = ((p.page || {}).records || [])[0];
    const lt = p.latest || (r0 && { date: r0.date, kind: T[r0.kind] || T.note, text: r0.title });
    // a project with its own page (slug): the whole row leads there (the title is the link; it stretches over the row)
    const pg = p.slug && PROJECT_LINKS ? `/projects/${encodeURIComponent(p.slug)}/` : "";   // v51.1: no link while the pages are being prepared
    const ttl = `${it(L(p.title))}${L(p.subtitle) ? `<span class="hp-sub">${esc(L(p.subtitle))}</span>` : ""}`;
    return `<article class="hm-proj${pg ? " has-page" : ""}">
      <div class="hp-text">
        ${L(p.status) && SHOW_STATUS ? `<span class="hp-status">${esc(L(p.status))}</span>` : ""}
        <h3 class="hp-title">${pg ? `<a class="hp-link" href="${pg}" data-nav>${ttl}</a>` : ttl}</h3>
        ${L(p.line) ? `<p class="hp-line">${L(p.line).split("\n").map(x => `<span class="lb">${esc(x)}</span>`).join(" ")}</p>` : ""}
        ${origin && SHOW_ORIGIN ? `<p class="hp-origin">${esc(L(T.origin))} ↖ ${origin}</p>` : ""}
        ${lt && SHOW_RECORDS ? `<p class="hp-latest">${SHOW_DATES ? `<span class="d">${esc(lt.date)}</span>` : ""}${SHOW_KINDS ? `<span class="k">${esc(L(lt.kind))}</span>` : ""}<span>${esc(L(lt.text))}</span></p>` : ""}
      </div>
      ${pics(p, i)}
    </article>`;
  };

  // Gallery: four pictures of one height in a row (each takes width in proportion to its picture), title in italics and year below
  const gal = w => { const m = pic(w), r = m.w / m.h;
    return `<span class="hg" style="--r:${r.toFixed(4)}">`   // not a link of its own (her request 2026-12-08): the whole part goes to the Gallery
      + `<img src="${esc(m.thumb || m.src)}" alt="${esc(L(w.title))}, ${esc(w.year)}" width="${m.w}" height="${m.h}" loading="lazy" decoding="async">`
      + `<span class="hg-cap">${it(L(w.title))} <span class="y">${esc(w.year)}</span></span></span>`; };

  // Bookshelf: the fronts at their real proportions to each other (books.csv size_mm; 0.5 px per mm), standing on the line;
  // when the column is narrower they all shrink by the same ratio (flex-shrink weighs by width), so the sizes still compare
  const book = w => { const f = w.book.front, s = w.book.size || {}, h = Math.round((s.h || 240) * 0.5), wd = Math.round(h * f.w / f.h);
    return `<span class="hb" style="--w:${wd}px;--a:${(f.w / f.h).toFixed(4)}" title="${esc(L(w.title))}, ${esc(w.year)}">`
      + `<img src="${esc(f.src)}" alt="${esc(L(w.title))}, ${esc(w.year)}" width="${wd}" height="${h}" loading="lazy" decoding="async"></span>`; };

  // About: the about text's first paragraph (the Japanese name line is left out), shown to three lines
  const aboutText = () => {
    const ps = [...document.querySelectorAll(`#info .info-text[lang="${ja() ? "ja" : "en"}"] .about p`)].map(p => [...p.childNodes].map(n => n.nodeName === "BR" ? (ja() ? "" : " ") : n.textContent).join("").replace(/\s+/g, " ").trim()).filter(Boolean);   // a line break inside the text reads as a space, not glued words
    return (ps.length > 1 && ps[0].length < 40 ? ps[1] : ps[0]) || "";
  };
  const line = k => L(((window.NS_HOME || {}).lines || {})[k]);   // master profile lines (tools/pages.py)
  const invLine = () => line("inventory");

  // the opening sentence: the same element as on the Gallery page (#intro), shown here as the first line
  const lead = document.createElement("div"); lead.className = "hm-lead";
  const intro = document.querySelector("#intro");
  if (intro) intro.querySelectorAll(".intro-t").forEach(p => { const c = p.cloneNode(true); c.classList.remove("intro-t"); c.classList.add("hm-lead-t"); lead.appendChild(c); });

  function draw() {
    sec.innerHTML = "";
    sec.appendChild(lead);
    lead.querySelectorAll("[lang]").forEach(p => { p.hidden = (p.lang === "ja") !== ja(); });
    // v51.1 (her 「一旦ページの一番下に移動」 2026-12-08): while the projects are being prepared, Projects comes last;
    // PROJECTS_FIRST = true puts it back right under the opening sentence
    const pj = projects.length ? `<section class="hm-sec hm-projects" id="projects" aria-label="Projects">${head("Projects", null, null, false)}${projects.map(proj).join("")}</section>` : "";
    sec.insertAdjacentHTML("beforeend",
      (PROJECTS_FIRST ? pj : "")
      + `<section class="hm-sec hm-gallery" aria-label="Gallery">${head("Gallery", T.allWorks, "/gallery/")}<div class="hg-row">${homeWorks().map(gal).join("")}</div></section>`
      + `<div class="hm-lower">`
      + `<section class="hm-sec hm-shelf" aria-label="Bookshelf">${head("Bookshelf", T.allBooks, "/bookshelf/")}<div class="hb-row">${books.slice(0, 4).map(book).join("")}</div>${line("bookshelf") ? `<p class="hb-note">${esc(line("bookshelf"))}</p>` : ""}</section>`
      + `<div class="hm-side">`
      + `<section class="hm-sec hm-inv" aria-label="Inventory">${head("Inventory", T.allRecords, invPath())}${invLine() ? `<p>${esc(invLine())}</p>` : ""}</section>`
      + `<section class="hm-sec hm-about" aria-label="About">${head("About", T.about, "/about/")}${aboutText() ? `<p>${esc(aboutText())}</p>` : ""}</section>`
      + `</div></div>` + (PROJECTS_FIRST ? "" : pj));
  }
  draw();
  projectsData()
    .then(j => { projects = (j && j.projects) || []; draw(); }).catch(() => {});
  new MutationObserver(() => setTimeout(draw, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  setTimeout(draw, 300);   // About's text is written by site.js; draw again once it is there

  // a part is one card (her request 2026-12-08): a click anywhere on it — a picture or a book included — follows the part's
  // own "All … →" link (Gallery, Bookshelf, Inventory, About); the works and books are not links of their own here
  sec.addEventListener("click", e => {
    if (e.target.closest("a") || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    const part = e.target.closest(".hm-sec"), more = part && part.querySelector(".hm-more");
    if (more) more.click();
  });
})();
