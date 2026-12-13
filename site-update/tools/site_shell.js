// Adds the website's main links (Market, Countries, Models, Guides, Learn, Weekly, The app) to pages made by other
// scripts: the country guides (tools/site_guides.js, 7 languages). Run after site_guides.js. Safe to run again.
// Run: node tools/site_shell.js <site dir>
const fs = require("fs"), path = require("path");
const SITE = process.argv[2] || path.join(__dirname, "..", "site");
const NAV = '<!--gnav--><nav class="gnav" aria-label="Main"><a href="/market/">Market</a><a href="/market/countries.html">Countries</a><a href="/models/">Models</a><a href="/guides/">Guides</a><a href="/tools/">Learn</a><a href="/market/pulse/">Weekly</a><a class="ga" href="/app/">The app</a></nav><!--/gnav-->';
const CSS = '<!--gcss--><style>.gnav{display:flex;gap:2px;margin-left:auto;margin-right:10px}.gnav a{color:#fff;text-decoration:none;font-weight:600;font-size:.93rem;padding:8px 9px;border-radius:8px;white-space:nowrap}.gnav a:hover{background:#1E3B55}.gnav a.ga{background:#E8793A;color:#13293D;margin-left:6px}.gnav a.ga:hover{background:#f08c52}.gnav a.gm{border:1px solid #3B5B78;margin-left:6px}@media (max-width:1240px){.gnav{display:none}}</style><!--/gcss-->';
let n = 0;
const files = [];
const add = d => { if (fs.existsSync(d)) fs.readdirSync(d).filter(f => f.endsWith(".html")).forEach(f => files.push(path.join(d, f))); };
add(path.join(SITE, "guides"));
for (const l of ["de", "fr", "it", "es", "nl", "el"]) add(path.join(SITE, l, "guides"));
for (const f of files) {
  let h = fs.readFileSync(f, "utf8");
  h = h.replace(/<!--gnav-->[\s\S]*?<!--\/gnav-->/, "").replace(/<!--gcss-->[\s\S]*?<!--\/gcss-->/, "");
  h = h.replace(/(<\/a>)(\s*<label class="lang">)/, `$1\n    ${NAV}$2`).replace("</head>", CSS + "\n</head>");
  fs.writeFileSync(f, h); n++;
}
console.log("main links added to", n, "guide pages");
