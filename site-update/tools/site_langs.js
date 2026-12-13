// Makes the website's language pages (/de/, /fr/, /it/, /es/, /nl/, /el/) from the English app page site/app/index.html
// (v0.218: the English app page moved from / to /app/; / is now the market home made by tools/site_market.js),
// using the translations already in its script (T), so search engines can find every language.
// Also writes the hreflang links into every page and the sitemap. Run: node tools/site_langs.js
const fs = require("fs"), path = require("path");
const SITE = path.join(__dirname, "..", "site"), BASE = "https://boatandberth.com/";
const LANGS = ["en", "de", "fr", "it", "es", "nl", "el"];
const META = {
  en: { title: "Boat &amp; Berth: find, buy and keep a sailboat in the Mediterranean",
    desc: "Find a used sailboat for sale in Greece, Croatia, Turkey, Cyprus, Malta, Italy, Spain and France, buy it well and keep it right. An app for Android and iPhone, free to use.", locale: "en_GB" },
  de: { title: "Boat &amp; Berth: ein Segelboot im Mittelmeer finden, kaufen und pflegen",
    desc: "Gebrauchte Segelboote zum Verkauf in Griechenland, Kroatien, der Türkei, Zypern, Malta, Italien, Spanien und Frankreich finden, gut kaufen und richtig pflegen. Eine App für Android und iPhone, kostenlos nutzbar.", locale: "de_DE" },
  fr: { title: "Boat &amp; Berth : trouver, acheter et entretenir un voilier en Méditerranée",
    desc: "Trouvez un voilier d'occasion à vendre en Grèce, en Croatie, en Turquie, à Chypre, à Malte, en Italie, en Espagne et en France, achetez-le au juste prix et entretenez-le bien. Une application pour Android et iPhone, gratuite.", locale: "fr_FR" },
  it: { title: "Boat &amp; Berth: trovare, comprare e mantenere una barca a vela nel Mediterraneo",
    desc: "Trova una barca a vela usata in vendita in Grecia, Croazia, Turchia, Cipro, Malta, Italia, Spagna e Francia, comprala bene e mantienila al meglio. Un'app per Android e iPhone, gratuita.", locale: "it_IT" },
  es: { title: "Boat &amp; Berth: encontrar, comprar y mantener un velero en el Mediterráneo",
    desc: "Encuentra un velero de segunda mano en venta en Grecia, Croacia, Turquía, Chipre, Malta, Italia, España y Francia, cómpralo bien y mantenlo a punto. Una app para Android e iPhone, gratuita.", locale: "es_ES" },
  nl: { title: "Boat &amp; Berth: een zeilboot in de Middellandse Zee vinden, kopen en onderhouden",
    desc: "Vind een tweedehands zeilboot te koop in Griekenland, Kroatië, Turkije, Cyprus, Malta, Italië, Spanje en Frankrijk, koop hem goed en onderhoud hem goed. Een app voor Android en iPhone, gratis te gebruiken.", locale: "nl_NL" },
  el: { title: "Boat &amp; Berth: βρείτε, αγοράστε και φροντίστε ένα ιστιοπλοϊκό στη Μεσόγειο",
    desc: "Βρείτε μεταχειρισμένο ιστιοπλοϊκό προς πώληση σε Ελλάδα, Κροατία, Τουρκία, Κύπρο, Μάλτα, Ιταλία, Ισπανία και Γαλλία, αγοράστε το έξυπνα και φροντίστε το σωστά. Εφαρμογή για Android και iPhone, δωρεάν.", locale: "el_GR" },
};
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = l => BASE + (l === "en" ? "app/" : l + "/");

let src = fs.readFileSync(path.join(SITE, "app", "index.html"), "utf8");
// the translations: the object literal after "var T =" in the page script
const tStart = src.indexOf("var T = {") + "var T = ".length;
let depth = 0, i = tStart;
for (; i < src.length; i++) { if (src[i] === "{") depth++; else if (src[i] === "}") { depth--; if (!depth) break; } }
const T = Function("return " + src.slice(tStart, i + 1))();

// alternates block, kept between markers so the script can be run again
const alt = "<!--hreflang-->\n" + LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join("\n") +
  `\n<link rel="alternate" hreflang="x-default" href="${url("en")}">\n<!--/hreflang-->`;
function setHead(html, l) {
  const m = META[l];
  html = html.replace(/<html lang="[a-z]+">/, `<html lang="${l}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${m.title}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(m.desc)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(m.desc)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url(l)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url(l)}">`);
  html = html.replace(/<meta property="og:locale" content="[^"]*">\n?/, "")
    .replace(/(<meta property="og:type"[^>]*>)/, `$1\n<meta property="og:locale" content="${m.locale}">`);
  html = html.replace(/<!--hreflang-->[\s\S]*?<!--\/hreflang-->/, "");
  html = html.replace(/(<link rel="canonical"[^>]*>)/, `$1\n${alt}`);
  return html.replace(/\n\n+(<!--hreflang-->)/, "\n$1");
}

src = setHead(src, "en");
fs.writeFileSync(path.join(SITE, "app", "index.html"), src);

for (const l of LANGS.slice(1)) {
  const D = T[l]; let h = setHead(src, l), missing = [];
  // texts of elements marked data-t
  h = h.replace(/(<(\w+)\b[^>]*\sdata-t="(\w+)"[^>]*>)([^<]*)(<\/\2>)/g, (all, open, tag, k, txt, close) => {
    if (D[k] === undefined) { missing.push(k); return all; }
    return open + esc(D[k]) + close;
  });
  // screenshots and their descriptions
  h = h.replace(/<img([^>]*)\sdata-shot="(\w+)"([^>]*)>/g, (all, a, shot, b) => {
    let tag = all.replace(/src="\.\.\/img\/\w+-en\.webp"/, `src="../img/${shot}-${l}.webp"`);
    const k = (tag.match(/data-alt="(\w+)"/) || [])[1];
    if (k && D[k]) tag = tag.replace(/\salt="[^"]*"/, ` alt="${esc(D[k])}"`);
    return tag;
  });
  // the page lives one folder down: shared files are one level up
  // v0.218: the English app page already lives one folder down (/app/), so shared paths are already "../"; only the
  // country guides are per language: "../guides/" (English) becomes "guides/" (this language's own guides)
  h = h.replace(/href="\.\.\/guides\//g, 'href="guides/');
  // structured data: the organisation and app stay on the English page; each page gets its own FAQ
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, "");
  const qs = []; for (let n = 1; D["q" + n]; n++) qs.push({ "@type": "Question", name: D["q" + n], acceptedAnswer: { "@type": "Answer", text: D["a" + n] } });
  if (qs.length) h = h.replace(/(<link rel="icon")/, '<script type="application/ld+json">\n' + JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: l, mainEntity: qs }) + '\n</script>\n$1');
  fs.mkdirSync(path.join(SITE, l), { recursive: true });
  fs.writeFileSync(path.join(SITE, l, "index.html"), h);
  console.log(l, "written", missing.length ? "missing: " + missing.join(",") : "");
}

// sitemap with the language alternates
const today = new Date().toISOString().slice(0, 10);
const altx = LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${url(l)}"/>`).join("\n") +
  `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${url("en")}"/>`;
let sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;
sm += `  <url>\n    <loc>${BASE}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>1.0</priority>\n  </url>\n`;
for (const l of LANGS) sm += `  <url>\n    <loc>${url(l)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${l === "en" ? "1.0" : "0.9"}</priority>\n${altx}\n  </url>\n`;
const GUIDES = ["", "greece.html", "croatia.html", "turkey.html", "cyprus.html", "malta.html", "italy.html", "spain.html", "france.html"];
const gurl = (l, g) => url(l) + "guides/" + g;
for (const g of GUIDES) {
  const ga = LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${gurl(l, g)}"/>`).join("\n") + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${gurl("en", g)}"/>`;
  for (const l of LANGS) sm += `  <url>\n    <loc>${gurl(l, g)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>0.8</priority>\n${ga}\n  </url>\n`;
}
for (const p of ["privacy.html", "terms.html", "modes/", "modes/privacy.html", "modes-phone/", "modes-phone/privacy.html"]) sm += `  <url>\n    <loc>${BASE}${p}</loc>\n    <lastmod>${p.indexOf("modes") >= 0 || p === "privacy.html" ? "2026-12-01" : "2026-11-13"}</lastmod>\n    <priority>0.3</priority>\n  </url>\n`;
// v0.218 market, model and tools pages (English only for now), made by tools/site_market.js and tools/site_tools.js
for (const dir of ["market", "market/pulse", "models", "tools", "newsletter"]) {
  const d = path.join(SITE, dir); if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter(f => f.endsWith(".html")).sort()) {
    const loc = BASE + dir + "/" + (f === "index.html" ? "" : f), mod = fs.statSync(path.join(d, f)).mtime.toISOString().slice(0, 10);
    sm += `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${mod}</lastmod>\n    <priority>${dir === "market" && f === "index.html" ? "0.9" : "0.7"}</priority>\n  </url>\n`;
  }
}
fs.writeFileSync(path.join(SITE, "sitemap.xml"), sm + "</urlset>\n");
console.log("sitemap written");
