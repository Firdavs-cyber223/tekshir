/* Tekshir app logic. Kept out of index.html so the Content-Security-Policy can forbid all inline scripts.
 * Privacy: nothing the user types leaves the phone. History is stored only in this browser (localStorage) and can be cleared.
 */
(function () {
  "use strict";
  const BOT = "TekshirMigrantBot";
  const HIST_KEY = "tekshir_history_v1", HIST_MAX = 12;
  const X = {
    uz: { hero: "Ishga ketishdan oldin tekshiring", heroSub: "Ish taklifini qo'ying — firibgarlik belgilarini darhol ko'rsatamiz.",
          b1: "🏛️ gov.uz reestri", b2: "📶 Internetsiz", b3: "🔒 Ma'lumot telefonda qoladi", paste: "📋 Qo'yish", clear: "Tozalash",
          ex: ["🇰🇷 Koreya e'loni", "🔑 SMS kod", "🌐 Soxta sayt", "✅ Rasmiy e'lon"],
          act_red: "Pul to'lamang va hech kimga kod bermang. 1282 ga qo'ng'iroq qiling.", act_yellow: "Pul to'lashdan oldin agentlik litsenziyasini tekshiring.", act_green: "Baribir, shartnomani o'qing va agentlikni tekshiring.",
          btnAgency: "🏢 Agentlikni tekshirish", btnShare: "📤 Ulashish", live: "Yozayotganingizda avtomatik tekshiriladi",
          ctTitle: "Matndagi aloqa ma'lumotlari", linkOff: "Rasmiy sayt", linkFake: "SOXTA sayt — ochmang!", linkShort: "Yashirin havola", linkOther: "Noma'lum sayt — ehtiyot bo'ling", linkSocial: "Ijtimoiy tarmoq",
          phLic: "Litsenziyali agentlik raqami", phUnk: "Rasmiy reestrda yo'q raqam", user: "Telegram akkaunt — tekshirib bo'lmaydi",
          agSub: "48 ta litsenziyali agentlik — rasmiy ro'yxat bo'yicha", sos: "Migratsiya agentligi ishonch telefoni", go: "Qo'ng'iroq",
          tab_scams: "Usullar", tab_help: "Yordam", scamsTitle: "Firibgarlar qanday aldaydi", scamsSub: "Bu belgilarni ko'rsangiz — to'xtang va tekshiring.",
          histTitle: "Oxirgi tekshiruvlar", histNote: "Faqat shu telefonda saqlanadi.", histClear: "Tarixni o'chirish", histEmpty: "Hali tekshiruv yo'q.",
          pricesTitle: "💵 Rasmiy narxlar", rightsTitle: "📖 Huquqlaringiz", privacy: "🔒 Siz yozgan matn hech qayerga yuborilmaydi — tekshiruv telefoningizning o'zida bo'ladi." },
    ru: { hero: "Проверьте перед отъездом", heroSub: "Вставьте предложение о работе — сразу покажем признаки мошенничества.",
          b1: "🏛️ Реестр gov.uz", b2: "📶 Без интернета", b3: "🔒 Данные остаются в телефоне", paste: "📋 Вставить", clear: "Очистить",
          ex: ["🇰🇷 Объявление Корея", "🔑 SMS-код", "🌐 Фейковый сайт", "✅ Официальное"],
          act_red: "Не платите и никому не сообщайте коды. Позвоните 1282.", act_yellow: "Перед оплатой проверьте лицензию агентства.", act_green: "Всё равно прочитайте договор и проверьте агентство.",
          btnAgency: "🏢 Проверить агентство", btnShare: "📤 Поделиться", live: "Проверяется автоматически, пока вы пишете",
          ctTitle: "Контакты в тексте", linkOff: "Официальный сайт", linkFake: "ФЕЙКОВЫЙ сайт — не открывайте!", linkShort: "Скрытая ссылка", linkOther: "Неизвестный сайт — осторожно", linkSocial: "Соцсеть",
          phLic: "Номер лицензированного агентства", phUnk: "Номера нет в официальном реестре", user: "Telegram-аккаунт — проверить нельзя",
          agSub: "48 лицензированных агентств — по официальному реестру", sos: "Телефон доверия Агентства миграции", go: "Позвонить",
          tab_scams: "Схемы", tab_help: "Помощь", scamsTitle: "Как обманывают мошенники", scamsSub: "Увидели эти признаки — остановитесь и проверьте.",
          histTitle: "Последние проверки", histNote: "Хранится только на этом телефоне.", histClear: "Очистить историю", histEmpty: "Проверок пока нет.",
          pricesTitle: "💵 Официальные цены", rightsTitle: "📖 Ваши права", privacy: "🔒 Ваш текст никуда не отправляется — проверка идёт прямо в телефоне." },
  };
  const EXAMPLES = [
    "Janubiy Koreyaga E-9 viza 100% kafolat! Imtihonsiz, navbatsiz yuboramiz. Oldindan 3000$ to'laysiz, joy kam qoldi. Faqat lichkaga yozing.",
    "Siz Koreyaga viza yutdingiz! Rasmiylashtirish uchun SMS kodni yuboring va karta raqami ma'lumotini tashlang.",
    "Rasmiy sayt: migratsiya-gov-uz.top orqali ro'yxatdan o'ting, kafolat bilan Koreyaga yuboramiz. Tel: +998 90 111 22 33",
    "Migratsiya agentligi EPS-TOPIK imtihoniga ro'yxatdan o'tish boshlanganini e'lon qildi. Batafsil: https://gov.uz/oz/migration",
  ];
  const FLAG_ICON = { guarantee: "🎯", no_queue: "🚪", no_exam: "📝", prepay: "💸", big_money: "💰", korea_private: "🇰🇷", tourist_visa: "🧳", passport: "🛂",
    too_good: "🤑", urgent: "⏰", only_messenger: "📱", fake_docs: "🪪", sms_code: "🔑", lottery: "🎰", fake_site: "🌐", short_link: "🔗" };

  let C, RF, AG, lang = safeGet("lang") || "uz", last = null, liveTimer = null;
  const $ = (id) => document.getElementById(id);
  let toastTimer = 0;
  function toast(msg) {          // short message at the bottom, so no button ever "does nothing"
    let t = $("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3800);
  }
  window.TekshirToast = toast;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const COL = { red: "var(--red)", yellow: "var(--amber)", green: "var(--green)" };
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  function tg() { const w = window.Telegram && window.Telegram.WebApp; return w && w.initData ? w : null; }
  function haptic(kind) { const w = tg(); if (w && w.HapticFeedback) { if (kind === "sel") w.HapticFeedback.selectionChanged(); else w.HapticFeedback.notificationOccurred(kind); } }

  async function load() {
    try {
      [C, RF, AG] = await Promise.all(["content.json", "redflags.json", "agencies.json"].map((u) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(u); return r.json(); })));
    } catch (e) { document.body.insertAdjacentHTML("afterbegin", '<p style="padding:16px">Ma\'lumot yuklanmadi / Не удалось загрузить данные.</p>'); return; }
    const w = tg();
    if (w) {
      document.documentElement.classList.add("tg"); w.ready(); w.expand();
      try { w.setHeaderColor("#0b2d57"); } catch (e) { /* old client */ }
      const u = w.initDataUnsafe && w.initDataUnsafe.user;
      if (!safeGet("lang") && u && /^ru/.test(u.language_code || "")) lang = "ru";
    }
    const P = new URLSearchParams(location.search);   // deep links: ?lang= ?text= ?ex= ?tab= ?q=
    if (P.get("lang") === "uz" || P.get("lang") === "ru") lang = P.get("lang");
    render();
    // share target: Android "Share → Tekshir" sends title/text/url
    const text = [P.get("title"), P.get("text"), P.get("url")].filter(Boolean).join("\n").slice(0, 3000);
    if (text) { $("offer").value = text; doCheck(true); }
    else if (P.get("ex")) { $("offer").value = EXAMPLES[+P.get("ex")] || ""; doCheck(true); }
    const tab = P.get("tab") === "report" ? "tools" : P.get("tab");
    if (["check", "agency", "scams", "help", "tools"].includes(tab)) show(tab);
    if (P.get("q")) { $("agQ").value = P.get("q").slice(0, 100); doAgency(); }
  }

  function render() {
    const U = C.ui[lang], x = X[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.l === lang));
    const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
    set("heroTitle", x.hero); set("heroSub", x.heroSub); set("b1", x.b1); set("b2", x.b2); set("b3", x.b3);
    set("pasteBtn", x.paste); set("clearBtn", x.clear); set("liveNote", x.live); set("agSub", x.agSub); set("sosSub", x.sos); set("sosGo", x.go + " →");
    set("scamsTitle", x.scamsTitle); set("scamsSub", x.scamsSub); set("histTitle", x.histTitle); set("histNote", x.histNote); set("histClear", x.histClear);
    set("pricesTitle", x.pricesTitle); set("rightsTitle", x.rightsTitle); set("privacy", x.privacy);
    set("tabScams", x.tab_scams); set("tabHelp", x.tab_help); set("tabTools", lang === "uz" ? "Asboblar" : "Инструменты");
    set("disclaimer", C.disclaimer[lang]);
    document.querySelectorAll("[data-t]").forEach((e) => (e.textContent = U[e.dataset.t]));
    $("offer").placeholder = lang === "uz" ? "Masalan: Koreyaga imtihonsiz yuboramiz, oldindan 2000$..." : "Например: отправим в Корею без экзамена, предоплата 2000$...";
    $("agQ").placeholder = U.agency_hint;
    $("chips").innerHTML = x.ex.map((t, i) => `<button class="chip" type="button" data-ex="${i}">${esc(t)}</button>`).join("");
    const guide = (key) => C[key][lang].map((s) => { const parts = s.h.split(" "); const icon = parts[0]; return `<div class="card guide"><span class="gi">${esc(icon)}</span><div><h3>${esc(parts.slice(1).join(" "))}</h3><p>${esc(s.t)}</p></div></div>`; }).join("");
    $("pricesBox").innerHTML = guide("prices"); $("rightsBox").innerHTML = guide("rights");
    $("scamsBox").innerHTML = RF.flags.map((f) => `<details class="card scam"><summary><span class="gi">${FLAG_ICON[f.id] || "⚠️"}</span><b>${esc(f.title[lang])}</b><span class="lvl lvl${f.weight}"></span></summary><p>${esc(f.why[lang])}</p></details>`).join("");
    $("reportBtn").href = `https://t.me/${BOT}?start=report`;
    renderHistory();
    if (last) doCheck(true); if ($("agQ").value) doAgency();
    document.dispatchEvent(new CustomEvent("tekshir:render", { detail: { lang, C, RF, AG, check: (t) => Tekshir.check(t, RF, AG), esc, haptic } }));
  }

  function gauge(level, score) {
    const pct = Math.min(1, score / 12), r = 31, L = 2 * Math.PI * r;
    return `<svg class="gauge" viewBox="0 0 74 74" aria-hidden="true"><circle class="bgc" cx="37" cy="37" r="${r}"/><circle class="val" cx="37" cy="37" r="${r}" stroke="${COL[level]}" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${L.toFixed(1)}" data-to="${(L * (1 - Math.max(0.06, pct))).toFixed(1)}"/><text x="37" y="44" text-anchor="middle">${Math.round(pct * 100)}%</text></svg>`;
  }

  function contactsHtml(ct) {
    const x = X[lang];
    const rows = [];
    for (const l of ct.links) {
      const m = { official: ["ok", "✅", x.linkOff], fake: ["bad", "⛔", x.linkFake], short: ["warn", "⚠️", x.linkShort], social: ["info", "💬", x.linkSocial], other: ["warn", "❔", x.linkOther] }[l.kind];
      rows.push(`<div class="ct ${m[0]}"><span>${m[1]}</span><div><b>${esc(l.host)}</b><small>${esc(m[2])}</small></div></div>`);
    }
    for (const p of ct.phones) rows.push(p.agency ? `<div class="ct ok"><span>✅</span><div><b>${esc(p.num)}</b><small>${esc(x.phLic)}: ${esc(p.agency)}</small></div></div>` : `<div class="ct warn"><span>📞</span><div><b>${esc(p.num)}</b><small>${esc(x.phUnk)}</small></div></div>`);
    for (const u of ct.users) rows.push(`<div class="ct info"><span>👤</span><div><b>${esc(u)}</b><small>${esc(x.user)}</small></div></div>`);
    return rows.length ? `<div class="cts"><div class="cts-h">${esc(x.ctTitle)}</div>${rows.join("")}</div>` : "";
  }

  function doCheck(quiet) {
    const U = C.ui[lang], x = X[lang], txt = $("offer").value.slice(0, 3000).trim();
    if (!txt) { $("checkRes").innerHTML = ""; last = null; return; }
    const r = Tekshir.check(txt, RF, AG); last = r;
    const head = { red: U.res_red, yellow: U.res_yellow, green: U.res_green }[r.level].replace(/^\S+\s/, "");
    let h = `<div class="verdict ${r.level}" role="status">${gauge(r.level, r.score)}<div><div class="v-title">${esc(head)}</div><div class="v-act">${esc(x["act_" + r.level])}</div></div></div>`;
    if (r.hits.length) h += `<div class="flags">` + r.hits.map((f, i) => `<details class="flag" ${i === 0 ? "open" : ""}><summary><span class="fi">${FLAG_ICON[f.id] || "⚠️"}</span>${esc(f.title[lang])}<span class="chev">›</span></summary><p>${esc(f.why[lang])}</p></details>`).join("") + `</div>`;
    else h += `<div class="info">ℹ️ <span>${esc(U.res_green_note)}</span></div>`;
    h += contactsHtml(r.contacts);
    if (r.mentionsKorea) h += `<div class="info">🇰🇷 <span>${esc(U.agency_korea_note)}</span></div>`;
    h += `<div class="row"><button class="ghost" type="button" id="goAg">${esc(x.btnAgency)}</button><button class="ghost" type="button" id="share">${esc(x.btnShare)}</button></div>`;
    $("checkRes").innerHTML = h;
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll(".gauge .val").forEach((c) => (c.style.strokeDashoffset = c.dataset.to))));
    $("goAg").addEventListener("click", () => show("agency"));
    $("share").addEventListener("click", () => share(r, head));
    if (!quiet) { haptic(r.level === "red" ? "error" : r.level === "yellow" ? "warning" : "success"); addHistory(txt, r.level); }
  }

  function share(r, head) {
    const text = `Tekshir: ${head}\n` + r.hits.map((f) => "⚠️ " + f.title[lang]).join("\n") + `\n\n📞 1282 · t.me/${BOT}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else window.open(`https://t.me/share/url?url=${encodeURIComponent("https://t.me/" + BOT)}&text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  // ---- history (device only) ----
  function getHistory() { try { const h = JSON.parse(safeGet(HIST_KEY) || "[]"); return Array.isArray(h) ? h : []; } catch (e) { return []; } }
  function addHistory(txt, level) {
    const h = getHistory().filter((e) => e.t !== txt.slice(0, 200));
    h.unshift({ t: txt.slice(0, 200), l: level, d: new Date().toISOString().slice(0, 10) });
    safeSet(HIST_KEY, JSON.stringify(h.slice(0, HIST_MAX)));
    renderHistory();
  }
  function renderHistory() {
    const x = X[lang], h = getHistory(), box = $("histBox");
    if (!box) return;
    box.innerHTML = h.length ? h.map((e, i) => `<button class="hist" type="button" data-h="${i}"><span class="dot ${e.l}"></span><span class="ht">${esc(e.t)}</span><small>${esc(e.d)}</small></button>`).join("") : `<p class="sub">${esc(x.histEmpty)}</p>`;
    box.querySelectorAll(".hist").forEach((b) => b.addEventListener("click", () => { $("offer").value = getHistory()[+b.dataset.h].t; show("check"); doCheck(true); }));
  }

  function doAgency() {
    const U = C.ui[lang], q = $("agQ").value.slice(0, 100).trim();
    if (q.length < 2) { $("agRes").innerHTML = ""; return; }
    const found = Tekshir.findAgency(q, AG);
    if (!found.length) { $("agRes").innerHTML = `<div class="empty"><b>${esc(U.agency_not_found)}</b>${esc(U.agency_not_found_note)}</div><div class="info">🇰🇷 <span>${esc(U.agency_korea_note)}</span></div>`; return; }
    $("agRes").innerHTML = found.map((a) => `<div class="ag"><div class="name">${esc(a.name)}</div><div class="lic">✓ ${esc(U.license)} №${esc(a.license)} · ${esc(a.license_date)}</div><div class="meta">📍 ${esc(a.address)}\n👤 ${esc(a.contact)}</div></div>`).join("") + `<div class="info">🇰🇷 <span>${esc(U.agency_korea_note)}</span></div>`;
  }

  function show(v) {
    document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    document.querySelectorAll(".view").forEach((s) => s.classList.toggle("on", s.id === "v-" + v));
    window.scrollTo({ top: 0, behavior: "smooth" });
    haptic("sel");
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("checkBtn").addEventListener("click", () => doCheck(false));
    document.addEventListener("tekshir:settext", (e) => { $("offer").value = String(e.detail.text || "").slice(0, 3000); show("check"); doCheck(false); });
    $("offer").addEventListener("input", () => { clearTimeout(liveTimer); liveTimer = setTimeout(() => doCheck(true), 250); });
    $("offer").addEventListener("blur", () => { if ($("offer").value.trim()) doCheck(false); });
    $("clearBtn").addEventListener("click", () => { $("offer").value = ""; doCheck(true); $("offer").focus(); });
    $("agQ").addEventListener("input", doAgency);
    $("pasteBtn").addEventListener("click", async () => {
      const no = lang === "uz" ? "Telefon nusxani o'qishga ruxsat bermadi. Maydonni bosib turing va «Qo'yish»ni tanlang." : "Телефон не дал прочитать буфер. Нажмите и удерживайте поле и выберите «Вставить».";
      const empty = lang === "uz" ? "Nusxada matn yo'q. Avval e'lon matnini nusxalang." : "В буфере нет текста. Сначала скопируйте объявление.";
      try {
        if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error("no clipboard");
        const t = (await navigator.clipboard.readText() || "").trim();
        if (!t) { toast(empty); $("offer").focus(); return; }
        $("offer").value = t.slice(0, 3000); doCheck(false);
      } catch (e) { toast(no); $("offer").focus(); }
    });
    document.addEventListener("click", (e) => {   // inside Telegram, t.me links must go through Telegram itself
      const a = e.target.closest('a[href^="https://t.me/"]');
      const tg = window.Telegram && window.Telegram.WebApp;
      if (a && tg && tg.initData && tg.openTelegramLink) { e.preventDefault(); tg.openTelegramLink(a.href); }
    });
    $("histClear").addEventListener("click", () => { safeSet(HIST_KEY, "[]"); renderHistory(); });
    $("chips").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (c) { $("offer").value = EXAMPLES[+c.dataset.ex]; doCheck(false); } });
    document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => { lang = b.dataset.l; safeSet("lang", lang); render(); }));
    document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => show(b.dataset.v)));
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    load();
  });
})();
