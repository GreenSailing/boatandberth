// Market Watch: the weekly email, made from site/market.json. Email-safe HTML (tables, inline styles, no scripts),
// ready to paste into Brevo as an HTML campaign (or to send through Brevo's API later).
// Run: node tools/newsletter.js <site dir>   -> site/newsletter/issues/<week>.html (also readable on the web)
const fs = require("fs"), path = require("path");
const SITE = process.argv[2] || path.join(__dirname, "..", "site");
const M = JSON.parse(fs.readFileSync(path.join(SITE, "market.json"), "utf8"));
const S = M.snapshot, wk = M.weeks, last = wk[wk.length - 1], prev = wk[wk.length - 2];
const BASE = "https://boatandberth.com";
const UTM = "?utm_source=marketwatch&utm_medium=email&utm_campaign=" + last.week;
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const eur = v => v == null ? "–" : "€" + Math.round(v).toLocaleString("en-GB");
const num = v => v == null ? "–" : Math.round(v).toLocaleString("en-GB");
const pct = v => v == null ? "–" : v.toFixed(1).replace(/\.0$/, "") + "%";
const day = s => new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const ch = (a, b) => b == null ? "" : a > b ? `up from ${num(b)}` : a < b ? `down from ${num(b)}` : "same as last week";
const SLUG = { gr: "greece", hr: "croatia", tr: "turkey", it: "italy", es: "spain", fr: "france" };
const C = M.countries.filter(c => c.n >= 30 && c.mono.median);
const cheap = C.slice().sort((a, b) => a.mono.median - b.mono.median);
const top = C.filter(c => c !== cheap[0] && c !== cheap[cheap.length - 1]).sort((a, b) => b.new30 - a.new30)[0] || C[0];
const cutters = M.models.filter(m => m.cutShare != null).sort((a, b) => b.cutShare - a.cutShare).slice(0, 2);
const topModels = M.models.slice(0, 25);
const focus = topModels[(wk.length - 1) % topModels.length];
const yr = focus.byYear.filter(r => r.median);
const moves = [
  `<b>${esc(top.name)}</b> had the most new listings this month (${num(top.new30)}); its median monohull asks ${eur(top.mono.median)}.`,
  `<b>${esc(cheap[0].name)}</b> is still the cheapest market for a monohull (median ${eur(cheap[0].mono.median)}), <b>${esc(cheap[cheap.length - 1].name)}</b> the dearest (${eur(cheap[cheap.length - 1].mono.median)}).`,
  cutters.length ? `Most price cuts by model: <b>${esc(cutters[0].name)}</b> (${pct(cutters[0].cutShare)} of boats cut since we started following them)${cutters[1] ? ` and <b>${esc(cutters[1].name)}</b> (${pct(cutters[1].cutShare)})` : ""}.` : null
].filter(Boolean);
const blue = "#2A5C8A", deep = "#13293D", soft = "#4F677C", line = "#CFDCE6", paper = "#EAF2F7", orange = "#E8793A";
const tile = (label, value, sub) => `<td width="50%" style="padding:6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid ${line};border-radius:10px"><tr><td style="padding:12px 14px;font-family:Arial,Helvetica,sans-serif"><div style="font-size:12px;color:${soft}">${label}</div><div style="font-size:24px;font-weight:bold;color:${deep};line-height:1.3">${value}</div><div style="font-size:12px;color:${soft}">${sub}</div></td></tr></table></td>`;
const maxY = Math.max(...yr.map(r => r.median), 1);
const bars = yr.map(r => `<tr><td style="font-family:Arial,sans-serif;font-size:13px;color:${deep};padding:4px 8px 4px 0;white-space:nowrap" width="90">${esc(r.years)}</td><td style="padding:4px 0"><table role="presentation" cellpadding="0" cellspacing="0" width="${Math.max(8, Math.round(100 * r.median / maxY))}%"><tr><td style="background:${blue};height:14px;border-radius:3px;font-size:0;line-height:0">&nbsp;</td></tr></table></td><td style="font-family:Arial,sans-serif;font-size:13px;font-weight:bold;color:${deep};padding:4px 0 4px 8px;white-space:nowrap" width="80" align="right">${eur(r.median)}</td></tr>`).join("");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Market Watch, week to ${day(last.week)}</title></head>
<body style="margin:0;padding:0;background:${paper}">
<div style="display:none;max-height:0;overflow:hidden">${num(last.new)} new listings, ${num(last.removed)} boats sold or withdrawn and ${num(last.cuts)} price cuts across the Med this week.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td style="background:${deep};border-radius:12px 12px 0 0;padding:18px 22px;font-family:Georgia,serif;color:#ffffff"><span style="font-size:20px;font-weight:bold">Boat <span style="color:${orange}">&amp;</span> Berth</span><span style="float:right;font-family:Arial,sans-serif;font-size:12px;color:#C9D8E4;line-height:26px">Market Watch · ${day(last.week)}</span></td></tr>
<tr><td style="background:#ffffff;padding:24px 22px 8px;font-family:Arial,Helvetica,sans-serif;color:${deep}">
<h1 style="margin:0 0 6px;font-family:Georgia,serif;font-size:26px;line-height:1.2">${num(last.cuts)} Med sailboats cut their price this week</h1>
<p style="margin:0;font-size:15px;line-height:1.55;color:${soft}">The Mediterranean sailboat market in three minutes, from the asking prices of ${num(S.active)} boats for sale.</p>
</td></tr>
<tr><td style="background:#ffffff;padding:8px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr>${tile("Boats for sale", num(last.active), prev ? (last.active >= prev.active ? "+" : "") + num(last.active - prev.active) + " on the week" : "")}${tile("Median monohull", eur(S.medianMono), "catamaran " + eur(S.medianMulti))}</tr>
<tr>${tile("New listings", num(last.new), ch(last.new, prev && prev.new))}${tile("Left the market", num(last.removed), last.provisional ? "so far this week" : ch(last.removed, prev && prev.removed))}</tr>
</table></td></tr>
<tr><td style="background:#ffffff;padding:16px 22px 6px;font-family:Arial,Helvetica,sans-serif;color:${deep}">
<h2 style="margin:0 0 8px;font-family:Georgia,serif;font-size:19px">Three things that moved</h2>
<ul style="margin:0;padding-left:20px;font-size:15px;line-height:1.6">${moves.map(m => `<li style="margin:0 0 6px">${m}</li>`).join("")}</ul>
</td></tr>
<tr><td style="background:#ffffff;padding:16px 22px 6px;font-family:Arial,Helvetica,sans-serif;color:${deep}">
<h2 style="margin:0 0 4px;font-family:Georgia,serif;font-size:19px">In close-up: ${esc(focus.name)}</h2>
<p style="margin:0 0 10px;font-size:15px;line-height:1.55;color:${soft}">${num(focus.n)} for sale, built ${focus.yearFrom}–${focus.yearTo}, median ${eur(focus.median)}. Most are in ${focus.countries.slice(0, 2).map(c => esc(c.name)).join(" and ")}.</p>
${yr.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${bars}</table><p style="margin:6px 0 0;font-size:12px;color:${soft}">Median asking price by build year.</p>` : ""}
<p style="margin:10px 0 0;font-size:14px;color:${soft}">Know someone shopping for a ${esc(focus.name)}? Forward this to them.</p>
<p style="margin:12px 0 0"><a href="${BASE}/models/${focus.slug}.html${UTM}" style="color:${blue};font-weight:bold;font-size:15px">See the ${esc(focus.name)} page ›</a></p>
</td></tr>
<tr><td style="background:#ffffff;padding:18px 22px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${blue};border-radius:8px"><a href="${BASE}/market/${UTM}" style="display:inline-block;padding:12px 20px;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none">The full Market Index ›</a></td></tr></table>
</td></tr>
<tr><td style="background:${paper};border:1px solid ${line};padding:16px 22px;font-family:Arial,Helvetica,sans-serif;color:${deep}">
<b style="font-size:15px">Which ${num(last.cuts)} boats cut their price?</b>
<p style="margin:4px 0 8px;font-size:14px;line-height:1.5;color:${soft}">The Boat &amp; Berth app shows them, ranks every boat for sale against your budget and gives each a fair-price estimate.</p>
<a href="${BASE}/app/${UTM}" style="color:${blue};font-weight:bold;font-size:14px">Get the app for Android or iPhone ›</a>
</td></tr>
<tr><td style="padding:16px 22px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:${soft}">
Figures are asking prices from public listings, including VAT, not sale prices. <a href="${BASE}/market/methodology.html" style="color:${soft}">How we measure</a>.<br>
You are getting this because you signed up for Market Watch at boatandberth.com. <a href="{{ unsubscribe }}" style="color:${soft}">Unsubscribe</a>.<br>
Boat &amp; Berth · boatandberth.com
</td></tr>
</table></td></tr></table>
</body></html>
`;
const out = path.join(SITE, "newsletter", "issues", last.week + ".html");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out.replace(/\.html$/, "-email.html"), html);   // paste this one into Brevo
fs.writeFileSync(out, html.replace(/You are getting this because[\s\S]*?Unsubscribe<\/a>\./, `This is the web copy of Market Watch. <a href="${BASE}/newsletter/" style="color:${soft}">Get it free every Thursday</a>.`).replace("<head>", '<head><meta name="robots" content="noindex"><base target="_top">'));
console.log("newsletter written:", path.relative(SITE, out), "subject: " + num(last.cuts) + " Med sailboats cut their price this week (typical cut " + pct(S.avgCut) + ")");
