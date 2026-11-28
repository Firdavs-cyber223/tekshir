/* Tekshir checker: finds scam warning signs in a job offer and looks agencies up in the official registry.
 * Works in the browser (window.Tekshir) and in Node (module.exports) so the same logic powers app, bot tests and CI.
 */
(function (root) {
  const CYR = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "j", "з": "z", "и": "i", "й": "y", "к": "k",
    "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "x", "ц": "ts",
    "ч": "ch", "ш": "sh", "щ": "sh", "ъ": "'", "ы": "i", "ь": "", "э": "e", "ю": "yu", "я": "ya", "ў": "o'", "қ": "q", "ғ": "g'", "ҳ": "h",
  };
  // Uzbek Cyrillic letters that only Uzbek uses; if present, treat the text as Uzbek and transliterate.
  const UZ_ONLY = /[ўқғҳ]/i;

  function normQuotes(s) { return s.replace(/[ʻʼ‘’`´]/g, "'"); }
  function translit(s) { return s.toLowerCase().split("").map((ch) => (ch in CYR ? CYR[ch] : ch)).join(""); }

  function prepare(text) {
    const raw = normQuotes(String(text || ""));
    const low = raw.toLowerCase();
    return { raw, low, lat: translit(low) };
  }

  function anyMatch(patterns, s) {
    for (const p of patterns || []) { try { if (new RegExp(p, "i").test(s)) return p; } catch (e) { /* bad pattern */ } }
    return null;
  }

  // ---- amounts ------------------------------------------------------------------------------------
  function parseNumber(str) {
    const s = str.replace(/[\s ]/g, "").replace(/,(\d{3})/g, "$1").replace(",", ".");
    const v = parseFloat(s);
    return isNaN(v) ? null : v;
  }
  function moneyMentions(t) {
    const out = [];
    const usd = /(\$\s?(\d[\d\s.,]*))|((\d[\d\s.,]*)\s?(\$|usd|dollar|долл|у\.?\s?е))/gi;
    let m;
    while ((m = usd.exec(t.low))) { const v = parseNumber(m[2] || m[4] || ""); if (v) out.push({ usd: v, at: m.index, text: m[0] }); }
    const som = /(\d[\d\s.,]*)\s?(mln|млн|million|миллион)?\s?(so'm|som|сум|сўм)/gi;
    while ((m = som.exec(t.low))) {
      let v = parseNumber(m[1]); if (!v) continue;
      if (m[2]) v *= 1e6;
      out.push({ usd: v / 12700, at: m.index, text: m[0], som: true });
    }
    const mlnOnly = /(\d[\d.,]*)\s?(mln|млн)\b(?!\s?(so'm|som|сум|сўм))/gi;
    while ((m = mlnOnly.exec(t.low))) { const v = parseNumber(m[1]); if (v) out.push({ usd: (v * 1e6) / 12700, at: m.index, text: m[0], som: true }); }
    return out;
  }
  const SALARY_WORDS = /(oylik|maosh|ish haqi|ish xaqi|zarplat|зарплат|зп\b|оклад|заработ|в месяц|oyiga|oyda)/i;

  // ---- contacts: links, phones, usernames ---------------------------------------------------------
  function digits(s) { return String(s).replace(/\D/g, ""); }
  function normPhone(s) {
    let d = digits(s);
    if (d.length === 9) d = "998" + d;                 // local mobile number without country code
    if (d.length === 12 && d.startsWith("998")) return "+" + d;
    if (d.length >= 10 && d.length <= 13) return "+" + d;
    return null;
  }
  let phoneIndex = null;
  function agencyPhones(AG) {
    if (phoneIndex || !AG) return phoneIndex || {};
    phoneIndex = {};
    for (const a of AG.agencies) {
      const found = (a.contact || "").match(/\+?\d[\d\s()\-]{7,}\d/g) || [];
      for (const p of found) { const n = normPhone(p); if (n) phoneIndex[n] = a; }
    }
    return phoneIndex;
  }
  function hostOf(url) {
    const m = String(url).toLowerCase().replace(/^[a-z]+:\/\//, "").match(/^([a-z0-9.\-]+)/);
    return m ? m[1].replace(/^www\./, "").replace(/\.$/, "") : "";
  }
  function classifyHost(host, RF) {
    if (!host) return "other";
    const off = RF.official_domains || [];
    if (off.some((d) => host === d || host.endsWith("." + d))) return "official";
    if ((RF.short_link_hosts || []).includes(host)) return "short";
    if (host === "t.me" || host === "telegram.me" || host === "instagram.com" || host === "olx.uz") return "social";
    const look = RF.lookalike_words || [];
    if (look.some((w) => host.includes(w))) return "fake";
    return "other";
  }
  function contacts(raw, RF, AG) {
    const out = { links: [], phones: [], users: [] };
    const seen = new Set();
    const linkRe = /\b((?:https?:\/\/|www\.)[^\s<>"')]+|[a-z0-9\-]+(?:\.[a-z0-9\-]+)*\.(?:uz|com|ru|org|net|info|site|online|top|xyz|kr|io|me|click|link|biz|pro|ly|gd|at|gy|cc|id|to|su|tk|ml|ga|cf|gq|ws|co|app|dev|shop|store|live|vip|cn|kz|tj|kg|pl|de|icu|fun|space|website|work|jobs)(?:\/[^\s<>"')]*)?)/gi;
    let m;
    while ((m = linkRe.exec(raw))) {
      const url = m[1].replace(/[.,;:!?]+$/, "");
      if (/@/.test(raw.slice(Math.max(0, m.index - 1), m.index))) continue; // part of an e-mail
      const host = hostOf(url);
      if (!host || seen.has(host)) continue;
      seen.add(host);
      out.links.push({ url, host, kind: classifyHost(host, RF) });
    }
    const idx = agencyPhones(AG);
    const phoneRe = /(?:\+?998|\b8)?[\s\-()]*\d{2}[\s\-()]*\d{3}[\s\-]*\d{2}[\s\-]*\d{2}\b/g;
    while ((m = phoneRe.exec(raw))) {
      const n = normPhone(m[0]);
      if (!n || seen.has(n)) continue;
      seen.add(n);
      out.phones.push({ num: n, agency: idx[n] ? idx[n].name : null });
    }
    const userRe = /(?:^|[\s(])@([a-z0-9_]{4,32})\b|t\.me\/([a-z0-9_]{4,32})/gi;
    while ((m = userRe.exec(raw))) { const u = (m[1] || m[2]).toLowerCase(); if (!seen.has("@" + u)) { seen.add("@" + u); out.users.push("@" + u); } }
    return out;
  }

  // ---- main check ---------------------------------------------------------------------------------
  function check(text, RF, AG) {
    const t = prepare(text);
    const hits = [];
    let score = 0;
    const money = moneyMentions(t);
    const ct = contacts(t.raw, RF, AG);
    const mentionsKorea = /(korea|koreya|корея|корею|кореи|janubiy koreya|e-?9)/i.test(t.low + " " + t.lat);
    const mentionsAgent = /(agent|agentlik|firma|vositachi|kompaniya|агент|фирм|посредник|компани)/i.test(t.low + " " + t.lat);
    const official = /(migratsiya agentligi|агентств\w* миграц|gov\.uz)/i.test(t.low + " " + t.lat);
    for (const f of RF.flags) {
      let ev = null;
      if (f.auto === "money") {
        const big = money.filter((x) => x.usd >= 800);
        const near = big.find((x) => !SALARY_WORDS.test(t.low.slice(Math.max(0, x.at - 40), x.at + 40)));
        if (near) ev = near.text.trim();
      } else if (f.auto === "salary") {
        const pay = money.find((x) => x.usd >= 3500 && SALARY_WORDS.test(t.low.slice(Math.max(0, x.at - 50), x.at + 50)));
        if (pay) ev = pay.text.trim();
      } else if (f.auto === "korea_private") {
        if (mentionsKorea && mentionsAgent && !official) ev = "Korea + agent";
      } else if (f.auto === "fake_site") {
        const l = ct.links.find((x) => x.kind === "fake"); if (l) ev = l.host;
      } else if (f.auto === "short_link") {
        const l = ct.links.find((x) => x.kind === "short"); if (l) ev = l.host;
      } else {
        ev = anyMatch(f.uz, t.lat) || anyMatch(f.uz, t.low) || anyMatch(f.ru, t.low);
      }
      if (ev) { hits.push({ id: f.id, weight: f.weight, title: f.title, why: f.why, evidence: ev }); score += f.weight; }
    }
    const lvl = RF.levels;
    const level = score >= lvl.red ? "red" : score >= lvl.yellow ? "yellow" : "green";
    hits.sort((a, b) => b.weight - a.weight);
    return { level, score, hits, mentionsKorea, contacts: ct };
  }

  // ---- agency lookup ------------------------------------------------------------------------------
  const STOP = /\b(ooo|ооо|mchj|мчж|llc|xususiy|bandlik|agentligi|agentlik|частн\w*|агентств\w*|занятост\w*|кадров\w*)\b/gi;
  function normName(s) {
    return translit(normQuotes(String(s || "")).toLowerCase()).replace(/["«»“”]/g, " ").replace(STOP, " ").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function findAgency(query, AG) {
    const q = String(query || "").trim();
    if (!q) return [];
    const num = q.match(/^\D*0*(\d{1,5})\D*$/);
    const list = AG.agencies;
    if (num) return list.filter((a) => a.license === num[1]);
    const nq = normName(q);
    if (nq.length < 3) return [];
    const words = nq.split(" ").filter((w) => w.length >= 3);
    return list
      .map((a) => {
        const n = normName(a.name);
        const sc = n.includes(nq) ? 100 : words.filter((w) => n.includes(w)).length * 10;
        return { a, sc };
      })
      .filter((x) => x.sc >= (words.length > 1 ? 20 : 10))
      .sort((x, y) => y.sc - x.sc)
      .slice(0, 5)
      .map((x) => x.a);
  }

  const api = { check, findAgency, prepare, translit, normName, moneyMentions, contacts, normPhone };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Tekshir = api;
})(typeof window !== "undefined" ? window : globalThis);
