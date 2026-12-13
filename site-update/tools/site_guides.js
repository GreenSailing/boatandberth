// Makes the website's country guides (site/guides/<country>.html in English, site/<lang>/guides/<country>.html in the
// other six languages) from the app's own country data, translated with the app's own dictionaries (BB.i18n), plus a
// guides index per language. Only what the app gives free is shown in full; paperwork sheets are listed by title.
// Needs the app served at http://127.0.0.1:8766/ (python3 -m http.server 8766 in the app folder).
// Run: node tools/site_guides.js   (then node tools/site_langs.js to refresh the sitemap)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const SITE = path.join(__dirname, "..", "site"), BASE = "https://boatandberth.com/";
const LANGS = ["en", "de", "fr", "it", "es", "nl", "el"];
const CC = ["gr", "hr", "tr", "cy", "mt", "it", "es", "fr"];
const SLUG = { gr: "greece", hr: "croatia", tr: "turkey", cy: "cyprus", mt: "malta", it: "italy", es: "spain", fr: "france" };

// The guide's own words (headings and short texts), in the seven languages. {c} = country, {n} = number.
const G = {
  en: { h1: "Buying and keeping a sailboat in {c}", lead: "What a year costs, the checks before you buy and while you own, the marinas, sailing schools and the words you need, from the Boat & Berth app.",
    forSale: "sailboats for sale in {c}", forSaleNote: "seen by the app, {d}", facts: "At a glance", currency: "Currency", vat: "VAT", eu: "In the EU", yes: "Yes", no: "No", lang: "Language", tax: "Yearly tax or fee",
    costs: "What a year costs", costsNote: "For a 12 m sailboat, in euros, from published prices and research, {d}. Ask the marina or yard for this year's price.",
    checks: "The checks", item: "What", need: "What you need", risk: "What is at stake",
    marinas: "Marinas", marinasNote: "{n} marinas in the app, with berths, phone, email and VHF.", harbours: "Also {h} harbours and town quays and {a} anchorages.", berths: "{n} berths",
    schools: "Sailing schools", schoolsNote: "RYA-recognised training centres listed in the app, as published by the RYA.",
    words: "Words you will need", wordsNote: "From the app's glossary of {n} words, with how to say them.",
    papers: "Paperwork, step by step", papersNote: "The app's Buying pass has a step-by-step sheet for each of these:",
    app: "Rank the boats for sale in {c} against your budget and needs", appP: "Boat & Berth scores every boat for sale against your answers, shows the likely work and a fair price, and keeps your boat's records once you own it.", soon: "On Google Play for Android and the App Store for iPhone and iPad.",
    sources: "Sources", note: "General guidance, not professional advice. Rules, taxes and prices change: confirm with the authorities, the marina or a professional before you act.",
    allGuides: "Country guides", indexH1: "Country guides: buying and keeping a sailboat in the Mediterranean", indexLead: "Costs, checks, marinas and paperwork for eight countries, from the Boat & Berth app. The full guides are free in the app.", home: "Home", read: "Read the guide" },
  de: { h1: "Ein Segelboot in {c} kaufen und halten", lead: "Was ein Jahr kostet, die Prüfungen vor dem Kauf und als Eigner, die Marinas, Segelschulen und die Wörter, die Sie brauchen, aus der App Boat & Berth.",
    forSale: "Segelboote zum Verkauf in {c}", forSaleNote: "von der App erfasst, {d}", facts: "Auf einen Blick", currency: "Währung", vat: "Mehrwertsteuer", eu: "In der EU", yes: "Ja", no: "Nein", lang: "Sprache", tax: "Jährliche Steuer oder Gebühr",
    costs: "Was ein Jahr kostet", costsNote: "Für ein 12-m-Segelboot, in Euro, aus veröffentlichten Preisen und Recherche, {d}. Fragen Sie Marina oder Werft nach dem aktuellen Preis.",
    checks: "Die Prüfungen", item: "Was", need: "Was Sie brauchen", risk: "Was auf dem Spiel steht",
    marinas: "Marinas", marinasNote: "{n} Marinas in der App, mit Liegeplätzen, Telefon, E-Mail und UKW-Kanal.", harbours: "Dazu {h} Häfen und Stadtkais und {a} Ankerplätze.", berths: "{n} Liegeplätze",
    schools: "Segelschulen", schoolsNote: "Von der RYA anerkannte Ausbildungszentren in der App, wie von der RYA veröffentlicht.",
    words: "Wörter, die Sie brauchen", wordsNote: "Aus dem Glossar der App mit {n} Wörtern, mit Aussprache.",
    papers: "Formalitäten, Schritt für Schritt", papersNote: "Der Kaufpass der App hat für jeden dieser Punkte ein Blatt Schritt für Schritt:",
    app: "Die Boote zum Verkauf in {c} nach Ihrem Budget und Ihren Wünschen ordnen", appP: "Boat & Berth bewertet jedes Boot nach Ihren Antworten, zeigt die wahrscheinlichen Arbeiten und einen fairen Preis und führt die Unterlagen Ihres Boots, sobald es Ihnen gehört.", soon: "Bei Google Play für Android und im App Store für iPhone und iPad.",
    sources: "Quellen", note: "Allgemeine Hinweise, keine professionelle Beratung. Regeln, Steuern und Preise ändern sich: Prüfen Sie alles bei den Behörden, der Marina oder einer Fachperson, bevor Sie handeln.",
    allGuides: "Länderratgeber", indexH1: "Länderratgeber: ein Segelboot im Mittelmeer kaufen und halten", indexLead: "Kosten, Prüfungen, Marinas und Formalitäten für acht Länder, aus der App Boat & Berth. Die vollständigen Ratgeber sind in der App kostenlos.", home: "Start", read: "Zum Ratgeber" },
  fr: { h1: "Acheter et garder un voilier : {c}", lead: "Ce que coûte une année, les vérifications avant l'achat et en tant que propriétaire, les marinas, les écoles de voile et les mots utiles, tirés de l'application Boat & Berth.",
    forSale: "voiliers à vendre : {c}", forSaleNote: "vus par l'application, {d}", facts: "En bref", currency: "Monnaie", vat: "TVA", eu: "Dans l'UE", yes: "Oui", no: "Non", lang: "Langue", tax: "Taxe ou redevance annuelle",
    costs: "Ce que coûte une année", costsNote: "Pour un voilier de 12 m, en euros, d'après les prix publiés et nos recherches, {d}. Demandez le prix de l'année à la marina ou au chantier.",
    checks: "Les vérifications", item: "Quoi", need: "Ce qu'il faut", risk: "L'enjeu",
    marinas: "Marinas", marinasNote: "{n} marinas dans l'application, avec places, téléphone, e-mail et canal VHF.", harbours: "Plus {h} ports et quais et {a} mouillages.", berths: "{n} places",
    schools: "Écoles de voile", schoolsNote: "Centres de formation reconnus par la RYA présents dans l'application, tels que publiés par la RYA.",
    words: "Les mots utiles", wordsNote: "Tirés du glossaire de {n} mots de l'application, avec la prononciation.",
    papers: "Les formalités, pas à pas", papersNote: "Le pass Achat de l'application a une fiche pas à pas pour chacun de ces points :",
    app: "Classez les voiliers à vendre selon votre budget et vos besoins : {c}", appP: "Boat & Berth note chaque bateau à vendre selon vos réponses, montre les travaux probables et un juste prix, et tient le dossier de votre bateau une fois acheté.", soon: "Sur Google Play pour Android et sur l'App Store pour iPhone et iPad.",
    sources: "Sources", note: "Conseils généraux, pas un avis professionnel. Règles, taxes et prix changent : vérifiez auprès des autorités, de la marina ou d'un professionnel avant d'agir.",
    allGuides: "Guides par pays", indexH1: "Guides par pays : acheter et garder un voilier en Méditerranée", indexLead: "Coûts, vérifications, marinas et formalités pour huit pays, tirés de l'application Boat & Berth. Les guides complets sont gratuits dans l'application.", home: "Accueil", read: "Lire le guide" },
  it: { h1: "Comprare e tenere una barca a vela: {c}", lead: "Quanto costa un anno, i controlli prima di comprare e da armatore, i marina, le scuole di vela e le parole utili, dall'app Boat & Berth.",
    forSale: "barche a vela in vendita: {c}", forSaleNote: "viste dall'app, {d}", facts: "In breve", currency: "Valuta", vat: "IVA", eu: "Nell'UE", yes: "Sì", no: "No", lang: "Lingua", tax: "Tassa o canone annuale",
    costs: "Quanto costa un anno", costsNote: "Per una barca a vela di 12 m, in euro, da prezzi pubblicati e ricerche, {d}. Chiedi al marina o al cantiere il prezzo dell'anno.",
    checks: "I controlli", item: "Cosa", need: "Cosa serve", risk: "Cosa rischi",
    marinas: "Marina", marinasNote: "{n} marina nell'app, con posti barca, telefono, email e canale VHF.", harbours: "Inoltre {h} porti e banchine e {a} ancoraggi.", berths: "{n} posti barca",
    schools: "Scuole di vela", schoolsNote: "Centri di formazione riconosciuti dalla RYA presenti nell'app, come pubblicati dalla RYA.",
    words: "Le parole utili", wordsNote: "Dal glossario dell'app di {n} parole, con la pronuncia.",
    papers: "Le pratiche, passo per passo", papersNote: "Il pass Acquisto dell'app ha una scheda passo per passo per ciascuno di questi:",
    app: "Ordina le barche in vendita secondo budget ed esigenze: {c}", appP: "Boat & Berth dà un punteggio a ogni barca in vendita secondo le tue risposte, mostra i lavori probabili e un prezzo giusto, e tiene i registri della tua barca quando è tua.", soon: "Su Google Play per Android e sull'App Store per iPhone e iPad.",
    sources: "Fonti", note: "Indicazioni generali, non una consulenza professionale. Regole, tasse e prezzi cambiano: verifica con le autorità, il marina o un professionista prima di agire.",
    allGuides: "Guide per paese", indexH1: "Guide per paese: comprare e tenere una barca a vela nel Mediterraneo", indexLead: "Costi, controlli, marina e pratiche per otto paesi, dall'app Boat & Berth. Le guide complete sono gratuite nell'app.", home: "Home", read: "Leggi la guida" },
  es: { h1: "Comprar y mantener un velero: {c}", lead: "Lo que cuesta un año, las comprobaciones antes de comprar y como propietario, los puertos deportivos, las escuelas de vela y las palabras que necesitas, de la app Boat & Berth.",
    forSale: "veleros en venta: {c}", forSaleNote: "vistos por la app, {d}", facts: "De un vistazo", currency: "Moneda", vat: "IVA", eu: "En la UE", yes: "Sí", no: "No", lang: "Idioma", tax: "Impuesto o tasa anual",
    costs: "Lo que cuesta un año", costsNote: "Para un velero de 12 m, en euros, según precios publicados e investigación, {d}. Pide el precio de este año al puerto o al varadero.",
    checks: "Las comprobaciones", item: "Qué", need: "Qué necesitas", risk: "Qué está en juego",
    marinas: "Puertos deportivos", marinasNote: "{n} puertos deportivos en la app, con amarres, teléfono, correo y canal VHF.", harbours: "Además {h} puertos y muelles y {a} fondeaderos.", berths: "{n} amarres",
    schools: "Escuelas de vela", schoolsNote: "Centros de formación reconocidos por la RYA que figuran en la app, según publica la RYA.",
    words: "Las palabras que necesitas", wordsNote: "Del glosario de {n} palabras de la app, con la pronunciación.",
    papers: "Los trámites, paso a paso", papersNote: "El pase de Compra de la app tiene una ficha paso a paso para cada uno de estos:",
    app: "Ordena los veleros en venta según tu presupuesto y lo que buscas: {c}", appP: "Boat & Berth puntúa cada barco en venta según tus respuestas, muestra los trabajos probables y un precio justo, y lleva los registros de tu barco cuando ya es tuyo.", soon: "En Google Play para Android y en el App Store para iPhone y iPad.",
    sources: "Fuentes", note: "Orientación general, no asesoramiento profesional. Las normas, impuestos y precios cambian: confírmalo con las autoridades, el puerto o un profesional antes de actuar.",
    allGuides: "Guías por país", indexH1: "Guías por país: comprar y mantener un velero en el Mediterráneo", indexLead: "Costes, comprobaciones, puertos y trámites de ocho países, de la app Boat & Berth. Las guías completas son gratis en la app.", home: "Inicio", read: "Leer la guía" },
  nl: { h1: "Een zeilboot kopen en houden: {c}", lead: "Wat een jaar kost, de controles voor de koop en als eigenaar, de jachthavens, zeilscholen en de woorden die u nodig hebt, uit de app Boat & Berth.",
    forSale: "zeilboten te koop: {c}", forSaleNote: "gezien door de app, {d}", facts: "In het kort", currency: "Munt", vat: "Btw", eu: "In de EU", yes: "Ja", no: "Nee", lang: "Taal", tax: "Jaarlijkse belasting of heffing",
    costs: "Wat een jaar kost", costsNote: "Voor een zeilboot van 12 m, in euro, uit gepubliceerde prijzen en onderzoek, {d}. Vraag de jachthaven of werf naar de prijs van dit jaar.",
    checks: "De controles", item: "Wat", need: "Wat u nodig hebt", risk: "Wat op het spel staat",
    marinas: "Jachthavens", marinasNote: "{n} jachthavens in de app, met ligplaatsen, telefoon, e-mail en marifoonkanaal.", harbours: "Daarnaast {h} havens en kades en {a} ankerplaatsen.", berths: "{n} ligplaatsen",
    schools: "Zeilscholen", schoolsNote: "Door de RYA erkende opleidingscentra in de app, zoals gepubliceerd door de RYA.",
    words: "Woorden die u nodig hebt", wordsNote: "Uit de woordenlijst van de app met {n} woorden, met uitspraak.",
    papers: "Papierwerk, stap voor stap", papersNote: "De Koperspas van de app heeft voor elk hiervan een blad stap voor stap:",
    app: "Rangschik de zeilboten te koop naar uw budget en wensen: {c}", appP: "Boat & Berth geeft elke boot te koop een score op basis van uw antwoorden, toont het waarschijnlijke werk en een eerlijke prijs, en houdt de gegevens van uw boot bij zodra hij van u is.", soon: "In Google Play voor Android en in de App Store voor iPhone en iPad.",
    sources: "Bronnen", note: "Algemene richtlijnen, geen professioneel advies. Regels, belastingen en prijzen veranderen: controleer bij de autoriteiten, de jachthaven of een professional voordat u handelt.",
    allGuides: "Landengidsen", indexH1: "Landengidsen: een zeilboot kopen en houden in de Middellandse Zee", indexLead: "Kosten, controles, jachthavens en papierwerk voor acht landen, uit de app Boat & Berth. De volledige gidsen zijn gratis in de app.", home: "Start", read: "Lees de gids" },
  el: { h1: "Αγορά και διατήρηση ιστιοπλοϊκού: {c}", lead: "Τι κοστίζει ένας χρόνος, οι έλεγχοι πριν την αγορά και ως ιδιοκτήτης, οι μαρίνες, οι σχολές ιστιοπλοΐας και οι λέξεις που θα χρειαστείτε, από την εφαρμογή Boat & Berth.",
    forSale: "ιστιοπλοϊκά προς πώληση: {c}", forSaleNote: "όπως τα βλέπει η εφαρμογή, {d}", facts: "Με μια ματιά", currency: "Νόμισμα", vat: "ΦΠΑ", eu: "Στην ΕΕ", yes: "Ναι", no: "Όχι", lang: "Γλώσσα", tax: "Ετήσιος φόρος ή τέλος",
    costs: "Τι κοστίζει ένας χρόνος", costsNote: "Για ιστιοπλοϊκό 12 μ., σε ευρώ, από δημοσιευμένες τιμές και έρευνα, {d}. Ρωτήστε τη μαρίνα ή το καρνάγιο για τη φετινή τιμή.",
    checks: "Οι έλεγχοι", item: "Τι", need: "Τι χρειάζεστε", risk: "Τι διακυβεύεται",
    marinas: "Μαρίνες", marinasNote: "{n} μαρίνες στην εφαρμογή, με θέσεις, τηλέφωνο, email και κανάλι VHF.", harbours: "Επίσης {h} λιμάνια και προβλήτες και {a} αγκυροβόλια.", berths: "{n} θέσεις",
    schools: "Σχολές ιστιοπλοΐας", schoolsNote: "Κέντρα εκπαίδευσης αναγνωρισμένα από τη RYA που περιέχει η εφαρμογή, όπως τα δημοσιεύει η RYA.",
    words: "Λέξεις που θα χρειαστείτε", wordsNote: "Από το γλωσσάρι της εφαρμογής με {n} λέξεις, με την προφορά τους.",
    papers: "Τα διαδικαστικά, βήμα βήμα", papersNote: "Το πάσο Αγοράς της εφαρμογής έχει φύλλο βήμα βήμα για καθένα από αυτά:",
    app: "Ταξινομήστε τα ιστιοπλοϊκά προς πώληση με βάση τον προϋπολογισμό και τις ανάγκες σας: {c}", appP: "Το Boat & Berth βαθμολογεί κάθε σκάφος προς πώληση με βάση τις απαντήσεις σας, δείχνει τις πιθανές εργασίες και μια εύλογη τιμή, και κρατά τα αρχεία του σκάφους σας όταν γίνει δικό σας.", soon: "Στο Google Play για Android και στο App Store για iPhone και iPad.",
    sources: "Πηγές", note: "Γενικές οδηγίες, όχι επαγγελματική συμβουλή. Κανόνες, φόροι και τιμές αλλάζουν: επιβεβαιώστε με τις αρχές, τη μαρίνα ή έναν επαγγελματία πριν ενεργήσετε.",
    allGuides: "Οδηγοί χωρών", indexH1: "Οδηγοί χωρών: αγορά και διατήρηση ιστιοπλοϊκού στη Μεσόγειο", indexLead: "Κόστη, έλεγχοι, μαρίνες και διαδικαστικά για οκτώ χώρες, από την εφαρμογή Boat & Berth. Οι πλήρεις οδηγοί είναι δωρεάν στην εφαρμογή.", home: "Αρχική", read: "Διαβάστε τον οδηγό" },
};
const META = {
  en: c => `${c}: the costs of a sailboat for a year, the checks before you buy a used boat, VAT and paperwork, marinas and sailing schools.`,
  de: c => `${c}: was ein Segelboot im Jahr kostet, die Prüfungen vor dem Kauf eines gebrauchten Boots, Mehrwertsteuer und Formalitäten, Marinas und Segelschulen.`,
  fr: c => `${c} : ce que coûte un voilier par an, les vérifications avant d'acheter un bateau d'occasion, TVA et formalités, marinas et écoles de voile.`,
  it: c => `${c}: quanto costa una barca a vela all'anno, i controlli prima di comprare una barca usata, IVA e pratiche, marina e scuole di vela.`,
  es: c => `${c}: lo que cuesta un velero al año, las comprobaciones antes de comprar un barco de segunda mano, IVA y trámites, puertos y escuelas de vela.`,
  nl: c => `${c}: wat een zeilboot per jaar kost, de controles voor de koop van een tweedehands boot, btw en papierwerk, jachthavens en zeilscholen.`,
  el: c => `${c}: τι κοστίζει ένα ιστιοπλοϊκό τον χρόνο, οι έλεγχοι πριν αγοράσετε μεταχειρισμένο σκάφος, ΦΠΑ και διαδικαστικά, μαρίνες και σχολές ιστιοπλοΐας.`,
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const urlOf = (l, slug) => BASE + (l === "en" ? "" : l + "/") + "guides/" + (slug ? slug + ".html" : "");

// Shared style: the homepage's (fonts, colours) plus the guide's own.
const home = fs.readFileSync(path.join(SITE, "index.html"), "utf8");

// v0.198 (Christos): the guides are excerpts; the current figures are in the app.
const GX = {
  en: { curNoteAny: "The app shows all figures in euros, as most boats for sale are priced in euros.", curNote_TRY: "Boats and marina berths are usually priced in euros; fuel and local services in lira. The app shows all figures in euros.", marinasXm: "{n} marinas, with berths, phone, VHF and a map.", cap_marinasm: "Marinas, in the app", excerpt: "Excerpts from the app. Prices, fees and rules change during the year; the app has the current figures. The full country guides are free in the app.",
    costsX: "Berth, winter, insurance and upkeep, worked out for your boat's length, age and value, with the months at anchor.",
    checksX: "The checks before you buy and while you own, each with what you need and what is at stake:",
    marinasX: "{n} marinas, {h} harbours and town quays and {a} anchorages, with berths, phone, VHF and a map.",
    cap_costs: "First-year estimates, in the app", cap_checks: "The checks, in the app", cap_marinas: "Marinas, harbours and anchorages, in the app" },
  de: { curNoteAny: "Die App zeigt alle Zahlen in Euro, da die meisten Boote in Euro angeboten werden.", curNote_TRY: "Boote und Liegeplätze werden meist in Euro angeboten, Diesel und örtliche Dienste in Lira. Die App zeigt alle Zahlen in Euro.", marinasXm: "{n} Marinas, mit Liegeplätzen, Telefon, UKW-Kanal und Karte.", cap_marinasm: "Marinas, in der App", excerpt: "Auszüge aus der App. Preise, Gebühren und Regeln ändern sich im Lauf des Jahres; die App hat die aktuellen Zahlen. Die vollständigen Länderratgeber sind in der App kostenlos.",
    costsX: "Liegeplatz, Winterlager, Versicherung und Unterhalt, berechnet für Länge, Alter und Wert Ihres Boots, mit den Monaten vor Anker.",
    checksX: "Die Prüfungen vor dem Kauf und als Eigner, jeweils mit dem, was Sie brauchen, und dem, was auf dem Spiel steht:",
    marinasX: "{n} Marinas, {h} Häfen und Stadtkais und {a} Ankerplätze, mit Liegeplätzen, Telefon, UKW-Kanal und Karte.",
    cap_costs: "Schätzung für das erste Jahr, in der App", cap_checks: "Die Prüfungen, in der App", cap_marinas: "Marinas, Häfen und Ankerplätze, in der App" },
  fr: { curNoteAny: "L'application donne tous les chiffres en euros, car la plupart des bateaux sont affichés en euros.", curNote_TRY: "Bateaux et places de port sont en général affichés en euros ; le carburant et les services locaux en livres. L'application donne tous les chiffres en euros.", marinasXm: "{n} marinas, avec places, téléphone, canal VHF et carte.", cap_marinasm: "Marinas, dans l'application", excerpt: "Extraits de l'application. Prix, redevances et règles changent en cours d'année ; l'application a les chiffres à jour. Les guides pays complets sont gratuits dans l'application.",
    costsX: "Place de port, hivernage, assurance et entretien, calculés pour la longueur, l'âge et la valeur de votre bateau, avec les mois au mouillage.",
    checksX: "Les vérifications avant d'acheter et en tant que propriétaire, chacune avec ce qu'il vous faut et ce qui est en jeu :",
    marinasX: "{n} marinas, {h} ports et quais et {a} mouillages, avec places, téléphone, canal VHF et carte.",
    cap_costs: "Estimation de la première année, dans l'application", cap_checks: "Les vérifications, dans l'application", cap_marinas: "Marinas, ports et mouillages, dans l'application" },
  it: { curNoteAny: "L'app mostra tutte le cifre in euro, perché la maggior parte delle barche è in vendita in euro.", curNote_TRY: "Barche e posti barca sono di solito in euro; carburante e servizi locali in lire. L'app mostra tutte le cifre in euro.", marinasXm: "{n} marine, con posti barca, telefono, canale VHF e mappa.", cap_marinasm: "Marine, nell'app", excerpt: "Estratti dall'app. Prezzi, tariffe e regole cambiano durante l'anno; l'app ha i dati aggiornati. Le guide complete per paese sono gratuite nell'app.",
    costsX: "Posto barca, rimessaggio, assicurazione e manutenzione, calcolati per lunghezza, età e valore della tua barca, con i mesi in rada.",
    checksX: "I controlli prima di comprare e da armatore, ognuno con ciò che serve e ciò che è in gioco:",
    marinasX: "{n} marine, {h} porti e banchine e {a} ancoraggi, con posti barca, telefono, canale VHF e mappa.",
    cap_costs: "Stima del primo anno, nell'app", cap_checks: "I controlli, nell'app", cap_marinas: "Marine, porti e ancoraggi, nell'app" },
  es: { curNoteAny: "La app muestra todas las cifras en euros, porque la mayoría de los barcos se anuncian en euros.", curNote_TRY: "Los barcos y los amarres suelen anunciarse en euros; el combustible y los servicios locales, en liras. La app muestra todas las cifras en euros.", marinasXm: "{n} marinas, con amarres, teléfono, canal VHF y mapa.", cap_marinasm: "Marinas, en la app", excerpt: "Extractos de la app. Precios, tasas y normas cambian durante el año; la app tiene las cifras actuales. Las guías completas por país son gratis en la app.",
    costsX: "Amarre, invernada, seguro y mantenimiento, calculados para la eslora, la antigüedad y el valor de tu barco, con los meses fondeado.",
    checksX: "Las comprobaciones antes de comprar y como propietario, cada una con lo que necesitas y lo que está en juego:",
    marinasX: "{n} marinas, {h} puertos y muelles y {a} fondeaderos, con amarres, teléfono, canal VHF y mapa.",
    cap_costs: "Estimación del primer año, en la app", cap_checks: "Las comprobaciones, en la app", cap_marinas: "Marinas, puertos y fondeaderos, en la app" },
  nl: { curNoteAny: "De app toont alle bedragen in euro, omdat de meeste boten in euro te koop staan.", curNote_TRY: "Boten en ligplaatsen worden meestal in euro geprijsd, brandstof en lokale diensten in lira. De app toont alle bedragen in euro.", marinasXm: "{n} jachthavens, met ligplaatsen, telefoon, marifoonkanaal en kaart.", cap_marinasm: "Jachthavens, in de app", excerpt: "Fragmenten uit de app. Prijzen, tarieven en regels veranderen in de loop van het jaar; de app heeft de actuele cijfers. De volledige landengidsen zijn gratis in de app.",
    costsX: "Ligplaats, winterstalling, verzekering en onderhoud, berekend voor de lengte, leeftijd en waarde van uw boot, met de maanden voor anker.",
    checksX: "De controles vóór de koop en als eigenaar, elk met wat u nodig hebt en wat er op het spel staat:",
    marinasX: "{n} jachthavens, {h} havens en kades en {a} ankerplaatsen, met ligplaatsen, telefoon, marifoonkanaal en kaart.",
    cap_costs: "Schatting eerste jaar, in de app", cap_checks: "De controles, in de app", cap_marinas: "Jachthavens, havens en ankerplaatsen, in de app" },
  el: { curNoteAny: "Η εφαρμογή δείχνει όλα τα ποσά σε ευρώ, αφού τα περισσότερα σκάφη πωλούνται σε ευρώ.", curNote_TRY: "Τα σκάφη και οι θέσεις στις μαρίνες τιμολογούνται συνήθως σε ευρώ· τα καύσιμα και οι τοπικές υπηρεσίες σε λίρες. Η εφαρμογή δείχνει όλα τα ποσά σε ευρώ.", marinasXm: "{n} μαρίνες, με θέσεις, τηλέφωνο, κανάλι VHF και χάρτη.", cap_marinasm: "Μαρίνες, στην εφαρμογή", excerpt: "Αποσπάσματα από την εφαρμογή. Τιμές, τέλη και κανόνες αλλάζουν μέσα στη χρονιά· η εφαρμογή έχει τα τρέχοντα στοιχεία. Οι πλήρεις οδηγοί χωρών είναι δωρεάν στην εφαρμογή.",
    costsX: "Θέση, διαχείμαση, ασφάλιση και συντήρηση, υπολογισμένα για το μήκος, την ηλικία και την αξία του σκάφους σας, με τους μήνες στην άγκυρα.",
    checksX: "Οι έλεγχοι πριν την αγορά και ως ιδιοκτήτης, ο καθένας με τι χρειάζεστε και τι διακυβεύεται:",
    marinasX: "{n} μαρίνες, {h} λιμάνια και προβλήτες και {a} αγκυροβόλια, με θέσεις, τηλέφωνο, κανάλι VHF και χάρτη.",
    cap_costs: "Εκτίμηση πρώτου έτους, στην εφαρμογή", cap_checks: "Οι έλεγχοι, στην εφαρμογή", cap_marinas: "Μαρίνες, λιμάνια και αγκυροβόλια, στην εφαρμογή" }
};
Object.keys(GX).forEach(l => Object.assign(G[l], GX[l]));

const baseCss = home.slice(home.indexOf("<style>") + 7, home.indexOf("</style>"));
const CSS = `
.g-head{background:var(--paper);border-bottom:1px solid var(--line);padding:34px 0 30px}
.crumbs{font-size:.92rem;color:var(--soft);margin-bottom:12px}.crumbs a{color:var(--soft)}
.g-head h1{font-size:clamp(1.8rem,5vw,2.7rem)}
.g-head .lead{margin:12px 0 0;max-width:44rem;color:var(--deep)}
.big{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-top:18px}
.big b{font-family:"Caladea",Georgia,serif;font-size:2.4rem;color:var(--blue);line-height:1}.big span{color:var(--soft)}
.xnote{background:#FFF4EC;border:1px solid #F3C9A9;border-radius:12px;padding:12px 14px;margin:22px 0 0;max-width:46rem;font-size:.95rem}
.xrow{display:grid;gap:18px;align-items:start}
.xshot{margin:0;max-width:240px}
.xshot img{width:100%;height:auto;border-radius:16px;border:1px solid var(--line);box-shadow:0 8px 24px rgba(19,41,61,.14);display:block}
.xshot figcaption{margin-top:8px;font-weight:600;font-size:.9rem}
ul.xlist{margin:0;padding-left:1.2em;columns:2;column-gap:24px;font-size:.95rem;line-height:1.55}
@media (min-width:760px){.xrow{grid-template-columns:minmax(0,1fr) 240px;gap:32px}}
@media (max-width:520px){ul.xlist{columns:1}.xshot{max-width:220px}}
.g-body{padding:10px 0 50px}
.g-body h2{font-size:clamp(1.4rem,3.6vw,1.8rem);margin:38px 0 10px}
.g-body .sub{color:var(--soft);font-size:.96rem;margin:0 0 14px;max-width:46rem}
.factgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.fact{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 14px}.fact small{display:block;color:var(--soft);font-size:.85rem}.fact b{font-size:1.02rem;overflow-wrap:anywhere;hyphens:auto}
table.g{width:100%;border-collapse:collapse;font-size:.96rem;background:#fff}
table.g th,table.g td{border-bottom:1px solid var(--line);padding:9px 8px;text-align:left;vertical-align:top}
table.g th{font-size:.82rem;text-transform:uppercase;letter-spacing:.06em;color:var(--soft);font-weight:600}
table.g td.n{white-space:nowrap;text-align:right;font-weight:600;color:var(--blue)}
table.g tr.grp td{background:var(--paper);font-weight:600;color:var(--deep)}
.rownote{display:block;color:var(--soft);font-size:.86rem;margin-top:3px;font-weight:400}
.tabh{font-family:"Caladea",Georgia,serif;font-size:1.2rem;margin:20px 0 6px}
.checks{display:grid;gap:10px}
.check{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.check b{display:block}.check p{margin:4px 0 0;font-size:.96rem}.check dl{margin:8px 0 0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:.9rem}.check dt{color:var(--soft)}.check dd{margin:0}
.area{margin:14px 0 4px;font-weight:600}
ul.mlist{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr;gap:4px 18px}
ul.mlist li{padding:5px 0;border-bottom:1px dashed var(--line);display:flex;justify-content:space-between;gap:10px}ul.mlist li span{color:var(--soft);text-align:right}
.cta{margin:40px 0 0;background:var(--deep);color:#E6EEF4;border-radius:16px;padding:22px}
.cta h2{color:#fff;margin:0 0 8px}.cta p{margin:0 0 6px}.cta .soon{color:#FFB98E;font-weight:600}
.fine{color:var(--soft);font-size:.88rem;margin-top:22px}
.glist{display:grid;grid-template-columns:1fr;gap:12px;margin-top:22px}
.gcard{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px;text-decoration:none;color:var(--deep)}
.gcard b{font-family:"Caladea",Georgia,serif;font-size:1.3rem;display:block}.gcard span{color:var(--soft);font-size:.95rem}.gcard em{font-style:normal;color:var(--blue);font-weight:600;display:block;margin-top:8px}
@media (min-width:820px){.factgrid{grid-template-columns:repeat(5,minmax(0,1fr))}ul.mlist{grid-template-columns:1fr 1fr}.glist{grid-template-columns:repeat(4,1fr)}}
`;

function page(l, depth, title, desc, canonical, alts, body, langMenu) {
  const up = "../".repeat(depth);
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${BASE}img/share-1200x630.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${canonical}">
${alts}
<link rel="icon" href="${up}favicon.svg">
<style>${baseCss.replace(/url\("fonts\//g, `url("${up}fonts/`)}${CSS}</style>
</head>
<body>
<header class="bar">
  <div class="wrap">
    <a href="${up}${l === "en" ? "" : l + "/"}" aria-label="Boat &amp; Berth"><img src="${up}img/logo-white.svg" width="164" height="38" alt="Boat &amp; Berth"></a>
    <label class="lang"><span>${l === "en" ? "Language" : ""}</span>${langMenu}</label>
  </div>
</header>
<main>
${body}
</main>
<footer>
  <div class="wrap">
    <nav aria-label="Legal">
      <a href="${up}privacy.html">Privacy policy</a>
      <a href="${up}terms.html">Disclaimers and terms</a>
      <a href="mailto:info@boatandberth.com">Contact</a>
    </nav>
    <p>© 2026 Boat &amp; Berth</p>
  </div>
</footer>
<script>document.getElementById("lang").addEventListener("change",function(e){location.href=e.target.value;});</script>
</body>
</html>
`;
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => { try { localStorage.setItem("bb.accepted", "1"); sessionStorage.setItem("bb.launched", "1"); } catch (e) {} });
  await p.goto("http://127.0.0.1:8766/index.html"); await p.waitForTimeout(1500);
  const counts = await p.evaluate(() => BB.config.medCounts);
  const NAMES = {}; // country names per language (from the app's dictionary)
  for (const l of LANGS) {
    await p.evaluate(l => BB.i18n.set(l), l);
    NAMES[l] = await p.evaluate(cc => { const o = {}; cc.forEach(k => o[k] = BB.i18n.t(BB.countries[k].name)); return o; }, CC);
  }
  for (const l of LANGS) {
    const T = G[l];
    await p.evaluate(l => BB.i18n.set(l), l);
    const dateTxt = await p.evaluate(d => BB.i18n.date(new Date(d), { month: "long", year: "numeric" }), counts.made);
    for (const cc of CC) {
      const cname = NAMES[l][cc];
      const body = await p.evaluate(([cc, T, cname, n, dateTxt, l]) => {
        const c = BB.countries[cc], E = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
        const fill = (s, o) => s.replace(/\{(\w)\}/g, (m, k) => o[k] != null ? o[k] : m);
        const root = E("div");
        const wrap = E("div", "wrap");
        // body sections (translated by the app's dictionary afterwards); headings set after translation
        const sec = [];
        const S = (key, sub) => { const h = E("h2", null, ""); h.setAttribute("data-g", key); wrap.appendChild(h); if (sub) { const s = E("p", "sub", ""); s.setAttribute("data-gs", key); wrap.appendChild(s); } };
        // facts
        S("facts");
        const fg = E("div", "factgrid"); const fact = (k, v) => { const f = E("div", "fact"); const s = E("small", null, ""); s.setAttribute("data-gk", k); f.appendChild(s); f.appendChild(E("b", null, v)); fg.appendChild(f); };
        fact("currency", (function () { try { const n = new Intl.DisplayNames([l], { type: "currency" }).of(c.currency); return n ? n.charAt(0).toUpperCase() + n.slice(1) : c.currency; } catch (e) { return c.currency; } })()); fact("vat", Math.round(c.region.vatRate * 100) + "%"); fact("eu", c.eu ? "@yes" : "@no"); fact("lang", (function () { const code = { Greek: "el", Croatian: "hr", Turkish: "tr", Maltese: "mt", Italian: "it", Spanish: "es", French: "fr", English: "en" }; return c.language.split(/\s*(?:,|and)\s*/).map(x => { try { const n = new Intl.DisplayNames([l], { type: "language" }).of(code[x.trim()] || ""); return n ? n.charAt(0).toUpperCase() + n.slice(1) : x; } catch (e) { return x; } }).join(", "); })()); fact("tax", c.taxName);
        wrap.appendChild(fg);
        if (c.currency && c.currency !== "EUR") { const cn = E("p", "sub", ""); cn.setAttribute("data-gx", T["curNote_" + c.currency] ? "curNote_" + c.currency : "curNoteAny"); cn.style.marginTop = "10px"; wrap.appendChild(cn); }
        // v0.198 (Christos): excerpts, not the full guide. Figures and rules date; the app has the current ones.
        const X = (key, txtKey, shot, extra) => {
          S(key); const row = E("div", "xrow"), tx = E("div", "xtext"), p0 = E("p", "sub", ""); p0.setAttribute("data-gx", txtKey); tx.appendChild(p0);
          if (extra) tx.appendChild(extra); row.appendChild(tx);
          const fig = E("figure", "xshot"), img = E("img"); img.setAttribute("src", "@IMG@" + shot); img.setAttribute("width", "540"); img.setAttribute("height", "1080"); img.setAttribute("loading", "lazy"); img.setAttribute("alt", ""); img.setAttribute("data-gcap", shot);
          const cap = E("figcaption", null, ""); cap.setAttribute("data-gcap", shot); fig.appendChild(img); fig.appendChild(cap); row.appendChild(fig); wrap.appendChild(row);
        };
        const callout = E("p", "xnote", ""); callout.setAttribute("data-gx", "excerpt"); wrap.appendChild(callout);
        X("costs", "costsX", "costs");
        const titles = []; (c.adminTabs || []).forEach(t => (t.items || []).forEach(it => { if (it.t && titles.indexOf(it.t) < 0) titles.push(it.t); }));
        const tl = E("ul", "xlist"); titles.forEach(t => tl.appendChild(E("li", null, t)));
        X("checks", "checksX", "checks", titles.length ? tl : null);
        const pl = (c.places && c.places.places) || [], mar = pl.filter(x => x.type === "marina");
        const nh = pl.filter(x => x.type === "harbour").length, na = pl.filter(x => x.type === "anchorage").length;
        if (pl.length) { X("marinas", nh + na ? "marinasX" : "marinasXm", "marinas"); wrap.querySelector('[data-gx^="marinasX"]').setAttribute("data-gn", mar.length + "|" + nh + "|" + na); }
        // a few words from the glossary
        const gl = c.glossary || [], lk = Object.keys(gl[0] || {}).find(k => k !== "en" && k !== "say" && k !== "note");
        if (gl.length && lk) {
          S("words", true); const t2 = E("table", "g"), tb2 = E("tbody");
          gl.slice(0, 6).forEach(w => { const tr = E("tr"); tr.appendChild(E("td", null, w.en)); const td = E("td", null, w[lk] + (w.say && w.say !== w[lk] ? " (" + w.say + ")" : "")); td.setAttribute("data-no-translate", ""); tr.appendChild(td); tb2.appendChild(tr); });
          t2.appendChild(tb2); wrap.appendChild(t2);
        }
        // translate the app's own words
        root.appendChild(wrap); document.body.appendChild(root); BB.i18n.apply(root); root.remove();
        // the guide's own words
        wrap.querySelectorAll("[data-g]").forEach(h => h.textContent = T[h.getAttribute("data-g")]);
        wrap.querySelectorAll("[data-gs]").forEach(s => {
          const k = s.getAttribute("data-gs");
          s.textContent = k === "costs" ? fill(T.costsNote, { d: dateTxt }) : k === "marinas" ? fill(T.marinasNote, { n: mar.length }) : k === "schools" ? T.schoolsNote : k === "words" ? fill(T.wordsNote, { n: gl.length }) : k === "papers" ? T.papersNote : "";
        });
        wrap.querySelectorAll("[data-gx]").forEach(e => { const k = e.getAttribute("data-gx"), n = (e.getAttribute("data-gn") || "0|0|0").split("|"); e.textContent = fill(T[k], { n: BB.i18n.num(+n[0]), h: BB.i18n.num(+n[1]), a: BB.i18n.num(+n[2]) }); });
        const capK = k => T["cap_" + k + (k === "marinas" && !(nh + na) ? "m" : "")];
        wrap.querySelectorAll("figcaption[data-gcap]").forEach(e => e.textContent = capK(e.getAttribute("data-gcap")));
        wrap.querySelectorAll("img[data-gcap]").forEach(e => e.setAttribute("alt", capK(e.getAttribute("data-gcap"))));
        wrap.querySelectorAll("[data-gh]").forEach(s => { const [h, a] = s.getAttribute("data-gh").split("|"); s.textContent = fill(T.harbours, { h, a }); });
        wrap.querySelectorAll("[data-gb]").forEach(s => s.textContent = fill(T.berths, { n: BB.i18n.num(+s.getAttribute("data-gb")) }));
        wrap.querySelectorAll("[data-gk]").forEach(s => s.textContent = T[s.getAttribute("data-gk")]);
        wrap.querySelectorAll(".fact b").forEach(bb => { if (bb.textContent === "@yes") bb.textContent = T.yes; if (bb.textContent === "@no") bb.textContent = T.no; });
        // sources and note
        const src = ((c.places && c.places.sources) || []).concat(c.schools && c.schools.source ? [{ name: "RYA", url: c.schools.source, read: c.schools.read }] : []);
        if (false && src.length) {   // v0.198: no sources list on the excerpt pages
          wrap.appendChild(E("h2", null, T.sources)); const ul = E("ul", "mlist");
          src.forEach(s => { const li = E("li"); li.setAttribute("data-no-translate", ""); if (s.url) { const a = E("a", null, s.name); a.href = s.url; a.rel = "nofollow noopener"; li.appendChild(a); } else li.appendChild(E("b", null, s.name)); li.appendChild(E("span", null, s.read || "")); ul.appendChild(li); });
          wrap.appendChild(ul);
        }
        const cta = E("div", "cta"); cta.appendChild(E("h2", null, fill(T.app, { c: cname }))); cta.appendChild(E("p", null, T.appP)); cta.appendChild(E("p", "soon", T.soon)); wrap.appendChild(cta);
        const adm = E("p", "fine", (c.adminNote ? BB.i18n.t(c.adminNote) + " " : "") + T.note); wrap.appendChild(adm);
        wrap.querySelectorAll("[data-g],[data-gs],[data-gh],[data-gb],[data-gk],[data-no-translate],[data-gl],[data-gx],[data-gn],[data-gcap]").forEach(e => ["data-g", "data-gs", "data-gh", "data-gb", "data-gk", "data-no-translate", "data-gl", "data-gx", "data-gn", "data-gcap"].forEach(a => e.removeAttribute(a)));
        return wrap.outerHTML;
      }, [cc, T, cname, (counts.countries[cc] || 0), dateTxt, l]);
      const n = counts.countries[cc] || 0;
      const nTxt = await p.evaluate(n => BB.i18n.num(n), Math.floor(n / 10) * 10);
      const slug = SLUG[cc], depth = l === "en" ? 1 : 2;
      const fillS = (s, o) => s.replace(/\{(\w)\}/g, (m, k) => o[k] != null ? o[k] : m);
      const head = `<div class="g-head"><div class="wrap">
<div class="crumbs"><a href="${"../".repeat(depth)}${l === "en" ? "" : l + "/"}">${esc(T.home)}</a> › <a href="./">${esc(T.allGuides)}</a></div>
<h1>${esc(fillS(T.h1, { c: cname }))}</h1>
<p class="lead">${esc(T.lead)}</p>
<div class="big"><b>${n >= 20 ? nTxt + "+" : n}</b><span>${esc(fillS(T.forSale, { c: cname }))} · ${esc(fillS(T.forSaleNote, { d: dateTxt }))}</span></div>
</div></div>
<div class="g-body">${body.replace(/@IMG@(\w+)/g, (m, k) => "../".repeat(depth) + "img/g-" + slug + "-" + k + "-" + l + ".webp")}</div>`;
      const alts = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${urlOf(x, slug)}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${urlOf("en", slug)}">`;
      const menu = `<select id="lang" aria-label="Language">` + LANGS.map(x => `<option value="${"../".repeat(depth)}${x === "en" ? "" : x + "/"}guides/${slug}.html"${x === l ? " selected" : ""}>${{ en: "English", de: "Deutsch", fr: "Français", it: "Italiano", es: "Español", nl: "Nederlands", el: "Ελληνικά" }[x]}</option>`).join("") + `</select>`;
      const SUF = { en: ": VAT, costs and paperwork", de: ": Mehrwertsteuer, Kosten, Papiere", fr: " : TVA, coûts et formalités", it: ": IVA, costi e documenti", es: ": IVA, costes y papeles", nl: ": btw, kosten en papieren", el: ": ΦΠΑ, κόστος και έγγραφα" };   // search words (13 Dec)
      const h1t = fillS(T.h1, { c: cname }), suf = SUF[l] || "";
      const title = h1t + (h1t.indexOf(":") >= 0 ? suf.replace(/^ ?: /, " – ") : suf) + " | Boat & Berth";
      const html = page(l, depth, title, META[l](cname), urlOf(l, slug), alts, head, menu);
      const dir = path.join(SITE, l === "en" ? "" : l, "guides"); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, slug + ".html"), html);
    }
    // index of guides
    const cards = CC.map(cc => `<a class="gcard" href="${SLUG[cc]}.html"><b>${esc(NAMES[l][cc])}</b><span>${esc(fill2(G[l].forSale, NAMES[l][cc]))}: ${counts.countries[cc] >= 20 ? (Math.floor(counts.countries[cc] / 10) * 10).toLocaleString(l === "en" ? "en-GB" : l) + "+" : counts.countries[cc]}</span><em>${esc(G[l].read)} ›</em></a>`).join("\n");
    const depth = l === "en" ? 1 : 2;
    const body = `<div class="g-head"><div class="wrap"><div class="crumbs"><a href="${"../".repeat(depth)}${l === "en" ? "" : l + "/"}">${esc(T.home)}</a></div><h1>${esc(T.indexH1)}</h1><p class="lead">${esc(T.indexLead)}</p></div></div>
<div class="g-body"><div class="wrap"><div class="glist">${cards}</div><p class="fine">${esc(T.note)}</p></div></div>`;
    const alts = LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${urlOf(x)}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${urlOf("en")}">`;
    const menu = `<select id="lang" aria-label="Language">` + LANGS.map(x => `<option value="${"../".repeat(depth)}${x === "en" ? "" : x + "/"}guides/"${x === l ? " selected" : ""}>${{ en: "English", de: "Deutsch", fr: "Français", it: "Italiano", es: "Español", nl: "Nederlands", el: "Ελληνικά" }[x]}</option>`).join("") + `</select>`;
    fs.writeFileSync(path.join(SITE, l === "en" ? "" : l, "guides", "index.html"), page(l, depth, T.indexH1 + " | Boat & Berth", T.indexLead, urlOf(l), alts, body, menu));
    console.log(l, "guides written");
  }
  function fill2(s, c) { return s.replace("{c}", c); }
  await b.close();
})();
