// Shared page frame of the website's generated pages (header, menu, footer, app buttons, newsletter box).
// Used by tools/site_market.js and tools/site_tools.js. Reads site/market.json for the date stamp and footer links.
const fs = require("fs"), path = require("path");
const SITE = process.argv[2] || path.join(__dirname, "..", "site");
const M = JSON.parse(fs.readFileSync(path.join(SITE, "market.json"), "utf8"));
const BASE = "https://boatandberth.com/";
const PLAY = "https://play.google.com/store/apps/details?id=com.boatandberth.app&referrer=utm_source%3Dwebsite%26utm_medium%3Dmarket";
const APPLE = "https://apps.apple.com/app/apple-store/id6839174787?pt=129870544&ct=website-market&mt=8";
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = v => v == null ? "–" : Math.round(v).toLocaleString("en-GB");
const longDate = s => new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const DATA = longDate(M.dataDate), S = M.snapshot;
const write = (site, rel, html) => { const p = path.join(site, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); };
// ---------- page frame ----------
const NAV = [["/market/", "Market"], ["/market/countries.html", "Countries"], ["/models/", "Models"], ["/guides/", "Guides"], ["/tools/", "Learn"], ["/market/pulse/", "Weekly"]];
function page({ rel, title, desc, h1, lead, crumbs, body, type = "article", stamp = true, current, side, ld }) {
  const url = BASE + rel.replace(/index\.html$/, "");
  const graph = [].concat(ld || []);
  if (crumbs && crumbs.length > 1) graph.push({ "@type": "BreadcrumbList", itemListElement: crumbs.map(([h, t], i) => ({ "@type": "ListItem", position: i + 1, name: t, item: h ? BASE + h.replace(/^\//, "") : url })) });
  const ldTag = graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>\n` : "";
  const nav = NAV.map(([h, t]) => `<a href="${h}"${current === h ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}img/share-1200x630.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/css/site.css">
${ldTag}</head>
<body>
<header class="bar"><div class="wrap">
<a class="logo" href="/" aria-label="Boat &amp; Berth home"><img src="/img/logo-white.svg" width="164" height="38" alt="Boat &amp; Berth"></a>
<nav class="nav" aria-label="Main">${nav}<a class="get" href="/app/">The app</a></nav>
<a class="get mget" href="/app/">The app</a><details class="menu"><summary>Menu</summary><div>${nav}<a class="get" href="/app/">The app</a></div></details>
</div></header>
<main>
<div class="head${side ? " hs" : ""}"><div class="wrap"><div class="hl">
${crumbs ? `<div class="crumbs">${crumbs.map(([h, t]) => h ? `<a href="${h}">${esc(t)}</a>` : esc(t)).join(" › ")}</div>` : ""}
<h1>${esc(h1)}</h1>
${lead ? `<p class="lead">${lead}</p>` : ""}
${stamp ? `<div class="stamp"><i></i>Asking prices · ${DATA}</div>` : ""}
</div>${side ? `<div class="hr">${side}</div>` : ""}</div></div>
<div class="wrap">
${body}
</div>
</main>
${footer()}
</body>
</html>
`;
}
function footer() {
  return `<footer><div class="wrap">
<div class="cols">
<div><h4>Market</h4><a href="/market/">Med Sailboat Market Index</a><a href="/market/countries.html">Countries</a><a href="/market/pulse/">Weekly Market Pulse</a><a href="/market/methodology.html">How we measure</a><a href="/market/press.html">Press and creators</a></div>
<div><h4>Models</h4><a href="/models/">All model pages</a>${M.models.slice(0, 4).map(m => `<a href="/models/${m.slug}.html">${esc(m.name)}</a>`).join("")}</div>
<div><h4>Guides and tools</h4><a href="/guides/">Country guides</a><a href="/tools/vhf-radio.html">VHF radio trainer</a><a href="/tools/vhf-questions.html">VHF radio test</a><a href="/tools/skipper-cards.html">Skipper's cards</a><a href="/tools/first-year-costs.html">First-year costs</a></div>
<div><h4>Boat &amp; Berth</h4><a href="/app/">The app</a><a href="/modes-phone/">Launchers for phones</a><a href="/modes/">Launchers for tablets</a><a href="/privacy.html">Privacy policy</a><a href="/terms.html">Disclaimers and terms</a><a href="mailto:info@boatandberth.com">Contact</a></div>
</div>
<p class="legal">© 2026 Boat &amp; Berth. Market figures are asking prices from public listings, not sale prices. General information, not financial or professional advice.</p>
</div></footer>`;
}
const STORE_ICONS = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3.5v17l9.2-8.5L4 3.5z" fill="#2A5C8A"/><path d="M13.2 12 4 20.5l12.3-6.7L13.2 12z" fill="#E8793A"/><path d="M13.2 12 16.3 10.2 20 12.3l-3.7 1.5L13.2 12z" fill="#13293D"/><path d="M4 3.5 13.2 12l3.1-1.8L4 3.5z" fill="#4F8BC2"/></svg>',
  apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#13293D" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8C7 7.4 5.6 8.3 4.8 9.7c-1.6 2.8-.4 6.9 1.2 9.1.8 1.1 1.7 2.3 2.8 2.3s1.6-.7 3-.7 1.8.7 3 .7 2-1.1 2.7-2.2c.9-1.3 1.2-2.5 1.2-2.6-.1 0-2.3-.9-2.3-3.7zM14.2 5.9c.6-.8 1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.3z"/></svg>'
};
const stores = () => `<div class="stores"><a class="store" href="${esc(PLAY)}">${STORE_ICONS.play}<span><small>Get it on</small>Google Play</span></a><a class="store" href="${esc(APPLE)}">${STORE_ICONS.apple}<span><small>Download on the</small>App Store</span></a></div>`;
const cta = (h, p) => `<aside class="upsell"><div><b>${esc(h)}</b><p>${p}</p></div><div class="ul"><a href="/app/">About the app</a>${stores()}<span class="qrbox"><img src="/img/qr-app.svg" width="76" height="76" alt="QR code to install the app"><small>Scan to install on your phone</small></span></div></aside>`;
const BREVO = "https://48458af6.sibforms.com/serve/MUIFAFItUmTBLoXGVKcjsyaYEK_vbzVDNMsfH7XHbn7FxookAIJaRQ2rD0HRp1qNSexUID7zUhOF9apUYjwPpALRmg_PkqrXcwsl6kb9Sw7UMvljIfJGZqfR1gwRd1K3sC92gLL6CiTEyJAcCon7p5nVPMzez9Wmo46xscsy2DzsyT-nytm_gEEdxks3cLAmXg6lMTrJBE32doHGoA==";
// Market Watch sign-up: posts to the Brevo form "Market Watch sign-up (website)" (list Market Watch, double opt-in);
// Brevo then shows /newsletter/check-your-email.html and, after the link in the email, /newsletter/welcome.html
const news = () => `<section class="news" id="newsletter"><h2>Market Watch, every Thursday</h2><p>One email a week on the Mediterranean sailboat market: new listings, price cuts, boats leaving the market and one model in close-up. A three-minute read.</p>
<form method="post" action="${BREVO}"><input type="email" name="EMAIL" required autocomplete="email" placeholder="Your email" aria-label="Your email"><input type="text" name="email_address_check" value="" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px"><input type="hidden" name="locale" value="en"><input type="hidden" name="html_type" value="simple"><button type="submit">Sign me up</button></form>
<p class="fine">Free. We email you a link to confirm. One email a week, unsubscribe with one click. Your email is kept by our mailing service, Brevo (EU), and used only to send Market Watch. <a href="/privacy.html">Privacy policy</a>.</p></section>`;
const modesBox = () => `<aside class="modesban"><div class="wrap"><div class="mbtext"><span class="mbk">Also from us · Android</span><h2>Modes: a calm home screen for your phone or tablet</h2><p>One screen for each thing you do. Sail shows wind, tide and a man-overboard button, with a red night screen for watches. Focus, Kids and Cooking for life ashore.</p><p class="mbbtn"><a href="/modes-phone/">Modes for phones ›</a><a href="/modes/">Modes for tablets ›</a></p></div><div class="mbpics" aria-hidden="true"><img class="mbtab" src="/modes/img/sail-640.webp" width="640" height="400" alt="" loading="lazy"><img class="mbph" src="/modes-phone/img/sail-in-harbour-night.webp" width="540" height="960" alt="" loading="lazy"><img class="mbph2" src="/modes-phone/img/focus.webp" width="540" height="960" alt="" loading="lazy"></div></div></aside>`;
const ORG = { "@type": "Organization", name: "Boat & Berth", url: BASE };
module.exports = { ORG, modesBox, page, footer, stores, cta, news, write, PLAY, APPLE, BASE, esc };
