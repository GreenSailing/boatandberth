// Makes the website's free tools from the app's own data: tools/ (index), tools/vhf-questions.html (all 100 questions,
// free in the app too), tools/skipper-cards.html (15 of the 33 cards; the full set is in the app), tools/first-year-costs.html
// (a simpler version of the app's first-year calculator). English only for now.
// Run: node tools/site_tools.js <site dir> <app data dir>
const fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = process.argv[2], DATA = process.argv[3];
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(path.join(DATA, f), "utf8"), ctx);
["vhf-quiz.js", "cards-skipper.js", "card-art.js", "costs-greece.js", "countries/_common.js"].forEach(load);
const greekCosts = ctx.BB.costs;
fs.readdirSync(path.join(DATA, "countries")).filter(f => /^[a-z]{2}\.js$/.test(f)).forEach(f => load("countries/" + f));
const BB = ctx.BB;
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// reuse the page frame of the market pages
const frame = require("./site_frame.js");
const PLAY = frame.PLAY;

// ---------- VHF questions ----------
const TOPIC = { channels: "Channels", power: "Power and range", dsc: "DSC", distress: "Distress", urgency: "Urgency", safety: "Safety", procedure: "Procedure", equipment: "Equipment", gmdss: "GMDSS", med: "Mediterranean", greece: "Greece" };
function vhf() {
  const ALL = BB.vhfQuiz.items, topics = [...new Set(ALL.map(q => q.t))];
  // a fixed sample of 30 spread over the topics; each test draws 20 of them. The full bank stays in the app.
  const Q = []; for (let k = 0; Q.length < 30 && k < ALL.length; k++) topics.forEach(t => { const x = ALL.filter(q => q.t === t)[k]; if (x && Q.length < 30) Q.push(x); });
  const data = JSON.stringify(Q.map(q => ({ q: q.q, o: q.o, a: q.a, why: q.why }))).replace(/</g, "\\u003c");
  const body = `<div class="sec narrow" style="max-width:820px">
<div class="vstart" id="vstart"><h2>Take the 20-question test</h2><p>Channels, DSC, Mayday, Pan-Pan and Sécurité. One question at a time, with the reason for every answer and your score at the end. About five minutes.</p>
<p><button type="button" class="btn" id="vgo">Start the test ›</button></p>
<p class="small muted">The Boat &amp; Berth app holds the full bank of ${ALL.length} questions, five times as many, plus a working practice radio.</p></div>
<div class="vtest" id="vtest" hidden><div class="vprog"><span id="vn"></span><span id="vr"></span></div><div class="vbar"><i id="vb"></i></div><div class="quiz"><div class="q" id="vq"></div></div><p><button type="button" class="btn" id="vnext" hidden>Next ›</button></p></div>
<div class="vend" id="vend" hidden><h2 id="vscore"></h2><p id="vmsg"></p><p><button type="button" class="btn alt" id="vagain">Take another test</button> <a class="btn alt" href="/tools/vhf-radio.html">Try the practice radio</a></p></div>
<a class="radiopromo" href="/tools/vhf-radio.html"><img src="/img/learn-vhf.webp" width="540" height="318" alt="The practice VHF radio with DSC" loading="lazy"><span><b>Now try it on a working radio</b>A practice VHF with DSC in your browser: switch on, set squelch, pick a channel, press to talk. Two scenarios here, a radio check and a Mayday; the other ten are free in the app. <u>Open the radio ›</u></span></a>
<div class="method"><b>For training only.</b> Questions written for Boat &amp; Berth, not taken from any exam bank. Check the official procedures and your course material before you rely on them.</div>
${frame.cta(`All ${ALL.length} questions are in the app`, `Practise by topic, retake the ones you missed, and use the VHF radio with DSC offline. Free to use, with in-app purchases for extras.`)}
${frame.news()}
</div>
<script>
(function(){var Q=${data},T=[],i=0,r=0,$=function(x){return document.getElementById(x)},e=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")};
function start(){T=Q.slice().sort(function(){return Math.random()-.5}).slice(0,20);i=0;r=0;$("vstart").hidden=true;$("vend").hidden=true;$("vtest").hidden=false;show()}
function show(){var q=T[i];$("vn").textContent="Question "+(i+1)+" of "+T.length;$("vr").textContent=r+" right";$("vb").style.width=(i/T.length*100)+"%";$("vnext").hidden=true;
$("vq").innerHTML="<h3>"+e(q.q)+"</h3><div class=opts>"+q.o.map(function(o,j){return "<button type=button data-j="+j+">"+e(o)+"</button>"}).join("")+"</div><p class=why hidden><b>"+e(q.o[q.a])+".</b> "+e(q.why)+"</p>";
$("vq").querySelectorAll("button").forEach(function(b){b.onclick=function(){if($("vq").dataset.done==i)return;$("vq").dataset.done=i;var j=+b.dataset.j;if(j===q.a){r++;b.classList.add("ok")}else{b.classList.add("no");$("vq").querySelector('[data-j="'+q.a+'"]').classList.add("ok")}$("vq").querySelector(".why").hidden=false;$("vr").textContent=r+" right";$("vnext").textContent=i<T.length-1?"Next ›":"See my score ›";$("vnext").hidden=false}})}
$("vnext").onclick=function(){i++;if(i<T.length){show();$("vtest").scrollIntoView({block:"start",behavior:"smooth"})}else end()};
function end(){$("vtest").hidden=true;$("vend").hidden=false;$("vscore").textContent="You scored "+r+" out of "+T.length;$("vmsg").textContent=r>=17?"Ready for the radio. Try a Mayday on the practice radio next.":r>=12?"Good. A little revision on the ones you missed and you are there.":"Worth another go. Read the reasons, then take a new test."}
$("vgo").onclick=start;$("vagain").onclick=start;$("vq").dataset.done=-1})();
</script>`;
  frame.write(SITE, "tools/vhf-questions.html", frame.page({ rel: "tools/vhf-questions.html", current: "/tools/", stamp: false, title: "VHF radio practice test: 20 SRC questions with answers | Boat & Berth",
    desc: `A free 20-question marine VHF radio test with explanations: channels, DSC, Mayday, Pan-Pan, Sécurité, procedure and GMDSS. Good revision for the SRC.`,
    ld: [{ "@type": "Quiz", name: "VHF radio test", about: "Marine VHF radio, DSC and distress, urgency and safety procedures", educationalLevel: "SRC (Short Range Certificate)", isAccessibleForFree: true, publisher: frame.ORG }], h1: "VHF radio test", lead: "Twenty questions on channels, DSC, Mayday, Pan-Pan and Sécurité, with the reason for every answer.", crumbs: [["/", "Home"], ["/tools/", "Learn"], [null, "VHF test"]], body }));
}

// ---------- Skipper's cards ----------
const ON_SITE = [7, 33, 10, 11, 13, 12, 14, 19, 26];   // the cards with full drawings
function cards() {
  const all = BB.cards.cards, pick = ON_SITE.map(n => all.find(c => c.n === n)).filter(Boolean);
  const art = n => (BB.cardArt[String(n)] || "").replace(/<svg /, '<svg class="art" ');
  const thumb = n => { const m = (BB.cardArt[String(n)] || "").match(/<svg[\s\S]*?<\/svg>/); return m ? m[0] : ""; };   // first drawing only, for the deck
  const body = `<div class="sec narrow" style="max-width:820px">
<p>${pick.length} of the ${all.length} revision cards in the Boat &amp; Berth app, the ones with full drawings: one screen each, in plain words. Good for Day Skipper and ICC revision, and for a refresher before the season.</p>
<div class="method"><b>Revision notes, not a course.</b> Rule terms follow the COLREGs and IALA buoyage. Check against the official regulations and your course material.</div>
<div class="cview" id="cview">
<div class="cbar"><button type="button" class="cprev" aria-label="Previous card">‹</button><span class="cpos"></span><button type="button" class="cnext" aria-label="Next card">›</button></div>
${pick.map(c => `<article class="cardx" id="card-${c.n}"><h2>${esc(c.title)}</h2><p class="sub">${esc(c.sub || "")}</p>${art(c.n) ? `<div class="art">${art(c.n)}</div>` : c.svg ? `<div class="art">${c.svg}</div>` : ""}${(c.sections || []).map(s => `<h4>${esc(s.h)}</h4>${s.table ? `<table class="t ctab"><tbody>${s.table.map(r => `<tr>${r.map((x, k) => k ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join("")}</tr>`).join("")}</tbody></table>` : s.steps ? `<ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : `<ul>${(s.items || []).map(i => `<li>${esc(typeof i === "string" ? i : i.t || "")}</li>`).join("")}</ul>`}`).join("")}${c.tip ? `<p class="ctip"><b>Remember.</b> ${esc(c.tip)}</p>` : ""}${c.med ? `<p class="ctip med"><b>In the Mediterranean.</b> ${esc(c.med)}</p>` : ""}</article>`).join("")}
</div>
<h2>The deck</h2><p class="small muted">${pick.length} cards free here. The other ${all.length - pick.length} are in the app.</p>
<div class="deck">${pick.map((c, i) => `<a class="dtile" href="#card-${c.n}" data-n="${c.n}"><span class="dn">${i + 1}</span>${art(c.n) ? `<span class="dart">${thumb(c.n)}</span>` : `<span class="dart none">${esc(c.title)}</span>`}<b>${esc(c.title)}</b></a>`).join("")}
</div>
<div class="lockbox"><b>${all.length - pick.length} more cards in the app</b><p>${all.filter(c => !ON_SITE.includes(c.n)).map(c => `<span>${esc(c.title)}</span>`).join("")}</p></div>
<script>(function(){var A=[].slice.call(document.querySelectorAll("#cview .cardx")),T=[].slice.call(document.querySelectorAll(".dtile[data-n]")),pos=document.querySelector(".cpos"),i=0;document.getElementById("cview").classList.add("js");
function show(k,scroll){i=(k+A.length)%A.length;A.forEach(function(a,j){a.hidden=j!==i});T.forEach(function(t,j){t.classList.toggle("on",j===i)});pos.textContent=(i+1)+" of "+A.length;if(scroll)document.getElementById("cview").scrollIntoView({behavior:"smooth",block:"start"});history.replaceState(null,"","#"+A[i].id)}
document.querySelector(".cprev").onclick=function(){show(i-1)};document.querySelector(".cnext").onclick=function(){show(i+1)};
T.forEach(function(t,j){t.onclick=function(e){e.preventDefault();show(j,true)}});
document.addEventListener("keydown",function(e){if(e.target.tagName==="INPUT")return;if(e.key==="ArrowRight")show(i+1);if(e.key==="ArrowLeft")show(i-1)});
var h=A.findIndex(function(a){return "#"+a.id===location.hash});show(h<0?0:h)})();</script>
${frame.cta(`All ${all.length} cards, with a test-me mode`, `The app has the full set: weather, sound signals, lights, safety, sail trim, mooring, engine checks, passage planning, tides and chartwork, with a test-me mode. The Skipper's cards are €4.99, or part of the Full plan.`)}
${frame.news()}
</div>`;
  frame.write(SITE, "tools/skipper-cards.html", frame.page({ rel: "tools/skipper-cards.html", current: "/tools/", stamp: false, title: "Free skipper's revision cards: COLREGs lights, shapes, buoyage, knots | Boat & Berth",
    desc: `${pick.length} free skipper's revision cards with drawings: rules of the road, sailing boats meeting, buoyage, navigation lights, day shapes, knots, points of sail and tides.`,
    h1: "Skipper's revision cards", lead: "Rules of the road, buoyage, lights, knots, points of sail and tides: one card each, with drawings.", crumbs: [["/", "Home"], ["/tools/", "Learn"], [null, "Skipper's cards"]], body }));
}

// ---------- First-year costs ----------
function costs() {
  const NAMES = { gr: "Greece", hr: "Croatia", tr: "Turkey", cy: "Cyprus", mt: "Malta", it: "Italy", es: "Spain", fr: "France" };
  const src = Object.assign({ gr: { costs: greekCosts, costsDate: "November 2026" } }, BB.countries);
  const C = {};
  for (const c of Object.keys(NAMES)) {
    const k = src[c] && src[c].costs; if (!k || !k.rows) continue;
    C[c] = { name: NAMES[c], made: k.made, fuel: k.fuelPerHour || [5, 7], rows: k.rows.map(r => {
      const o = r.options.find(x => x.recommended) || r.options[0];
      return { key: r.key, label: r.label, okey: o.key, lo: o.lo, hi: o.hi, hours: o.hours || null, choice: o.label };
    }).filter(r => r.okey !== "own") };
  }
  const body = `<div class="sec calc" style="max-width:820px">
<p>A first look at what a sailboat costs to keep for a year in each country: berth, winter, insurance, upkeep and running costs, scaled to your boat. Ranges from marina price lists, yards and owners' reports, not quotes.</p>
<div class="row2">
<div><label for="cc">Country</label><select id="cc">${Object.entries(C).map(([c, v]) => `<option value="${c}">${esc(v.name)}</option>`).join("")}</select></div>
<div><label for="len">Length (feet)</label><input id="len" type="number" min="20" max="80" value="38" inputmode="numeric"></div>
<div><label for="val">Boat's value (€)</label><input id="val" type="number" min="5000" step="1000" value="90000" inputmode="numeric"></div>
<div><label for="mo">Months afloat</label><select id="mo">${[3, 4, 5, 6, 7, 8, 9, 10, 12].map(m => `<option${m === 6 ? " selected" : ""}>${m}</option>`).join("")}</select></div>
</div>
<div class="card" style="margin-top:20px"><p class="muted small" style="margin:0">First year, estimated</p><p class="total" id="tot">–</p><p class="small muted" id="pm"></p></div>
<div class="tw"><table class="t"><thead><tr><th>Cost</th><th>Assumed</th><th>Range</th></tr></thead><tbody id="rows"></tbody></table></div>
<p class="small muted" id="note"></p>
<div class="method"><b>A rough guide.</b> Figures are for a typical boat of about 11 m (36 ft), scaled for length; insurance at 1.2–1.7% of value; diesel for about 100 engine hours. Country taxes on cruising boats (such as Greece's TEPAI) are not included here. Prices change during the year: ask the marina, yard and insurer for yours.</div>
${frame.cta("Your boat, your figures", "In the app you choose each line (marina or town quay, ashore or afloat for winter, your own prices), add the jobs a boat needs, and keep the real costs year by year once you own her.")}
${frame.news()}
</div>
<script>
var C=${JSON.stringify(C)};
(function(){function $(i){return document.getElementById(i);}function eur(v){return "€"+Math.round(v).toLocaleString("en-GB");}
function run(){var c=C[$("cc").value],ft=+$("len").value||36,val=+$("val").value||0,mo=+$("mo").value||6,lenM=ft*0.3048,k0=Math.max(0.7,Math.min(1.6,lenM/11)),lo=0,hi=0,h="";
c.rows.forEach(function(r){var k=r.key==="berth"?mo/6:(r.key==="winter"?(12-mo)/6:1);if((r.key==="berth"&&r.okey!=="quay")||r.key==="winter"||r.key==="anti"||r.key==="rig"||r.key==="misc")k*=k0;else if(r.key==="engine"||r.key==="safety"||r.key==="power")k*=Math.sqrt(k0);
var a=r.lo,b=r.hi;if(r.okey==="pct"){a=val*0.012;b=val*0.017;k=1;}else if(r.okey==="auto"){return;}else if(r.hours){a=r.hours*c.fuel[0]*k0;b=r.hours*c.fuel[1]*k0;}
a=Math.round((a||0)*k/10)*10;b=Math.round((b||0)*k/10)*10;if(r.key==="winter"&&mo>=12){return;}if(r.key==="anti"&&mo>=12){a+=400;b+=800;}lo+=a;hi+=b;
var lab=r.key==="berth"?"Berth, "+mo+" months afloat":(r.key==="winter"?"Winter, "+(12-mo)+" months":r.label);
h+="<tr><td>"+lab+"</td><td style=\\"white-space:normal;text-align:left;color:var(--soft);font-size:.88rem\\">"+(r.okey==="pct"?"1.2–1.7% of value":r.choice.replace(/ \\(recommended\\)/,""))+"</td><td>"+(a===b?eur(a):eur(a)+"–"+eur(b))+"</td></tr>";});
$("rows").innerHTML=h;$("tot").textContent=eur(lo)+"–"+eur(hi);$("pm").textContent="About "+eur(Math.round(lo/120)*10)+"–"+eur(Math.round(hi/120)*10)+" a month"+(val?", or "+Math.round(lo/val*100)+"–"+Math.round(hi/val*100)+"% of the boat's value":"")+".";$("note").textContent=c.name+": figures gathered "+(c.made?new Date(c.made+"T12:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric"}):"autumn 2026")+".";}
["cc","len","val","mo"].forEach(function(i){$(i).addEventListener("input",run);$(i).addEventListener("change",run);});run();})();
</script>`;
  frame.write(SITE, "tools/first-year-costs.html", frame.page({ rel: "tools/first-year-costs.html", current: "/tools/", stamp: false, title: "Sailboat ownership cost calculator: first year in the Mediterranean | Boat & Berth",
    desc: "Free calculator: berth, winter storage, insurance, antifouling, engine service and running costs of a sailboat for a year in Greece, Croatia, Turkey, Italy, Spain, France, Malta or Cyprus.",
    h1: "First-year costs of a sailboat", lead: "Berth, winter, insurance and upkeep for a year, by country and boat size.", crumbs: [["/", "Home"], ["/tools/", "Learn"], [null, "First-year costs"]], body }));
}

function index() {
  const t = [["/tools/vhf-radio.html", "VHF radio trainer", "A working practice radio with DSC, right in your browser.", "2 scenarios here. All 12 free in the app.", '<img src="/img/learn-vhf.webp" width="540" height="318" alt="" loading="lazy">'],
    ["/tools/vhf-questions.html", "VHF radio test", "Twenty questions on channels, DSC, Mayday, Pan-Pan and Sécurité, with the reason for every answer.", `20 here. All ${BB.vhfQuiz.items.length} in the app.`, '<svg viewBox="0 0 540 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A VHF test question"><rect width="540" height="250" fill="#EAF2F7"/><rect x="24" y="18" width="492" height="8" rx="4" fill="#CFDCE6"/><rect x="24" y="18" width="172" height="8" rx="4" fill="#E8793A"/><text x="24" y="56" font-family="Inter,sans-serif" font-size="14" fill="#4F677C">Question 7 of 20</text><text x="24" y="84" font-family="Caladea,serif" font-weight="700" font-size="21" fill="#13293D">Which channel is for distress, urgency and safety?</text><g font-family="Inter,sans-serif" font-size="16"><rect x="24" y="102" width="236" height="56" rx="10" fill="#fff" stroke="#CFDCE6"/><text x="44" y="136" fill="#13293D">Channel 06</text><rect x="280" y="102" width="236" height="56" rx="10" fill="#E3F2EA" stroke="#2E7D5B" stroke-width="2"/><text x="300" y="136" fill="#13293D" font-weight="600">Channel 16  ✓</text><rect x="24" y="170" width="236" height="56" rx="10" fill="#fff" stroke="#CFDCE6"/><text x="44" y="204" fill="#13293D">Channel 70</text><rect x="280" y="170" width="236" height="56" rx="10" fill="#fff" stroke="#CFDCE6"/><text x="300" y="204" fill="#13293D">Channel 72</text></g></svg>'],
    ["/tools/skipper-cards.html", "Skipper's revision cards", "Rules of the road, buoyage, lights, knots and tides, with drawings.", `${ON_SITE.length} here. All ${BB.cards.cards.length} in the app.`, '<img src="/img/learn-cards.webp" width="540" height="237" alt="" loading="lazy">'],
    ["/tools/first-year-costs.html", "First-year cost calculator", "What a sailboat costs to keep for a year in eight Mediterranean countries.", "In the app: worked out for your boat.", '<img src="/img/learn-costs.webp" width="540" height="265" alt="" loading="lazy">']];
  frame.write(SITE, "tools/index.html", frame.page({ rel: "tools/", current: "/tools/", stamp: false, title: "Free tools for sailors: VHF radio trainer, VHF test, skipper's cards, cost calculator | Boat & Berth",
    desc: "Free tools for sailors and boat buyers: a VHF radio trainer with DSC, a VHF test, skipper's revision cards and a first-year cost calculator for the Mediterranean.", h1: "Learn", lead: "Free tools for sailors, students and anyone buying a boat in the Med.", crumbs: [["/", "Home"], [null, "Learn"]],
    body: `<div class="sec"><div class="grid2 learn2">${t.map(([h, a, p, x, img]) => `<a class="lcard" href="${h}"><span class="pic">${img}</span><h3>${esc(a)}</h3><p>${esc(p)}</p><span class="inapp">${esc(x)}</span></a>`).join("")}</div>
${frame.cta("The full set is in the app", "All 12 radio scenarios, all 100 questions, all 33 cards, and running costs for the boat you are looking at. Free to use, with in-app purchases for extras.")}${frame.news()}</div>${frame.modesBox()}` }));
}

// ---------- the full VHF radio trainer (the app's vhf.html, free in the app since v0.216) ----------
function vhfRadio() {
  let h = fs.readFileSync(path.join(DATA, "..", "vhf.html"), "utf8");
  h = h.replace(/<script src="js\/(systembars|config|billing)\.js"><\/script>\n?/g, "")
    .replace(/<script>try \{ if \(window\.BB && BB\.billing[\s\S]*?<\/script>[^\n]*\n/, "\n")
    .replace(/<title>[^<]*<\/title>/, '<title>Free VHF radio simulator with DSC: practise a Mayday online | Boat &amp; Berth</title>\n<meta name="description" content="A free practice marine VHF radio with DSC in your browser: switch on, choose channels, send distress, urgency, safety and routine calls and hear the answers. Training for the SRC.">\n<link rel="canonical" href="https://boatandberth.com/tools/vhf-radio.html">')
    .replace('<p><a href="index.html#extras">‹ Extras</a></p>', '<p><a href="/tools/">‹ Learn</a> · <a href="/tools/vhf-questions.html">VHF test</a> · <a href="/">Boat &amp; Berth</a></p>')
    .replace(/href="index\.html#vhfquiz"/g, 'href="/tools/vhf-questions.html"')
    .replace('url("fonts/Caladea-Bold.ttf") format("truetype")', 'url("/fonts/caladea-700.woff2") format("woff2")')
    .replace('url("fonts/Inter-Regular.otf") format("opentype")', 'url("/fonts/inter-400.woff2") format("woff2")')
    .replace('url("fonts/Inter-SemiBold.otf") format("opentype")', 'url("/fonts/inter-600.woff2") format("woff2")')
    .replace('async function voskBundled(){for(const f of ["vosk/model2.tgz"])', 'async function voskBundled(){for(const f of [])')   // no offline recogniser on the website
    .replace('</style>', '#voskBox{display:none!important}</style>')
    // the website gets two scenarios of the twelve: the radio check (task 1) and Mayday: fire (task 3)
    .replace('</head>', '<script>window.VHF_SAMPLE=true;</script>\n<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: "VHF radio trainer with DSC", url: "https://boatandberth.com/tools/vhf-radio.html", applicationCategory: "EducationalApplication", operatingSystem: "Any (web browser)", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" }, publisher: { "@type": "Organization", name: "Boat & Berth", url: "https://boatandberth.com/" } }) + '</script></head>')
    .replace('if(window.VHF_SAMPLE&&task>=1){sampleEnd();return;}', 'if(window.VHF_SAMPLE){if(task===1)task=2;else if(task>2){sampleEnd();return;}}')
    .replace('$("taskNo").textContent=(window.VHF_SAMPLE?"Free sample · ":"")+"Task "+(task+1)+" of "+TASKS.length;', '$("taskNo").textContent=window.VHF_SAMPLE?"2 scenarios here · the other 10 free in the app":"Task "+(task+1)+" of "+TASKS.length;')
    .replace('$("taskTitle").textContent="That was the free sample";', '$("taskTitle").textContent="That was both website scenarios";')
    .replace(`'<p>The full trainer has '+TASKS.length+' tasks in the waters you choose, distress, urgency and safety drills, and 100 questions.</p><p><a class="btnlink" href="/tools/vhf-questions.html">See the VHF trainer</a></p>'`, `'<p>The other '+(TASKS.length-2)+' scenarios are free in the Boat &amp; Berth app, in the waters of the country you choose: answering and relaying a Mayday, Pan-Pan, Sécurité, flares, cancelling a false alert, weather and arriving in port. It works offline, with its own voice recogniser.</p><p><a class="btnlink" href="/app/">Get the app</a> <a class="btnlink" href="/tools/vhf-questions.html">Take the 20-question test</a></p>'`);   // the 40 MB recogniser download is for the app; the website uses the browser's own
  frame.write(SITE, "tools/vhf-radio.html", h);
}

vhfRadio(); vhf(); cards(); costs(); index();
console.log("tools written");
