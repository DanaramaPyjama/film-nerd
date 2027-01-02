// Film Nerd 1.1.0: how a film was made, who made it and how it came out. The words are Wikipedia's, the facts are Wikidata's and the pictures are your own server's.
const AGENT = "FilmNerd/1.1.0 (Realfin add-on; https://github.com/DanaramaPyjama/film-nerd)";
const why = (x) => String((x && x.message) || x || "no reason given").slice(0, 300);
const clean = (x) => String(x === undefined || x === null ? "" : x).trim();
const guid = (x) => { const m = clean(x).match(/[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/i); return m ? m[0] : clean(x); };
const note = (x) => { try { console.log("Film Nerd: " + x); } catch (_) {} };
async function get(site, query) {
  const r = await fetch(site + "?" + Object.keys(query).map((k) => k + "=" + encodeURIComponent(query[k])).join("&"), { headers: { "User-Agent": AGENT, Accept: "application/json" } });
  if (r.status !== 200) throw new Error(site.split("/")[2] + " answered " + r.status);
  return r.json();
}
const wikipedia = (query) => get("https://en.wikipedia.org/w/api.php", Object.assign({ format: "json", formatversion: 2, redirects: 1 }, query));
const wikidata = (query) => get("https://www.wikidata.org/w/api.php", Object.assign({ format: "json" }, query));
const sparql = async (q) => (((await get("https://query.wikidata.org/sparql", { format: "json", query: q })).results || {}).bindings || []);
const picture = (it, kind) => { try { return clean(app.image(it, kind)); } catch (_) { return ""; } };

// ---------- Fitting words to the page. The widths are those of Realfin's own font, in thousandths of its size, from the space to "~".
const WIDTHS = [264, 271, 438, 595, 603, 923, 605, 282, 343, 343, 471, 622, 271, 432, 271, 338, 593, 383, 573, 581, 607, 557, 583, 532, 582, 583, 271, 284, 622, 622, 622, 480, 908, 649, 615, 686, 679, 565, 555, 701, 698, 253, 537, 632, 531, 849, 708, 719, 601, 719, 605, 603, 607, 699, 649, 926, 641, 638, 591, 343, 338, 343, 443, 429, 304, 528, 575, 537, 575, 548, 348, 576, 556, 227, 227, 516, 227, 823, 556, 564, 575, 575, 353, 496, 307, 556, 528, 769, 513, 528, 519, 400, 313, 400, 622];
const SIZE = 38, LINES = 15, ACROSS = 1680;
const wide = (t) => { let n = 0; for (const c of t) { const i = c.charCodeAt(0) - 32; n += i >= 0 && i < 95 ? WIDTHS[i] : i > 11800 ? 1000 : 560; } return n * SIZE / 1000; };
const SPACE = wide(" ");
// Splits paragraphs into lines, with an empty one between paragraphs
function linesOf(paras) {
  const out = [];
  paras.forEach((p, n) => {
    if (n) out.push("");
    let line = "", w = 0;
    for (const word of p.split(" ")) {
      const more = wide(word);
      if (line && w + SPACE + more > ACROSS * 0.985) { out.push(line); line = word; w = more; } else { w += (line ? SPACE : 0) + more; line += (line ? " " : "") + word; }
    }
    if (line) out.push(line);
  });
  return out;
}
const joined = (lines) => lines.join("\n").replace(/^\n+|\n+$/g, "").replace(/\n{2,}/g, "\u0000").replace(/\n/g, " ").replace(/\u0000/g, "\n\n");

// ---------- What Wikipedia says
const WANTED = /^(production|development|pre-production|background|writing|casting|filming|design|cinematography|visual|special|effects|music|soundtrack|score|themes|analysis|interpretation|style|influence|inspiration|versions|alternat|different versions|legacy|cultural|impact|restoration|title|historical|accuracy|factual|scientific|differences|controvers)/i;
const SKIPPED = /box office|home media|home video|critical|reception|accolade|award|marketing|merchandis|track list|charts|certification|personnel|release|cast$|sequel|prequel|remake|video game|franchise|in other media|further|references/i;
const plainHead = (t) => clean(t).replace(/<[^>]*>/g, "").replace(/'{2,}/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function storiesIn(text) {
  const out = [], disc = { kicker: "On disc and digital", title: "Home release", heads: [], paras: [] }, all = [], plot = []; let top = "", keep = false, now = null, lead = [], home = false;
  let started = false;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+/g, " ").trim(), h = line.match(/^(={2,6}) ?(.*?) ?\1$/);
    if (h) {
      const level = h[1].length, head = h[2].trim(); started = true;
      if (level < 4) home = /home (media|video|release)|blu-?ray|dvd release/i.test(head);
      if (level === 2) { top = head; keep = WANTED.test(head) && !SKIPPED.test(head); now = keep ? { kicker: "", title: head, heads: [plainHead(head)], paras: [] } : null; if (now) out.push(now); }
      else if (level === 3 && keep) { now = SKIPPED.test(head) ? null : { kicker: top, title: head, heads: [plainHead(head)], paras: [] }; if (now) out.push(now); }
      else if (now) now.heads.push(plainHead(head));
      continue;
    }
    const para = line.replace(/\(\s*(?:[;,]\s*)+/g, "(").replace(/\s*\(\s*\)/g, "").replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " ");
    if (!started) { if (para) lead.push(para); continue; }
    if (/^(plot|synopsis|premise|story)/i.test(top || "")) plot.push(para);
    if (para.length > 60 && !/^(plot|synopsis|cast|references|notes|further|external|see also)/i.test(top || "")) { all.push(para); if (home && /[.!?]["'\u201d\u2019)]?$/.test(para)) disc.paras.push(para); }
    if (now && para.length > 60 && /[.!?]["'\u201d\u2019)]?$/.test(para)) now.paras.push(para);      // lists and tables come out as scraps, so they go
  }
  return { lead, about: lead.concat(plot).join(" "), stories: out.filter((s) => s.paras.join("").length > 240), disc, restored: restorations(all, disc.paras.join(" ")) };
}
// Sentences about a restoration, a new scan or a remaster, unless they're in the home release section already
const RESTORED = /\b[2468]K\b[^.]*\b(scan|restor|remaster|transfer|master)|\b(scan|restor|remaster|transfer)[a-z]*\b[^.]*\b[2468]K\b|original (camera )?negative|\b(restored|restoration)\b[^.]*\b(negative|print|footage|digital|film|version|cut)|\b(film|picture|digitally|version|cut)\b[^.]*\bremaster/i;
function restorations(paras, already) {
  const out = [];
  paras.forEach((p) => (p.match(/.+?(?:[a-z0-9)"\u201d]{2}|\dK)[.!?]["\u201d]?(?= [A-Z"\u201c]|$)/g) || []).map(clean).forEach((x) => { if (RESTORED.test(x) && !/soundtrack|album|\bsong|vinyl|score/i.test(x) && !already.includes(x) && !out.includes(x)) out.push(x); }));
  return out.slice(0, 6);
}
// ---------- What Wikidata knows
const CREW = [["P57", "Director"], ["P58", "Writer"], ["P344", "Cinematography"], ["P2554", "Production design"], ["P1040", "Editor"], ["P86", "Music"], ["P2515", "Costumes"], ["P162", "Producer"]];
function claims(e, p) {
  const all = ((e.claims || {})[p] || []).filter((c) => c.rank !== "deprecated" && c.mainsnak && c.mainsnak.datavalue), best = all.filter((c) => c.rank === "preferred");
  return (best.length ? best : all).map((c) => c.mainsnak.datavalue.value);
}
const items = (e, p) => claims(e, p).map((v) => v && v.id).filter(Boolean);
async function named(ids) {                                  // { Q1: { name, page } }
  const out = {}; ids = Array.from(new Set(ids));
  for (let i = 0; i < ids.length; i += 50) {
    const got = await wikidata({ action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props: "labels|sitelinks", languages: "en|mul", sitefilter: "enwiki" });
    Object.keys(got.entities || {}).forEach((q) => { const e = got.entities[q], l = e.labels || {}; out[q] = { name: clean((l.en || l.mul || {}).value), page: clean(((e.sitelinks || {}).enwiki || {}).title) }; });
  }
  return out;
}
const MONEY = { Q4917: "$", Q25224: "\u00a3", Q4916: "\u20ac", Q8146: "\u00a5" };
function money(list) {
  const best = list.map((v) => ({ n: Number(v.amount), s: MONEY[(clean(v.unit).match(/Q\d+$/) || [""])[0]] })).filter((v) => v.n > 0 && v.s).sort((a, b) => b.n - a.n)[0]; if (!best) return "";
  const n = best.n, short = (x) => String(Math.round(x * 10) / 10);
  return best.s + (n >= 1e9 ? short(n / 1e9) + " billion" : n >= 1e6 ? short(n / 1e6) + " million" : String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ","));
}
// "about" is the article's introduction and plot. Wikidata sometimes says a film is set where it was shot, so a setting has to be mentioned there.
function factsOf(e, names, about) {
  const told = plainHead(about), setIn = items(e, "P840").map((q) => (names[q] || {}).name).filter((n) => n && (!told || (" " + told + " ").includes(" " + plainHead(n) + " "))).slice(0, 2).join("\n");
  const list = (p, most) => { const all = items(e, p).map((q) => (names[q] || {}).name).filter(Boolean); return all.slice(0, most).join("\n") + (all.length > most ? "\nand " + (all.length - most) + " more" : ""); };
  const shape = Array.from(new Set(claims(e, "P2061").map((v) => typeof v === "string" ? v : v && v.id ? (names[v.id] || {}).name : v && v.amount ? String(Number(v.amount)) + ":1" : ""))).filter(Boolean).slice(0, 2).join("\n");
  const won = items(e, "P166").map((q) => (names[q] || {}).name).filter(Boolean).sort((a, b) => (/^Academy/.test(b) ? 1 : 0) - (/^Academy/.test(a) ? 1 : 0));
  const facts = [["Shot with", list("P4082", 2)], ["Picture shape", shape], ["Colour", items(e, "P462").includes("Q838368") ? "Black and white" : ""], ["Filmed in", list("P915", 3)], ["Set in", [setIn, list("P2408", 1)].filter(Boolean).join("\n")], ["Based on", list("P144", 2)],
    ["Cost to make", money(claims(e, "P2130"))], ["Box office", money(claims(e, "P2142"))], [won.length === 1 ? "Award won" : "Awards won", won.length ? (won.length > 2 ? won[0] + "\nand " + (won.length - 1) + " more" : won.join("\n")) : ""], ["Inspired by", list("P941", 2) || list("P737", 2)], ["Languages", items(e, "P364").length > 1 ? list("P364", 3) : ""], ["Made by", list("P272", 3)]];
  return facts.filter((f) => f[1]).slice(0, 8);
}
const FACTED = ["P4082", "P2061", "P915", "P840", "P2408", "P144", "P166", "P941", "P737", "P364", "P272"];

// ---------- When it came out on disc and digital, from TMDB. Only with a key
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FORMATS = [["4K Ultra HD", /\b4k\b|\buhd\b|ultra ?hd/i], ["Blu-ray 3D", /\b3d\b/i], ["Blu-ray", /blu-?ray|\bbd\b/i], ["HD DVD", /hd[ -]?dvd/i], ["DVD", /(^|[^d][ -]|[^ -d])dvd/i], ["LaserDisc", /laser ?disc/i], ["VHS", /\bvhs\b/i]];
async function releases(tmdb) {                              // [[what, where and note, date]]
  const key = clean(app.settings.get("tmdb")); if (!key || !/^\d+$/.test(tmdb)) return [];
  const long = key.length > 40, r = await fetch("https://api.themoviedb.org/3/movie/" + tmdb + "/release_dates" + (long ? "" : "?api_key=" + encodeURIComponent(key)), { headers: Object.assign({ "User-Agent": AGENT, Accept: "application/json" }, long ? { Authorization: "Bearer " + key } : {}) });
  if (r.status === 401) throw new Error("TMDB didn't accept the key"); if (r.status !== 200) throw new Error("TMDB answered " + r.status);
  const all = ((await r.json()).results || []), of = (c) => { const x = all.find((y) => y.iso_3166_1 === c); return ((x && x.release_dates) || []).filter((d) => d.type === 4 || d.type === 5); }, out = [];
  [["GB", "UK"], ["US", "US"]].forEach(([c, where]) => of(c).forEach((d) => {
    const said = clean(d.note), what = d.type === 5 ? FORMATS.filter(([, x]) => x.test(said)).map(([f]) => f) : [], day = clean(d.release_date).slice(0, 10).split("-").map(Number); if (!day[0]) return;
    let rest = said; if (what.length) rest = said.replace(/4k|uhd|ultra ?hd|blu-?ray|hd[ -]?dvd|dvd|laser ?disc|vhs|\b3d\b|\bbd\b|\bdisc\b/gi, " ").replace(/^[\s\/,&+()|:;-]+|[\s\/,&+()|:;-]+$/g, "").replace(/\s+/g, " "); if (!/[a-z]{3}/i.test(rest)) rest = "";
    const row = [what.join(", ") || (d.type === 5 ? "Disc" : "Digital"), [where, rest].filter(Boolean).join("  \u00b7  "), (day[2] || "") + " " + (MONTHS[(day[1] || 1) - 1]) + " " + day[0], day[0] * 10000 + day[1] * 100 + day[2]];
    if (!out.some((x) => x[0] === row[0] && x[1] === row[1])) out.push(row);
  }));
  // With too many to fit, the ones that name a format matter most
  const best = out.length > 8 ? out.slice().sort((a, b) => (a[0] === "Disc") - (b[0] === "Disc") || b[3] - a[3]).slice(0, 8) : out;
  return best.sort((a, b) => a[3] - b[3]);
}

// ---------- The booklet
let booklet = null, pages = [], contents = [], people = [], films = [], mine = [], film = null, turn = 0;
const kept = {};                                             // booklets already made since Realfin started
const page = (x) => Object.assign({ title: "", label2: "", plot: "", meta: "", badge: "" }, x);
app.list("pages", () => pages);
app.on("crew", () => { if (people.length) turnTo("people"); });      // OK on the people page
app.list("contents", () => contents);
app.list("people", () => people, { onSelect: (p) => meet(people.find((x) => x.id === (p && p.id)) || p) });
app.list("mine", () => mine, { onSelect: (f) => see(mine, f) });
app.list("films", () => films, { onSelect: (f) => see(films, f) });
function show(b) {
  pages = b.pages; contents = b.contents || []; people = b.people;
  app.set("art", (b.pages[0] || {}).fanart || ""); for (let i = 0; i < 8; i++) { app.set("fact" + i, (b.facts[i] || [])[0] || ""); app.set("value" + i, (b.facts[i] || [])[1] || ""); }
  for (let i = 0; i < 8; i++) { const r = (b.releases || [])[i] || []; app.set("what" + i, r[0] || ""); app.set("where" + i, r[1] || ""); app.set("when" + i, r[2] || ""); }
  booklet = b; faces(b);
  app.refresh("pages"); app.refresh("contents");
}
function faces(b) {
  for (let i = 0; i < 5; i++) { const p = b.people[i] || {}; app.set("name" + i, p.title || ""); app.set("role" + i, p.label2 || ""); app.set("face" + i, p.thumb || ""); app.set("letters" + i, p.meta || ""); }
  app.set("more", b.people.length > 5 ? "and " + (b.people.length - 5) + " more" : "");
  app.refresh("people");
}
function lay(story, art) {                                   // one story, as pages the width of the screen. At most four, so it stays a booklet
  let left = linesOf(story.paras); const out = [], sheets = Math.min(4, Math.ceil(left.length / LINES)), full = Math.min(LINES, Math.ceil(left.length / sheets) + 1);      // shared out evenly, so there's never a last page with a few lines on it
  for (let n = 0; n < sheets && left.length; n++) {
    let k = n === sheets - 1 ? LINES : full;
    if (k < left.length && left[k - 2] === "") k -= 2;         // a paragraph's first line doesn't stay behind on its own
    const text = joined(left.splice(0, k)); while (left[0] === "") left.shift();
    if (text) out.push(page({ title: story.title, label2: story.kicker, plot: text, badge: "text", fanart: art }));
  }
  if (left.length && out.length) { const k = out[out.length - 1]; k.plot = k.plot.replace(/\s+\S*$/, "").replace(/[,;:.]$/, "") + "\u2026"; }
  return out;
}
async function make(it) {
  const p = it.ProviderIds || {}, key = Object.keys(p).find((k) => k.toLowerCase() === "imdb"), imdb = key && clean(p[key]);
  if (!/^tt\d+$/.test(imdb || "")) throw new Error("this film has no IMDb number, so I can't be sure which article is about it");
  const hit = (((await wikidata({ action: "query", list: "search", srsearch: "haswbstatement:P345=" + imdb, srlimit: 1 })).query || {}).search || [])[0];
  if (!hit) throw new Error("Wikidata doesn't know this film");
  const e = ((await wikidata({ action: "wbgetentities", ids: hit.title, props: "claims|sitelinks", sitefilter: "enwiki" })).entities || {})[hit.title] || {};
  const article = clean(((e.sitelinks || {}).enwiki || {}).title), art = picture(it, "Backdrop");
  const crew = {}; CREW.forEach(([prop, role]) => items(e, prop).slice(0, 3).forEach((q) => { (crew[q] = crew[q] || { q, roles: [], props: [] }).roles.push(role); crew[q].props.push(prop); }));
  const [names, words, dates] = await Promise.all([
    named(Object.keys(crew).concat(...FACTED.map((x) => items(e, x)))).catch((x) => { note("no names: " + why(x)); return {}; }),
    article ? wikipedia({ action: "query", titles: article, prop: "extracts", explaintext: 1, exsectionformat: "wiki" }) : null,
    Promise.race([releases(idOf(it, "tmdb") || clean(claims(e, "P4947")[0])), new Promise((r) => setTimeout(() => r([]), 6000))]).catch((x) => { note(why(x)); if (/key/.test(why(x))) app.toast(why(x) + "."); return []; }),
  ]);
  const text = clean(words && words.query && words.query.pages && words.query.pages[0] && words.query.pages[0].extract), { lead, about, stories, disc, restored } = storiesIn(text);
  const own = {}; (it.People || []).forEach((x) => { if (x && x.Id && x.PrimaryImageTag && !own[plainHead(x.Name)]) own[plainHead(x.Name)] = picture({ Id: x.Id, ImageTags: { Primary: x.PrimaryImageTag } }, "Primary"); });
  const known = {}; (it.People || []).forEach((x) => { if (x && x.Id) known[plainHead(x.Name)] = known[plainHead(x.Name)] || x.Id; });
  const who = Object.values(crew).map((c) => { const n = names[c.q] || {}; return { id: c.q, title: n.name, label2: c.roles.join(", "), thumb: own[plainHead(n.name)], page: n.page, meta: initials(n.name), here: known[plainHead(n.name)] }; }).filter((x) => x.title);
  const facts = factsOf(e, names, about), out = [cover(it, art, lead)];
  if (facts.length > 2) out.push(page({ title: "At a glance", badge: "facts", fanart: art }));
  if (who.length) out.push(page({ title: "The people behind it", badge: "people", fanart: art }));
  if (dates.length) out.push(page({ title: "On disc and digital", badge: "releases", fanart: art }));
  if (disc.paras.length) out.push(...lay(disc, art));
  if (restored.length) out.push(...lay({ kicker: "On disc and digital", title: "Restoration", paras: restored }, art));
  stories.forEach((s) => out.push(...lay(s, art)));
  if (out.length > 1) out.push(page({ title: "Sources", badge: "end", fanart: art, plot: (article ? "The words are from the Wikipedia article \u201c" + article + "\u201d, by its contributors, under the CC BY-SA 4.0 licence. They\u2019ve been shortened and laid out again.\n" : "") + "The facts are from Wikidata, which is free for anyone to use.\nThe pictures are from your own server." + (dates.length ? "\nThe release dates are from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB." : "") }));
  // The contents are always page 2, which reader.xml counts on to work out how far to jump. Each line's meta is its page
  const lines = [];
  if (out.length > 3) {
    out.splice(1, 0, page({ title: "Contents", badge: "contents", fanart: art }));
    let last = "";
    out.forEach((x, n) => { if (n < 2) return; const k = x.label2 + "|" + x.title; if (k !== last) lines.push({ id: "line" + n, title: x.title, label2: x.label2, meta: String(n + 1) }); last = k; });
  }
  const b = { pages: out, contents: lines, people: who, facts, releases: dates, stories: stories.length + dates.length + disc.paras.length };
  prepare(b);                                                // the rest is for the people's pages, so the booklet needn't wait for it
  return b;
}
const initials = (n) => { const w = clean(n).split(/\s+/).filter((x) => /^[A-Z\u00c0-\u017d]/.test(x) && !/^(Jr|Sr|I+|IV)\.?$/.test(x)); return w.length > 1 ? w[0][0] + w[w.length - 1][0] : clean(n).slice(0, 1).toUpperCase(); };
const cover = (it, art, lead) => {
  let deck = ""; for (const s of (clean(lead && lead[0]).match(/.+?[a-z0-9)"\u201d]{2}\.(?= [A-Z]|$)|.+$/g) || []).map(clean)) { if (deck && (deck + s).length > 230) break; deck += (deck ? " " : "") + s; }
  return page({ title: clean(it.Name), label2: clean(it.ProductionYear), plot: deck.length > 330 ? deck.slice(0, 327).replace(/\s+\S*$/, "") + "\u2026" : deck, badge: "cover", fanart: art });
};
// Gets everything about the people while you read, so their pages open filled in
function prepare(b) {
  b.bios = biographies(b.people.map((p) => p.page).filter(Boolean)).then((x) => { b.people.forEach((p) => { p.plot = x[p.page] || ""; }); });
  b.credits = credits(b.people.map((p) => p.id)); b.credits.catch((x) => note("no credits yet: " + why(x)));
  const todo = b.people.slice(), work = async () => {
    for (let p; (p = todo.shift());) {
      if (!p.here || !p.thumb) try {                         // someone the film's own cast and crew list leaves out
        const it = listed(await app.jellyfin("/Persons", { searchTerm: p.title, limit: 5 })).find((x) => plainHead(x.Name) === plainHead(p.title));
        if (it) { p.here = p.here || it.Id; const face = (it.ImageTags || {}).Primary ? picture(it, "Primary") : ""; if (face && !p.thumb) { p.thumb = face; if (people === b.people) faces(b); } }
      } catch (_) {}
      p.known = known(p);
      await p.known;
    }
  };
  Promise.all([work(), work(), work()]).catch(() => {});
}
async function biographies(titles) {                         // { article: first paragraph }
  if (!titles.length) return {};
  try {
    const got = (await wikipedia({ action: "query", titles: titles.slice(0, 20).join("|"), prop: "extracts", exintro: 1, explaintext: 1, exlimit: 20 })).query || {}, back = {}, out = {};
    (got.normalized || []).concat(got.redirects || []).forEach((r) => { back[r.to] = back[r.from] || r.from; });
    (got.pages || []).forEach((p) => { const x = clean(p.extract).split("\n")[0].replace(/\(\s*(?:[;,]\s*)+/g, "(").replace(/\s*\(\s*\)/g, "").replace(/\s{2,}/g, " "); out[p.title] = x; if (back[p.title]) out[back[p.title]] = x; });
    return out;
  } catch (x) { note("no biographies: " + why(x)); return {}; }
}
// Every film each of them worked on behind the camera, in one question
async function credits(ids) {                                // { person: [{ id, tmdb, title, label2 }] }, newest first
  const out = {}; ids.forEach((q) => { out[q] = []; }); if (!ids.length) return out;
  const rows = await sparql("SELECT ?who ?f ?name (SAMPLE(?i) AS ?imdb) (SAMPLE(?t) AS ?tmdb) (MIN(YEAR(?d)) AS ?year) WHERE { VALUES ?who { " + ids.map((q) => "wd:" + q).join(" ") + " } VALUES ?p { " + CREW.map((x) => "wdt:" + x[0]).join(" ") + " } ?f ?p ?who; wdt:P345 ?i; rdfs:label ?name. FILTER(LANG(?name) IN (\"en\", \"mul\")) ?f wdt:P31/wdt:P279* wd:Q11424. OPTIONAL { ?f wdt:P577 ?d } OPTIONAL { ?f wdt:P4947 ?t } } GROUP BY ?who ?f ?name LIMIT 6000");
  const val = (r, k) => clean(r[k] && r[k].value), year = (f) => Number(f.label2) || 0;
  rows.forEach((r) => { const l = out[val(r, "who").split("/").pop()], f = { id: val(r, "imdb"), tmdb: val(r, "tmdb"), title: val(r, "name"), label2: val(r, "year") }; if (l && f.id && f.title && !l.some((x) => x.id === f.id)) l.push(f); });
  Object.values(out).forEach((l) => l.sort((a, b) => year(b) - year(a) || a.title.localeCompare(b.title)));
  return out;
}
// What your server has by someone, posters and all
async function known(p) {
  const out = {}; if (!p.here) return out;
  try { listed(await app.jellyfin("/Items", { personIds: p.here, recursive: true, includeItemTypes: "Movie", fields: "ProviderIds", limit: 300 })).forEach((it) => file(out, it, [it.Id, picture(it, "Primary")])); } catch (_) {}
  return out;
}
// Opened over a film that's playing: pause it, and carry on when the last page closes. A film that was already paused is left alone.
let video = null, paused = false, deep = 0;                  // paused: by us. deep: how many of our pages are open
const plain = (x) => String(x || "").replace(/-/g, "").toLowerCase();
const wantsPause = () => { const v = app.settings.get("pause"); return v !== false && v !== "false"; };
function turnTo(page) { deep++; app.open(page); }
function pauseFor(id) {
  deep = 0;
  if (!wantsPause() || !video || video.state !== "playing" || plain(video.id) !== plain(id)) return;
  paused = true; Promise.resolve(app.player.pause()).catch((x) => { paused = false; note("couldn't pause: " + why(x)); });
}
app.on("playback", (e) => {
  const before = video; video = e && e.id && e.state !== "stopped" ? { id: e.id, state: e.state } : null;
  if (!video || (before && before.id !== video.id)) paused = false;
});
function carryOn() {
  if (!paused) return;
  paused = false; if (video && video.state === "paused") Promise.resolve(app.player.resume()).catch((x) => note("couldn't carry on: " + why(x)));
}
app.on("close", () => { deep = Math.max(0, deep - 1); if (!deep) carryOn(); });
async function open(id, wait) {
  const mine = ++turn; app.set("status", "Looking it up\u2026");
  try {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const got = await app.jellyfin("/Items", { ids: id, fields: "ProviderIds,People" }), it = got && got.Items && got.Items[0];
    if (!it) throw new Error("your library doesn't know this film");
    library().catch(() => {});                               // so it's ready by the time someone's chosen
    if (mine !== turn) return;
    film = it; const art = picture(it, "Backdrop");
    if (kept[id]) { show(kept[id]); app.set("status", ""); turnTo("reader"); return; }
    show({ pages: [cover(it, art)], people: [], facts: [] }); turnTo("reader");
    const b = await make(it); if (mine !== turn) return;
    if (b.pages.length > 1) { kept[id] = b; show(b); app.set("status", b.stories ? "" : "Nobody's written up how this one was made, so there isn't much here."); } else app.set("status", "There's nothing to read about this one yet.");
  } catch (x) { if (mine !== turn) return; note(why(x)); app.set("status", "Couldn't look it up: " + why(x) + "."); if (!deep) carryOn(); if (!film) app.toast("Couldn't look it up: " + why(x)); }
}
app.on("setting", () => { Object.keys(kept).forEach((k) => delete kept[k]); });      // a new key means new booklets
app.on("show", (value) => { const id = guid(value); pauseFor(id); open(id); });           // from a skin's Details or player, with the film's ID
app.on("filmnerd", (id) => { deep = 0; open(guid(id)); });              // from the hold-OK menu

// ---------- Which films are yours: everything in your libraries, collections, catalogues and favourites
const DAY = 24 * 3600000, FOLDERS = ["BoxSet", "Folder", "CollectionFolder", "UserView", "Playlist"];
let shelf = null, walking = null;                            // { at, films: { imdb, "t" + tmdb or "title|year": [id, picture tag] } }
const idOf = (it, name) => { const p = it.ProviderIds || {}, k = Object.keys(p).find((x) => x.toLowerCase() === name); return k ? clean(p[k]) : ""; };
const byName = (title, year) => plainHead(title) + "|" + clean(year);
const file = (into, it, v) => { const i = idOf(it, "imdb"), t = idOf(it, "tmdb"); if (i) into[i] = v; if (t) into["t" + t] = v; into[byName(it.Name, it.ProductionYear)] = v; };
const filed = (from, f) => from && (from[f.id] || (f.tmdb && from["t" + f.tmdb]) || from[byName(f.title, f.label2)]);
const listed = (got) => (Array.isArray(got) ? got : (got && got.Items) || []);
async function walk() {
  const films = {}, seen = new Set(), todo = []; let asked = 0, broken = 0;
  const add = (it) => file(films, it, [it.Id, (it.ImageTags || {}).Primary || ""]);
  const take = (it, deep) => { if (!FOLDERS.includes(it.Type)) { if (!/^(Series|Season|Episode|Audio|MusicAlbum|MusicArtist|Person|Book|Photo|TvChannel)$/.test(it.Type || "")) add(it); } else if (deep < 4 && !seen.has(it.Id) && !/^(tvshows|music|books|livetv)$/.test(it.CollectionType || "")) { seen.add(it.Id); todo.push({ id: it.Id, deep }); } };
  listed(await app.jellyfin("/UserViews")).forEach((v) => take(Object.assign({}, v, { Type: FOLDERS.includes(v.Type) ? v.Type : "UserView" }), 0));
  listed(await app.jellyfin("/Items", { recursive: true, filters: "IsFavorite", includeItemTypes: "Movie", fields: "ProviderIds", limit: 1000 }).catch(() => [])).forEach((x) => take(x, 9));
  let busy = 0;
  const work = async () => {
    for (;;) {
      const f = todo.shift(); if (!f) { if (!busy) return; await new Promise((r) => setTimeout(r, 50)); continue; }
      busy++;
      try {
        // A server can send fewer at a time than it's asked for, so a list only ends when there's nothing new. One can go on for ever, so there's a limit
        const had = new Set();
        for (let from = 0, step = 0; from < 1500 && asked < 1500; from += step) {
          asked++; const ask = () => app.jellyfin("/Items", { parentId: f.id, fields: "ProviderIds", startIndex: from, limit: 100 });
          const some = listed(await ask().catch(() => new Promise((r) => setTimeout(r, 1500)).then(ask))).filter((x) => x && x.Id && !had.has(x.Id));
          if (!some.length) break;
          some.forEach((x) => { had.add(x.Id); take(x, f.deep + 1); }); step = step || some.length;
        }
      } catch (x) { broken++; note("couldn't read a list: " + why(x)); }
      busy--;
    }
  };
  await Promise.all([work(), work(), work()]);
  note("library: " + Object.keys(films).filter((k) => /^tt/.test(k)).length + " films from " + seen.size + " lists, " + asked + " requests" + (broken ? ", " + broken + " failed" : "") + (asked >= 1500 ? ", stopped at the limit" : ""));
  return { at: Date.now(), films };
}
async function library() {
  if (!shelf) try { shelf = (await app.storage.get("library3")) || null; } catch (_) {}
  if (!walking && (!shelf || Date.now() - shelf.at > DAY / 4)) {
    walking = walk().then((got) => { if (Object.keys(got.films).length) { shelf = got; Promise.resolve(app.storage.set("library3", got)).catch(() => {}); } walking = null; }, (x) => { walking = null; note("no library: " + why(x)); if (!shelf) throw x; });
    walking.catch(() => {});
  }
  if (!shelf) await walking;                                 // an older list will do while a new one is made
  return (shelf || { films: {} }).films;
}

// ---------- One person, and everything they made
let meeting = 0;
async function lookup(f) {                                   // finds a film on your server, whether or not it's in one of your lists
  const all = listed(await app.jellyfin("/Items", { searchTerm: f.title, includeItemTypes: "Movie", recursive: true, limit: 10, fields: "ProviderIds" }));
  return all.find((x) => idOf(x, "imdb") === f.id || (f.tmdb && idOf(x, "tmdb") === f.tmdb)) || all.find((x) => plainHead(x.Name) === plainHead(f.title) && Math.abs(Number(x.ProductionYear) - Number(f.label2)) <= 1);
}
async function see(from, item) {
  const f = from.find((x) => x.id === (item && item.id)) || item; if (!f) return;
  try { if (!f.here) { const it = await lookup(f); if (it) f.here = it.Id; } } catch (_) {}
  if (f.here) app.details(f.here); else app.toast("Your server doesn't have " + (f.title || "that one") + ".");
}
async function meet(p) {
  if (!p || !p.id) return;
  const now = ++meeting, gone = () => now !== meeting; films = []; mine = [];
  app.set("who", p.title); app.set("did", p.label2); app.set("face", p.thumb || ""); app.set("letters", initials(p.title)); app.set("about", clean(p.plot));
  app.set("minenote", "Looking through your library\u2026"); app.set("filmsnote", "Finding their films\u2026"); app.set("minecount", ""); app.set("filmscount", "");
  app.refresh("mine"); app.refresh("films"); turnTo("person");
  const b = booklet, own = film && idOf(film, "imdb"); if (b && b.bios) b.bios.then(() => { if (!gone()) app.set("about", clean(p.plot)); });
  try {
    let all = b && b.credits ? await b.credits.catch(() => null) : null;
    if (!all) all = await credits([p.id]);                   // asking about everyone at once failed, so ask about just this one
    if (gone()) return;
    films = (all[p.id] || []).filter((f) => f.id !== own).map((f) => Object.assign({}, f));
    app.set("filmscount", films.length ? String(films.length) : ""); app.set("filmsnote", films.length ? "" : "Wikidata doesn't list any other films for them.");
    // Some collections give a wide picture as the poster, so the library's own are the last resort
    const fill = (from) => { let any = false; films.forEach((f) => { const v = filed(from, f); if (!v) return; f.here = f.here || v[0]; if (!f.thumb && v[1]) { f.thumb = v[1]; any = true; } }); return any; };
    const find = (has) => films.forEach((f) => { const v = filed(has, f); if (v) f.here = f.here || v[0]; });
    const both = () => { app.refresh("mine"); app.refresh("films"); };
    const yours = (has) => { mine = films.filter((f) => filed(has, f)); app.set("minecount", mine.length ? String(mine.length) : ""); app.set("minenote", mine.length ? "" : "None of their other films are in your lists."); app.refresh("mine"); };
    if (shelf) { find(shelf.films); yours(shelf.films); }      // what's already here goes up straight away
    app.refresh("films");
    await Promise.all([
      (p.known || known(p)).then((x) => { if (!gone() && fill(x)) both(); }),
      library().then((has) => { if (gone()) return; find(has); yours(has); app.refresh("films"); }, (x) => { if (!gone()) app.set("minenote", "Couldn't read your library: " + why(x) + "."); }),
    ]);
    if (gone()) return;
    let done = 0; const todo = films.filter((f) => !f.thumb).slice(0, 60), look = async () => { for (let f; (f = todo.shift());) { if (gone()) return; try { const it = await lookup(f); if (it) { f.here = it.Id; f.thumb = picture(it, "Primary") || undefined; } } catch (_) {} if (++done % 11 === 0 && !gone()) both(); } };
    await Promise.all([look(), look(), look(), look(), look()]); if (gone()) return;
    const has = (shelf || {}).films, bare = films.filter((f) => !f.thumb && filed(has, f)); bare.forEach((f) => { const v = filed(has, f); f.thumb = (v[1] && picture({ Id: v[0], ImageTags: { Primary: v[1] } }, "Primary")) || undefined; });
    if (done || bare.length) both();
  } catch (x) { if (!gone()) { app.set("filmsnote", "Couldn't find their films: " + why(x) + "."); app.set("minenote", "Nothing to compare with your library."); } }
}
["status", "who", "did", "face", "about", "filmsnote", "minenote", "filmscount", "minecount", "more"].forEach((n) => app.set(n, "")); show({ pages: [], people: [], facts: [] });
app.set("status", "Hold OK on a film and choose Film Nerd."); app.set("ready", "yes");
