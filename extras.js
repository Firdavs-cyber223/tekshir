/* Contract checker, quick lookup (phone / site / username / agency) and the "I got scammed — what now?" guide.
 * All checks run on the device.
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  let ctx = null;

  const NEED = [
    { id: "salary", re: /(maosh|oylik|ish haqi|ish xaqi|зарплат|оклад|заработн|salary|wage)[^\n]{0,40}\d/i, uz: "Maosh miqdori", ru: "Размер зарплаты" },
    { id: "hours", re: /(soat|ish vaqti|ish kuni|smena|час|рабоч\w* (врем|ден)|смен|hours)/i, uz: "Ish soati / ish kuni", ru: "Часы работы / рабочий день" },
    { id: "term", re: /(muddat|yil|\boy\b|oyga|срок|год|месяц|months?|years?)/i, uz: "Shartnoma muddati", ru: "Срок договора" },
    { id: "employer", re: /(ish beruvchi|kompaniya|firma|korxona|работодател|компани|организац|предприят|employer|company)/i, uz: "Ish beruvchi nomi", ru: "Название работодателя" },
    { id: "place", re: /(manzil|ish joyi|shahar|адрес|место работы|город|address|location)/i, uz: "Ish joyi manzili", ru: "Адрес места работы" },
    { id: "housing", re: /(yashash|turar joy|yotoqxona|uy-joy|жиль|общежит|проживан|accommodation|housing)/i, uz: "Yashash joyi sharti", ru: "Условия проживания" },
    { id: "end", re: /(bekor qil|tugatil|tugatish|расторж|прекращ|termination)/i, uz: "Shartnomani bekor qilish tartibi", ru: "Порядок расторжения" },
  ];
  const BAD = [
    { re: /(jarima|kafolat xati|neustoyka|штраф|неустойк|гарантийн\w* письм|penalty|fine of)/i,
      uz: "Jarima yoki \"kafolat xati\" bor. Koreyada ishchilardan 2000$ jarimali kafolat xati olinishi muammo sifatida ko'rilgan — imzolashdan oldin so'rang.",
      ru: "Есть штраф или \"гарантийное письмо\". В Корее гарантийные письма со штрафом $2000 для работников признаны проблемой — уточните до подписания." },
    { re: /(pasport\w*.{0,30}(ish beruvchi|kompaniya|bizda|saqlan|topshir)|паспорт\w*.{0,30}(работодател|хран|сда|у нас)|passport.{0,30}(kept|held|employer))/i,
      uz: "Pasportingizni ish beruvchida saqlash sharti — bu taqiqlangan va majburiy mehnat belgisi.",
      ru: "Условие хранить ваш паспорт у работодателя — это запрещено и является признаком принудительного труда." },
    { re: /(xarajat\w*.{0,30}(ishchi|siz|xodim).{0,15}to'la|ishchi hisobidan|все расходы.{0,30}работник|за (свой|счёт работника)|worker pays)/i,
      uz: "Barcha xarajatlarni ishchi to'laydi deyilgan — qaysi xarajatlar ekanini aniq yozdiring.",
      ru: "Все расходы оплачивает работник — пусть точно перечислят, какие." },
    { re: /(maosh\w*.{0,40}(keyin|oxirida|muddat tugagach)|зарплат\w*.{0,40}(после окончан|в конце срок)|salary.{0,30}(at the end|after))/i,
      uz: "Maosh ish tugagandan keyin beriladi deyilgan — maosh har oy to'lanishi kerak.",
      ru: "Зарплата выплачивается только в конце — зарплата должна выплачиваться ежемесячно." },
    { re: /(shikoyat qilmaslik|da'vo qilmaslik|не имеет права жаловаться|отказывается от претензий|waives? (any )?claims)/i,
      uz: "\"Shikoyat qilmaslik\" sharti — huquqlaringizdan voz kechtirishga urinish.",
      ru: "Условие \"не жаловаться\" — попытка лишить вас прав." },
    { re: /(istalgan vaqtda.{0,40}(o'zgartir|bekor)|в любое время.{0,40}(измен|расторг)|at any time.{0,30}(change|terminate))/i,
      uz: "Ish beruvchi shartlarni istalgan vaqtda o'zgartira oladi deyilgan — bu sizni himoyasiz qiladi.",
      ru: "Работодатель может менять условия в любое время — это оставляет вас без защиты." },
  ];
  const UI = {
    uz: { cTitle: "📄 Shartnoma tekshiruvchi", cSub: "Shartnoma matnini qo'ying — nima yetishmayotganini va xavfli shartlarni ko'rsatamiz.", cPh: "Shartnoma matni…", cBtn: "Shartnomani tekshirish",
          cHave: "Shartnomada bo'lishi shart:", cBad: "⚠️ Xavfli shartlar:", cOk: "✅ Asosiy bandlar bor va xavfli shart topilmadi. Baribir nusxasini oling.", cMiss: (n) => `❌ ${n} ta muhim band yo'q — imzolashdan oldin qo'shishni talab qiling.`,
          lTitle: "🔎 Tez tekshiruv", lSub: "Telefon raqami, sayt, @username yoki agentlik nomini yozing.", lPh: "+998…, sayt.uz, @agent yoki nom",
          lOff: "✅ Rasmiy sayt", lFake: "⛔ SOXTA sayt — ochmang!", lShort: "⚠️ Yashirin havola", lOther: "❔ Noma'lum sayt — ehtiyot bo'ling", lSocial: "💬 Ijtimoiy tarmoq",
          lLic: "✅ Litsenziyali agentlik raqami", lUnk: "⚠️ Rasmiy reestrda yo'q raqam", lUser: "👤 Telegram akkaunt — rasmiy agentlik ekanini tekshirib bo'lmaydi", lAg: "✅ Rasmiy reestrdagi agentlik", lNone: "Hech narsa topilmadi. Raqam, sayt yoki nomni to'liq yozing.",
          sTitle: "🆘 Aldandim — endi nima qilay?", steps: [
            ["🛑", "To'xtang", "Boshqa hech qanday pul to'lamang — \"yana bir oz to'lasangiz qaytaramiz\" ham firibgarlik."],
            ["📸", "Dalillarni saqlang", "Chat, e'lon, chek, karta o'tkazmalari va telefon raqamlarining skrinshotini oling."],
            ["💳", "Bankka qo'ng'iroq qiling", "Karta orqasidagi raqamga qo'ng'iroq qilib, kartani bloklang va o'tkazmani bekor qilishni so'rang."],
            ["🔐", "Akkauntlarni himoyalang", "Kod yoki parol bergan bo'lsangiz: Telegram → Sozlamalar → Qurilmalar, begona seanslarni yoping va 2 bosqichli parol qo'ying."],
            ["👮", "Politsiyaga ariza", "102 ga qo'ng'iroq qiling yoki eng yaqin ichki ishlar bo'limiga ariza bering."],
            ["📞", "Migratsiya agentligi", "Ishonch telefoni 1282 — chet elda ishga yuborish bilan bog'liq firibgarlik haqida xabar bering."],
            ["🚩", "Boshqalarni ogohlantiring", "Tekshir botida \"Firibgar haqida xabar\" — 3 xil odam xabar bersa, hammaga ogohlantirish chiqadi."],
          ] },
    ru: { cTitle: "📄 Проверка договора", cSub: "Вставьте текст договора — покажем, чего не хватает, и опасные условия.", cPh: "Текст договора…", cBtn: "Проверить договор",
          cHave: "В договоре обязательно должно быть:", cBad: "⚠️ Опасные условия:", cOk: "✅ Основные пункты есть, опасных условий не найдено. Всё равно возьмите копию.", cMiss: (n) => `❌ Не хватает важных пунктов: ${n} — требуйте добавить их до подписания.`,
          lTitle: "🔎 Быстрая проверка", lSub: "Введите номер телефона, сайт, @username или название агентства.", lPh: "+998…, sayt.uz, @agent или название",
          lOff: "✅ Официальный сайт", lFake: "⛔ ФЕЙКОВЫЙ сайт — не открывайте!", lShort: "⚠️ Скрытая ссылка", lOther: "❔ Неизвестный сайт — осторожно", lSocial: "💬 Соцсеть",
          lLic: "✅ Номер лицензированного агентства", lUnk: "⚠️ Номера нет в официальном реестре", lUser: "👤 Telegram-аккаунт — проверить, что это официальное агентство, нельзя", lAg: "✅ Агентство из официального реестра", lNone: "Ничего не найдено. Введите номер, сайт или название полностью.",
          sTitle: "🆘 Меня обманули — что делать?", steps: [
            ["🛑", "Остановитесь", "Больше ничего не платите — \"доплатите, и мы вернём\" тоже мошенничество."],
            ["📸", "Сохраните доказательства", "Сделайте скриншоты переписки, объявления, чеков, переводов и номеров телефонов."],
            ["💳", "Позвоните в банк", "Позвоните по номеру на обороте карты, заблокируйте карту и попросите отменить перевод."],
            ["🔐", "Защитите аккаунты", "Если сообщили код или пароль: Telegram → Настройки → Устройства, завершите чужие сеансы и включите двухэтапный пароль."],
            ["👮", "Заявление в полицию", "Позвоните 102 или подайте заявление в ближайший отдел внутренних дел."],
            ["📞", "Агентство миграции", "Телефон доверия 1282 — сообщите о мошенничестве с трудоустройством за рубежом."],
            ["🚩", "Предупредите других", "В боте Tekshir \"Сообщить о мошеннике\" — когда сообщают 3 разных человека, предупреждение видят все."],
          ] },
  };
  const U = () => UI[ctx ? ctx.lang : "uz"];
  const esc = (s) => (ctx ? ctx.esc(s) : String(s));
  const lat = (s) => (window.Tekshir ? window.Tekshir.translit(s) : s.toLowerCase());

  function checkContract() {
    const u = U(), raw = ($("ctrText").value || "").slice(0, 20000);
    if (raw.trim().length < 20) {
      $("ctrRes").innerHTML = "";
      if (window.TekshirToast) window.TekshirToast(ctx.lang === "uz" ? "Avval shartnoma matnini qo'ying (kamida bir necha qator)." : "Сначала вставьте текст договора (хотя бы несколько строк).");
      $("ctrText").focus();
      return;
    }
    const txt = raw + "\n" + lat(raw);
    const have = NEED.map((n) => ({ n, ok: n.re.test(txt) }));
    const bad = BAD.filter((b) => b.re.test(txt));
    const missing = have.filter((h) => !h.ok).length;
    const L = ctx.lang;
    let h = `<p class="sub" style="margin:12px 0 6px">${esc(u.cHave)}</p>` + have.map((x) => `<div class="ct ${x.ok ? "ok" : "bad"}"><span>${x.ok ? "✅" : "❌"}</span><div><b>${esc(x.n[L])}</b></div></div>`).join("");
    if (bad.length) h += `<p class="sub" style="margin:12px 0 6px">${esc(u.cBad)}</p>` + bad.map((b) => `<div class="ct warn"><span>⚠️</span><div><small>${esc(b[L])}</small></div></div>`).join("");
    h += `<div class="qfb ${missing || bad.length ? "no" : "ok"}">${esc(missing ? u.cMiss(missing) : bad.length ? u.cBad : u.cOk)}</div>`;
    $("ctrRes").innerHTML = h;
    ctx.haptic(missing || bad.length ? "warning" : "success");
  }

  function lookup() {
    const u = U(), q = ($("lkQ").value || "").slice(0, 200).trim();
    if (q.length < 3) { $("lkRes").innerHTML = ""; return; }
    const ct = window.Tekshir.contacts(q, ctx.RF, ctx.AG);
    const rows = [];
    const kind = { official: u.lOff, fake: u.lFake, short: u.lShort, other: u.lOther, social: u.lSocial };
    const cls = { official: "ok", fake: "bad", short: "warn", other: "warn", social: "info" };
    ct.links.forEach((l) => rows.push(`<div class="ct ${cls[l.kind]}"><span>🔗</span><div><b>${esc(l.host)}</b><small>${esc(kind[l.kind])}</small></div></div>`));
    ct.phones.forEach((p) => rows.push(`<div class="ct ${p.agency ? "ok" : "warn"}"><span>📞</span><div><b>${esc(p.num)}</b><small>${esc(p.agency ? u.lLic + ": " + p.agency : u.lUnk)}</small></div></div>`));
    ct.users.forEach((x) => rows.push(`<div class="ct info"><span>👤</span><div><b>${esc(x)}</b><small>${esc(u.lUser)}</small></div></div>`));
    if (!rows.length) window.Tekshir.findAgency(q, ctx.AG).forEach((a) => rows.push(`<div class="ct ok"><span>🏢</span><div><b>${esc(a.name)}</b><small>${esc(u.lAg)} · №${esc(a.license)}</small></div></div>`));
    $("lkRes").innerHTML = rows.length ? rows.join("") : `<p class="sub" style="margin-top:10px">${esc(u.lNone)}</p>`;
  }

  function render() {
    const u = U();
    $("ctrTitle").textContent = u.cTitle; $("ctrSub").textContent = u.cSub; $("ctrText").placeholder = u.cPh; $("ctrBtn").textContent = u.cBtn;
    $("lkTitle").textContent = u.lTitle; $("lkSub").textContent = u.lSub; $("lkQ").placeholder = u.lPh;
    $("sosTitle").textContent = u.sTitle;
    $("sosSteps").innerHTML = u.steps.map((s, i) => `<div class="step"><span class="gi">${s[0]}</span><div><b>${i + 1}. ${esc(s[1])}</b><p>${esc(s[2])}</p></div></div>`).join("");
    if ($("ctrRes").innerHTML) checkContract();
    if ($("lkQ").value) lookup();
  }

  document.addEventListener("tekshir:render", (e) => { ctx = e.detail; render(); });
  document.addEventListener("DOMContentLoaded", () => {
    $("ctrBtn").addEventListener("click", checkContract);
    $("lkQ").addEventListener("input", lookup);
  });
})();
