/* "Tekshir yordamchisi" — a free, on-device assistant.
 * It is NOT a large language model: it matches questions to verified answers (same facts as the rest of the app)
 * and automatically runs the scam checker on any ad or message the user pastes. Nothing leaves the phone.
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  let ctx = null, open = false;

  const KB = [
    { id: "korea", k: ["korea", "koreya", "корея", "корею", "e-9", "e9", "eps", "topik"],
      uz: "🇰🇷 Koreyaga ishga (E-9 viza) faqat davlat Migratsiya agentligi orqali boriladi. Yo'l: 1) gov.uz/oz/migration'dagi rasmiy e'lonni kuting; 2) EPS-TOPIK koreys tili imtihonini topshiring (≈ 28$); 3) Agentlik xizmat haqi ≈ 4,4 mln so'm. Xususiy \"agent\", \"kvota\", \"imtihonsiz\" degan takliflar — firibgarlik.",
      ru: "🇰🇷 На работу в Корею (виза E-9) едут только через государственное Агентство миграции. Путь: 1) ждите официального объявления на gov.uz/ru/migration; 2) сдайте экзамен по корейскому EPS-TOPIK (≈ $28); 3) сбор Агентства ≈ 4,4 млн сумов. Частный \"агент\", \"квота\", \"без экзамена\" — это мошенничество.", go: "tools" },
    { id: "price", k: ["narx", "qancha", "pul", "to'lov", "tolov", "сколько", "цена", "стоимост", "оплат", "fee", "cost"],
      uz: "💵 Rasmiy narxlar: Koreya — EPS-TOPIK ≈ 28$ va Agentlik xizmati ≈ 4,4 mln so'm. Rossiya — patent rasmiy idorada to'lanadi (narx viloyatga bog'liq). Agent so'rayotgan summani \"Asboblar → Narx tekshiruvchi\"da solishtiring.",
      ru: "💵 Официальные цены: Корея — EPS-TOPIK ≈ $28 и сбор Агентства ≈ 4,4 млн сумов. Россия — патент оплачивается в официальном органе (цена зависит от региона). Сравните сумму агента в \"Инструменты → Проверка цены\".", go: "tools" },
    { id: "russia", k: ["rossiya", "россия", "росси", "patent", "патент", "moskva", "москв"],
      uz: "🇷🇺 Rossiyada qonuniy ishlash uchun patent kerak. Uni faqat rasmiy idorada to'lang. Turistik viza bilan ishlash noqonuniy — deport va kirish taqiqi bo'lishi mumkin. Pasportingizni hech kimga bermang.",
      ru: "🇷🇺 Для законной работы в России нужен патент. Оплачивайте его только в официальном органе. Работа по туристической визе незаконна — возможны депортация и запрет въезда. Никому не отдавайте паспорт." },
    { id: "agency", k: ["agentlik", "litsenziya", "agent", "агентств", "лицензи", "реестр", "registr"],
      uz: "🏢 Agentlikni tekshirish: \"Agentlik\" bo'limida nomini yoki litsenziya raqamini yozing — 48 ta litsenziyali agentlikning rasmiy gov.uz ro'yxati bilan solishtiramiz. Ro'yxatda yo'q bo'lsa — pul to'lamang. Eslatma: Koreya uchun litsenziyali xususiy agentlik ham yubora olmaydi.",
      ru: "🏢 Проверка агентства: в разделе \"Агентство\" введите название или номер лицензии — сверим с официальным реестром gov.uz из 48 лицензированных агентств. Нет в реестре — не платите. Важно: в Корею не может отправлять даже лицензированное частное агентство.", go: "agency" },
    { id: "scammed", k: ["aldan", "aldash", "aldadi", "firibgar", "pulimni", "обманул", "мошенн", "развел", "украл", "scam"],
      uz: "🆘 Aldangan bo'lsangiz: 1) boshqa pul to'lamang; 2) chat, chek, o'tkazmalarning skrinshotini saqlang; 3) bankka qo'ng'iroq qilib kartani bloklang; 4) politsiya — 102; 5) Migratsiya agentligi — 1282; 6) Tekshir botida firibgar haqida xabar bering. To'liq yo'riqnoma — \"Yordam\" bo'limida.",
      ru: "🆘 Если вас обманули: 1) больше не платите; 2) сохраните скриншоты переписки, чеков, переводов; 3) позвоните в банк и заблокируйте карту; 4) полиция — 102; 5) Агентство миграции — 1282; 6) сообщите о мошеннике в боте Tekshir. Полная инструкция — в разделе \"Помощь\".", go: "help" },
    { id: "passport", k: ["pasport", "паспорт", "hujjat", "документ"],
      uz: "🛂 Pasportingiz — sizniki. Ish beruvchi yoki vositachi uni olib qolishga haqli emas — bu majburiy mehnat belgisi. Pasport va hujjatlarning rasmini telefoningizda va qarindoshlaringizda saqlang.",
      ru: "🛂 Ваш паспорт — ваш. Работодатель или посредник не имеет права его забирать — это признак принудительного труда. Храните фото паспорта и документов в телефоне и у родственников." },
    { id: "wage", k: ["maosh", "oylik", "ish haqi", "bermayapti", "to'lamayapti", "зарплат", "не платят", "не выплач"],
      uz: "💵 Maosh berilmasa: ish joyi, ish beruvchi nomi, ishlagan kunlaringiz va olgan pullaringizni yozib boring. Migratsiya agentligiga (1282) yoki O'zbekiston elchixonasiga murojaat qiling — Agentlik berilmagan maoshni undirishda yordam beradi.",
      ru: "💵 Если не платят: записывайте место работы, имя работодателя, отработанные дни и полученные деньги. Обратитесь в Агентство миграции (1282) или посольство Узбекистана — Агентство помогает взыскать невыплаченную зарплату." },
    { id: "contract", k: ["shartnoma", "kontrakt", "договор", "контракт", "contract"],
      uz: "📄 Shartnomada bo'lishi shart: maosh, ish soati, muddat, ish beruvchi nomi, ish joyi manzili, yashash sharti, bekor qilish tartibi. Jarima/\"kafolat xati\" va pasportni ish beruvchida saqlash — xavfli shartlar. Matnni \"Asboblar → Shartnoma tekshiruvchi\"ga qo'ying.",
      ru: "📄 В договоре обязательно: зарплата, часы работы, срок, работодатель, адрес работы, проживание, порядок расторжения. Штраф/\"гарантийное письмо\" и хранение паспорта у работодателя — опасные условия. Вставьте текст в \"Инструменты → Проверка договора\".", go: "tools" },
    { id: "sms", k: ["sms", "kod", "код", "parol", "пароль", "karta", "карт"],
      uz: "🔑 Hech qachon hech kimga SMS kod, parol yoki karta ma'lumotini bermang — rasmiy agentlik buni so'ramaydi. Bergan bo'lsangiz: Telegram → Sozlamalar → Qurilmalar'da begona seanslarni yoping, 2 bosqichli parol qo'ying va bankka qo'ng'iroq qiling.",
      ru: "🔑 Никогда никому не сообщайте SMS-код, пароль или данные карты — официальное агентство этого не просит. Если сообщили: Telegram → Настройки → Устройства, завершите чужие сеансы, включите двухэтапный пароль и позвоните в банк." },
    { id: "screenshot", k: ["skrinshot", "rasm", "скриншот", "фото", "картин", "screenshot"],
      uz: "📸 \"Tekshirish\" bo'limida \"📸 Skrinshot\" tugmasini bosing va e'lon rasmini tanlang — matnni telefoningizning o'zida o'qib, darhol tekshiramiz. Rasm hech qayerga yuborilmaydi.",
      ru: "📸 В разделе \"Проверка\" нажмите \"📸 Скриншот\" и выберите картинку объявления — прочитаем текст прямо на телефоне и сразу проверим. Картинка никуда не отправляется.", go: "check" },
    { id: "hotline", k: ["telefon", "raqam", "qo'ng'iroq", "1282", "102", "телефон", "номер", "позвон", "hotline", "elchixona", "посольств"],
      uz: "📞 Muhim raqamlar: Migratsiya agentligi ishonch telefoni — 1282; politsiya — 102. Chet elda bo'lsangiz — O'zbekiston elchixonasiga murojaat qiling (manzilni mfa.uz saytidan oling).",
      ru: "📞 Важные номера: телефон доверия Агентства миграции — 1282; полиция — 102. Если вы за границей — обращайтесь в посольство Узбекистана (адрес на сайте mfa.uz)." },
    { id: "hello", k: ["salom", "assalomu", "привет", "здравств", "hello", "hi"],
      uz: "👋 Salom! Men Tekshir yordamchisiman. Ish e'lonini yoki agent xabarini shu yerga qo'ying — tekshiraman. Yoki savol bering: Koreya, narxlar, agentlik, shartnoma, aldanganda nima qilish.",
      ru: "👋 Здравствуйте! Я помощник Tekshir. Вставьте сюда объявление о работе или сообщение агента — проверю. Или задайте вопрос: Корея, цены, агентство, договор, что делать, если обманули." },
  ];
  const UI = {
    uz: { title: "Tekshir yordamchisi", sub: "Telefoningizda ishlaydi · bepul", ph: "Savol yozing yoki e'lonni qo'ying…", send: "Yuborish",
          hello: "👋 Salom! E'lon yoki agent xabarini yuboring — firibgarlikka tekshiraman. Yoki savol bering.",
          chips: ["Koreyaga qanday boraman?", "Agentlikni qanday tekshiraman?", "Aldandim, nima qilay?", "Shartnomada nima bo'lishi kerak?"],
          unknown: "Kechirasiz, bu savolni tushunmadim. Quyidagilardan birini so'rang yoki e'lon matnini to'liq qo'ying:",
          verdict: { red: "🔴 Bu xabar XAVFLI ko'rinadi.", yellow: "🟡 Ehtiyot bo'ling.", green: "🟢 Aniq firibgarlik belgisi topilmadi." },
          found: "Topilgan belgilar:", ctFake: "⛔ Soxta sayt:", ctUnk: "⚠️ Reestrda yo'q raqam:", ctLic: "✅ Litsenziyali agentlik raqami:", open: "Ochish →", note: "Men katta AI emasman — tasdiqlangan ma'lumotlar bilan javob beraman.", fab: "Yordamchi" },
    ru: { title: "Помощник Tekshir", sub: "Работает на телефоне · бесплатно", ph: "Напишите вопрос или вставьте объявление…", send: "Отправить",
          hello: "👋 Здравствуйте! Отправьте объявление или сообщение агента — проверю на мошенничество. Или задайте вопрос.",
          chips: ["Как поехать в Корею?", "Как проверить агентство?", "Меня обманули, что делать?", "Что должно быть в договоре?"],
          unknown: "Извините, не понял вопрос. Спросите что-то из этого или вставьте полный текст объявления:",
          verdict: { red: "🔴 Это сообщение выглядит ОПАСНЫМ.", yellow: "🟡 Будьте осторожны.", green: "🟢 Явных признаков мошенничества не найдено." },
          found: "Найденные признаки:", ctFake: "⛔ Фейковый сайт:", ctUnk: "⚠️ Номера нет в реестре:", ctLic: "✅ Номер лицензированного агентства:", open: "Открыть →", note: "Я не большой ИИ — отвечаю проверенными фактами.", fab: "Помощник" },
  };
  const U = () => UI[ctx ? ctx.lang : "uz"];
  const esc = (s) => (ctx ? ctx.esc(s) : String(s));
  const norm = (s) => (window.Tekshir ? window.Tekshir.translit(s) : s.toLowerCase()).replace(/[ʻʼ‘’`´]/g, "'");

  function looksLikeAd(text) {
    if (text.length >= 70) return true;
    const ct = window.Tekshir.contacts(text, ctx.RF, ctx.AG);
    return ct.links.length || ct.phones.length || /\d{3,}\s?(\$|usd|so'm|сум|млн|mln)/i.test(text);
  }
  function answerFor(text) {
    // reply in the language the user wrote in: Russian Cyrillic → ru; Uzbek (Latin, or Cyrillic with ў қ ғ ҳ) → uz
    const cyr = (text.match(/[а-яё]/gi) || []).length, lat_ = (text.match(/[a-z]/gi) || []).length;
    const L = cyr > lat_ && !/[ўқғҳ]/i.test(text) ? "ru" : lat_ > cyr ? "uz" : ctx.lang;
    const low = text.toLowerCase(), lat = norm(text);
    // 1) a pasted ad or message → run the real checker
    if (looksLikeAd(text)) {
      const r = ctx.check(text), u = UI[L];
      let h = `<b>${esc(u.verdict[r.level])}</b>`;
      if (r.hits.length) h += `<br>${esc(u.found)}<ul>` + r.hits.slice(0, 6).map((f) => `<li>${esc(f.title[L])} — ${esc(f.why[L])}</li>`).join("") + "</ul>";
      const ct = r.contacts;
      ct.links.filter((l) => l.kind === "fake").forEach((l) => (h += `<br>${esc(u.ctFake)} <b>${esc(l.host)}</b>`));
      ct.phones.forEach((p) => (h += `<br>${esc(p.agency ? u.ctLic : u.ctUnk)} <b>${esc(p.num)}</b>${p.agency ? " (" + esc(p.agency) + ")" : ""}`));
      if (r.mentionsKorea) h += `<br><br>${esc(KB[0][L])}`;
      return { html: h, level: r.level };
    }
    // 2) a question → best matching verified answer
    let best = null, bestScore = 0;
    for (const item of KB) {
      const s = item.k.reduce((n, w) => n + (low.includes(w) || lat.includes(w) ? (w.length > 4 ? 2 : 1) : 0), 0);
      if (s > bestScore) { best = item; bestScore = s; }
    }
    if (best) return { html: esc(best[L]), go: best.go };
    return { html: esc(UI[L].unknown), chips: true };
  }

  function bubble(html, who, extra) {
    const b = document.createElement("div");
    b.className = "msg " + who + (extra && extra.level ? " " + extra.level : "");
    b.innerHTML = html;
    if (extra && extra.go) {
      const a = document.createElement("button"); a.type = "button"; a.className = "msg-go"; a.textContent = U().open;
      a.addEventListener("click", () => { toggle(false); document.querySelector(`nav button[data-v="${extra.go}"]`)?.click(); });
      b.appendChild(a);
    }
    $("asMsgs").appendChild(b);
    if (extra && extra.chips) chips();
    $("asMsgs").scrollTop = $("asMsgs").scrollHeight;
  }
  function chips() {
    const wrap = document.createElement("div"); wrap.className = "as-chips";
    U().chips.forEach((c) => { const b = document.createElement("button"); b.type = "button"; b.textContent = c; b.addEventListener("click", () => ask(c)); wrap.appendChild(b); });
    $("asMsgs").appendChild(wrap);
  }
  function ask(text) {
    text = String(text || "").trim().slice(0, 3000);
    if (!text || !ctx) return;
    bubble(esc(text), "me");
    $("asIn").value = "";
    const a = answerFor(text);
    setTimeout(() => { bubble(a.html, "bot", a); if (a.level) ctx.haptic(a.level === "red" ? "error" : a.level === "yellow" ? "warning" : "success"); }, 250);
  }
  function toggle(v) {
    open = v === undefined ? !open : v;
    $("asSheet").classList.toggle("on", open);
    $("asFab").classList.toggle("hidden", open);
    if (open && !$("asMsgs").children.length) { bubble(esc(U().hello), "bot"); chips(); }
    if (open) setTimeout(() => $("asIn").focus(), 200);
  }
  function render() {
    const u = U();
    $("asTitle").textContent = u.title; $("asSub").textContent = u.sub; $("asIn").placeholder = u.ph;
    $("asSend").setAttribute("aria-label", u.send); $("asNote").textContent = u.note; $("asFabTxt").textContent = u.fab;
  }

  document.addEventListener("tekshir:render", (e) => { ctx = e.detail; render(); });
  document.addEventListener("DOMContentLoaded", () => {
    $("asFab").addEventListener("click", () => toggle(true));
    $("asClose").addEventListener("click", () => toggle(false));
    $("asForm").addEventListener("submit", (e) => { e.preventDefault(); ask($("asIn").value); });
  });
})();
