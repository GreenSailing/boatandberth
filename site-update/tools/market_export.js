// Market figures for the website, from the app's listing files (data/listings/*.js).
// Usage: node tools/market_export.js <listings dir: data/listings or collector/out> <out json>
// Rules: asking prices incl. VAT as the app shows them; a median needs 15 boats, a share or trend 30.
const vm = require("vm"), fs = require("fs"), path = require("path");
const dir = process.argv[2], out = process.argv[3];
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
ctx.BB = { builtIn: {} };
// either the app's listing files (data/listings/<cc>.js) or the collector's own output (collector/out/<cc>.json, fresher: every 6 hours)
for (const f of fs.readdirSync(dir)) {
  if (/^[a-z]{2}\.js$/.test(f)) vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx);
  else if (/^[a-z]{2}\.json$/.test(f)) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); if (j && j.list) ctx.BB.builtIn[j.region || f.slice(0, 2)] = j; }
}
const B = ctx.BB.builtIn, MIN = 15, MINP = 30;
const NAMES = { gr: "Greece", hr: "Croatia", tr: "Turkey", cy: "Cyprus", mt: "Malta", it: "Italy", es: "Spain", fr: "France" };
let all = [], made = "";
for (const r in B) { if (!NAMES[r]) continue; if (B[r].made > made) made = B[r].made; for (const b of B[r].list) all.push(Object.assign({}, b, { region: r })); }
const today = made.slice(0, 10);
const day = s => Date.parse(s + "T00:00:00Z") / 864e5, T = day(today);
// tracking of all countries began with the sweep of 12 Nov 2026; earlier first-seen dates are Greece only
const START = "2026-11-12", S = day(START);
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
// one VAT rule for site and app (v0.218g): "VAT not paid" or "not stated" -> add the standard rate of the country where
// the boat lies (as the app's js/score.js); Turkey (outside the EU): 20% when not paid, nothing when not stated.
const RATE = { gr: .24, hr: .25, it: .22, es: .21, fr: .20, mt: .18, cy: .19, tr: .20 }, UNKNOWN = { gr: .24, hr: .25, it: .22, es: .21, fr: .20, mt: .18, cy: .19, tr: 0 };
all.forEach(b => { if (b.eur) b.eurVat = Math.round(b.eur * (1 + (b.vat === "not_paid" ? (RATE[b.region] || 0) : b.vat === "paid" ? 0 : (UNKNOWN[b.region] || 0)))); });
all = all.filter(b => /^sail/.test(b.cat || "") && b.eurVat > 5000 && b.eurVat < 2e7);
all.forEach(b => {
  const fs_ = b.links.map(l => l.first).filter(Boolean).sort();
  b.first = fs_[0];
  // a boat leaves the market on the last day it was seen (the collector marks it gone only some passes later)
  b.seen = b.links.map(l => l.last).filter(Boolean).sort().pop();
  b.gone = b.status === "active" ? null : b.seen;
  // price path of the boat: the link with the longest history
  const h = b.links.map(l => l.hist || []).sort((a, c) => c.length - a.length)[0] || [];
  b.hist = h; b.p0 = h.length ? h[0][1] : null; b.p1 = h.length ? h[h.length - 1][1] : null;
  b.cut = b.p0 && b.p1 && b.p1 < b.p0 * 0.995 ? (b.p0 - b.p1) / b.p0 : 0;
  if (b.cut > 0.4) b.cut = 0;   // a fall of more than 40% is almost always a typing error in the advert
  b.cutDate = null;
  for (let i = 1; i < h.length; i++) if (h[i][1] < h[i - 1][1] * 0.995 && h[i][1] > h[i - 1][1] * 0.6) b.cutDate = h[i][0];
  b.multi = b.cat === "sail-multihull";
});
const stale = all.filter(b => b.status === "active" && day(b.seen) <= T - 14);   // marked active but not seen for two weeks (a site read only partly keeps boats active for a while): left out until seen again
const active = all.filter(b => b.status === "active" && day(b.seen) > T - 14);
const q = (arr, p) => { const a = arr.slice().sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return Math.round(a[lo] + (a[hi] - a[lo]) * (i - lo)); };
const r1000 = v => v == null ? null : Math.round(v / 1000) * 1000;
const stats = list => { const p = list.map(b => b.eurVat); return list.length >= MIN ? { n: list.length, median: r1000(q(p, .5)), p25: r1000(q(p, .25)), p75: r1000(q(p, .75)) } : { n: list.length, median: null }; };
const share = (list, f) => list.length >= MINP ? Math.round(1000 * list.filter(f).length / list.length) / 10 : null;
const recent = (d, n) => d && day(d) > T - n && day(d) >= S + 7;
const isNew = (b, n) => recent(b.first, n);
const cutIn = (b, n) => b.cutDate && day(b.cutDate) > T - n;
const avgCut = list => { const c = list.filter(b => b.cut > 0).map(b => b.cut); return c.length >= MINP ? Math.round(1000 * q(c.map(x => x * 1e4), .5) / 1e4) / 10 : null; };   // median cut
const BANDS = [[0, 30, "under 30 ft"], [30, 35.99, "30–35 ft"], [36, 40.99, "36–40 ft"], [41, 45.99, "41–45 ft"], [46, 50.99, "46–50 ft"], [51, 999, "51 ft and over"]];
const band = b => { if (!b.len || b.len < 15) return null; const x = BANDS.find(r => b.len >= r[0] && b.len <= r[1] + 0.001); return x ? x[2] : null; };
const decade = b => b.year ? (b.year < 1980 ? "before 1980" : (Math.floor(b.year / 10) * 10) + "s") : null;
const mono = active.filter(b => !b.multi), multi = active.filter(b => b.multi);
const removed = n => all.filter(b => b.status !== "active" && recent(b.gone, n));

const out_ = {
  made: new Date().toISOString(), dataDate: today, trackingSince: START,
  rules: { minMedian: MIN, minShare: MINP, prices: "asking prices incl. VAT: not paid or not stated -> standard rate of the country where the boat lies (Turkey: 20% if not paid, nothing if not stated), as the app; rounded to €1,000" },
  snapshot: {
    active: active.length, mono: mono.length, multi: multi.length,
    median: stats(active).median, medianMono: stats(mono).median, medianMulti: stats(multi).median,
    new7: active.filter(b => isNew(b, 7)).length + removed(7).filter(b => isNew(b, 7)).length,
    new30: active.filter(b => isNew(b, 30)).length + removed(30).filter(b => isNew(b, 30)).length,
    removed7: removed(7).length, removed30: removed(30).length,
    cutShare30: share(active, b => cutIn(b, 30)), cutBoats30: active.filter(b => cutIn(b, 30)).length,
    avgCut: avgCut(active.filter(b => cutIn(b, 30))),
    vatPaid: share(active, b => b.vat === "paid"), vatNotPaid: share(active, b => b.vat === "not_paid")
  },
  countries: Object.keys(NAMES).map(c => {
    const L = active.filter(b => b.region === c), M = L.filter(b => !b.multi), C = L.filter(b => b.multi);
    return { code: c, name: NAMES[c], n: L.length, all: stats(L), mono: stats(M), multi: stats(C),
      new30: L.filter(b => isNew(b, 30)).length, removed30: removed(30).filter(b => b.region === c).length,
      cutShare30: share(L, b => cutIn(b, 30)), medianYear: L.length >= MIN ? q(L.filter(b => b.year).map(b => b.year), .5) : null };
  }).sort((a, b) => b.n - a.n),
  lengths: BANDS.map(r => r[2]).map(nm => {
    const L = mono.filter(b => band(b) === nm);
    const row = { band: nm, all: stats(L), byCountry: {} };
    for (const c in NAMES) { const s = stats(L.filter(b => b.region === c)); if (s.median) row.byCountry[c] = s; }
    return row;
  }),
  decades: ["before 1980", "1980s", "1990s", "2000s", "2010s", "2020s"].map(d => ({ decade: d, mono: stats(mono.filter(b => decade(b) === d)), multi: stats(multi.filter(b => decade(b) === d)) })),
  weeks: [], models: []
};
// weekly series rebuilt from first-seen, gone and price-history dates
for (let w = S + 7; w <= T; w += 7) {
  const at = all.filter(b => b.first && day(b.first) <= w && (!b.gone || day(b.gone) > w) && day(b.seen) > Math.min(w, T) - 14);   // boats missing for over two weeks no longer count
  const price = b => { let p = null; for (const [d, v] of b.hist) if (day(d) <= w) p = v; return p ? p * (b.eurVat / (b.p1 || b.eurVat)) : null; };
  const pm = at.filter(b => !b.multi).map(price).filter(Boolean);
  out_.weeks.push({ week: iso(w), active: at.length, medianMono: r1000(q(pm, .5)),
    new: all.filter(b => b.first && day(b.first) > w - 7 && day(b.first) <= w).length,
    removed: all.filter(b => b.gone && day(b.gone) > w - 7 && day(b.gone) <= w).length,
    cuts: all.filter(b => b.hist.some((h, i) => i && h[1] < b.hist[i - 1][1] * 0.995 && h[1] > b.hist[i - 1][1] * 0.6 && day(h[0]) > w - 7 && day(h[0]) <= w)).length,
    provisional: w > T - 14 });   // departures of the last two weeks are still being counted
}
// models with enough boats
const groups = {};
active.forEach(b => { if (b.mk && b.make && b.model) (groups[b.mk] = groups[b.mk] || []).push(b); });
const cap = s => s.replace(/\b([a-z])/g, m => m.toUpperCase());
for (const mk in groups) {
  const L = groups[mk]; if (L.length < MIN) continue;
  const cnt = {}; L.forEach(b => { const k = (b.make + " " + b.model).replace(/\s+/g, " ").trim(); cnt[k] = (cnt[k] || 0) + 1; });
  const f = L[0], name = Object.entries(cnt).sort((a, c) => c[1] - a[1])[0][0];
  const yrs = L.map(b => b.year).filter(Boolean);
  // build-year groups of roughly equal size, each with at least MIN boats (up to 4 groups)
  const dated = L.filter(b => b.year).sort((a, c) => a.year - c.year), k = Math.min(4, Math.floor(dated.length / MIN));
  const parts = [];
  for (let g = 0, i = 0; g < k && i < dated.length; g++) {
    let j = g === k - 1 ? dated.length : Math.round(dated.length * (g + 1) / k);
    while (j < dated.length && dated[j].year === dated[j - 1].year) j++;   // keep one build year in one group
    parts.push(dated.slice(i, j)); i = j;
  }
  for (let g = parts.length - 1; g > 0; g--) if (parts[g].length < MIN) { parts[g - 1] = parts[g - 1].concat(parts[g]); parts.splice(g, 1); }
  const byYear = parts.filter(p => p.length >= MIN).map(p => ({ years: p[0].year === p[p.length - 1].year ? String(p[0].year) : p[0].year + "–" + p[p.length - 1].year, ...stats(p) }));
  const ctry = {}; L.forEach(b => ctry[b.region] = (ctry[b.region] || 0) + 1);
  const gone = all.filter(b => b.mk === mk && b.status !== "active" && b.gone && day(b.gone) >= S);
  out_.models.push({ slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), mk, make: f.make, model: f.model, name,
    multi: L.filter(b => b.multi).length > L.length / 2, n: L.length, ...stats(L), yearFrom: Math.min(...yrs), yearTo: Math.max(...yrs),
    len: q(L.map(b => b.len).filter(Boolean), .5), byYear, countries: Object.entries(ctry).sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ code: c, name: NAMES[c], n })),
    cutShare: share(L, b => b.cut > 0), removedSinceStart: gone.length, vatPaid: share(L, b => b.vat === "paid") });
}
out_.models.sort((a, b) => b.n - a.n);

// ---------- extra figures for charts (v0.218b) ----------
{
  const LOG = [0, 25e3, 50e3, 75e3, 100e3, 150e3, 200e3, 300e3, 400e3, 600e3, 1e6, 2e6, 1e9];
  const hist = (list, edges) => edges.slice(0, -1).map((lo, i) => ({ lo, hi: edges[i + 1], n: list.filter(b => b.eurVat >= lo && b.eurVat < edges[i + 1]).length }));
  out_.priceHist = { mono: hist(mono, LOG), multi: hist(multi, LOG) };
  // price per foot by country (monohulls 30-50 ft, so sizes are comparable)
  const pf = b => b.eurVat / b.len;
  out_.perFoot = Object.keys(NAMES).map(c => { const L = mono.filter(b => b.region === c && b.len >= 30 && b.len <= 50); return { code: c, name: NAMES[c], n: L.length, median: L.length >= MIN ? Math.round(q(L.map(pf), .5) / 10) * 10 : null }; }).filter(r => r.median).sort((a, b) => a.median - b.median);
  // length curve: median and middle half per 2-ft step, monohulls 24-60 ft
  out_.lengthCurve = [];
  for (let f = 24; f < 60; f += 2) { const L = mono.filter(b => b.len >= f && b.len < f + 2); if (L.length >= MIN) out_.lengthCurve.push({ ft: f + 1, ...stats(L) }); }
  // age curve: median by build year, monohulls, 1975 on
  out_.ageCurve = [];
  for (let y = 1975; y <= +today.slice(0, 4); y++) { const L = mono.filter(b => b.year === y); if (L.length >= MIN) out_.ageCurve.push({ year: y, ...stats(L) }); }
  // builders
  const mk = {}; active.forEach(b => { if (!b.make) return; const k = b.make.replace(/\s+(yachts?|boats?|chantiers?|cantiere)$/i, "").trim(); (mk[k] = mk[k] || []).push(b); });
  out_.builders = Object.entries(mk).map(([k, L]) => ({ name: k, n: L.length, median: stats(L).median, multi: L.filter(b => b.multi).length > L.length / 2 })).sort((a, b) => b.n - a.n).slice(0, 12);
  // hull mix and VAT by country
  out_.mix = Object.keys(NAMES).map(c => { const L = active.filter(b => b.region === c); return { code: c, name: NAMES[c], n: L.length, multi: L.filter(b => b.multi).length, vatPaid: L.filter(b => b.vat === "paid").length, vatNot: L.filter(b => b.vat === "not_paid").length }; }).filter(r => r.n >= MINP).sort((a, b) => b.n - a.n);
  // size of price cuts (boats that cut in the last 30 days)
  const cutsNow = active.filter(b => cutIn(b, 30) && b.cut > 0).map(b => b.cut * 100);
  const CE = [0, 2.5, 5, 7.5, 10, 15, 20, 30, 41];
  out_.cutHist = cutsNow.length >= MINP ? CE.slice(0, -1).map((lo, i) => ({ lo, hi: CE[i + 1], n: cutsNow.filter(x => x >= lo && x < CE[i + 1]).length })) : [];

  // per country: most-listed models and decades (v0.218c)
  out_.countryMore = {};
  for (const c of Object.keys(NAMES)) {
    const L = active.filter(b => b.region === c); if (L.length < MINP) continue;
    const g = {}; L.forEach(b => { if (b.mk && b.make && b.model) (g[b.mk] = g[b.mk] || []).push(b); });
    const models = Object.entries(g).filter(([k, v]) => v.length >= 5).map(([k, v]) => { const m = out_.models.find(x => x.mk === k); const cnt = {}; v.forEach(b => { const n = (b.make + " " + b.model).replace(/\s+/g, " ").trim(); cnt[n] = (cnt[n] || 0) + 1; });
      return { name: m ? m.name : Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], slug: m ? m.slug : null, n: v.length, median: stats(v).median }; }).sort((a, b) => b.n - a.n).slice(0, 12);
    const M_ = L.filter(b => !b.multi);
    out_.countryMore[c] = { models, decades: ["before 1980", "1980s", "1990s", "2000s", "2010s", "2020s"].map(d => ({ decade: d, ...stats(M_.filter(b => decade(b) === d)) })),
      hist: hist(M_, LOG), builders: (() => { const k = {}; L.forEach(b => { if (b.make) k[b.make] = (k[b.make] || 0) + 1; }); return Object.entries(k).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, n })); })() };
  }
  // per model: price histogram in steps that suit the model
  out_.models.forEach(m => {
    const L = active.filter(b => b.mk === m.mk), mx = q(L.map(b => b.eurVat), .95), st = [10e3, 20e3, 25e3, 50e3, 100e3, 200e3].find(x => mx / x <= 14) || 250e3;
    const lo0 = Math.floor(q(L.map(b => b.eurVat), .05) / st) * st, edges = []; for (let v = lo0; v <= mx + st; v += st) edges.push(v);
    const last = edges.length - 2; m.hist = edges.slice(0, -1).map((lo, i) => ({ lo, hi: edges[i + 1], n: L.filter(b => (i === 0 || b.eurVat >= lo) && (i === last || b.eurVat < edges[i + 1])).length }));   // tails folded into the end bins
    m.perFoot = m.len ? Math.round(m.median / m.len / 10) * 10 : null;
  });
}

fs.writeFileSync(out, JSON.stringify(out_, null, 1));
console.log("boats", active.length, "not seen for two weeks (left out)", stale.length, "models", out_.models.length, "weeks", out_.weeks.length, "data", today);
