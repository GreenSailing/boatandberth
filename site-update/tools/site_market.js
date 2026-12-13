// Makes the website's market pages from site/market.json (made by tools/market_export.js):
//   market/ (Market Index), market/methodology.html, market/press.html, market/pulse/ (weekly), models/ (model pages).
// English only for now. Charts are drawn here as inline SVG, so the pages need no scripts and search engines read the figures.
// Run: node tools/site_market.js <site dir> [<app data dir>]
const fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = process.argv[2] || path.join(__dirname, "..", "site");
const APPDATA = process.argv[3] || path.join(__dirname, "..", "data");
const M = JSON.parse(fs.readFileSync(path.join(SITE, "market.json"), "utf8"));
const BASE = "https://boatandberth.com/";
const PLAY = "https://play.google.com/store/apps/details?id=com.boatandberth.app&referrer=utm_source%3Dwebsite%26utm_medium%3Dmarket";
const APPLE = "https://apps.apple.com/app/apple-store/id6839174787?pt=129870544&ct=website-market&mt=8";
const MODELS_ON_SITE = 25;

// model profiles from the app (ratings and generations), for the model pages
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["models.js", "models-multi.js"]) { const p = path.join(APPDATA, f); if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), ctx); }
const PROFILES = (ctx.BB && ctx.BB.models && ctx.BB.models.profiles) || [];
// optional hand-written notes per model (checked by Christos): site/data/model-notes.json {slug: {points:[...], checks:[...]}}
const NOTES = (() => { const p = path.join(SITE, "data", "model-notes.json"); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {}; })();

const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const eur = v => v == null ? "–" : "€" + Math.round(v).toLocaleString("en-GB");
const keur = v => v == null ? "–" : (v >= 1e6 ? "€" + (v / 1e6).toFixed(v >= 1e7 ? 0 : 2).replace(/\.?0+$/, "") + "m" : "€" + Math.round(v / 1000) + "k");
const num = v => v == null ? "–" : Math.round(v).toLocaleString("en-GB");
const pct = v => v == null ? "–" : v.toFixed(1).replace(/\.0$/, "") + "%";
const longDate = s => new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const monthYear = s => new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const DATA = longDate(M.dataDate), SINCE = longDate(M.trackingSince);
const S = M.snapshot;
const write = (rel, html) => { const p = path.join(SITE, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); written.push(rel); };
const written = [];

const { page, footer, stores, cta, news, modesBox, ORG } = require("./site_frame.js");
const kEur = v => v == null ? "" : v >= 1e6 ? "€" + (v / 1e6).toFixed(1).replace(/\.0$/, "") + "m" : "€" + Math.round(v / 1000) + "k";
const START = "2026-11-12";
const dataset = (name, description, url, extra) => Object.assign({ "@type": "Dataset", name, description, url: "https://boatandberth.com/" + url, creator: ORG, publisher: ORG, isAccessibleForFree: true, license: "https://boatandberth.com/market/press.html",
  temporalCoverage: START + "/" + M.dataDate, dateModified: M.dataDate, measurementTechnique: "Asking prices from public broker and private listings, de-duplicated; VAT added where not paid. See https://boatandberth.com/market/methodology.html",
  variableMeasured: ["Median asking price (EUR, VAT included)", "Number of sailboats for sale", "New listings per week", "Price cuts per week"] }, extra || {});
const method = extra => `<div class="method"><b>About these figures.</b> Asking prices of ${num(S.active)} sailboats for sale in eight Mediterranean countries on ${DATA}, gathered from public broker and private listings and grouped so each boat counts once. Prices include VAT; where VAT is not paid or not stated, the country's rate is added, as in the app. Asking prices are not sale prices. A median is shown only when at least ${M.rules.minMedian} boats stand behind it. ${extra || ""}<a href="/market/methodology.html">How we measure</a>.</div>`;

// ---------- charts (inline SVG) ----------
function hbars(rows, { fmt = keur, max, iqr = false, w = 680, label = 150, unit } = {}) {
  const rh = 34, h = rows.length * rh + 26, x0 = label, x1 = w - 70;
  const mx = max || Math.max(...rows.map(r => (iqr && r.hi) || r.value || 0)) * 1.05;
  const X = v => x0 + (x1 - x0) * v / mx;
  const ticks = niceTicks(mx, 4);
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(unit || "chart")}">`;
  ticks.forEach(t => { s += `<line class="ch-grid" x1="${X(t)}" x2="${X(t)}" y1="0" y2="${h - 22}"/><text class="ch-ax" x="${X(t)}" y="${h - 6}" text-anchor="middle">${fmt(t)}</text>`; });
  rows.forEach((r, i) => {
    const y = i * rh + 8;
    s += `<text class="ch-lab" x="${x0 - 10}" y="${y + 15}" text-anchor="end">${esc(r.label)}</text>`;
    if (r.value == null) { s += `<text class="ch-ax" x="${x0 + 4}" y="${y + 15}">too few boats</text>`; return; }
    if (iqr && r.lo != null) s += `<line class="ch-iqr" x1="${X(r.lo)}" x2="${X(r.hi)}" y1="${y + 10}" y2="${y + 10}"/><line class="ch-iqr" x1="${X(r.lo)}" x2="${X(r.lo)}" y1="${y + 5}" y2="${y + 15}"/><line class="ch-iqr" x1="${X(r.hi)}" x2="${X(r.hi)}" y1="${y + 5}" y2="${y + 15}"/>`;
    s += `<rect class="${r.alt ? "ch-bar2" : "ch-bar"}" x="${x0}" y="${y + (iqr ? 6 : 2)}" width="${Math.max(2, X(r.value) - x0)}" height="${iqr ? 8 : 16}" rx="3"/>`;
    s += `<text class="ch-val" x="${Math.min(X(iqr && r.hi ? r.hi : r.value), x1) + 8}" y="${y + 15}">${fmt(r.value)}</text>`;
  });
  return s + "</svg>";
}
function cols(rows, { fmt = keur, w = 680, h = 260 } = {}) {
  const n = rows.length, pad = 40, bw = (w - pad) / n, mx = Math.max(...rows.map(r => r.value || 0)) * 1.12, ch = h - 50;
  const Y = v => 10 + ch - ch * v / mx;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img">`;
  niceTicks(mx, 4).forEach(t => { s += `<line class="ch-grid" x1="${pad}" x2="${w}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ch-ax" x="${pad - 6}" y="${Y(t) + 4}" text-anchor="end">${fmt(t)}</text>`; });
  rows.forEach((r, i) => {
    const x = pad + i * bw + bw * .18, bwi = bw * .64;
    if (r.value != null) s += `<rect class="${r.alt ? "ch-bar2" : "ch-bar"}" x="${x}" y="${Y(r.value)}" width="${bwi}" height="${10 + ch - Y(r.value)}" rx="3"/><text class="ch-val" x="${x + bwi / 2}" y="${Y(r.value) - 6}" text-anchor="middle">${fmt(r.value)}</text>`;
    if (!(w < 500 && n > 7 && i % 2 && rows.some(q => String(q.label).length > 5))) s += `<text class="ch-ax" x="${x + bwi / 2}" y="${h - 22}" text-anchor="middle">${esc(r.label)}</text>${r.sub && w > 500 ? `<text class="ch-ax" x="${x + bwi / 2}" y="${h - 6}" text-anchor="middle">${esc(r.sub)}</text>` : ""}`;
  });
  return s + "</svg>";
}
function line(pts, { fmt = num, w = 680, h = 220, min0 = true } = {}) {
  const pad = 52, vals = pts.map(p => p.value), mx = Math.max(...vals) * 1.08, mn = min0 ? 0 : Math.min(...vals) * .92, ch = h - 44;
  const X = i => pad + (w - pad - 20) * (pts.length === 1 ? .5 : i / (pts.length - 1)), Y = v => 10 + ch - ch * (v - mn) / (mx - mn);
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img">`;
  niceTicks(mx, 4).filter(t => t >= mn).forEach(t => { s += `<line class="ch-grid" x1="${pad}" x2="${w - 10}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ch-ax" x="${pad - 6}" y="${Y(t) + 4}" text-anchor="end">${fmt(t)}</text>`; });
  s += `<polyline class="ch-line" points="${pts.map((p, i) => X(i) + "," + Y(p.value)).join(" ")}"/>`;
  pts.forEach((p, i) => { s += `<circle class="ch-dot" cx="${X(i)}" cy="${Y(p.value)}" r="4"/><text class="ch-ax" x="${X(i)}" y="${h - 8}" text-anchor="middle">${esc(p.label)}</text><text class="ch-val" x="${X(i)}" y="${Y(p.value) - 9}" text-anchor="middle">${fmt(p.value)}</text>`; });
  return s + "</svg>";
}
// two drawings of each chart: wide for desktop, narrow (larger text relative to width) for phones
function dual(fn, rows, o = {}) { return `<div class="cw">${fn(rows, Object.assign({}, o, { w: 680 }))}</div><div class="cn">${fn(rows, Object.assign({}, o, { w: 380, label: Math.min(o.label || 150, o.nlabel || 112) }))}</div>`; }
function niceTicks(mx, n) { const raw = mx / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw); const t = []; for (let v = 0; v <= mx; v += st) t.push(v); return t; }

// ---------- more charts (v0.218b): map, curves with a band, stacked bars ----------
// faint coastline: Natural Earth 1:50m land (public domain), via world-atlas; made by a one-off script into tools/med-land.json
const LAND = JSON.parse(fs.readFileSync(path.join(__dirname, "med-land.json"), "utf8"));
const GEO = { es: [-1.5, 39.6], fr: [5.6, 43.4], it: [12.2, 41.2], mt: [14.4, 35.9], hr: [16.6, 44.4], gr: [23.0, 38.6], tr: [29.4, 37.0], cy: [33.2, 35.1] };
const shade = t => { const a = [0xCF, 0xE1, 0xEF], b = [0x13, 0x29, 0x3D], c = a.map((x, i) => Math.round(x + (b[i] - x) * t)); return "#" + c.map(x => x.toString(16).padStart(2, "0")).join(""); };
function medMap(rows, { w = 680 } = {}) {
  const narrow = w < 500, kx = (w - 32) / 41, h = Math.round(kx * 12.5 * 1.27) + (narrow ? 86 : 96), X = lon => 16 + kx * (lon + 4), Y = lat => (narrow ? 44 : 50) + kx * 1.27 * (46 - lat);   // equirectangular, y stretched by 1/cos(38°)
  const vals = rows.filter(r => r.mono.median).map(r => r.mono.median), lo = Math.min(...vals), hi = Math.max(...vals), mxN = Math.max(...rows.map(r => r.n));
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Map of boats for sale and median asking price by country"><defs><linearGradient id="sea${w}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF2F7"/><stop offset="1" stop-color="#D6E6F1"/></linearGradient></defs><rect width="${w}" height="${h}" rx="12" fill="url(#sea${w})"/><clipPath id="mc${w}"><rect width="${w}" height="${h}" rx="12"/></clipPath><path clip-path="url(#mc${w})" d="${LAND.map(r => "M" + r.map(([lo, la]) => Math.round(X(lo)) + " " + Math.round(Y(la))).join("L") + "Z").join("")}" fill="#2A5C8A" fill-opacity=".09" stroke="#2A5C8A" stroke-opacity=".22" stroke-width=".8" stroke-linejoin="round"/>`;
  for (let lon = 0; lon <= 35; lon += 5) s += `<line x1="${X(lon)}" x2="${X(lon)}" y1="0" y2="${h}" stroke="#2A5C8A" stroke-opacity=".08"/>`;
  for (let lat = 34; lat <= 46; lat += 2) s += `<line x1="0" x2="${w}" y1="${Y(lat)}" y2="${Y(lat)}" stroke="#2A5C8A" stroke-opacity=".08"/>`;
  const placed = rows.filter(r => GEO[r.code]).map(r => { const g = GEO[r.code]; return { r, x: X(g[0]), y: Y(g[1]), rad: Math.max(5, (narrow ? 28 : 44) * Math.sqrt(r.n / mxN)) }; });
  placed.slice().sort((a, b) => b.r.n - a.r.n).forEach(({ r, x, y, rad }) => {
    const t = r.mono.median ? (r.mono.median - lo) / Math.max(1, hi - lo) : 0, fill = r.mono.median ? shade(.25 + .75 * t) : "#B5C4D1";
    const c = `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" fill-opacity=".92" stroke="#fff" stroke-width="2"/>`, L = mapLink(r);
    s += L ? `<a href="${L}" class="mlink" aria-label="${esc(r.name)}: sailboat prices"><title>${esc(r.name)}: see the country page</title>${c}</a>` : c;
  });
  const ABOVE = { hr: 1, fr: 1 }, RIGHT = narrow ? { tr: 1 } : {};
  placed.forEach(({ r, x, y, rad }) => {
    const up = ABOVE[r.code] || y + rad + 30 > h, ty = RIGHT[r.code] ? y - 2 : up ? y - rad - 22 : y + rad + 15, lx = RIGHT[r.code] ? x + rad + 5 : x, an = RIGHT[r.code] ? "start" : "middle";
    const lab = `<text class="ch-lab" x="${lx}" y="${ty}" text-anchor="${an}" style="font-weight:600;paint-order:stroke;stroke:#EAF2F7;stroke-width:4px">${esc(r.name)}</text><text class="ch-ax" x="${lx}" y="${ty + 14}" text-anchor="${an}" style="paint-order:stroke;stroke:#EAF2F7;stroke-width:4px">${num(r.n)} · ${r.mono.median ? keur(r.mono.median) : "few boats"}</text>`, L2 = mapLink(r);
    s += L2 ? `<a href="${L2}" class="mlink" tabindex="-1">${lab}</a>` : lab;
  });
  const cw = narrow ? 22 : 30;
  s += `<g transform="translate(16,${h - 34})"><text class="ch-ax" x="0" y="-6">Median monohull</text>${[0, .25, .5, .75, 1].map((t, i) => `<rect x="${i * cw}" y="0" width="${cw}" height="8" fill="${shade(.25 + .75 * t)}"/>`).join("")}<text class="ch-ax" x="0" y="22">${keur(lo)}</text><text class="ch-ax" x="${5 * cw}" y="22" text-anchor="end">${keur(hi)}</text></g>`;
  return s + "</svg>";
}
function mapLink(r) { return !SLUG[r.code] ? null : M.countryMore[r.code] ? `/market/${SLUG[r.code]}.html` : `/guides/${SLUG[r.code]}.html`; }   // Malta, Cyprus: too few boats for a market page, so their guide
function band(pts, { w = 680, h = 250, xfmt = v => v, every = 1 } = {}) {
  const pad = 52, mx = Math.max(...pts.map(p => p.p75 || p.median)) * 1.05, ch = h - 44;
  const X = i => pad + (w - pad - 16) * i / (pts.length - 1), Y = v => 10 + ch - ch * v / mx;
  const step = Math.max(every, Math.ceil(pts.length / (w < 500 ? 6 : 12)));
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img">`;
  niceTicks(mx, 4).forEach(t => { s += `<line class="ch-grid" x1="${pad}" x2="${w - 10}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ch-ax" x="${pad - 6}" y="${Y(t) + 4}" text-anchor="end">${keur(t)}</text>`; });
  s += `<path d="M${pts.map((p, i) => X(i) + "," + Y(p.p75)).join("L")}L${pts.map((p, i) => X(i) + "," + Y(p.p25)).reverse().join("L")}Z" fill="var(--blue)" fill-opacity=".14"/>`;
  s += `<polyline class="ch-line" points="${pts.map((p, i) => X(i) + "," + Y(p.median)).join(" ")}"/>`;
  pts.forEach((p, i) => { if ((i % step === 0 && pts.length - 1 - i >= step / 2) || i === pts.length - 1) s += `<text class="ch-ax" x="${X(i)}" y="${h - 8}" text-anchor="middle">${esc(xfmt(p.x))}</text>`; });
  const L = pts[pts.length - 1]; s += `<circle class="ch-dot" cx="${X(pts.length - 1)}" cy="${Y(L.median)}" r="4"/><text class="ch-val" x="${X(pts.length - 1) - 8}" y="${Y(L.median) - 10}" text-anchor="end">${keur(L.median)}</text>`;
  const F = pts[0]; s += `<circle class="ch-dot" cx="${X(0)}" cy="${Y(F.median)}" r="4"/><text class="ch-val" x="${X(0) + 8}" y="${Y(F.median) - 10}">${keur(F.median)}</text>`;
  return s + "</svg>";
}
function stack(rows, { segs, w = 680, label = 110 } = {}) {
  const rh = 30, h = rows.length * rh + 8, x0 = label, x1 = w - 8;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img">`;
  rows.forEach((r, i) => { const y = i * rh + 4; let x = x0; s += `<text class="ch-lab" x="${x0 - 10}" y="${y + 15}" text-anchor="end">${esc(r.label)}</text>`;
    segs.forEach((g, j) => { const v = r.vals[j] / r.total, ww = (x1 - x0) * v; if (ww > 0) s += `<rect x="${x}" y="${y + 3}" width="${ww}" height="16" fill="${g.color}"/>${ww > 34 ? `<text x="${x + ww / 2}" y="${y + 15}" text-anchor="middle" style="font:600 11px Inter,sans-serif;fill:${g.ink || "#fff"}">${Math.round(v * 100)}%</text>` : ""}`; x += ww; }); });
  return s + "</svg>";
}
const legend = items => `<span class="legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("")}</span>`;
const fig = (title, sub, svg, cap) => (svg = svg.replace(/aria-label="chart"/g, `aria-label="${esc(title + (sub ? ": " + String(sub).replace(/<[^>]+>/g, "") : "") + ". " + (cap || "Asking prices incl. VAT, data of " + DATA)).replace(/"/g, "").replace(/\.\./g, ".")}"`), `<figure class="chart"><h3>${esc(title)}</h3>${sub ? `<p class="sub">${sub}</p>` : ""}${svg}<figcaption><span>${cap || "Asking prices incl. VAT, data of " + DATA + "."}</span><span>Source: Boat &amp; Berth Med Market Index (boatandberth.com)</span></figcaption></figure>`);
const table = (head, rows) => `<div class="tw"><table class="t"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => c == null || c === "–" ? '<td class="na">–</td>' : `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

// ---------- data helpers ----------
const C8 = M.countries.filter(c => c.n >= M.rules.minMedian);
const wk = M.weeks, last = wk[wk.length - 1], prev = wk[wk.length - 2];
const cheapest = C8.filter(c => c.mono.median).sort((a, b) => a.mono.median - b.mono.median);
const L = Object.fromEntries(M.lengths.map(l => [l.band, l]));
const b40 = L["36–40 ft"], b40c = Object.entries(b40.byCountry).map(([c, s]) => ({ c, name: M.countries.find(x => x.code === c).name, ...s })).sort((a, b) => a.median - b.median);
const topModels = M.models.slice(0, MODELS_ON_SITE);

// ---------- Market Index ----------
function marketIndex() {
  const body = `
<div class="tiles">
<div class="tile"><small>Sailboats for sale</small><b>${num(S.active)}</b><span>${num(S.mono)} monohulls · ${num(S.multi)} catamarans</span></div>
<div class="tile"><small>Median asking price, monohull</small><b>${eur(S.medianMono)}</b><span>catamarans ${eur(S.medianMulti)}</span></div>
<div class="tile"><small>New listings, last 30 days</small><b>${num(S.new30)}</b><span>${num(S.removed30)} left the market</span></div>
<div class="tile"><small>Price cut in the last 30 days</small><b>${pct(S.cutShare30)}</b><span>typical cut ${pct(S.avgCut)}</span></div>
</div>

<h2>By country</h2>
<p>${cheapest.length ? `${esc(cheapest[0].name)} has the lowest median asking price for a monohull (${eur(cheapest[0].mono.median)}), ${esc(cheapest[cheapest.length - 1].name)} the highest (${eur(cheapest[cheapest.length - 1].mono.median)}). Medians also reflect each market's mix of sizes and ages. <a href="/market/countries.html">Compare countries in detail ›</a>` : ""}</p>
${fig("Median asking price of a monohull, by country", "Bar: median. Thin line: where the middle half of boats sit (25th to 75th percentile).", dual(hbars, C8.map(c => ({ label: c.name, value: c.mono.median, lo: c.mono.p25, hi: c.mono.p75 })), { iqr: true }))}

<h2>By size and age</h2>
<div class="grid2">
${fig("By length", "Median monohull asking price.", dual(cols, M.lengths.map(l => ({ label: l.band.replace(" and over", "+").replace("under ", "<").replace(" ft", ""), value: l.all.median }))), "Feet. " + DATA + ".")}
${fig("By build year", "Monohulls. Line: median; shaded: the middle half.", dual(band, M.ageCurve.map(p => ({ ...p, x: p.year })), {}), DATA + ".")}
</div>
<p>A 36–40 ft monohull, the most common size, asks a median of ${eur(b40.all.median)}. A boat from the 2010s asks about ${M.decades[4].mono.median && M.decades[3].mono.median ? (M.decades[4].mono.median / M.decades[3].mono.median).toFixed(1).replace(".0", "") + " times" : "more than"} one from the 2000s.</p>

<h2>How the market is moving</h2>
<div class="grid2">
${fig("Each week", "Blue: new listings · orange: left the market.", dual(cols, wk.flatMap(w => [{ label: shortDay(w.week), value: w.new }, { label: "", value: w.removed, alt: true }]), { fmt: num }), "Weeks end on the date shown.")}
${M.cutHist.length ? fig("How deep the price cuts go", "Boats that cut their price in the last 30 days, by the size of the cut.", dual(cols, M.cutHist.map(b => ({ label: "≤" + (b.hi > 40 ? 40 : b.hi) + "%", value: b.n })), { fmt: num }), "Bars: number of boats. Below: size of the cut, e.g. ≤5% = 2.5 to 5%.") : ""}
</div>
<p>Since ${SINCE}, ${num(wk.reduce((a, w) => a + w.new, 0))} new listings have appeared and ${num(wk.reduce((a, w) => a + w.removed, 0))} boats have left the market. Every week in the <a href="/market/pulse/">Weekly Pulse</a>.</p>

<div class="grid3" style="margin-top:30px">
<a class="linkcard" href="/market/inventory.html"><h3>What is on the market</h3><p>Price bands, builders, catamarans and VAT, country by country.</p></a>
<a class="linkcard" href="/market/countries.html"><h3>Countries</h3><p>Price per foot, sizes and the boats on each market.</p></a>
<a class="linkcard" href="/models/"><h3>Model pages</h3><p>The ${MODELS_ON_SITE} most-listed models, by build year.</p></a>
</div>
${method()}
${cta(`Which of the ${num(S.active)} boats are fairly priced?`, `The free Boat &amp; Berth app gives every boat for sale a fair-price estimate from similar boats, and shows which ${num(last.cuts)} cut their price this week.`)}
${news()}`;
  write("market/index.html", page({ rel: "market/", current: "/market/", title: `Mediterranean sailboat prices and market trends: ${num(S.active)} boats, weekly | Boat & Berth`, ld: [dataset("Mediterranean Sailboat Market Index", `Weekly asking prices of ${num(S.active)} sailboats for sale in Greece, Croatia, Turkey, Italy, Spain, France, Malta and Cyprus: medians by country, length and age, new listings and price cuts.`, "market/", { spatialCoverage: { "@type": "Place", name: "Mediterranean Sea" } })],
    desc: `Asking prices of ${num(S.active)} sailboats for sale in Greece, Croatia, Turkey, Italy, Spain, France, Malta and Cyprus: medians by country, length and age, new listings and price cuts, updated weekly.`,
    h1: "Mediterranean Sailboat Market Index", lead: "What sailboats for sale across the Med are asking, and how the market is moving. Updated every week from public listings.", crumbs: [["/", "Home"], [null, "Market"]], body }));
  inventory();
}
function inventory() {
  const body = `<div class="sec">
<p class="lead2">Most boats for sale ask between €50,000 and €200,000. Five builders, ${M.builders.slice(0, 5).map(b => esc(b.name)).join(", ")}, account for ${pct(100 * M.builders.slice(0, 5).reduce((a, b) => a + b.n, 0) / S.active)} of everything listed.</p>
<div class="grid2">
${fig("How many boats ask what", "Monohulls, by asking price.", dual(cols, M.priceHist.mono.map(b => ({ label: b.hi > 1e8 ? keur(b.lo) + "+" : keur(b.hi).replace("€", "<€"), value: b.n })), { fmt: num }), "Number of monohulls in each price band.")}
${fig("The builders on the market", "Boats for sale by builder.", dual(hbars, M.builders.map(b => ({ label: b.name, value: b.n, alt: b.multi })), { fmt: num, label: 130 }), "Orange: catamaran builders.")}
</div>
${fig("Catamarans, country by country", legend([["#2A5C8A", "Monohull"], ["#E8793A", "Catamaran"]]), dual(stack, M.mix.map(r => ({ label: r.name, total: r.n, vals: [r.n - r.multi, r.multi] })), { segs: [{ color: "#2A5C8A" }, { color: "#E8793A", ink: "#13293D" }] }), "Share of boats for sale.")}
${fig("VAT status in the adverts", legend([["#2E7D5B", "VAT paid"], ["#E8793A", "VAT not paid"], ["#B5C4D1", "Not stated"]]), dual(stack, M.mix.map(r => ({ label: r.name, total: r.n, vals: [r.vatPaid, r.vatNot, r.n - r.vatPaid - r.vatNot] })), { segs: [{ color: "#2E7D5B" }, { color: "#E8793A", ink: "#13293D" }, { color: "#B5C4D1", ink: "#13293D" }] }), "Share of boats for sale, as the adverts state it.")}
<p>A boat without VAT paid can cost an EU buyer the local rate on top, which is why our prices add it, at the rate of the country where she lies, before comparing. The <a href="/guides/">country guides</a> explain the rules.</p>
${fig("Median asking price by decade built", legend([["var(--blue)", "Monohulls"], ["var(--orange)", "Catamarans"]]), dual(hbars, M.decades.flatMap(d => [{ label: d.decade + " · mono", value: d.mono.median }].concat(d.multi.median ? [{ label: d.decade + " · cat", value: d.multi.median, alt: true }] : [])), { label: 170, nlabel: 120 }))}
${method()}
${news()}</div>`;
  write("market/inventory.html", page({ rel: "market/inventory.html", current: "/market/", title: "What is on the Mediterranean sailboat market: price bands, builders, catamarans, VAT | Boat & Berth",
    desc: "The sailboats for sale across the Med: how many ask what, which builders, the share of catamarans and VAT status by country.", h1: "What is on the market", lead: "The boats for sale across the Med: price bands, builders, catamarans and VAT.", crumbs: [["/", "Home"], ["/market/", "Market"], [null, "What is on the market"]], body }));
}
function shortDay(s) { return new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }); }

// ---------- Methodology ----------
function methodology() {
  const body = `<div class="prose sec">
<h2>What we count</h2>
<p>The Boat &amp; Berth app gathers sailboats for sale (monohulls and catamarans) in Greece, Croatia, Turkey, Cyprus, Malta, Italy, Spain and France from public broker and private listing sites, several times a day. The same boat is often advertised on several sites and by several brokers; we group those adverts so each boat counts once. Motorboats, RIBs and boats with no usable price are left out.</p>
<h2>Asking prices, not sale prices</h2>
<p>Every figure here is an <b>asking price</b>: what the seller advertises. Sale prices are rarely published, and boats usually change hands below asking. We do not estimate how far below. Read our figures as what the market is asking, which is what a buyer starts from.</p>
<h2>VAT</h2>
<p>Adverts state VAT paid, VAT not paid, or nothing. To compare like with like we use the same rule as the app: when an advert says <b>VAT not paid</b>, or <b>does not say</b>, we add the standard VAT rate of the country where the boat lies: Greece 24%, Croatia 25%, Italy 22%, Spain 21%, France 20%, Malta 18%, Cyprus 19%. A boat without proof of VAT paid is treated as VAT not paid, because that is what a buyer in the EU may have to pay. About ${pct(S.vatPaid)} of boats are advertised VAT paid.</p>
<p><b>Turkey</b> is outside the EU. For boats there we add Turkey's own 20% when the advert says VAT is not paid, and nothing when it does not say. A buyer who brings a boat from Turkey into the EU pays the VAT of the EU country of import instead, and may be able to keep a non-EU boat under temporary admission for a time: the <a href="/guides/turkey.html">Turkey guide</a> explains the rules.</p>
<h2>Medians and ranges</h2>
<ul>
<li><b>Median</b>: half the boats ask less, half more. It is less pulled by a few very expensive yachts than an average.</li>
<li><b>Middle half</b>: the 25th to 75th percentile; a quarter of boats ask less, a quarter more.</li>
<li>A median or range is shown only when at least <b>${M.rules.minMedian} boats</b> stand behind it; a share or trend needs at least <b>${M.rules.minShare}</b>. Smaller groups are folded into a wider one or marked "too few boats".</li>
<li>Prices are rounded to the nearest €1,000. Lengths are in feet as advertised.</li>
</ul>
<h2>New listings, boats leaving and price cuts</h2>
<ul>
<li><b>New</b>: a boat first seen in the week. We followed Greece from October 2026 and all eight countries from ${SINCE}; boats found in that first sweep are not counted as new.</li>
<li><b>Left the market</b>: every advert for the boat has gone from its site's list. We date it to the last day the boat was seen. A boat is confirmed gone only after it has been missing for several passes, so the last two weeks' figures still rise as departures are confirmed. That is the nearest sign of a sale, but some boats are withdrawn or move to another broker. Adverts that simply stop being readable are not counted.</li>
<li><b>Price cut</b>: the advertised price fell by more than 0.5% between two of our checks. Falls of more than 40% are treated as typing errors in the advert and ignored. The typical cut is the median cut.</li>
</ul>
<h2>Countries</h2>
<p>A boat counts in the country where it lies, as advertised. Cyprus and Malta have few boats on the international sites we follow, so most of their figures are marked "too few boats".</p>
<h2>What we do not publish</h2>
<p>The website shows the market as a whole. It does not list individual boats or link to adverts: that is what the app does, with a fair-price estimate for each boat.</p>
<h2>Limits</h2>
<ul>
<li>Listing sites differ in what they cover; some brokers and countries are better represented than others.</li>
<li>Our history is short: weekly series begin on ${SINCE} and will grow every week.</li>
<li>Adverts contain mistakes (wrong year, length or currency). We check samples by hand every week; the last check found about 94% of boats fully correct, and impossible values are filtered out.</li>
</ul>
<h2>Using our figures</h2>
<p>You are welcome to quote the figures and use the charts, with the source "Boat &amp; Berth Med Market Index (boatandberth.com)" and the date. Ready-made figures and charts are on the <a href="/market/press.html">press page</a>. Questions: <a href="mailto:info@boatandberth.com">info@boatandberth.com</a>.</p>
</div>`;
  write("market/methodology.html", page({ rel: "market/methodology.html", current: "/market/", ld: [{ "@type": "FAQPage", mainEntity: [{"@type": "Question", "name": "Are these sale prices?", "acceptedAnswer": {"@type": "Answer", "text": "No. They are asking prices from public listings. Boats usually sell below their asking price."}}, {"@type": "Question", "name": "Do the prices include VAT?", "acceptedAnswer": {"@type": "Answer", "text": "Yes. Where a listing says VAT is not paid, or does not say, we add the standard VAT rate of the country where the boat lies, as the Boat & Berth app does. Turkey: 20% when VAT is not paid, nothing when not stated."}}, {"@type": "Question", "name": "How often are the figures updated?", "acceptedAnswer": {"@type": "Answer", "text": "Every Thursday, from listings collected several times a day."}}, {"@type": "Question", "name": "How many boats does a median need?", "acceptedAnswer": {"@type": "Answer", "text": "At least 15 boats. Shares and weekly trends need at least 30."}}, {"@type": "Question", "name": "Is each boat counted once?", "acceptedAnswer": {"@type": "Answer", "text": "Yes. Boats listed on several sites are grouped so each counts once, and price falls of more than 40% are treated as typing errors."}}] }],  title: "How we measure the Mediterranean sailboat market | Boat & Berth", desc: "Sources, VAT, medians, sample sizes and limits behind the Boat & Berth Med Market Index of sailboat asking prices.", h1: "How we measure", lead: "Where the figures come from, what they mean and where they fall short.", crumbs: [["/", "Home"], ["/market/", "Market"], [null, "How we measure"]], body }));
}

// ---------- Press ----------
function press() {
  const facts = [
    `${num(S.active)} sailboats were for sale across eight Mediterranean countries on ${DATA}.`,
    `The median asking price of a monohull was ${eur(S.medianMono)}; of a catamaran ${eur(S.medianMulti)}.`,
    cheapest.length > 1 ? `${cheapest[0].name} had the lowest median monohull asking price (${eur(cheapest[0].mono.median)}), ${cheapest[cheapest.length - 1].name} the highest (${eur(cheapest[cheapest.length - 1].mono.median)}).` : null,
    `A 36–40 ft monohull asked a median of ${eur(b40.all.median)}${b40c.length > 1 ? `: ${eur(b40c[0].median)} in ${b40c[0].name}, ${eur(b40c[b40c.length - 1].median)} in ${b40c[b40c.length - 1].name}` : ""}.`,
    `${pct(S.cutShare30)} of boats for sale cut their asking price in the last 30 days, typically by ${pct(S.avgCut)}.`,
    `The most-listed model was the ${M.models[0].name}, with ${num(M.models[0].n)} for sale at a median ${eur(M.models[0].median)}.`
  ].filter(Boolean);
  const body = `<div class="sec">
<h2>Quotable figures</h2>
<div class="card"><ul>${facts.map(f => `<li>${esc(f)}</li>`).join("")}</ul><p class="small muted" style="margin-top:10px">Source: Boat &amp; Berth Med Market Index (boatandberth.com), data of ${DATA}. Asking prices including VAT.</p></div>
<h2>Charts you can use</h2>
<p>Free to use in articles and videos with the source line. Right-click to save, or download the SVG files.</p>
<div class="grid2">
${fig("Median monohull asking price by country", null, dual(hbars, C8.map(c => ({ label: c.name, value: c.mono.median })), { label: 110 }))}
${fig("Median monohull asking price by length", null, dual(cols, M.lengths.map(l => ({ label: l.band.replace(" and over", "+").replace("under ", "<").replace(" ft", ""), value: l.all.median }))), "Feet. Asking prices incl. VAT, " + DATA + ".")}
</div>
<p><a class="btn alt" href="/market/charts/country.svg" download>Country chart (SVG)</a> <a class="btn alt" href="/market/charts/length.svg" download>Length chart (SVG)</a></p>
<h2>About Boat &amp; Berth</h2>
<p>Boat &amp; Berth is an app for people buying or owning a sailing boat in the Mediterranean, on Android and iPhone, in seven languages. It gathers the sailboats for sale in eight countries, gives each a fair-price estimate from similar boats, and adds buying checklists, country paperwork, first-year costs and an owner's maintenance log. It was built by a sailor and is independent of any broker.</p>
<h2>Contact</h2>
<p>Data questions, interviews and custom cuts of the figures: <a href="mailto:info@boatandberth.com">info@boatandberth.com</a>. <a href="/market/methodology.html">How we measure</a>.</p>
</div>`;
  write("market/press.html", page({ rel: "market/press.html", current: "/market/", title: "Press and creators: Mediterranean sailboat market figures | Boat & Berth", desc: "Quotable figures and free charts on Mediterranean sailboat asking prices, with sources and method.", h1: "Press and creators", lead: "Figures to quote and charts to use, free with the source line.", crumbs: [["/", "Home"], ["/market/", "Market"], [null, "Press and creators"]], body }));
  const svgFile = (title, svg) => svg.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif" `).replace(/class="ch-bar2"/g, 'fill="#E8793A"').replace(/class="ch-bar"/g, 'fill="#2A5C8A"').replace(/class="ch-grid"/g, 'stroke="#E3EBF1"').replace(/class="ch-ax"/g, 'font-size="12" fill="#4F677C"').replace(/class="ch-val"/g, 'font-size="13" font-weight="600" fill="#13293D"').replace(/class="ch-lab"/g, 'font-size="13" fill="#13293D"').replace("</svg>", `<text x="0" y="-8" font-size="11" fill="#4F677C">${esc(title)} · Source: Boat &amp; Berth Med Market Index (boatandberth.com), ${DATA}</text></svg>`).replace(/viewBox="0 0 (\d+) (\d+)"/, (m, w, h) => `viewBox="0 -24 ${w} ${+h + 24}" width="${w}" height="${+h + 24}"`);
  write("market/charts/country.svg", svgFile("Median monohull asking price by country", hbars(C8.map(c => ({ label: c.name, value: c.mono.median })), { label: 110 })));
  write("market/charts/length.svg", svgFile("Median monohull asking price by length (ft)", cols(M.lengths.map(l => ({ label: l.band.replace(" and over", "+").replace("under ", "<").replace(" ft", ""), value: l.all.median })))));
}

// ---------- Weekly Pulse ----------
function pulse() {
  const d = last.week, notesFile = path.join(SITE, "data", "pulse-notes", d + ".txt");
  const comment = fs.existsSync(notesFile) ? fs.readFileSync(notesFile, "utf8").trim().split(/\n\s*\n/).map(p => `<p>${esc(p)}</p>`).join("") : "";
  const ch = (a, b) => b ? (a > b ? `<span class="up">up from ${num(b)}</span>` : a < b ? `<span class="down">down from ${num(b)}</span>` : "same as the week before") : "";
  const cutters = M.models.filter(m => m.cutShare != null).sort((a, b) => b.cutShare - a.cutShare).slice(0, 3);
  const focus = topModels[(wk.length - 1) % topModels.length];
  const body = `<div class="sec narrow" style="max-width:820px">
<div class="tiles">
<div class="tile"><small>Boats for sale</small><b>${num(last.active)}</b><span>${prev ? (last.active >= prev.active ? "+" : "") + num(last.active - prev.active) + " on the week" : ""}</span></div>
<div class="tile"><small>New listings</small><b>${num(last.new)}</b><span>${ch(last.new, prev && prev.new)}</span></div>
<div class="tile"><small>Left the market</small><b>${num(last.removed)}</b><span>${last.provisional ? "so far: still being counted" : ch(last.removed, prev && prev.removed)}</span></div>
<div class="tile"><small>Price cuts</small><b>${num(last.cuts)}</b><span>${ch(last.cuts, prev && prev.cuts)}</span></div>
</div>
${comment ? `<h2>This week</h2>${comment}` : ""}
<h2>The numbers</h2>
<ul>
<li>The median monohull asks ${eur(last.medianMono)}${prev && prev.medianMono ? (last.medianMono === prev.medianMono ? ", unchanged on the week" : `, against ${eur(prev.medianMono)} a week earlier`) : ""}.</li>
<li>${num(S.cutBoats30)} boats have cut their price in the last 30 days (${pct(S.cutShare30)} of the market), typically by ${pct(S.avgCut)}.</li>
${cutters.length ? `<li>Models where most boats have cut their price since we started following them: ${cutters.map(m => `<a href="/models/${m.slug}.html">${esc(m.name)}</a> (${pct(m.cutShare)})`).join(", ")}.</li>` : ""}
<li>Most new listings this month: ${C8.slice().sort((a, b) => b.new30 - a.new30).slice(0, 3).map(c => `${esc(c.name)} (${num(c.new30)})`).join(", ")}.</li>
</ul>
<h2>Model in close-up: ${esc(focus.name)}</h2>
<p>${num(focus.n)} for sale, built ${focus.yearFrom}–${focus.yearTo}, median asking price ${eur(focus.median)} (middle half ${eur(focus.p25)} to ${eur(focus.p75)}). Most are in ${focus.countries.slice(0, 2).map(c => esc(c.name) + " (" + c.n + ")").join(" and ")}. <a href="/models/${focus.slug}.html">See the model page ›</a></p>
${fig("Each week", null, dual(line, wk.map(w => ({ label: shortDay(w.week), value: w.new }))), "New listings per week, week ending.")}
${method("Weekly figures run from Friday to Thursday. ")}
${cta("Following a particular boat?", "In the app you can shortlist boats and get told when one cuts its price, with a fair-price estimate for each.")}
${news()}
${archive()}
</div>`;
  const html = page({ rel: `market/pulse/${d}.html`, current: "/market/", title: `Med sailboat market this week: ${num(last.cuts)} price cuts, ${num(last.new)} new listings (${shortDay(d)}) | Boat & Berth`, ld: [{ "@type": "Article", headline: `Market Pulse: week to ${longDate(d)}`, datePublished: d, dateModified: d, author: ORG, publisher: ORG, image: "https://boatandberth.com/img/share-1200x630.png" }], desc: `This week in the Mediterranean sailboat market: ${num(last.new)} new listings, ${num(last.removed)} boats left the market and ${num(last.cuts)} price cuts.`, h1: `Market Pulse: week to ${longDate(d)}`, lead: "The Mediterranean sailboat market this week, in two minutes.", crumbs: [["/", "Home"], ["/market/", "Market"], ["/market/pulse/", "Weekly Pulse"], [null, shortDay(d)]], body });
  write(`market/pulse/${d}.html`, html);
  const list = fs.readdirSync(path.join(SITE, "market", "pulse")).filter(f => /^\d{4}-\d\d-\d\d\.html$/.test(f)).map(f => f.slice(0, 10));
  const byWeek = Object.fromEntries(wk.map(w => [w.week, w])), issue = w => fs.existsSync(path.join(SITE, "newsletter", "issues", w + ".html"));
  const weeks = [...new Set(list.concat(d))].sort().reverse(), latestIssue = weeks.find(issue);
  const months = {}; weeks.forEach(w => { const k = new Date(w + "T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }); (months[k] = months[k] || []).push(w); });
  const row = w => { const x = byWeek[w] || {}; return `<tr><td><a href="/market/pulse/${w}.html">Week to ${longDate(w)}</a></td><td class="r">${x.active ? num(x.active) : "–"}</td><td class="r">${x.new != null ? num(x.new) : "–"}</td><td class="r">${x.removed != null ? num(x.removed) + (x.provisional ? "*" : "") : "–"}</td><td class="r">${x.cuts != null ? num(x.cuts) : "–"}</td><td>${issue(w) ? `<a href="/newsletter/issues/${w}.html">Email</a>` : ""}</td></tr>`; };
  const ibody = `<div class="sec">
<div class="pwtop">
<div class="pwlatest"><span class="pill o">Latest</span><h2>Week to ${longDate(d)}</h2>
<div class="tiles">
<div class="tile"><small>Boats for sale</small><b>${num(last.active)}</b></div>
<div class="tile"><small>New listings</small><b>${num(last.new)}</b></div>
<div class="tile"><small>Left the market</small><b>${num(last.removed)}</b>${last.provisional ? "<span>so far</span>" : ""}</div>
<div class="tile"><small>Price cuts</small><b>${num(last.cuts)}</b></div>
</div><p><a class="btn" href="/market/pulse/${d}.html">Read this week's Pulse ›</a></p>
<h2>Get it by email</h2><p>The same week arrives in your inbox every Thursday as <b>Market Watch</b>: the numbers, three things that moved and one model in close-up. Free, three minutes to read.</p>${news()}</div>
${latestIssue ? `<div class="pwmail"><div class="mailbar"><span></span><span></span><span></span><b>Market Watch · ${longDate(latestIssue)}</b></div><iframe src="/newsletter/issues/${latestIssue}.html" title="A Market Watch email" loading="lazy" scrolling="no"></iframe><a class="mailmore" href="/newsletter/issues/${latestIssue}.html">Open this email full size ›</a></div>` : ""}
</div>
<h2>Every week so far</h2>
${Object.entries(months).map(([m, ws]) => `<details class="pwmonth"${ws.includes(weeks[0]) ? " open" : ""}><summary>${m} <span class="muted">· ${ws.length} week${ws.length > 1 ? "s" : ""}</span></summary><div class="tw"><table class="t"><thead><tr><th>Week</th><th class="r">For sale</th><th class="r">New</th><th class="r">Left</th><th class="r">Price cuts</th><th></th></tr></thead><tbody>${ws.map(row).join("")}</tbody></table></div></details>`).join("")}
${method("Weekly figures run from Friday to Thursday. Tracking started on 12 November 2026. * Departures of the last two weeks are still being counted and will rise. ")}
</div>`;
  write("market/pulse/index.html", page({ rel: "market/pulse/", current: "/market/pulse/", title: "Weekly Market Pulse and the Market Watch email: Mediterranean sailboats | Boat & Berth", desc: "Every Thursday: new listings, boats leaving the market and price cuts across the Mediterranean sailboat market. On the web and by email.", h1: "Weekly Market Pulse", lead: "Every Thursday, the week in the Mediterranean sailboat market. Here on the site, and by email as Market Watch.", crumbs: [["/", "Home"], ["/market/", "Market"], [null, "Weekly Pulse"]], body: ibody }));
}
function archive() { return `<p class="small muted">Earlier weeks: <a href="/market/pulse/">all Market Pulse issues</a>.</p>`; }

// ---------- Model pages ----------
const RATING = { ease: "Easy to handle", forgiving: "Forgiving", comfort: "Comfort aboard", upkeep: "Easy upkeep", reliability: "Reliability", speed: "Speed" };
function profilesFor(m) {
  const name = (m.make + " " + m.model).toLowerCase(), nums = (m.model.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  return PROFILES.filter(p => p.make && p.make.toLowerCase() === m.make.toLowerCase() && (p.numbers || []).some(n => nums.includes(n))
    && (!p.family || p.family.every(w => name.includes(w))) && !(p.exclude_words || []).some(w => name.includes(w))
    && (!p.years || (m.yearTo >= p.years[0] && m.yearFrom <= p.years[1])));
}
function modelPage(m) {
  const ps = profilesFor(m), nt = NOTES[m.slug];
  const kind = m.multi ? "catamaran" : "monohull";
  const yr = m.byYear.filter(r => r.median);
  const top2 = m.countries.slice(0, 2);
  const youngOld = yr.length > 1 ? ` Boats built ${yr[0].years} ask a median of ${eur(yr[0].median)}; those built ${yr[yr.length - 1].years}, ${eur(yr[yr.length - 1].median)}.` : "";
  const body = `
<div class="tiles">
<div class="tile"><small>For sale now</small><b>${num(m.n)}</b><span>in ${m.countries.length} countr${m.countries.length > 1 ? "ies" : "y"}</span></div>
<div class="tile"><small>Median asking price</small><b>${eur(m.median)}</b><span>incl. VAT</span></div>
<div class="tile"><small>Middle half of boats</small><b class="small" style="font-size:1.15rem">${keur(m.p25)}–${keur(m.p75)}</b><span>25th to 75th percentile</span></div>
<div class="tile"><small>Built</small><b>${m.yearFrom}–${m.yearTo}</b><span>${m.len ? "typically " + m.len + " ft" : ""}</span></div>
</div>
<div class="sec narrow" style="max-width:820px">
<h2>The ${esc(m.name)} on the market</h2>
<p>${num(m.n)} ${esc(m.name)} ${kind}s are for sale across the Mediterranean, most of them in ${top2.map(c => `${esc(c.name)} (${c.n})`).join(" and ")}. Half ask less than ${eur(m.median)}, and the middle half ask between ${eur(m.p25)} and ${eur(m.p75)}.${youngOld}${m.vatPaid != null ? ` ${pct(m.vatPaid)} are advertised VAT paid.` : ""}${m.cutShare != null ? ` Since we started following them, ${pct(m.cutShare)} have cut their asking price.` : ""}${m.removedSinceStart ? ` ${num(m.removedSinceStart)} have left the market since ${SINCE}.` : ""}</p>
${yr.length > 1 ? fig("Median asking price by build year", "Boats grouped by build year, at least " + M.rules.minMedian + " in each group.", dual(hbars, yr.map(r => ({ label: r.years, value: r.median, lo: r.p25, hi: r.p75 })), { iqr: true, label: 100 })) : ""}
${table(["Built", "Boats", "Median", "Middle half"], m.byYear.map(r => [r.years, num(r.n), eur(r.median), r.p25 ? keur(r.p25) + "–" + keur(r.p75) : "–"]))}
${fig("How many ask what", "Boats for sale by asking price.", dual(cols, m.hist.map((b, j) => ({ label: j === 0 ? "<" + keur(b.hi) : j === m.hist.length - 1 ? keur(b.lo) + "+" : keur(b.lo), value: b.n, alt: m.median >= b.lo && m.median < b.hi })), { fmt: num }), "Orange: the band with the median. " + DATA + ".")}
<div class="grid2">
${fig("Where they are", null, dual(hbars, m.countries.map(c => ({ label: c.name, value: c.n })), { fmt: num, label: 100 }), "Boats for sale by country.")}<p class="small">Market by country: ${m.countries.filter(c => SLUG[c.code] && M.countryMore[c.code]).slice(0, 3).map(c => `<a href="/market/${SLUG[c.code]}.html">sailboat prices in ${esc(c.name)}</a>`).join(" · ")}</p>
${fig("Against similar models", "Median asking price.", dual(hbars, [m].concat(similar(m)).sort((a, b) => a.median - b.median).map(x => ({ label: x.name.replace(/^(Beneteau|Jeanneau|Bavaria|Lagoon|Dufour|Hanse) /, ""), value: x.median, alt: x === m })), { label: 150, nlabel: 130 }), "Orange: this model.")}
</div>

${ps.length ? `<h2>How the ${esc(m.name)} is regarded</h2>
<p>General regard for ${ps.length > 1 ? "these generations" : "this generation"}, from boat tests and owners' reports, on a 1 to 5 scale. Individual boats vary far more than designs: condition decides.</p>
<div class="rtab tw"><table class="t rt6"><thead><tr><th></th>${ps.map(p => `<th>${esc(p.name.replace(/^(Bavaria|Beneteau|Jeanneau|Lagoon|Dufour|Hanse|Bali|Fountaine Pajot)\s+/, ""))}${p.years ? `<small>${p.years[0]}–${p.years[1]}</small>` : ""}</th>`).join("")}</tr></thead><tbody>${Object.keys(RATING).filter(k => ps.some(p => p.ratings && p.ratings[k])).map(k => `<tr><td>${RATING[k]}</td>${ps.map(p => { const v = (p.ratings || {})[k] || 0; return `<td><span class="meter" role="img" aria-label="${v} out of 5">${[1, 2, 3, 4, 5].map(n => `<i${n <= v ? ' class="on"' : ""}></i>`).join("")}</span><b>${v}</b></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
${nt ? `<h2>Points to know</h2><ul>${(nt.points || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>${nt.checks ? `<h3>Look at these on a viewing</h3><ul>${nt.checks.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}` : ""}
${method()}
${cta(`Comparing ${m.name}s?`, `The app lists all ${num(m.n)} for sale now, with a fair-price estimate for each from similar boats, the work it is likely to need and the checks for the viewing.`)}
<h2>Similar models</h2>
<div class="grid3">${similar(m).map(x => `<a class="linkcard" href="/models/${x.slug}.html"><h3>${esc(x.name)}</h3><p>${num(x.n)} for sale</p><div class="fig">median ${eur(x.median)}</div></a>`).join("")}</div>
</div>`;
  write(`models/${m.slug}.html`, page({ rel: `models/${m.slug}.html`, current: "/models/", title: `Used ${m.name} price in the Med: ${num(m.n)} boats, median ${kEur(m.median)} | Boat & Berth`, ld: [dataset(`${m.name} asking prices in the Mediterranean`, `Asking prices of ${num(m.n)} ${m.name} sailboats for sale in Mediterranean countries, by build year and country, updated weekly by Boat & Berth.`, `models/${m.slug}.html`, { spatialCoverage: { "@type": "Place", name: "Mediterranean Sea" } })],
    desc: `${num(m.n)} ${m.name} ${kind}s for sale in the Med. Median asking price ${eur(m.median)}; prices by build year, countries and how the model is regarded.`,
    h1: `${m.name}: used prices in the Mediterranean`, lead: `What the ${esc(m.name)} for sale across the Med are asking, by build year and country.`, crumbs: [["/", "Home"], ["/models/", "Models"], [null, m.name]], body }));
}
function similar(m) { return topModels.filter(x => x !== m && x.multi === m.multi).sort((a, b) => Math.abs(a.len - m.len) - Math.abs(b.len - m.len)).slice(0, 3); }
function modelsIndex() {
  const grp = (multi) => topModels.filter(m => m.multi === multi);
  const card = m => `<a class="linkcard" href="/models/${m.slug}.html"><h3>${esc(m.name)}</h3><p>${num(m.n)} for sale · ${m.yearFrom}–${m.yearTo}</p><div class="fig">median ${eur(m.median)}</div></a>`;
  const body = `<div class="sec">
<h2>Monohulls</h2><div class="grid3">${grp(false).map(card).join("")}</div>
<h2>Catamarans</h2><div class="grid3">${grp(true).map(card).join("")}</div>
<p class="muted small" style="margin-top:18px">The ${MODELS_ON_SITE} most-listed models; more pages are added as each model passes ${M.rules.minMedian} boats for sale. The app covers every model.</p>
${method()}
${news()}</div>`;
  write("models/index.html", page({ rel: "models/", current: "/models/", title: "Sailboat models for sale in the Mediterranean: asking prices | Boat & Berth", desc: "Asking prices by build year and country for the most-listed sailboat models in the Med: Lagoon, Bavaria, Beneteau Oceanis, Jeanneau Sun Odyssey, Dufour, Hanse and more.", h1: "Model pages", lead: "The most-listed sailboats in the Med, with what they ask by build year and where they are.", crumbs: [["/", "Home"], [null, "Models"]], body }));
}


// ---------- home page strip (between <!--market:start--> and <!--market:end--> in site/index.html) ----------
function homeStrip() {
  const f = path.join(SITE, "index.html"); if (!fs.existsSync(f)) return;
  const h = `<!--market:start-->
<section class="mkt" aria-labelledby="mkt-h"><div class="wrap">
<div class="top"><h2 id="mkt-h" data-t="mk_h">The market this week</h2><a href="/market/"><span data-t="mk_a">Market Index</span> ›</a></div>
<div class="tl">
<div><small data-t="mk_1">Sailboats for sale</small><b>${num(S.active)}</b></div>
<div><small data-t="mk_2">Median asking price, monohull</small><b>${eur(S.medianMono)}</b></div>
<div><small data-t="mk_3">New listings, last 30 days</small><b>${num(S.new30)}</b></div>
<div><small data-t="mk_4">Price cut in the last 30 days</small><b>${pct(S.cutShare30)}</b></div>
</div>
<p class="note"><span data-t="mk_n">Asking prices from public listings, updated every week.</span> ${M.dataDate}</p>
<div class="links"><a href="/market/pulse/" data-t="mk_l1">Weekly Market Pulse</a><a href="/models/" data-t="mk_l2">Model pages</a><a href="/tools/" data-t="nv_t">Free tools</a></div>
</div></section>
<!--market:end-->`;
  const src = fs.readFileSync(f, "utf8");
  if (src.indexOf("<!--market:start-->") < 0) return;
  fs.writeFileSync(f, src.replace(/<!--market:start-->[\s\S]*?<!--market:end-->/, h)); written.push("index.html (market strip)");
}


// ---------- countries (v0.218c) ----------
const SLUG = { gr: "greece", hr: "croatia", tr: "turkey", cy: "cyprus", mt: "malta", it: "italy", es: "spain", fr: "france" };
const onSite = new Set(topModels.map(m => m.slug));
const modelLink = x => x.slug && onSite.has(x.slug) ? `<a href="/models/${x.slug}.html">${esc(x.name)}</a>` : esc(x.name);
function countryPage(c) {
  const X = M.countryMore[c.code], mix = M.mix.find(r => r.code === c.code), pf = M.perFoot.find(r => r.code === c.code);
  const lens = M.lengths.filter(l => l.byCountry[c.code]);
  const rank = cheapest.findIndex(x => x.code === c.code) + 1;
  const side = fig(`${c.name}: boats for sale by asking price`, "Monohulls.", dual(cols, X.hist.map(b => ({ label: b.hi > 1e8 ? keur(b.lo) + "+" : keur(b.hi).replace("€", "<€"), value: b.n })), { fmt: num }), DATA + ".");
  const body = `
<div class="tiles">
<div class="tile"><small>Sailboats for sale</small><b>${num(c.n)}</b><span>${num(c.n - (mix ? mix.multi : 0))} monohulls · ${num(mix ? mix.multi : 0)} catamarans</span></div>
<div class="tile"><small>Median asking price, monohull</small><b>${eur(c.mono.median)}</b><span>${rank ? `${rank === 1 ? "lowest" : rank === cheapest.length ? "highest" : ["", "", "2nd", "3rd"][rank] || rank + "th"}${rank > 1 && rank < cheapest.length ? " lowest" : ""} of ${cheapest.length} countries` : ""}</span></div>
<div class="tile"><small>Per foot, 30–50 ft monohulls</small><b>${pf ? "€" + num(pf.median) : "–"}</b><span>Med: €${num(Math.round(q50(M.perFoot.map(r => r.median)) / 10) * 10)} typical</span></div>
<div class="tile"><small>Median build year</small><b>${c.medianYear || "–"}</b><span>${num(c.new30)} new listings in 30 days</span></div>
</div>
<div class="grid2">
${fig("By length", "Median monohull asking price.", dual(cols, lens.map(l => ({ label: l.band.replace(" and over", "+").replace("under ", "<").replace(" ft", ""), value: l.byCountry[c.code].median }))), "Feet. " + DATA + ".")}
${fig("By decade built", "Median monohull asking price.", dual(hbars, X.decades.filter(d => d.median).map(d => ({ label: d.decade, value: d.median })), { label: 100 }), DATA + ".")}
</div>
<h2>The boats on the market in ${esc(c.name)}</h2>
<div class="grid2">
<div>${table(["Most-listed models", "For sale", "Median"], X.models.map(x => [modelLink(x), num(x.n), x.median ? eur(x.median) : '<span class="muted">few boats</span>']))}</div>
<div>${fig("Builders", null, dual(hbars, X.builders.map(b => ({ label: b.name, value: b.n })), { fmt: num, label: 120 }), "Boats for sale by builder.")}</div>
</div>
${mix ? `<p>${pct(100 * mix.multi / mix.n)} of boats for sale in ${esc(c.name)} are catamarans. ${pct(100 * mix.vatPaid / mix.n)} of adverts say VAT paid and ${pct(100 * mix.vatNot / mix.n)} VAT not paid; the rest do not say. ${c.cutShare30 != null ? `${pct(c.cutShare30)} of boats cut their asking price in the last 30 days.` : ""}</p>` : ""}
<h2>Buying and keeping a boat in ${esc(c.name)}</h2>
<p>Costs for a year, the checks before you buy, VAT and paperwork, marinas and sailing schools are in our <a href="/guides/${SLUG[c.code]}.html">${esc(c.name)} guide</a>. To see what a boat would cost you there each year, try the <a href="/tools/first-year-costs.html">first-year cost calculator</a>.</p>
${method()}
${cta(`Boats for sale in ${c.name}`, `The app lists all ${num(c.n)}, ranked against your budget and needs, with a fair-price estimate for each.`)}
${news()}`;
  write(`market/${SLUG[c.code]}.html`, page({ rel: `market/${SLUG[c.code]}.html`, current: "/market/countries.html", side, title: `Used sailboat prices in ${c.name}: ${num(c.n)} boats, median ${kEur(c.mono.median)} | Boat & Berth`, ld: [dataset(`Sailboat asking prices in ${c.name}`, `Asking prices of ${num(c.n)} sailboats for sale in ${c.name}: medians by length and age, most-listed models and builders, updated weekly by Boat & Berth.`, `market/${SLUG[c.code]}.html`, { spatialCoverage: { "@type": "Place", name: c.name } })],
    desc: `${num(c.n)} sailboats for sale in ${c.name}. Median monohull asking price ${eur(c.mono.median)}; prices by length and age, the most-listed models and builders, updated weekly.`,
    h1: `Sailboat prices in ${c.name}`, lead: `What the ${num(c.n)} sailboats for sale in ${esc(c.name)} are asking, by size, age and model.`, crumbs: [["/", "Home"], ["/market/countries.html", "Countries"], [null, c.name]], body }));
}
function q50(a) { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : null; }
function countriesIndex() {
  const big = M.countries.filter(c => M.countryMore[c.code]);
  const body = `
<div class="sec">
<div class="grid3">${big.map(c => `<a class="ccard" href="/market/${SLUG[c.code]}.html"><h3>${esc(c.name)}</h3><div class="n">${num(c.n)} sailboats for sale</div><div class="m">${eur(c.mono.median)}</div><div class="n">median monohull · built ${c.medianYear}</div></a>`).join("")}</div>
${fig("What a foot of boat costs, by country", "Median asking price per foot, monohulls of 30 to 50 ft.", dual(hbars, M.perFoot.map(r => ({ label: r.name, value: r.median })), { fmt: v => "€" + num(v), label: 110 }), "Asking price divided by length in feet.")}
${table(["Length"].concat(C8.map(c => esc(c.name))), M.lengths.map(l => [l.band].concat(C8.map(c => l.byCountry[c.code] ? eur(l.byCountry[c.code].median) : "–"))))}
<p class="muted small">Malta and Cyprus have too few boats on the international sites for figures of their own; their guides cover costs and rules.</p>
${method()}
${news()}
</div>`;
  write("market/countries.html", page({ rel: "market/countries.html", current: "/market/countries.html", side: fig("Where the boats are, and what they ask", "Circle size: boats for sale. Colour: median monohull asking price.", dual(medMap, M.countries, {}), DATA + "."),
    title: "Sailboat prices by country: Greece, Croatia, Turkey, Italy, Spain, France | Boat & Berth", desc: "Compare what sailboats for sale ask in each Mediterranean country: medians by length, price per foot and the boats on each market.",
    h1: "Sailboat prices by country", lead: "Six markets compared: how many boats, what they ask, and what a foot of boat costs.", crumbs: [["/", "Home"], [null, "Countries"]], body }));
}

// small map of the eight guide countries, for the home page's "Guides" card
function guidesMap() {
  const w = 540, h = 300, kx = (w - 20) / 46, X = lon => 10 + kx * (lon + 7), Y = lat => 40 + kx * 1.27 * (46 - lat);
  const N = { es: "Spain", fr: "France", it: "Italy", mt: "Malta", hr: "Croatia", gr: "Greece", tr: "Turkey", cy: "Cyprus" };
  let t = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Map of the eight countries in our guides" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="#DCEAF4"/><path d="${LAND.map(r => "M" + r.map(([lo, la]) => Math.round(X(lo)) + " " + Math.round(Y(la))).join("L") + "Z").join("")}" fill="#F4F8FB" stroke="#9DB7CC" stroke-width="1"/>`;
  for (const c in N) { const [lo, la] = GEO[c]; t += `<circle cx="${X(lo)}" cy="${Y(la)}" r="10" fill="#E8793A" stroke="#fff" stroke-width="3"/><text x="${X(lo)}" y="${Y(la) - 16}" text-anchor="middle" style="font:600 22px Inter,Arial,sans-serif;fill:#13293D;paint-order:stroke;stroke:#F4F8FB;stroke-width:5px">${N[c]}</text>`; }
  return t + "</svg>";
}

// ---------- home page (v0.218c): the market first, the app as an extra ----------
function home() {
  const big = M.countries.filter(c => M.countryMore[c.code]);
  const tm = topModels.slice(0, 6), rmx = Math.max(...tm.map(m => m.p75)), R = v => (100 * v / rmx).toFixed(1) + "%";
  const side = `<div class="appshow"><a class="phone" href="/app/" aria-label="The Boat &amp; Berth app"><img src="/img/hero-find-en.webp" width="540" height="937" alt="The Boat &amp; Berth app: boats for sale ranked for you"></a>
<div class="appcopy"><span class="pill o">The app</span><h3>Every boat for sale, ranked for you</h3><p>A fair-price estimate for every boat, buying checklists and your boat's records. Android and iPhone.</p>${stores()}<div class="qrline"><img src="/img/qr-app.svg" width="64" height="64" alt="QR code to install the app"><span>On a computer? Scan to install on your phone.</span></div><a class="more" href="/app/">More about the app ›</a></div></div>`;
  const lead = `What ${num(S.active)} sailboats for sale across the Med are asking. Updated every week.`;
  const body = `
<div class="sechead"><h2>The market this week</h2><a href="/market/pulse/${last.week}.html">Weekly Pulse ›</a></div>
<div class="pulse p5">
<div class="tile"><small>Boats for sale</small><b>${num(S.active)}</b><span>${num(S.mono)} mono · ${num(S.multi)} cat</span></div>
<div class="tile"><small>Median asking price</small><b>${eur(S.medianMono)}</b><span>monohull · cat ${keur(S.medianMulti)}</span></div>
<div class="tile"><small>New listings</small><b>${num(last.new)}</b><span>this week · ${num(S.new30)} in 30 days</span></div>
<div class="tile"><small>Left the market</small><b>${num(last.removed)}</b><span>${last.provisional ? "sold or withdrawn, so far" : "sold or withdrawn"}</span></div>
<div class="tile"><small>Price cuts</small><b>${num(last.cuts)}</b><span>this week · typical ${pct(S.avgCut)}</span></div>
</div>
<p class="takeaway">${cheapest.length > 1 ? `${esc(cheapest[0].name)} is the cheapest market, ${esc(cheapest[cheapest.length - 1].name)} the dearest. ` : ""}Asking prices on ${DATA}, week to ${shortDay(last.week)}. <a href="/market/methodology.html">How we measure ›</a></p>

<div class="sechead"><h2>Where the boats are</h2><a href="/market/countries.html">Compare countries ›</a></div>
<div class="mapone">
${fig("Boats for sale and what they ask", "Circle size: boats for sale. Colour: median monohull asking price. Click a country.", dual(medMap, M.countries, {}), DATA + ".")}
</div>

<div class="sechead"><h2>Most-listed models</h2><a href="/models/">All ${MODELS_ON_SITE} models ›</a></div>
<div class="grid2 ranges">${[[false, "Monohulls", 7], [true, "Catamarans", 7]].map(([multi, title, k]) => { const L = topModels.filter(m => m.multi === multi).slice(0, k), st = multi ? 100e3 : 50e3, lo0 = Math.floor(Math.min(...L.map(m => m.p25)) * .95 / st) * st, mx = Math.ceil(Math.max(...L.map(m => m.p75)) * 1.03 / st) * st, P = v => (100 * (v - lo0) / (mx - lo0)).toFixed(1) + "%";
  return `<div class="rpanel"><h3>${title}</h3><p class="small muted">Bar: the middle half of asking prices. Dot: median. Click a model.</p>${L.map(m => `<a class="rrow" href="/models/${m.slug}.html"><span class="rn">${esc(m.name.replace("Jeanneau Sun Odyssey", "Sun Odyssey").replace("Beneteau Oceanis", "Oceanis"))}<small>${num(m.n)} for sale</small></span><span class="rt"><i class="rb" style="left:${P(m.p25)};width:calc(${P(m.p75)} - ${P(m.p25)})"></i><i class="rd" style="left:${P(m.median)}"></i></span><b>${keur(m.median)}</b></a>`).join("")}<div class="rax"><span></span><span class="t"><em>${keur(lo0)}</em><em>${keur((lo0 + mx) / 2)}</em><em>${keur(mx)}</em></span><span></span></div></div>`; }).join("")}</div>

<div class="sechead"><h2>Guides and learning</h2><a href="/tools/">All free tools ›</a></div>
<div class="grid4 learn">
<a class="lcard" href="/guides/"><span class="pic">${guidesMap()}</span><h3>Country guides</h3><p>Costs, VAT, paperwork and marinas in eight countries.</p></a>
<a class="lcard" href="/tools/first-year-costs.html"><span class="pic fit"><img src="/img/learn-costs.webp" width="540" height="265" alt="First-year costs, in the app" loading="lazy"></span><h3>First-year costs</h3><p>What a boat costs to keep for a year.</p></a>
<a class="lcard" href="/tools/vhf-radio.html"><span class="pic"><img src="/img/learn-vhf.webp" width="540" height="318" alt="The practice VHF radio" loading="lazy"></span><h3>VHF radio trainer</h3><p>A working radio: try a radio check and a Mayday.</p></a>
<a class="lcard" href="/tools/skipper-cards.html"><span class="pic"><img src="/img/learn-cards.webp" width="540" height="237" alt="A skipper's card: buoyage" loading="lazy"></span><h3>Skipper's cards</h3><p>Buoyage, lights, rules of the road, knots.</p></a>
</div>
${news()}
${cta("Looking at a particular boat?", "The Boat &amp; Berth app ranks every boat for sale against your budget, gives each a fair-price estimate and keeps your boat's records once you own her.")}`;
  write("index.html", page({ rel: "index.html", current: "/", side, type: "website", title: "Mediterranean sailboat market: asking prices, trends and guides | Boat & Berth",
    desc: `What ${num(S.active)} sailboats for sale across the Mediterranean are asking, by country, size, age and model, updated weekly. Country guides, VHF trainer and the Boat & Berth app.`,
    h1: "The Mediterranean sailboat market, week by week", lead, stamp: true, body }));
}
// ---------- newsletter pages (Brevo sends people here) ----------
function newsletterPages() {
  const crumbs = [["/", "Home"], ["/newsletter/", "Market Watch"]];
  write("newsletter/index.html", page({ rel: "newsletter/", stamp: false, title: "Market Watch: the weekly Mediterranean sailboat market email | Boat & Berth", desc: "A free weekly email on the Mediterranean sailboat market: new listings, price cuts, boats leaving the market and one model in close-up.",
    h1: "Market Watch", lead: "A free email every Thursday on the Mediterranean sailboat market.", crumbs: [["/", "Home"], [null, "Market Watch"]],
    body: `<div class="sec narrow" style="max-width:760px"><h2>What you get</h2><ul class="prose"><li>The week in numbers: boats for sale, new listings, boats leaving the market, price cuts.</li><li>Three things that moved, by country or size.</li><li>One model in close-up: what it asks, by build year.</li><li>Links to the full figures on this site.</li></ul>${news()}<p class="small muted">Every past week is on the web: <a href="/market/pulse/">Weekly Market Pulse</a>.</p></div>${(() => { const f = fs.readdirSync(path.join(SITE, "newsletter", "issues")).filter(x => /^\d{4}-\d\d-\d\d\.html$/.test(x)).sort().pop(); return f ? `<div class="sec narrow" style="max-width:760px"><h2>A recent issue</h2><div class="pwmail" style="position:static;max-width:420px"><div class="mailbar"><span></span><span></span><span></span><b>Market Watch · ${longDate(f.slice(0, 10))}</b></div><iframe src="/newsletter/issues/${f}" title="A Market Watch email" loading="lazy" scrolling="no"></iframe><a class="mailmore" href="/newsletter/issues/${f}">Open this email full size ›</a></div></div>` : ""; })()}` }));
  write("newsletter/check-your-email.html", page({ rel: "newsletter/check-your-email.html", stamp: false, title: "Check your email | Boat & Berth", desc: "Confirm your Market Watch subscription.",
    h1: "Check your email", lead: "We have sent you a link. Click it to confirm, and Market Watch starts next Thursday.", crumbs: crumbs.concat([[null, "Check your email"]]),
    body: `<div class="sec narrow" style="max-width:760px"><p>Nothing there after a few minutes? Look in your spam or promotions folder, or write to <a href="mailto:info@boatandberth.com">info@boatandberth.com</a>.</p><p><a class="btn alt" href="/market/">Meanwhile, see this week's market ›</a></p></div>` }));
  write("newsletter/welcome.html", page({ rel: "newsletter/welcome.html", stamp: false, title: "Welcome to Market Watch | Boat & Berth", desc: "Your Market Watch subscription is confirmed.",
    h1: "You're on the list", lead: "Market Watch arrives every Thursday. Thank you for signing up.", crumbs: crumbs.concat([[null, "Welcome"]]),
    body: `<div class="sec"><div class="grid3"><a class="linkcard" href="/market/"><h3>Market Index</h3><p>What boats ask, by country, size and age.</p></a><a class="linkcard" href="/models/"><h3>Model pages</h3><p>The most-listed models, by build year.</p></a><a class="linkcard" href="/guides/"><h3>Country guides</h3><p>Costs, VAT and paperwork in eight countries.</p></a></div>${cta("Looking at a particular boat?", "The Boat &amp; Berth app ranks every boat for sale against your budget and gives each a fair-price estimate.")}</div>` }));
}

newsletterPages(); home(); countriesIndex(); M.countries.filter(c => M.countryMore[c.code]).forEach(countryPage); marketIndex(); methodology(); press(); pulse(); topModels.forEach(modelPage); modelsIndex();
console.log("wrote", written.length, "files:", written.slice(0, 8).join(", "), "...");
