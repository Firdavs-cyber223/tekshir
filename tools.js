/* Tekshir tools tab: install button, "before you pay" checklist, price checker, spot-the-scam quiz.
 * Everything runs on the device; checklist progress and quiz score are stored only in this browser.
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const RATE = 12700;                     // approximate so'm per US dollar, only for rough comparison
  const KOREA_OFFICIAL_SOM = 4400000 + 28 * RATE;
  let ctx = null, deferredInstall = null, dest = "korea", cur = "usd", qi = 0, qscore = 0, qanswered = false;

  const T = {
    uz: {
      instTitle: "Ilovani o'rnating", instSub: "Telefon ekraniga qo'shing — internetsiz ham ishlaydi.", instBtn: "📲 O'rnatish",
      instIos: "iPhone: pastdagi \"Ulashish\" ⬆️ tugmasini bosing → \"Bosh ekranga qo'shish\".",
      payTitle: "🛑 To'lashdan oldin", paySub: "Hammasini belgilamaguningizcha hech kimga pul to'lamang.", payReset: "Qaytadan boshlash",
      payItems: [
        "Agentlik rasmiy reestrda bor — litsenziya raqamini \"Agentlik\" bo'limida tekshirdim",
        "Shartnomani o'zim tushunadigan tilda to'liq o'qidim",
        "Shartnomada maosh, ish joyi, ish soati va yashash joyi yozilgan",
        "To'lov bank yoki kassa orqali, rasmiy chek bilan (shaxsiy kartaga emas)",
        "Koreya bo'lsa — faqat Migratsiya agentligi orqali, EPS-TOPIK imtihoni bilan",
        "Pasportimni hech kimga topshirmadim",
        "Hech kimga SMS kod, parol yoki karta ma'lumotini bermadim",
        "1282 ga qo'ng'iroq qilib agentlikni tekshirdim",
      ],
      payLeft: (n) => `⛔ Hali to'lamang — ${n} ta qadam qoldi.`, payDone: "✅ Asosiy tekshiruvlar o'tdi. Baribir chekni saqlang va shartnoma nusxasini oling.",
      priceTitle: "💵 Narx tekshiruvchi", priceSub: "Agent qancha so'rayapti? Rasmiy narx bilan solishtiramiz.",
      dests: { korea: "🇰🇷 Koreya", russia: "🇷🇺 Rossiya", other: "🌍 Boshqa" }, amtPh: "Summa",
      pKoreaOk: "🟢 Rasmiy narxga yaqin (Agentlik xizmati ≈ 4,4 mln so'm + EPS-TOPIK ≈ 28$). Faqat Migratsiya agentligiga to'lang.",
      pKoreaBad: (x) => `🔴 Rasmiy narxdan taxminan ${x} barobar ko'p! Koreya uchun rasmiy: ≈ 4,4 mln so'm xizmat haqi + ≈ 28$ imtihon — va faqat Migratsiya agentligi orqali. Bu firibgarlikka o'xshaydi.`,
      pRussia: (big) => big ? "🔴 Rossiyada ishlash uchun vositachiga katta pul to'lash shart emas: patent rasmiy idorada to'lanadi. Bu summa juda shubhali." : "🟡 Patentni faqat rasmiy idorada to'lang. Vositachiga to'lovdan oldin chek va shartnoma talab qiling.",
      pOther: (big) => big ? "🔴 Juda katta summa. Litsenziyali agentlikning xizmat haqi shartnomada aniq yozilgan bo'lishi kerak. To'lashdan oldin 1282 ga qo'ng'iroq qiling." : "🟡 Summani shartnomada va rasmiy chekda yozdiring. Agentlik litsenziyasini tekshiring.",
      approx: "Kurs taxminiy: 1$ ≈ 12 700 so'm.",
      quizTitle: "🎯 Firibgarni toping", quizSub: "Xabarni o'qing va javob bering. Mashq qilsangiz, haqiqiy firibgarni darhol taniysiz.",
      qScam: "🚩 Firibgar", qSafe: "✅ Xavfsiz", qNext: "Keyingisi →", qRight: "To'g'ri! ", qWrong: "Noto'g'ri. ",
      qWasScam: "Bu firibgarlik:", qWasSafe: "Bu xavfsiz ko'rinadi — rasmiy manba va kafolat/oldindan to'lov yo'q.",
      qEnd: (s, n) => `Natija: ${s} / ${n}. ${s === n ? "Ajoyib! Siz firibgarni taniysiz. 🏆" : "Yaxshi! \"Usullar\" bo'limini o'qib, qayta urinib ko'ring."}`, qAgain: "Qayta o'ynash", qOf: "Savol",
    },
    ru: {
      instTitle: "Установите приложение", instSub: "Добавьте на экран телефона — работает даже без интернета.", instBtn: "📲 Установить",
      instIos: "iPhone: нажмите \"Поделиться\" ⬆️ внизу → \"На экран «Домой»\".",
      payTitle: "🛑 Перед оплатой", paySub: "Не платите никому, пока не отметите всё.", payReset: "Начать заново",
      payItems: [
        "Агентство есть в официальном реестре — проверил лицензию в разделе \"Агентство\"",
        "Полностью прочитал договор на понятном мне языке",
        "В договоре указаны зарплата, место работы, часы и жильё",
        "Оплата через банк или кассу с официальным чеком (не на личную карту)",
        "Если Корея — только через Агентство миграции и экзамен EPS-TOPIK",
        "Никому не отдал свой паспорт",
        "Никому не сообщил SMS-код, пароль или данные карты",
        "Позвонил на 1282 и проверил агентство",
      ],
      payLeft: (n) => `⛔ Пока не платите — осталось шагов: ${n}.`, payDone: "✅ Основные проверки пройдены. Всё равно сохраните чек и копию договора.",
      priceTitle: "💵 Проверка цены", priceSub: "Сколько просит агент? Сравним с официальной ценой.",
      dests: { korea: "🇰🇷 Корея", russia: "🇷🇺 Россия", other: "🌍 Другое" }, amtPh: "Сумма",
      pKoreaOk: "🟢 Близко к официальной цене (сбор Агентства ≈ 4,4 млн сумов + EPS-TOPIK ≈ $28). Платите только Агентству миграции.",
      pKoreaBad: (x) => `🔴 Примерно в ${x} раз(а) больше официальной цены! Официально для Кореи: ≈ 4,4 млн сумов сбор + ≈ $28 экзамен — и только через Агентство миграции. Похоже на мошенничество.`,
      pRussia: (big) => big ? "🔴 Для работы в России не нужно платить посреднику большие деньги: патент оплачивается в официальном органе. Сумма очень подозрительная." : "🟡 Патент оплачивайте только в официальном органе. Перед оплатой посреднику требуйте чек и договор.",
      pOther: (big) => big ? "🔴 Очень большая сумма. Сбор лицензированного агентства должен быть точно указан в договоре. Перед оплатой позвоните 1282." : "🟡 Пусть сумма будет указана в договоре и официальном чеке. Проверьте лицензию агентства.",
      approx: "Курс примерный: $1 ≈ 12 700 сумов.",
      quizTitle: "🎯 Найдите мошенника", quizSub: "Прочитайте сообщение и ответьте. Потренируйтесь — и вы сразу узнаете настоящего мошенника.",
      qScam: "🚩 Мошенник", qSafe: "✅ Безопасно", qNext: "Дальше →", qRight: "Верно! ", qWrong: "Неверно. ",
      qWasScam: "Это мошенничество:", qWasSafe: "Это выглядит безопасно — официальный источник, без гарантий и предоплаты.",
      qEnd: (s, n) => `Результат: ${s} / ${n}. ${s === n ? "Отлично! Вы узнаёте мошенников. 🏆" : "Хорошо! Прочитайте раздел \"Схемы\" и попробуйте снова."}`, qAgain: "Играть снова", qOf: "Вопрос",
    },
  };
  const QUIZ = [
    { scam: true, t: "Assalomu alaykum! Koreyaga E-9 viza bilan 100% kafolat. Imtihon shart emas. Oldindan 2500$ to'laysiz, joylar kam qoldi!" },
    { scam: false, t: "Migratsiya agentligi: EPS-TOPIK imtihoniga ro'yxatdan o'tish boshlandi. Batafsil faqat rasmiy saytda: https://gov.uz/oz/migration. Ishonch telefoni 1282." },
    { scam: true, t: "Табриклаймиз! Сиз Кореяга бепул виза ютдингиз. Расмийлаштириш учун SMS кодни юборинг." },
    { scam: true, t: "Rossiyada ish: turistik viza bilan ishlaysiz, oylik 4500$. Pasportingizni bizga qoldirasiz, hujjatlarni o'zimiz qilamiz." },
    { scam: false, t: "Германия: требуются сварщики. Договор на 2 года, зарплата 2200 евро. Лицензия агентства №0079, офис в Ташкенте, оплата только через банк с чеком." },
    { scam: true, t: "Rasmiy sayt: migration-gov-uz.site orqali ro'yxatdan o'ting, navbatsiz yuboramiz. Faqat lichkaga yozing." },
  ];

  const L = () => T[ctx ? ctx.lang : "uz"];
  const esc = (s) => (ctx ? ctx.esc(s) : String(s));
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  // ---- install ----
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; renderInstall(); });
  window.addEventListener("appinstalled", () => { deferredInstall = null; renderInstall(); });
  function renderInstall() {
    const card = $("installCard"); if (!card || !ctx) return;
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    const inTelegram = document.documentElement.classList.contains("tg");
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const show = !standalone && !inTelegram && (deferredInstall || ios);
    card.classList.toggle("hidden", !show);
    $("instTitle").textContent = L().instTitle;
    $("instSub").textContent = ios && !deferredInstall ? L().instIos : L().instSub;
    $("installBtn").textContent = L().instBtn;
    $("installBtn").classList.toggle("hidden", !deferredInstall);
  }

  // ---- before you pay ----
  function renderPay() {
    const t = L(), done = store("tekshir_pay") || [];
    $("payTitle").textContent = t.payTitle; $("paySub").textContent = t.paySub; $("payReset").textContent = t.payReset;
    $("payList").innerHTML = t.payItems.map((s, i) => `<label class="chk"><input type="checkbox" data-i="${i}" ${done.includes(i) ? "checked" : ""}/><span>${esc(s)}</span></label>`).join("");
    $("payList").querySelectorAll("input").forEach((c) => c.addEventListener("change", () => {
      const d = [...$("payList").querySelectorAll("input:checked")].map((x) => +x.dataset.i);
      store("tekshir_pay", d); payResult(d.length); if (ctx) ctx.haptic("sel");
    }));
    payResult(done.length);
  }
  function payResult(n) {
    const t = L(), total = t.payItems.length, left = total - n;
    $("payRes").innerHTML = `<div class="bar"><i style="width:${Math.round((n / total) * 100)}%"></i></div><div class="qfb ${left ? "no" : "ok"}">${esc(left ? t.payLeft(left) : t.payDone)}</div>`;
  }

  // ---- price checker ----
  function renderPrice() {
    const t = L();
    $("priceTitle").textContent = t.priceTitle; $("priceSub").textContent = t.priceSub; $("priceAmt").placeholder = t.amtPh;
    $("priceDest").innerHTML = Object.entries(t.dests).map(([k, v]) => `<button type="button" data-d="${k}" class="${k === dest ? "on" : ""}">${esc(v)}</button>`).join("");
    $("priceCur").innerHTML = [["usd", "$"], ["som", ctx && ctx.lang === "ru" ? "сум" : "so'm"]].map(([k, v]) => `<button type="button" data-c="${k}" class="${k === cur ? "on" : ""}">${v}</button>`).join("");
    $("priceDest").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { dest = b.dataset.d; renderPrice(); }));
    $("priceCur").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { cur = b.dataset.c; renderPrice(); }));
    priceResult();
  }
  function priceResult() {
    const t = L(), raw = ($("priceAmt").value || "").replace(/[\s,]/g, "").replace(/[^\d.]/g, "");
    const v = parseFloat(raw);
    if (!v || v <= 0) { $("priceRes").innerHTML = ""; return; }
    const som = cur === "usd" ? v * RATE : v;
    let msg, ok;
    if (dest === "korea") { const x = som / KOREA_OFFICIAL_SOM; ok = x <= 1.25; msg = ok ? t.pKoreaOk : t.pKoreaBad(x >= 10 ? Math.round(x) : x.toFixed(1)); }
    else if (dest === "russia") { ok = som < 300 * RATE; msg = t.pRussia(!ok); }
    else { ok = som < 1500 * RATE; msg = t.pOther(!ok); }
    $("priceRes").innerHTML = `<div class="qfb ${ok ? "ok" : "no"}">${esc(msg)}</div><p class="sub" style="margin-top:8px">${esc(t.approx)}</p>`;
  }

  // ---- quiz ----
  function renderQuiz() {
    const t = L(), box = $("quizBox");
    $("quizTitle").textContent = t.quizTitle; $("quizSub").textContent = t.quizSub;
    if (qi >= QUIZ.length) {
      box.innerHTML = `<div class="qfb ${qscore === QUIZ.length ? "ok" : "no"}">${esc(t.qEnd(qscore, QUIZ.length))}</div><button class="ghost" type="button" id="qAgain" style="margin-top:12px">${esc(t.qAgain)}</button>`;
      $("qAgain").addEventListener("click", () => { qi = 0; qscore = 0; qanswered = false; renderQuiz(); });
      return;
    }
    const q = QUIZ[qi];
    box.innerHTML = `<div class="qtop"><span>${esc(t.qOf)} ${qi + 1} / ${QUIZ.length}</span><span>⭐ ${qscore}</span></div><div class="qmsg">${esc(q.t)}</div>` +
      `<div class="qbtns"><button type="button" class="qs" data-a="1">${esc(t.qScam)}</button><button type="button" class="qo" data-a="0">${esc(t.qSafe)}</button></div><div id="qfb"></div>`;
    box.querySelectorAll(".qbtns button").forEach((b) => b.addEventListener("click", () => answer(b.dataset.a === "1")));
  }
  function answer(saidScam) {
    if (qanswered) return;
    qanswered = true;
    const t = L(), q = QUIZ[qi], right = saidScam === q.scam;
    if (right) qscore++;
    let why = q.scam ? t.qWasScam + " " + ctx.check(q.t).hits.map((f) => f.title[ctx.lang]).join(", ") : t.qWasSafe;
    $("qfb").innerHTML = `<div class="qfb ${right ? "ok" : "no"}">${esc((right ? t.qRight : t.qWrong) + why)}</div><button class="ghost" type="button" id="qNext" style="margin-top:10px">${esc(t.qNext)}</button>`;
    $("qNext").addEventListener("click", () => { qi++; qanswered = false; renderQuiz(); });
    ctx.haptic(right ? "success" : "error");
  }

  document.addEventListener("tekshir:render", (e) => {
    ctx = e.detail;
    renderInstall(); renderPay(); renderPrice(); renderQuiz();
  });
  document.addEventListener("DOMContentLoaded", () => {
    $("priceAmt").addEventListener("input", priceResult);
    $("payReset").addEventListener("click", () => { store("tekshir_pay", []); renderPay(); });
    $("installBtn").addEventListener("click", async () => { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (err) { /* dismissed */ } deferredInstall = null; renderInstall(); });
  });
})();
