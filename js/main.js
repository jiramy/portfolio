/* =========================================================
   共通ヘルパー
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** 値があればそのまま、null なら「要回答」プレースホルダを返す */
const val = (v, hint = "", block = false) =>
  v === null || v === undefined || v === ""
    ? `<span class="todo${block ? " todo-block" : ""}">${esc(hint)}</span>`
    : esc(v);

const img = (id, dev) => `assets/works/${id}-${dev}.jpg`;
const countTodos = () => document.querySelectorAll(".todo").length;

/* ---------- 業務改善など、サイト以外の作品用の流れ図 ---------- */
const flowThumb = (w) => `
  <div class="flow-thumb">
    <div class="flow-thumb__main">
      <p class="flow-thumb__time"><span>作成時間</span><s>${esc(w.flowTime[0])}</s><i aria-hidden="true">→</i><strong>${esc(w.flowTime[1])}</strong></p>
      <ol class="flow-thumb__tools">${w.flowTools.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
    </div>
    <ol class="flow-thumb__mini" aria-hidden="true">${w.flow.map((p) => `
      <li><b>${esc(p.phase)}</b>${p.steps.map(([name]) => `<span>${esc(name)}</span>`).join("")}</li>`).join("")}
    </ol>
  </div>`;

const flowDiagram = (w) => `
  <div class="flow-wrap">
    <ol class="flow">${w.flow.map((p, i) => `
      <li class="flow__phase">
        <p class="flow__label"><span class="en">${String(i + 1).padStart(2, "0")}</span>${esc(p.phase)}</p>
        <ol class="flow__steps">${p.steps.map(([name, desc]) => `<li><strong>${esc(name)}</strong><small>${esc(desc)}</small></li>`).join("")}</ol>
      </li>`).join("")}
    </ol>
    ${w.flowNote ? `<p class="flow-note"><span aria-hidden="true">↻</span>${esc(w.flowNote)}</p>` : ""}
    <p class="flow-time">1件あたりの作成時間 <s>${esc(w.flowTime[0])}</s> → <strong>${esc(w.flowTime[1])}</strong></p>
  </div>`;

const thumbHTML = (w) => w.visual === "flow" ? flowThumb(w) : `
        <div class="browser"><img src="${img(w.id, "pc")}" alt="${esc(w.title)} PC表示" loading="lazy"></div>
        <div class="phone"><img src="${img(w.id, "sp")}" alt="${esc(w.title)} スマホ表示" loading="lazy"></div>`;

/* ---------- Header / Reveal / Draft banner ---------- */
function initCommon() {
  const header = $(".header");
  const onScroll = () => header && header.classList.toggle("is-scrolled", scrollY > 10);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // スマホ用メニュー
  const menuBtn = $(".menu-btn");
  if (header && menuBtn) {
    const setMenu = (open) => {
      header.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
      menuBtn.setAttribute("aria-expanded", open);
      menuBtn.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    };
    menuBtn.addEventListener("click", () => setMenu(!header.classList.contains("is-open")));
    header.querySelectorAll(".nav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
    matchMedia("(min-width: 761px)").addEventListener("change", (e) => e.matches && setMenu(false));
  }

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), io.unobserve(e.target))),
    { rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // プロフィール系の差し込み
  document.querySelectorAll("[data-profile]").forEach((el) => {
    const key = el.dataset.profile;
    el.innerHTML = val(PROFILE[key], el.dataset.hint || key, el.hasAttribute("data-block"));
  });
  document.querySelectorAll("[data-mail]").forEach((el) => {
    el.textContent = PROFILE.email;
    el.href = `mailto:${PROFILE.email}`;
  });
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // 下書きバナー（要回答が残っている間だけ表示）
  const n = countTodos();
  if (n > 0 && !sessionStorage.getItem("hideDraft")) {
    const b = document.createElement("div");
    b.className = "draft-banner";
    b.innerHTML = `<span>下書きモード：<b>黄色い枠 ${n}件</b>が要回答です</span><button aria-label="閉じる">×</button>`;
    b.querySelector("button").onclick = () => (b.remove(), sessionStorage.setItem("hideDraft", 1));
    document.body.appendChild(b);
  }
}

/* =========================================================
   トップページ
   ========================================================= */
function renderTop() {
  // 絞り込みは「Web制作／業務改善」の2つにまとめる
  const groupOf = (w) => w.group || "Web制作";
  const types = [...new Set(WORKS.map(groupOf))];

  // marquee
  const mq = $(".hero__marquee");
  if (mq) {
    const items = WORKS.filter((w) => !w.visual).map((w) => `<img src="${img(w.id, "pc")}" alt="" loading="lazy">`).join("");
    mq.innerHTML = items + items;
  }

  // filters
  const filters = $("#filters");
  const all = ["すべて", ...types];
  filters.innerHTML = all
    .map((t, i) => {
      const c = t === "すべて" ? WORKS.length : WORKS.filter((w) => groupOf(w) === t).length;
      return `<button class="filter${i === 0 ? " is-active" : ""}" data-type="${esc(t)}">${esc(t)}<span class="count">${c}</span></button>`;
    })
    .join("");

  // cards
  const list = $("#works-grid");
  list.innerHTML = WORKS.map(
    (w) => `
    <a class="work-card reveal${w.featured ? " work-card--featured" : ""}" href="work.html?id=${w.id}" data-type="${esc(groupOf(w))}" data-featured="${w.featured ? 1 : 0}">
      <div class="work-card__thumb${w.visual ? " work-card__thumb--flow" : ""}">${thumbHTML(w)}
      </div>
      <div class="work-card__body">
        ${w.scope ? `<p class="scope">${esc(w.scope)}</p>` : ""}
        <div class="work-card__meta">
          <span class="tag tag--accent">${esc(w.type)}</span>
          <span class="tag">${esc(w.industry)}</span>
          ${w.year ? `<span class="tag en">${esc(w.year)}</span>` : ""}
        </div>
        <h3 class="work-card__title">${esc(w.title)}</h3>
        <p class="work-card__catch">${esc(w.catch)}</p>
        <span class="work-card__more en">View Project <i></i></span>
      </div>
    </a>`
  ).join("");

  filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter");
    if (!btn) return;
    filters.querySelectorAll(".filter").forEach((b) => b.classList.toggle("is-active", b === btn));
    const t = btn.dataset.type;
    list.querySelectorAll(".work-card").forEach((card) => {
      const show = t === "すべて" || card.dataset.type === t;
      card.classList.toggle("is-hidden", !show);
      card.classList.toggle("work-card--featured", show && t === "すべて" && card.dataset.featured === "1");
    });
  });
}

/* =========================================================
   実績詳細ページ
   ========================================================= */
function renderDetail() {
  const id = new URLSearchParams(location.search).get("id");
  const idx = Math.max(0, WORKS.findIndex((w) => w.id === id));
  const w = WORKS[idx];
  const prev = WORKS[(idx - 1 + WORKS.length) % WORKS.length];
  const next = WORKS[(idx + 1) % WORKS.length];
  document.title = `${w.title} | Yasuda Shin Portfolio`;

  const draft = w.draft ? `<span class="draft-tag">仮の文章</span>` : "";
  // false の項目は「載せない」と決めたもの → 表示しない
  const story = (label, title, v, hint) => v === false ? "" : `
    <section class="reveal">
      <p class="story__label en">${label}</p>
      <h2 class="story__title">${title}</h2>
      <div class="story__text">${val(v, hint, true)}</div>
    </section>`;

  $("#detail").innerHTML = `
    <section class="detail-hero container">
      <a class="back" href="index.html#works">← Back to Works</a>
      <div class="detail-hero__meta">
        <span class="tag tag--accent">${esc(w.type)}</span>
        <span class="tag">${esc(w.industry)}</span>
      </div>
      <h1 class="detail-hero__title">${esc(w.title)}</h1>
      ${w.scope ? `<p class="scope scope--lg">${esc(w.scope)}</p>` : ""}
      <p class="detail-hero__catch">${esc(w.catch)}${draft}</p>
      ${w.url ? `<a class="visit" href="${esc(w.url)}" target="_blank" rel="noopener">サイトを見る ↗</a>` : ""}
    </section>

    <div class="container">
      ${w.visual === "flow" ? `<div class="detail-visual detail-visual--flow reveal">${flowDiagram(w)}</div>` : `
      <div class="detail-visual reveal">
        <div class="browser"><img src="${img(w.id, "pc")}" alt="${esc(w.title)} PC表示"></div>
        <div class="phone"><img src="${img(w.id, "sp")}" alt="${esc(w.title)} スマホ表示"></div>
      </div>`}

      <div class="detail-body">
        <dl class="spec">
          <div><dt>Client</dt><dd>${esc(w.client)}</dd></div>
          <div><dt>Category</dt><dd>${esc(w.type)}</dd></div>
          ${w.year === false ? "" : `<div><dt>Release</dt><dd>${val(w.year, "公開年月")}</dd></div>`}
          ${w.period === false ? "" : `<div><dt>Period</dt><dd>${val(w.period, "制作期間・体制")}</dd></div>`}
          ${w.team ? `<div><dt>Team</dt><dd>${esc(w.team)}</dd></div>` : ""}
          <div><dt>Role</dt><dd><div class="role-chips">${(w.roles || ROLES).map((r) => `<span class="tag">${r}</span>`).join("")}</div></dd></div>
          ${w.tech === false ? "" : `<div><dt>Tech</dt><dd>${w.tech ? w.tech.map((t) => `<span class="tag" style="display:inline-block;margin:0 4px 4px 0">${esc(t)}</span>`).join("") : val(null, "使用技術")}</dd></div>`}
          ${w.url ? `<div><dt>URL</dt><dd><a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.url.replace(/^https?:\/\//, ""))}</a></dd></div>` : ""}
        </dl>

        <div class="story">
          <section class="reveal">
            <p class="story__label en">Overview</p>
            <h2 class="story__title">概要${draft}</h2>
            <p class="story__text">${esc(w.summary)}</p>
          </section>
          ${story("Challenge", w.challengeTitle || "依頼の背景・課題", w.challenge, "クライアントの依頼内容／抱えていた課題／目標")}
          ${story("Direction", w.directionTitle || "ディレクション・打ち合わせで工夫したこと", w.direction, "ヒアリングで引き出したこと、提案した内容、進行管理で意識したこと")}
          ${story(w.codingLabel || "Coding", w.codingTitle || "コーディングで工夫したこと", w.coding, "実装のこだわり（レスポンシブ、アニメーション、WordPress化、表示速度など）")}
          <section class="reveal">
            <p class="story__label en">Highlights</p>
            <h2 class="story__title">見どころ${draft}</h2>
            <ul class="points">${w.points.map((p, i) => `<li><span>${String(i + 1).padStart(2, "0")}</span>${esc(p)}</li>`).join("")}</ul>
          </section>
          ${story("Result", "成果", w.result, "公開後の反響や数字（問い合わせ数、応募数、クライアントの声など）")}
          ${story("Reflection", "振り返り", w.reflection, "学んだこと／次に活かしたいこと")}
        </div>
      </div>

      <nav class="pager">
        <a href="work.html?id=${prev.id}"><small>PREV</small><strong>${esc(prev.title)}</strong></a>
        <a href="work.html?id=${next.id}"><small>NEXT</small><strong>${esc(next.title)}</strong></a>
      </nav>
    </div>`;
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.page === "top") renderTop();
  if (document.body.dataset.page === "detail") renderDetail();
  initCommon();
});
