/* Screenshot check: reads the text in a screenshot ON THE DEVICE (Tesseract OCR) and any QR codes (jsQR),
 * then hands the text to the normal Tekshir checker. Nothing is uploaded anywhere.
 * The OCR engine and language models are loaded only when the user picks an image, then cached for offline use.
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const MAX_SIDE = 1800;            // downscale big screenshots for speed
  const LANGS = ["uzb", "uzb_cyrl", "rus", "eng"];
  let worker = null, workerLoading = null, busy = false, lang = "uz";

  const T = {
    uz: { btn: "📸 Skrinshot", reading: "Skrinshotdagi matn o'qilmoqda…", loading: "Matn o'qish dasturi yuklanmoqda (faqat birinchi marta)…",
          qr: "QR kod topildi", none: "Rasmda matn topilmadi. Aniqroq skrinshot oling yoki matnni nusxalab qo'ying.",
          done: "✅ Matn o'qildi va tekshirildi. Xato o'qilgan so'zlar bo'lishi mumkin — kerak bo'lsa tuzating.", fail: "Rasmni o'qib bo'lmadi. Boshqa skrinshot bilan urinib ko'ring.",
          private: "🔒 Rasm telefoningizdan chiqmaydi." },
    ru: { btn: "📸 Скриншот", reading: "Читаю текст на скриншоте…", loading: "Загружаю программу чтения текста (только в первый раз)…",
          qr: "Найден QR-код", none: "На картинке не найден текст. Сделайте более чёткий скриншот или вставьте текст.",
          done: "✅ Текст прочитан и проверен. Возможны ошибки распознавания — при необходимости исправьте.", fail: "Не удалось прочитать картинку. Попробуйте другой скриншот.",
          private: "🔒 Картинка не покидает ваш телефон." },
  };
  const t = () => T[lang];

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector(`script[data-src="${src}"]`)) return res();
      const s = document.createElement("script");
      s.src = src; s.dataset.src = src; s.onload = res; s.onerror = () => rej(new Error("load " + src));
      document.head.appendChild(s);
    });
  }

  function status(html, pct) {
    $("shotStatus").innerHTML = html + (pct != null ? `<div class="bar"><i style="width:${Math.round(pct * 100)}%"></i></div>` : "");
  }

  async function getWorker() {
    if (worker) return worker;
    if (workerLoading) return workerLoading;
    workerLoading = (async () => {
      status(t().loading, 0.05);
      await loadScript("vendor/tesseract.min.js");
      const base = new URL("vendor/", location.href).href;
      worker = await window.Tesseract.createWorker(LANGS, 1, {
        workerPath: base + "worker.min.js",
        corePath: base + "core",
        langPath: base + "lang",
        gzip: false,
        workerBlobURL: false,
        logger: (m) => { if (m && typeof m.progress === "number") status(m.status && /recogn/i.test(m.status) ? t().reading : t().loading, m.progress); },
      });
      return worker;
    })();
    try { return await workerLoading; } finally { workerLoading = null; }
  }

  function toCanvas(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("image")); };
      img.src = url;
    });
  }

  async function readQR(canvas) {
    try {
      await loadScript("vendor/jsQR.js");
      const ctx = canvas.getContext("2d");
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(d.data, d.width, d.height, { inversionAttempts: "attemptBoth" });
      return code && code.data ? code.data.slice(0, 500) : null;
    } catch (e) { return null; }
  }

  async function handle(file) {
    if (!file || busy) return;
    if (!/^image\//.test(file.type) || file.size > 15 * 1024 * 1024) { status(t().fail); return; }
    busy = true;
    try {
      const canvas = await toCanvas(file);
      $("shotPreview").innerHTML = "";
      const thumb = document.createElement("img");
      thumb.alt = ""; thumb.src = canvas.toDataURL("image/jpeg", 0.6);
      $("shotPreview").appendChild(thumb);
      const qr = await readQR(canvas);
      const w = await getWorker();
      status(t().reading, 0.1);
      const { data } = await w.recognize(canvas);
      let text = (data && data.text ? data.text : "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      if (qr) text += (text ? "\n" : "") + "QR: " + qr;
      if (text.replace(/\W/g, "").length < 6) { status(t().none); return; }
      document.dispatchEvent(new CustomEvent("tekshir:settext", { detail: { text: text.slice(0, 3000) } }));
      status((qr ? `🔳 ${t().qr}: <b>${escapeHtml(qr.slice(0, 80))}</b><br>` : "") + t().done);
    } catch (e) {
      status(t().fail);
    } finally {
      busy = false;
      $("shotInput").value = "";
    }
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  document.addEventListener("tekshir:render", (e) => {
    lang = e.detail.lang;
    $("shotBtn").textContent = t().btn;
    $("shotPrivate").textContent = t().private;
  });
  document.addEventListener("DOMContentLoaded", () => {
    $("shotBtn").addEventListener("click", () => $("shotInput").click());
    $("shotInput").addEventListener("change", () => handle($("shotInput").files[0]));
    // paste an image straight from the clipboard (desktop / some phones)
    document.addEventListener("paste", (e) => {
      const item = [...(e.clipboardData ? e.clipboardData.items : [])].find((i) => /^image\//.test(i.type));
      if (item) { e.preventDefault(); handle(item.getAsFile()); }
    });
  });
})();
