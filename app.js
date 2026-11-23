(() => {
"use strict";
// ---------- Plan data (from "Trainingsplan Nov 2026 – Apr 2027") ----------
const DEFAULTS = { start: "2026-11-02", block1End: "2027-02-28", hyrox: "2027-03-27", event: "2027-04-30", ftp: null };

// Kraftblock nach "Hyrox_Kraftblock_8_Wochen.md", Variante A (3 Einheiten, Ganzkörper A → B → C)
// sets/lo/hi = Wochen 1–3 (Aufbau), str = Wochen 5–7 (Grundkraft)
// role: main = Hauptübung (8er-Test in Woche 8), acc = Zusatzübung, steady = Kettlebell (bleibt in Entlastung gleich)
const EX_BASE = {
  squat:    {name:"Kniebeuge (Back Squat)", role:"main", sets:3, lo:8, hi:8, str:{sets:4, lo:5, hi:5}, inc:5, start:40, pause:"2,5–3 min"},
  pull:     {name:"Klimmzüge", role:"acc", sets:3, lo:5, hi:8, str:{sets:4, lo:4, hi:6}, bodyweight:true, pause:"Supersatz", tip:"Bei Bedarf mit Band oder Maschine. Erst Wiederholungen steigern, dann Zusatzgewicht."},
  bss:      {name:"Bulgarian Split Squat (Kurzhanteln)", role:"acc", sets:3, lo:8, hi:8, str:{sets:3, lo:6, hi:6}, per:"pro Bein", inc:2, pause:"90 s"},
  suitcase: {name:"Kettlebell Suitcase Carry", role:"steady", sets:3, lo:30, hi:30, unit:"m", per:"pro Seite", inc:4, pause:"60 s", tip:"Kettlebell einseitig, Schultern und Hüfte bleiben waagerecht. Direkter Transfer zum Farmers Carry."},
  bench:    {name:"Bankdrücken (Langhantel)", role:"main", sets:3, lo:8, hi:8, str:{sets:4, lo:5, hi:5}, inc:2.5, start:40, pause:"2,5 min"},
  bbrow:    {name:"Langhantelrudern vorgebeugt", role:"acc", sets:3, lo:8, hi:8, str:{sets:4, lo:6, hi:6}, inc:2.5, pause:"Supersatz"},
  dbpress:  {name:"Schulterdrücken stehend (Kurzhanteln)", role:"acc", sets:3, lo:8, hi:8, str:{sets:3, lo:6, hi:6}, inc:2, pause:"90 s"},
  csrow:    {name:"Brustgestütztes Kurzhantelrudern", role:"acc", sets:3, lo:8, hi:8, str:{sets:4, lo:6, hi:6}, inc:2, pause:"Supersatz", tip:"Schrägbank auf 30–45°, Brust bleibt auf der Bank. Ellbogen eng zum Körper ziehen, oben kurz halten."},
  halolift: {name:"Kettlebell Halo + Diagonal-Heben (halbkniend)", role:"steady", sets:3, lo:8, hi:8, per:"pro Seite", inc:4, pause:"60 s", tip:"Erst 6 Halos pro Richtung, dann halbkniend die Kettlebell von der Hüfte diagonal vor dem Körper bis über die gegenüberliegende Schulter führen. Becken und Oberkörper bleiben nach vorne gerichtet, langsam ablassen."},
  halo:     {name:"Kettlebell Halo + Half-Kneeling Press", role:"steady", sets:3, lo:8, hi:8, per:"pro Seite", inc:4, pause:"60 s", tip:"Kettlebell um den Kopf kreisen, dann einarmig drücken. Rippenbogen unten, kein Hohlkreuz."},
  dead:     {name:"Kreuzheben (konventionell)", role:"main", sets:3, lo:6, hi:6, str:{sets:4, lo:4, hi:4}, inc:5, start:45, pause:"3 min", tip:"Bewusst eine Wiederholung weniger als bei den anderen Hauptübungen: Die Ermüdung der Wirbelsäule ist neben dem Laufen der teuerste Faktor."},
  pullW:    {name:"Klimmzüge (breiter Griff)", link:"pull", role:"acc", sets:3, lo:5, hi:8, str:{sets:4, lo:4, hi:6}, bodyweight:true, pause:"Supersatz", tip:"Erst Wiederholungen steigern, dann Zusatzgewicht."},
  lunge:    {name:"Walking Lunges mit Kurzhanteln", role:"acc", sets:3, lo:10, hi:10, str:{sets:3, lo:8, hi:8}, per:"pro Bein", inc:2, pause:"90 s"},
  tgu:      {name:"Kettlebell Turkish Get-Up (halbe Version)", role:"steady", sets:3, lo:3, hi:3, per:"pro Seite", inc:4, pause:"60 s", tip:"Aus der Rückenlage über Ellbogen und Hand in den Sitz und zurück. Langsam und kontrolliert."},
  // weitere Übungen, im Editor einsetzbar
  rdl:      {name:"Rumänisches Kreuzheben", role:"acc", sets:3, lo:8, hi:10, inc:5},
  legcurl:  {name:"Beinbeuger-Maschine", role:"acc", sets:3, lo:10, hi:10, str:{sets:3, lo:8, hi:8}, inc:2.5},
  calf:     {name:"Wadenheben stehend", role:"acc", sets:3, lo:12, hi:12, str:{sets:3, lo:10, hi:10}, inc:2.5},
  hipthrust:{name:"Hip Thrust (Langhantel)", role:"acc", sets:3, lo:10, hi:10, str:{sets:3, lo:8, hi:8}, inc:5},
  row:      {name:"Kabelrudern eng", role:"acc", sets:3, lo:10, hi:10, str:{sets:3, lo:8, hi:8}, inc:2.5},
  incline:  {name:"Schrägbankdrücken (Kurzhanteln)", role:"acc", sets:3, lo:10, hi:10, str:{sets:3, lo:8, hi:8}, inc:2},
  renegade: {name:"Kettlebell Renegade Row", role:"steady", sets:3, lo:6, hi:6, per:"pro Seite", inc:4},
  ohp:      {name:"Kurzhantel-Schulterdrücken sitzend", role:"acc", sets:3, lo:8, hi:10, inc:2},
  face:     {name:"Face Pulls", role:"acc", sets:3, lo:15, hi:15, inc:2.5},
  goblet:   {name:"Goblet Squat", role:"acc", sets:3, lo:10, hi:10, inc:2},
  farmer:   {name:"Farmers Carry", role:"steady", sets:4, lo:40, hi:40, unit:"m", inc:2},
  plank:    {name:"Plank", role:"steady", sets:3, lo:45, hi:45, unit:"s", bodyweight:true},
};
const WORKOUTS_BASE = {
  A: {title:"Kraft A – Kniebeuge-Fokus", ex:["squat","pull","bss","suitcase"], min:45, int:""},
  B: {title:"Kraft B – Bankdrücken-Fokus", ex:["bench","row","dbpress","halolift"], min:45, int:""},
  C: {title:"Kraft C – Kreuzheben-Fokus", ex:["dead","pullW","lunge","tgu"], min:45, int:""},
};
const WARMUP = ["5 × Katze-Kuh, 10 × Hüftkreisen pro Seite, 10 × Schulterkreisen mit Band",
  "10 × Kniebeuge mit Körpergewicht, 10 × Ausfallschritt im Wechsel, 10 × Glute Bridge",
  "Hauptübung: 2–3 Aufwärmsätze mit steigender Last (leere Stange → ca. 50 % → ca. 75 % des Arbeitsgewichts)"];

// ---------- date helpers ----------
const pad = n => String(n).padStart(2,"0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const mondayOf = s => { const d = parse(s); const wd = (d.getDay()+6)%7; d.setDate(d.getDate()-wd); return iso(d); };
const DAYS = ["So","Mo","Di","Mi","Do","Fr","Sa"];
const MONTHS = ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
const fmtShort = s => { const d = parse(s); return `${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
const fmtLong = s => { const d = parse(s); return `${["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"][d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const TODAY = iso(new Date());

// ---------- state ----------
const state = {
  tab: "day", date: TODAY, weekStart: mondayOf(TODAY),
  settings: {...DEFAULTS}, sessions: {}, weights: {}, custom: {}, garmin: {}, source: "local", edit: null
};

// ---------- your own changes to the plan (state.custom) ----------
// custom.ex[id]       = fields overriding an exercise (or a new exercise "x_…")
// custom.workouts[id] = {title, min, int, ex:[ids]} overriding a strength session
// custom.sessions[key]= {kind, title, dur, steps} overriding an endurance slot (key = block + weekday)
const EX = {}, WORKOUTS = {};
function applyCustom() {
  const c = state.custom || {};
  for (const k in EX) delete EX[k];
  for (const k in WORKOUTS) delete WORKOUTS[k];
  for (const [id, e] of Object.entries(EX_BASE)) EX[id] = {...e};
  for (const [id, e] of Object.entries(c.ex || {})) {
    const m = {...(EX_BASE[id] || {}), ...e};
    for (const k in m) if (m[k] === null) delete m[k];   // null = field cleared by you
    EX[id] = m;
  }
  for (const [id, w] of Object.entries(WORKOUTS_BASE)) {
    const o = (c.workouts || {})[id] || {};
    WORKOUTS[id] = {...w, ...o, ex: (o.ex || w.ex).filter(x => EX[x])};
  }
}
applyCustom();

// ---------- schedule ----------
function phaseOf(date) {
  const s = state.settings;
  if (date < s.start) return {id:"pre", label:"Vor dem Start"};
  if (date <= s.block1End) return {id:"b1", label:"Block 1 · Kraft + Basis"};
  if (date <= s.hyrox) return {id:"b2", label:"Block 2 · Hyrox + Radaufbau"};
  if (date <= s.event) return {id:"b3", label:"Block 3 · Heading East"};
  return {id:"post", label:"Nach Heading East"};
}
function block1Week(date) { return Math.floor(diffDays(state.settings.start, date) / 7) + 1; }
function ftpW(lo, hi) {
  const f = Number(state.settings.ftp);
  if (!f) return `${lo}–${hi} % FTP`;
  return `${lo}–${hi} % FTP (${Math.round(f*lo/100)}–${Math.round(f*hi/100)} W)`;
}

function sessionBase(date) {
  const s = state.settings, ph = phaseOf(date).id, wd = parse(date).getDay();
  if (date === s.hyrox) return {kind:"hyrox", title:"Hyrox Madrid Doubles", dur:"Wettkampf", steps:["Gemeinsam 8 × 1 km laufen, Stationen aufteilen.","Du: SkiErg, Rudern, Wall Balls. Bruder: Sled Push, Sled Pull, Sandbag Lunges.","Tempo beim Laufen bestimmt dein Bruder."]};
  if (date === s.event) return {kind:"bike", title:"Heading East · 600 km", dur:"Start", steps:["Verpflegung wie geübt: 60–90 g Kohlenhydrate pro Stunde.","Ruhig anfahren, Zone 2 halten."]};
  if (ph === "pre" || ph === "post") return {kind:"rest", title:"Frei", dur:"", steps:["Kein Plan für diesen Tag."]};

  if (ph === "b1") {
    const w = block1Week(date), deload = w % 4 === 0 || w > 16, feb = parse(date).getMonth() === 1;
    const qual = w <= 4 ? {t:"Rad Sweetspot", s:[`3 × 12 min bei ${ftpW(88,93)}, 5 min locker dazwischen`]}
      : (w % 2 === 1 ? {t:"Rad Sweetspot", s:[w <= 8 ? `3 × 15 min bei ${ftpW(88,93)}` : `2 × 20 min bei ${ftpW(88,93)}`, "5 min locker zwischen den Blöcken"]}
                     : {t:"Rad Schwelle", s:[`4 × 8 min bei ${ftpW(95,100)}, 4 min Pause`]});
    const map = {
      1:{kind:"strength", w:"A"},
      2:{kind:"bike", title:"Rad Zone 2", dur:"90 min", steps:[`Gleichmäßig bei ${ftpW(60,70)}`, "Trittfrequenz 85–95"]},
      3:{kind:"strength", w:"B", extra:"Danach 25 min lockerer Lauf"},
      4:{kind:"bike", title:qual.t, dur:"75 min", steps:qual.s, note:"Nicht am Tag vor Kraft A hart fahren."},
      5:{kind:"strength", w:"C"},
      6:{kind:"bike", title:"Lange Ausfahrt Zone 2", dur:"2,5–3 h", steps:[`Zone 2 bei ${ftpW(60,70)}`].concat(parse(date) >= parse("2026-12-01") ? [`2–3 Tempoblöcke à 15 min bei ${ftpW(76,85)}`] : []).concat(["60–90 g Kohlenhydrate pro Stunde, wie im Rennen"])},
      0: feb ? {kind:"hyrox", title:"Hyrox-Stationen", dur:"30–40 min", steps:["Kurze Station-Session statt Sonntagslauf","SkiErg-Ersatz (Straight-Arm-Pulldown + Burpees), Rudern, Wall Balls, Farmers Carry"]}
             : {kind:"run", title:"Lauf locker oder Ruhetag", dur:"45–60 min", steps:["Locker laufen oder frei nehmen. Mindestens ein kompletter Ruhetag pro Woche."]}
    };
    const x = {...map[wd], key: wd === 0 && feb ? "b1-0f" : "b1-" + wd};
    if (x.kind === "strength") { const W = WORKOUTS[x.w]; x.title = W.title; x.dur = `${W.min} min${x.extra ? " + 25 min" : ""}`; x.intensity = W.int; }
    if (deload) x.deload = true;
    return x;
  }
  const rot = () => ["A","B","C"][(Math.floor(diffDays(s.block1End, date) / 7) * 2 + (wd === 5 ? 1 : 0)) % 3];
  if (ph === "b2") {
    const taper = diffDays(date, s.hyrox) <= 6;
    const map = {
      1:{kind:"strength", w:rot()},
      2:{kind:"bike", title:"Rad Zone 2", dur:"90–120 min", steps:[`Gleichmäßig bei ${ftpW(60,70)}`]},
      3:{kind:"hyrox", title:"Hyrox-Session", dur:"45–60 min", steps:["Läufe + Stationen im Wechsel","2–3 Mal im März gemeinsam im Hyrox-Gym: Wechsel und Aufteilung üben"]},
      4:{kind:"bike", title:"Rad Schwelle oder Sweetspot", dur:"90 min", steps:[`4 × 10 min bei ${ftpW(95,100)} oder 2 × 20 min bei ${ftpW(88,93)}`]},
      5:{kind:"strength", w:rot()},
      6:{kind:"bike", title:"Lange Ausfahrt", dur:"4–5 h", steps:["Möglichst draußen","Verpflegung wie im Rennen testen"]},
      0:{kind:"rest", title:"Ruhetag", dur:"", steps:["Erholung"]}
    };
    const x = {...map[wd], key: "b2-" + wd};
    if (x.kind === "strength") { const W = WORKOUTS[x.w]; x.title = W.title; x.dur = `${W.min} min`; x.intensity = W.int; }
    if (taper) x.taper = "Hyrox-Woche: Umfang halbieren, Kraft nur leicht, zwei kurze Einheiten mit Intensität.";
    return x;
  }
  // b3
  const after = diffDays(s.hyrox, date), toGo = diffDays(date, s.event);
  if (after <= 7) {
    const easy = {1:{kind:"rest",title:"Ruhetag",dur:"",steps:["Nach Hyrox regenerieren"]},2:{kind:"bike",title:"Rad Zone 2 locker",dur:"60 min",steps:[`Locker bei ${ftpW(55,65)}`]},3:{kind:"strength",w:rot(),light:true},4:{kind:"bike",title:"Rad Zone 2",dur:"90 min",steps:[`Bei ${ftpW(60,70)}`]},5:{kind:"rest",title:"Ruhetag",dur:"",steps:["Erholung"]},6:{kind:"bike",title:"Lange Ausfahrt Zone 2",dur:"3–4 h",steps:["Ruhig, nur Zone 2"]},0:{kind:"bike",title:"Rad Zone 2",dur:"90 min",steps:["Locker"]}};
    const x = {...easy[wd], key: "b3r-" + wd}; if (x.kind==="strength"){x.title=WORKOUTS[x.w].title+" (leicht)";x.dur="35 min";x.intensity="halbe Sätze";} x.taper="Woche nach Hyrox: locker regenerieren, Rad in Zone 2."; return x;
  }
  if (toGo <= 10) {
    const t = {1:{kind:"bike",title:"Rad Zone 2",dur:"60 min",steps:["Locker, Beine bewegen"]},2:{kind:"bike",title:"Rad mit Tempoblöcken",dur:"60 min",steps:[`3 × 5 min bei ${ftpW(85,90)}`]},3:{kind:"rest",title:"Ruhetag",dur:"",steps:["Viel schlafen"]},4:{kind:"bike",title:"Rad Zone 2",dur:"45–60 min",steps:["Locker"]},5:{kind:"rest",title:"Ruhetag",dur:"",steps:["Ausrüstung packen"]},6:{kind:"bike",title:"Rad locker mit Tempo",dur:"90 min",steps:[`2 × 10 min bei ${ftpW(80,85)}`]},0:{kind:"bike",title:"Rad Zone 2",dur:"60 min",steps:["Locker"]}};
    const x = {...t[wd], key: "b3t-" + wd}; x.taper = "Taper: Umfang auf etwa 40 %, ein paar kurze Tempoblöcke, viel Schlaf."; return x;
  }
  const peak = {1:{kind:"strength",w:rot()},2:{kind:"bike",title:"Rad Zone 2",dur:"90–120 min",steps:[`Gleichmäßig bei ${ftpW(60,70)}`]},3:{kind:"bike",title:"Rad Zone 2 locker",dur:"60 min",steps:["Locker"]},4:{kind:"bike",title:"Rad Tempo",dur:"90 min",steps:[`3 × 15 min bei ${ftpW(76,85)}`]},5:{kind:"rest",title:"Ruhetag",dur:"",steps:["Vor dem langen Wochenende"]},6:{kind:"bike",title:"Lange Ausfahrt",dur:"6–8 h",steps:["Spitzenumfang","Einmal als Generalprobe: Taschen, Licht, Verpflegung, Kleidung für die Nacht"]},0:{kind:"bike",title:"Back-to-back Ausfahrt",dur:"3–4 h",steps:["Nach dem langen Samstag, Zone 2"]}};
  const x = {...peak[wd], key: "b3-" + wd}; if (x.kind==="strength"){const W=WORKOUTS[x.w];x.title=W.title;x.dur=`${W.min} min`;}
  return x;
}
// your weekday layout per block: custom.days[block][weekday] = weekday whose session goes there, or "rest"
const BLOCKS = {b1:"Block 1 · Nov–Feb", b2:"Block 2 · März bis Hyrox", b3:"Block 3 · April bis Heading East"};
function blockOf(date) { const id = phaseOf(date).id; return BLOCKS[id] ? id : null; }
function arrangedBase(date) {
  const s = state.settings, b = blockOf(date), map = b && ((state.custom || {}).days || {})[b];
  if (!map || date === s.hyrox || date === s.event) return sessionBase(date);
  const wd = parse(date).getDay(), src = map[wd];
  if (src === undefined || src === null || Number(src) === wd) return sessionBase(date);
  if (src === "rest") return {kind:"rest", title:"Ruhetag", dur:"", steps:["Erholung"], moved:true};
  // the session that normally falls on weekday `src` in this same week
  let srcDate = addDays(mondayOf(date), (Number(src) + 6) % 7);
  if (srcDate === s.hyrox || srcDate === s.event || blockOf(srcDate) !== b) srcDate = addDays(srcDate, blockOf(addDays(srcDate, -7)) === b ? -7 : 7);
  if (blockOf(srcDate) !== b) return sessionBase(date);
  const x = sessionBase(srcDate);
  return {...x, moved: true, from: Number(src)};
}
// one-off changes for a single date, kept in the day's record (synced like your entries):
// sessions[date].src  = date in the same week whose session takes place here (a swap sets both days)
// sessions[date].skip = true → this session drops out this week
const fixedDate = d => d === state.settings.hyrox || d === state.settings.event;
function srcOf(date) {
  const r = state.sessions[date] || {};
  return r.src && r.src !== date && mondayOf(r.src) === mondayOf(date) && !fixedDate(r.src) && !fixedDate(date) ? r.src : date;
}
function sessionCore(date) {
  const src = srcOf(date);
  let x = arrangedBase(src);
  if (src !== date) x = {...x, movedFrom: src};
  const o = x.key && x.kind !== "strength" && ((state.custom || {}).sessions || {})[x.key];
  if (!o) return x;
  return {...x, ...o, steps: o.steps && o.steps.length ? o.steps : x.steps, note: o.steps ? "" : x.note, edited: true};
}
function sessionFor(date) {
  if ((state.sessions[date] || {}).skip) {
    const orig = sessionCore(date);
    return {kind:"rest", title:"Ausgelassen", dur:"", steps:[`${orig.title} fällt in dieser Woche aus.`], skipped:true, orig};
  }
  return sessionCore(date);
}
// swap what happens on two days of the same week
function swapDays(a, b) {
  if (a === b || mondayOf(a) !== mondayOf(b) || fixedDate(a) || fixedDate(b)) return;
  const sa = srcOf(a), sb = srcOf(b), ra = ensure(a), rb = ensure(b);
  const ka = !!ra.skip, kb = !!rb.skip;
  if (sb === a) delete ra.src; else ra.src = sb;
  if (sa === b) delete rb.src; else rb.src = sa;
  if (kb) ra.skip = true; else delete ra.skip;
  if (ka) rb.skip = true; else delete rb.skip;
  persist("sessions/" + a); persist("sessions/" + b);
}
function setSkip(d, on) { const r = ensure(d); if (on) r.skip = true; else delete r.skip; persist("sessions/" + d); }
function resetWeek(ws) {
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), r = state.sessions[d];
    if (r && (r.src || r.skip)) { delete r.src; delete r.skip; persist("sessions/" + d); }
  }
}
const weekChanged = ws => [0,1,2,3,4,5,6].some(i => { const r = state.sessions[addDays(ws, i)] || {}; return r.src || r.skip; });
// every editable endurance slot, with the first date it occurs (for showing its default)
function enduranceSlots() {
  const s = state.settings, out = [], seen = new Set();
  for (let d = s.start; d < s.event; d = addDays(d, 1)) {
    if (d === s.hyrox) continue;
    const x = sessionBase(d);
    if (!x.key || x.kind === "strength" || seen.has(x.key)) continue;
    seen.add(x.key); out.push({key: x.key, date: d, base: x});
  }
  const order = {b1:0, b2:1, b3r:2, b3:3, b3t:4};
  return out.sort((a, b) => { const pa = a.key.split("-")[0], pb = b.key.split("-")[0]; if (pa !== pb) return order[pa] - order[pb]; const wa = (parseInt(a.key.split("-")[1]) + 6) % 7, wb = (parseInt(b.key.split("-")[1]) + 6) % 7; return wa - wb || a.key.localeCompare(b.key); });
}

// ---------- progression ----------
function exKey(id) { return EX[id].link || id; }
function history(id) {
  // all logged sessions (before current date) that contain this exercise or its linked base
  const key = exKey(id), out = [];
  for (const [d, s] of Object.entries(state.sessions)) {
    if (!s || !s.log) continue;
    for (const [eid, sets] of Object.entries(s.log)) {
      if (!EX[eid] || exKey(eid) !== key) continue;
      const done = (sets || []).filter(x => x && x.kg !== "" && x.kg != null && Number(x.reps) > 0);
      if (done.length) out.push({date:d, eid, sets:done});
    }
  }
  return out.sort((a,b) => a.date < b.date ? -1 : 1);
}
// where in the strength block a date sits
function strengthPhase(date) {
  if (phaseOf(date).id !== "b1") return {kind:"maint", label:"Erhaltung (März/April)",
    info:"Kraft halten: Hauptübung 3 schwere Sätze bei RPE 7–8, Zusatzübungen 2 Sätze, Kettlebell unverändert."};
  const w = block1Week(date);
  if (w > 16) return {kind:"deload", label:"Entlastung vor Block 2",
    info:"Hauptübung 2 Sätze mit ca. 80 % des letzten Arbeitsgewichts, Zusatzübungen 2 Sätze bei RPE 5–6. Kettlebell-Übungen bleiben gleich."};
  const cw = (w - 1) % 8 + 1, cyc = w > 8 ? 2 : 1, head = `Zyklus ${cyc} · Woche ${cw} von 8 · `;
  if (cw <= 3) return {kind:"vol", label:head + "Aufbau", info:"RPE 6–7,5: 2–4 Wiederholungen bleiben im Tank. Niemals bis zum Muskelversagen, du musst am nächsten Tag laufen können."};
  if (cw === 4) return {kind:"deload", label:head + "Entlastung", info:"Hauptübung 2 Sätze mit ca. 80 % des letzten Arbeitsgewichts, Zusatzübungen 2 Sätze bei RPE 5–6. Kettlebell-Übungen bleiben gleich."};
  if (cw <= 7) return {kind:"str", label:head + "Grundkraft", info:"RPE 7,5–8,5: 1–2 Wiederholungen bleiben im Tank. Weiterhin nie bis zum Versagen."};
  return {kind:"test", label:head + "Entlastung + Standortbestimmung",
    info:"Hauptübung: nach den Aufwärmsätzen ein Satz mit 8 sauberen Wiederholungen bei RPE 9 (kein Maximalversuch). Zusatzübungen locker. Notiere außerdem: maximale Klimmzüge am Stück und die Farmers-Carry-Distanz mit 2 × 24 kg."};
}
// sets and rep range for an exercise on a given day
function prescription(id, date) {
  const e = EX[id] || {}, sp = strengthPhase(date), role = e.role || "acc";
  const vol = {sets: e.sets, lo: e.lo, hi: e.hi}, str = e.str || vol;
  if (sp.kind === "vol") return vol;
  if (sp.kind === "str") return str;
  if (role === "steady") return vol;
  if (sp.kind === "deload") return {sets: 2, lo: vol.lo, hi: vol.hi};
  if (sp.kind === "test") return role === "main" ? {sets: 1, lo: 8, hi: 8} : {sets: 2, lo: str.lo, hi: str.hi};
  return role === "main" ? {sets: 3, lo: Math.min(5, str.lo), hi: Math.min(5, str.hi)} : {sets: 2, lo: str.lo, hi: str.hi};
}
const roundKg = (v, e) => { const st = (e.inc || 0) >= 2.5 ? 2.5 : (e.inc || 1); return Math.round(v / st) * st; };
const topKg = h => Math.max(...h.sets.map(x => Number(x.kg)));
// "Zuletzt am 4. Nov: 45 kg × 8 · 8 · 8" (sets grouped by weight, any earlier session incl. deloads)
function lastText(id, date) {
  const e = EX[id], h = history(id).filter(x => x.date < date);
  if (!h.length) return "";
  const last = h[h.length - 1], unit = e.unit ? " " + e.unit : "", groups = [];
  last.sets.forEach(x => {
    const kg = Number(x.kg), g = groups[groups.length - 1];
    if (g && g.kg === kg) g.reps.push(x.reps); else groups.push({kg, reps: [x.reps]});
  });
  const body = groups.map(g => {
    const reps = g.reps.join(" · ") + unit;
    if (e.bodyweight) return g.kg > 0 ? `+${num(g.kg)} kg × ${reps}` : `${reps}${e.unit ? "" : " Wdh."}`;
    return `${num(g.kg)} kg × ${reps}`;
  }).join(", ");
  const other = last.eid !== id ? ` (${EX[last.eid].name})` : "";
  return `Zuletzt am ${fmtShort(last.date)}${other}: ${body}`;
}
function reached(h) { const p = prescription(h.eid, h.date); return h.sets.length >= p.sets && h.sets.every(x => Number(x.reps) >= p.hi); }
function suggestion(id, date) {
  const e = EX[id], sp = strengthPhase(date);
  if (e.bodyweight) return {kg:null, text:""};
  // working sessions only: deload weeks and the light accessory work of test weeks do not count
  const work = history(id).filter(x => x.date < date).filter(x => { const k = strengthPhase(x.date).kind; return k !== "deload" && !(k === "test" && (EX[x.eid] || {}).role !== "main"); });
  if (!work.length) {
    const base = EX[exKey(id)];
    if (base.start != null) return {kg:base.start, text:`Startgewicht ${num(base.start)} kg${e.role === "main" ? " (inkl. 20-kg-Stange)" : ""}`};
    return {kg:null, text:"Erstes Mal: ein Gewicht wählen, bei dem 2–3 Wiederholungen im Tank bleiben"};
  }
  const last = work[work.length - 1], top = topKg(last), lk = strengthPhase(last.date).kind;
  if (sp.kind === "deload" && e.role !== "steady") { const kg = roundKg(top * 0.8, e); return {kg, text:`Entlastung: ca. 80 % von ${num(top)} kg`}; }
  if (sp.kind === "test" && e.role === "main") return {kg:top, text:`8er-Test: nach den Aufwärmsätzen so weit steigern, dass 8 saubere Wdh. bei RPE 9 gehen. Zuletzt ${num(top)} kg.`};
  if (sp.kind === "maint" && lk !== "maint") { const kg = lk === "test" ? roundKg(top * 0.9, e) : top; return {kg, text:`Erhaltung: mit ${num(kg)} kg weitermachen, RPE höchstens 8`}; }
  if (lk === "test" && sp.kind !== "test") { const kg = roundKg(top * 0.9, e); return {kg, text:`Neuer Zyklus: ca. 90 % deines 8er-Tests (${num(top)} kg)`}; }
  if (sp.kind === "str" && lk === "vol") { const kg = roundKg(top * 1.06, e); return {kg, text:`Grundkraft: Gewicht aus der Aufbauphase (${num(top)} kg) plus ca. 6 %`}; }
  if (reached(last)) return {kg: +(top + e.inc).toFixed(1), text:`Letztes Mal alles geschafft (${num(top)} kg). Bei RPE ≤ 7,5 → +${num(e.inc)} kg`};
  if (work.length >= 2) {
    const prev = work[work.length - 2];
    if (topKg(prev) === top && !reached(prev) && strengthPhase(prev.date).kind === lk) { const kg = roundKg(top * 0.9, e); return {kg, warn:true, text:`Zweimal die Zielwiederholungen verfehlt bei ${num(top)} kg → auf ${num(kg)} kg zurück und neu aufbauen`}; }
  }
  return {kg: top, text:`Gewicht halten (${num(top)} kg), bis alle Sätze sauber gehen`};
}

// ---------- validation ----------
// Everything that comes from outside the running app (device storage, sync, backup files) passes through
// cleanData(): unknown fields are dropped, every value is checked for type, range and format.
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/, RE_ID = /^[A-Za-z0-9_]{1,40}$/, RE_SLOT = /^b[0-9a-z]{1,3}-[0-6]f?$/;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const vStr = (v, max) => typeof v === "string" ? v.slice(0, max) : undefined;
const vNum = (v, lo, hi) => typeof v === "number" && isFinite(v) && v >= lo && v <= hi ? v : undefined;
const vInt = (v, lo, hi) => { const n = vNum(v, lo, hi); return n === undefined ? undefined : Math.round(n); };
const vOne = (v, list) => list.includes(v) ? v : undefined;
const put = (o, k, v) => { if (v !== undefined) o[k] = v; };
const putN = (o, k, raw, v) => { if (raw === null) o[k] = null; else if (v !== undefined) o[k] = v; };   // null = "cleared by you"
function cleanData(j) {
  j = isObj(j) ? j : {};
  const out = {settings: {}, sessions: {}, weights: {}, custom: {}, garmin: {}};
  const st = isObj(j.settings) ? j.settings : {};
  for (const k of ["start", "block1End", "hyrox", "event"]) if (typeof st[k] === "string" && RE_DATE.test(st[k])) out.settings[k] = st[k];
  putN(out.settings, "ftp", st.ftp, vNum(st.ftp, 30, 700)); put(out.settings, "u", vNum(st.u, 0, 1e14));

  for (const [d, r] of Object.entries(isObj(j.sessions) ? j.sessions : {})) {
    if (!RE_DATE.test(d) || !isObj(r)) continue;
    const o = {date: d};
    if (typeof r.done === "boolean") o.done = r.done;
    put(o, "note", vStr(r.note, 2000));
    if (typeof r.src === "string" && RE_DATE.test(r.src)) o.src = r.src;
    if (r.skip === true) o.skip = true;
    if (isObj(r.log)) {
      o.log = {};
      for (const [id, sets] of Object.entries(r.log)) {
        if (!RE_ID.test(id) || !Array.isArray(sets)) continue;
        o.log[id] = sets.slice(0, 20).map(x => { const t = {}; if (isObj(x)) { put(t, "kg", vNum(x.kg, 0, 1000)); put(t, "reps", vInt(x.reps, 0, 100000)); } return t; });
      }
    }
    put(o, "u", vNum(r.u, 0, 1e14));
    out.sessions[d] = o;
  }
  for (const [d, r] of Object.entries(isObj(j.weights) ? j.weights : {})) {
    if (!RE_DATE.test(d) || !isObj(r)) continue;
    const o = {date: d}; put(o, "kg", vNum(r.kg, 20, 400)); if (r.deleted === true) o.deleted = true; put(o, "u", vNum(r.u, 0, 1e14));
    out.weights[d] = o;
  }
  const c = isObj(j.custom) ? j.custom : {}, oc = out.custom;
  if (isObj(c.ex)) { oc.ex = {};
    for (const [id, e] of Object.entries(c.ex)) {
      if (!RE_ID.test(id) || !isObj(e)) continue;
      const o = {};
      put(o, "name", vStr(e.name, 80)); put(o, "role", vOne(e.role, ["main", "acc", "steady"]));
      put(o, "sets", vInt(e.sets, 1, 20)); put(o, "lo", vInt(e.lo, 1, 1000)); put(o, "hi", vInt(e.hi, 1, 1000));
      if (isObj(e.str)) { const t = {sets: vInt(e.str.sets, 1, 20), lo: vInt(e.str.lo, 1, 1000), hi: vInt(e.str.hi, 1, 1000)}; if (t.sets && t.lo && t.hi) o.str = t; }
      put(o, "inc", vNum(e.inc, 0.1, 100)); putN(o, "start", e.start, vNum(e.start, 0, 1000));
      putN(o, "unit", e.unit, vOne(e.unit, ["s", "m", "Schritte"]));
      putN(o, "per", e.per, vStr(e.per, 40)); putN(o, "pause", e.pause, vStr(e.pause, 40)); putN(o, "tip", e.tip, vStr(e.tip, 300));
      if (typeof e.bodyweight === "boolean") o.bodyweight = e.bodyweight;
      if (typeof e.link === "string" && RE_ID.test(e.link)) o.link = e.link;
      if (!EX_BASE[id] && !(o.name && o.sets && o.lo && o.hi)) continue;   // an own exercise must be complete
      oc.ex[id] = o;
    } }
  if (isObj(c.workouts)) { oc.workouts = {};
    for (const [id, w] of Object.entries(c.workouts)) {
      if (!WORKOUTS_BASE[id] || !isObj(w)) continue;
      const o = {}; put(o, "title", vStr(w.title, 80)); put(o, "min", vInt(w.min, 1, 600)); put(o, "int", vStr(w.int, 60));
      if (Array.isArray(w.ex)) o.ex = w.ex.filter(x => typeof x === "string" && RE_ID.test(x)).slice(0, 20);
      oc.workouts[id] = o;
    } }
  if (isObj(c.sessions)) { oc.sessions = {};
    for (const [k, x] of Object.entries(c.sessions)) {
      if (!RE_SLOT.test(k) || !isObj(x)) continue;
      const o = {kind: vOne(x.kind, ["bike", "run", "hyrox", "rest"]), title: vStr(x.title, 80)};
      if (!o.kind || !o.title) continue;
      o.dur = vStr(x.dur, 40) || "";
      o.steps = (Array.isArray(x.steps) ? x.steps : []).filter(t => typeof t === "string").slice(0, 20).map(t => t.slice(0, 200));
      oc.sessions[k] = o;
    } }
  if (isObj(c.days)) { oc.days = {};
    for (const b of ["b1", "b2", "b3"]) {
      if (!isObj(c.days[b])) continue;
      const m = {};
      for (const wd of ["0","1","2","3","4","5","6"]) { const v = c.days[b][wd]; if (v === "rest") m[wd] = "rest"; else { const n = vInt(v, 0, 6); if (n !== undefined) m[wd] = n; } }
      if (Object.keys(m).length) oc.days[b] = m;
    } }
  put(oc, "u", vNum(c.u, 0, 1e14));
  for (const [d, g] of Object.entries(isObj(j.garmin) ? j.garmin : {})) {
    if (!RE_DATE.test(d) || !isObj(g) || !Array.isArray(g.acts)) continue;
    const acts = g.acts.filter(isObj).slice(0, 20).map(a => {
      const o = {}; put(o, "id", vNum(a.id, 0, 1e15)); o.kind = vOne(a.kind, ["bike", "run", "other"]) || "other";
      o.type = typeof a.type === "string" && /^[a-z0-9_]{0,40}$/.test(a.type) ? a.type : "";
      o.name = vStr(a.name, 80) || ""; if (typeof a.start === "string" && /^\d\d:\d\d$/.test(a.start)) o.start = a.start;
      put(o, "min", vNum(a.min, 0, 3000)); put(o, "km", vNum(a.km, 0, 2000)); put(o, "w", vNum(a.w, 0, 3000)); put(o, "hr", vNum(a.hr, 0, 300));
      return o; });
    const o = {acts}; put(o, "u", vNum(g.u, 0, 1e14)); out.garmin[d] = o;
  }
  return out;
}
function adopt(c) { state.settings = {...DEFAULTS, ...c.settings}; state.sessions = c.sessions; state.weights = c.weights; state.custom = c.custom; state.garmin = c.garmin; applyCustom(); }

// ---------- storage (on this device) ----------
const LS = "trainingsplan-v1";
let storageOk = true;
function lsLoad(){ try { adopt(cleanData(JSON.parse(localStorage.getItem(LS) || "{}"))); } catch(e){ storageOk = false; } }
function lsSave(){ try { localStorage.setItem(LS, JSON.stringify({version:1, settings:state.settings, sessions:state.sessions, weights:state.weights, custom:state.custom, garmin:state.garmin})); storageOk = true; } catch(e){ storageOk = false; } setSync(); }
// every change stamps the record with `u` (ms) so two devices can be merged record by record
function persist(path) {
  const now = Date.now(), [col, id] = (path || "").split("/");
  if (col === "sessions" && state.sessions[id]) state.sessions[id].u = now;
  if (col === "weights") state.weights[id] = state.weights[id] && state.weights[id].kg ? {...state.weights[id], u: now} : {date: id, deleted: true, u: now};
  if (col === "settings") state.settings.u = now;
  if (col === "custom") { state.custom.u = now; applyCustom(); }
  lsSave(); Sync.schedule();
}
function setSync(){
  const el = document.getElementById("sync");
  if (!storageOk) { el.textContent = "Speichern nicht möglich (privater Modus?). Einträge gehen beim Schließen verloren."; return; }
  el.textContent = Sync.on() ? Sync.statusText() : "Daten liegen nur auf diesem Gerät. Unter Plan → Geräte-Sync kannst du den Abgleich einschalten.";
}

// ---------- sync across devices via a private GitHub Gist ----------
const Sync = (() => {
  const KEY = "trainingsplan-sync", FILE = "trainingsplan-data.json", DESC = "trainingsplan-sync (Trainingsplan App)";
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch(e){}
  let timer = null, busy = false, again = false, status = "idle", lastErr = "";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch(e){} };
  const api = async (path, opts = {}) => {
    const r = await fetch("https://api.github.com" + path, {...opts, headers: {"Accept":"application/vnd.github+json", "Authorization":"Bearer " + cfg.token, ...(opts.body ? {"Content-Type":"application/json"} : {})}});
    if (r.status === 401) throw new Error("auth");
    if (r.status === 404) throw new Error("notfound");
    if (!r.ok) throw new Error("http" + r.status);
    return r.json();
  };
  // --- encryption of the sync file: PBKDF2-SHA256 → AES-256-CTR + HMAC-SHA256 (encrypt-then-MAC).
  // The same scheme is implemented in tools/garmin_sync.py.
  const ITER = 200000, TAG = "trainingsplan-enc-v1", te = new TextEncoder();
  const b64 = u8 => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
  const unb64 = t => Uint8Array.from(atob(t), ch => ch.charCodeAt(0));
  const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; };
  let keyCache = null;
  async function keysFor(pass, salt, iter) {
    const id = pass + "|" + b64(salt) + "|" + iter;
    if (keyCache && keyCache.id === id) return keyCache;
    const km = await crypto.subtle.importKey("raw", te.encode(pass), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt, iterations: iter}, km, 512));
    keyCache = {id,
      aes: await crypto.subtle.importKey("raw", bits.slice(0, 32), {name: "AES-CTR"}, false, ["encrypt", "decrypt"]),
      mac: await crypto.subtle.importKey("raw", bits.slice(32), {name: "HMAC", hash: "SHA-256"}, false, ["sign", "verify"])};
    return keyCache;
  }
  async function seal(text, pass, saltB64) {
    const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
    const iv = new Uint8Array(16); crypto.getRandomValues(iv.subarray(0, 12));
    const k = await keysFor(pass, salt, ITER);
    const ct = new Uint8Array(await crypto.subtle.encrypt({name: "AES-CTR", counter: iv, length: 32}, k.aes, te.encode(text)));
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k.mac, cat(te.encode(TAG), salt, iv, ct)));
    return {app: "trainingsplan", enc: 1, kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct), mac: b64(mac)};
  }
  async function unseal(env, pass) {
    const iter = Number(env.iter);
    if (!(iter >= 100000 && iter <= 5000000)) throw new Error("badpass");
    let salt, iv, ct, mac; try { salt = unb64(env.salt); iv = unb64(env.iv); ct = unb64(env.ct); mac = unb64(env.mac); } catch (e) { throw new Error("badpass"); }
    if (salt.length !== 16 || iv.length !== 16) throw new Error("badpass");
    const k = await keysFor(pass, salt, iter);
    if (!await crypto.subtle.verify("HMAC", k.mac, mac, cat(te.encode(TAG), salt, iv, ct))) throw new Error("badpass");
    return new TextDecoder().decode(await crypto.subtle.decrypt({name: "AES-CTR", counter: iv, length: 32}, k.aes, ct));
  }
  const pickNewer = (a, b) => (!a ? b : !b ? a : ((b.u || 0) > (a.u || 0) ? b : a));
  function merge(local, remote) {
    const out = {settings: pickNewer(local.settings, remote.settings) || {}, custom: pickNewer(local.custom, remote.custom) || {}, sessions: {}, weights: {}, garmin: {}};
    for (const k of ["sessions", "weights", "garmin"]) {
      const keys = new Set([...Object.keys(local[k] || {}), ...Object.keys(remote[k] || {})]);
      keys.forEach(id => { out[k][id] = pickNewer((local[k] || {})[id], (remote[k] || {})[id]); });
    }
    return out;
  }
  async function findGist() {
    for (let page = 1; page <= 5; page++) {
      const list = await api(`/gists?per_page=100&page=${page}`);
      const hit = list.find(g => g.description === DESC && g.files && g.files[FILE]);
      if (hit) return hit.id;
      if (list.length < 100) break;
    }
    return null;
  }
  async function readRemote() {
    const g = await api("/gists/" + cfg.gist);
    const f = g.files && g.files[FILE]; if (!f) return {};
    let text = f.content;
    if (f.truncated) text = await (await fetch(f.raw_url)).text();
    try { return JSON.parse(text || "{}"); } catch(e) { return {}; }
  }
  const snapshot = () => ({app:"trainingsplan", version:1, settings:state.settings, sessions:state.sessions, weights:state.weights, custom:state.custom, garmin:state.garmin});
  async function run() {
    if (!cfg.token) return;
    if (busy) { again = true; return; }
    if (!navigator.onLine) { status = "offline"; setSync(); return; }
    busy = true; status = "syncing"; setSync();
    try {
      if (!cfg.gist) {
        cfg.gist = await findGist();
        if (!cfg.gist) {
          const first = JSON.stringify(snapshot());
          const g = await api("/gists", {method:"POST", body: JSON.stringify({description: DESC, public: false, files: {[FILE]: {content: cfg.pass ? JSON.stringify(await seal(first, cfg.pass)) : first}}})});
          cfg.gist = g.id;
        }
        save();
      }
      const raw = await readRemote(), sealed = isObj(raw) && raw.enc === 1;
      if (sealed && !cfg.pass) throw new Error("needpass");
      const remote = cleanData(sealed ? JSON.parse(await unseal(raw, cfg.pass)) : raw);
      const before = JSON.stringify(cleanData(snapshot()));
      const merged = cleanData(merge(snapshot(), remote));
      const mergedText = JSON.stringify({app:"trainingsplan", version:1, ...merged});
      const remoteText = JSON.stringify({app:"trainingsplan", version:1, ...remote});
      const localChanged = JSON.stringify(merged) !== before;
      // keep any field the person is typing into right now: re-stamped records win next round
      adopt(merged);
      lsSave();
      // write when the content differs, or when this device has a password and the file is still readable by anyone with its address
      if (mergedText !== remoteText || (!!cfg.pass && !sealed)) {
        const content = cfg.pass ? JSON.stringify(await seal(mergedText, cfg.pass, sealed ? raw.salt : null)) : mergedText;
        await api("/gists/" + cfg.gist, {method:"PATCH", body: JSON.stringify({files: {[FILE]: {content}}})});
      }
      cfg.sealed = !!cfg.pass;
      cfg.last = Date.now(); save(); status = "ok"; lastErr = "";
      if (localChanged) { const a = document.activeElement; if (!(a && /INPUT|TEXTAREA/.test(a.tagName))) render(); }
    } catch (e) {
      status = e.message === "needpass" ? "needpass" : e.message === "badpass" ? "badpass" : "error";
      lastErr = e.message === "needpass" ? "Der Sync-Speicher ist verschlüsselt. Gib unter Plan → Geräte-Sync das Passwort ein."
        : e.message === "badpass" ? "Das Passwort passt nicht zum verschlüsselten Sync-Speicher."
        : e.message === "auth" ? "Token ungültig oder abgelaufen. Unter Plan → Geräte-Sync neu eintragen."
        : e.message === "notfound" ? (cfg.gist = null, save(), "Sync-Speicher nicht gefunden, wird beim nächsten Mal neu gesucht.")
        : "Abgleich fehlgeschlagen. Neuer Versuch beim nächsten Öffnen.";
    } finally {
      busy = false; setSync();
      if (again) { again = false; schedule(500); }
    }
  }
  function schedule(ms = 2500) { if (!cfg.token) return; clearTimeout(timer); timer = setTimeout(run, ms); }
  function statusText() {
    if (status === "syncing") return "Gleicht ab …";
    if (status === "offline") return "Offline. Einträge werden abgeglichen, sobald wieder Internet da ist.";
    if (status === "error" || status === "needpass" || status === "badpass") return lastErr;
    if (cfg.last) { const d = new Date(cfg.last); return `Abgeglichen um ${pad(d.getHours())}:${pad(d.getMinutes())} · ${cfg.pass ? "verschlüsselt" : "auf allen Geräten verfügbar"}`; }
    return "Geräte-Sync ist an.";
  }
  return {
    on: () => !!cfg.token, run, schedule, statusText, merge,
    connect(token) { cfg = {token: token.trim()}; save(); return run().then(() => status); },
    disconnect() { cfg = {}; save(); status = "idle"; setSync(); },
    info: () => ({gist: cfg.gist, last: cfg.last, status, lastErr, encrypted: !!cfg.pass}),
    // set the password on this device; a wrong one (file already encrypted with another) is not kept
    async setPass(p) { const old = cfg.pass; cfg.pass = p; save(); await run(); if (status === "badpass" || status === "needpass") { cfg.pass = old; if (!old) delete cfg.pass; save(); } return status; },
  };
})();

// ---------- rendering ----------
const $view = document.getElementById("view");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const kindLabel = {strength:"Kraft", bike:"Rad", run:"Lauf", hyrox:"Hyrox", rest:"Ruhe"};
const num = v => String(v).replace(".", ",");

function header() {
  const s = state.settings, ph = phaseOf(state.tab === "week" ? state.weekStart : state.date);
  document.getElementById("phaseChip").textContent = ph.label.split(" · ")[0];
  const dH = diffDays(TODAY, s.hyrox), dE = diffDays(TODAY, s.event);
  const parts = [];
  if (dH >= 0) parts.push(`Hyrox in ${dH} Tagen`);
  if (dE >= 0) parts.push(`Heading East in ${dE} Tagen`);
  document.getElementById("countdown").textContent = parts.join(" · ") || "Trainingsplan";
  document.getElementById("viewTitle").textContent = {day:"Training", week:"Woche", plan:"Plan", progress:"Fortschritt", edit:"Plan anpassen"}[state.tab];
}

// ---------- Garmin ----------
// state.garmin[date] = {acts:[{id, kind:"bike"|"run"|"other", type, name, min, km, w, hr}], u}
// filled by tools/garmin_sync.py via the sync gist; rad and lauf days tick themselves off
const GARMIN_TYPES = {road_biking:"Rennrad", indoor_cycling:"Indoor-Rad", virtual_ride:"Virtuelle Ausfahrt", cycling:"Rad", gravel_cycling:"Gravel", mountain_biking:"MTB",
  running:"Laufen", treadmill_running:"Laufband", trail_running:"Trail", strength_training:"Krafttraining", indoor_rowing:"Rudern"};
const garminActs = d => ((state.garmin || {})[d] || {}).acts || [];
function garminMatch(d, x) {
  if (x.kind !== "bike" && x.kind !== "run") return [];
  return garminActs(d).filter(a => a.kind === x.kind);
}
// explicit tick wins (true or false); otherwise a matching Garmin activity counts
function isDone(d, x) {
  const r = state.sessions[d] || {};
  if (r.done === true || r.done === false) return r.done;
  return garminMatch(d, x).length > 0;
}
function actLine(a) {
  const parts = [GARMIN_TYPES[a.type] || a.name || "Aktivität"];
  if (a.min) parts.push(`${Math.round(a.min)} min`);
  if (a.km) parts.push(`${num(Math.round(a.km * 10) / 10)} km`);
  if (a.w) parts.push(`${Math.round(a.w)} W`);
  if (a.hr) parts.push(`Ø ${Math.round(a.hr)} bpm`);
  return parts.join(" · ");
}

function renderDay() {
  const d = state.date, x = sessionFor(d), rec = state.sessions[d] || {};
  const done = isDone(d, x), auto = done && rec.done !== true && garminMatch(d, x).length > 0;
  let h = `<div class="daynav">
    <button class="iconbtn" id="prevDay" aria-label="Vorheriger Tag">‹</button>
    <div class="daytitle"><div class="d">${fmtLong(d)}</div>${d !== TODAY ? `<button class="today-link" id="toToday">Zu heute springen</button>` : `<span class="muted" style="font-size:13px">Heute · ${esc(phaseOf(d).label)}</span>`}</div>
    <button class="iconbtn" id="nextDay" aria-label="Nächster Tag">›</button></div>`;
  if (x.deload) h += `<div class="notice">Entlastungswoche: Ausdauer mit etwa 60 % Umfang, Kraft nach Entlastungsschema.</div>`;
  if (x.taper) h += `<div class="notice">${esc(x.taper)}</div>`;
  h += `<section class="card"><div class="session-head"><div>
      <span class="tag k-${x.kind}">${kindLabel[x.kind]}</span>
      <h2 style="margin-top:6px">${esc(x.title)}</h2>
      <div class="meta">${[x.dur, x.intensity].filter(Boolean).map(esc).join(" · ")}</div></div>
      ${x.kind !== "rest" ? `<button class="donebtn" id="doneBtn" aria-pressed="${done}">${done ? (auto ? "✓ Garmin" : "✓ Erledigt") : "Erledigt"}</button>` : ""}
    </div>`;
  if (!fixedDate(d)) {
    const moved = x.movedFrom || (x.orig && x.orig.movedFrom);
    h += `<div class="dayactions">
      ${x.skipped ? `<span class="muted">${esc(x.orig.title)} fällt diese Woche aus.</span><button class="chip" id="unskip">Wieder einplanen</button>`
        : `<button class="chip" id="moveBtn" aria-expanded="${state.movePick === d}">${x.kind === "rest" ? "Einheit hierher holen" : "Verschieben"}</button>
           ${x.kind !== "rest" ? `<button class="chip" id="skipBtn">Diese Woche auslassen</button>` : ""}`}
      ${moved ? `<span class="muted">Verschoben von ${WD_NAMES[parse(moved).getDay()]}</span>` : ""}
    </div>`;
    if (state.movePick === d && !x.skipped) {
      const ws = mondayOf(d);
      h += `<div class="picker"><div class="eyebrow">${x.kind === "rest" ? "Welche Einheit soll an diesen Tag?" : "Tauschen mit"}</div>${[0,1,2,3,4,5,6].map(i => addDays(ws, i)).filter(o => o !== d && !fixedDate(o)).map(o => {
        const y = sessionFor(o);
        return `<button class="pick" data-swap="${o}"><span class="pd">${DAYS[parse(o).getDay()]}</span><span class="pt"><span class="tag k-${y.kind}">${kindLabel[y.kind]}</span> ${esc(y.title)}</span></button>`;
      }).join("")}<p class="muted" style="margin:6px 0 0;font-size:12.5px">Die beiden Tage tauschen ihre Einheiten, nur in dieser Woche.</p></div>`;
    }
  }
  if (garminActs(d).length) h += `<div class="garmin">${garminActs(d).map(a => `<div><span class="gdot"></span>${esc(actLine(a))}${a.name && GARMIN_TYPES[a.type] ? ` <span class="muted">· ${esc(a.name)}</span>` : ""}</div>`).join("")}</div>`;
  if (x.kind === "strength") {
    const W = WORKOUTS[x.w], sp = strengthPhase(d);
    h += `<div class="phasebox"><b>${esc(sp.label)}</b><span>${esc(sp.info)}</span></div>
      <details class="warm"><summary>Aufwärmen, 6–8 min</summary><ol class="steps">${WARMUP.map(t => `<li>${esc(t)}</li>`).join("")}</ol></details>`;
    h += `<div style="margin-top:14px">`;
    W.ex.forEach(id => {
      const e = EX[id], sug = suggestion(id, d), pr = prescription(id, d);
      const nSets = x.light ? Math.ceil(pr.sets / 2) : pr.sets;
      const sets = (rec.log && rec.log[id]) || [];
      const unit = e.unit || "Wdh.";
      const target = `${nSets} × ${pr.lo === pr.hi ? pr.lo : pr.lo + "–" + pr.hi} ${e.unit ? e.unit : ""}${e.per ? " " + e.per : ""}`.trim();
      h += `<div class="ex"><div class="ex-head"><span class="ex-name">${esc(e.name)}</span><span class="ex-target num">${esc(target)}${e.pause ? " · " + esc(e.pause) : ""}</span></div>`;
      const lt = lastText(id, d);
      if (lt) h += `<div class="last num">${esc(lt)}</div>`;
      if (sug.text) h += `<div class="hint${sug.warn ? " warn" : ""}">${esc(sug.text)}</div>`;
      if (e.tip) h += `<div class="tip">${esc(e.tip)}</div>`;
      h += `<div class="sets"><span class="h">Satz</span><span class="h">${e.bodyweight ? "Zusatz-kg" : "kg"}</span><span class="h">${unit === "Wdh." ? "Wdh." : esc(unit)}</span><span></span>`;
      for (let i = 0; i < nSets; i++) {
        const s = sets[i] || {}, on = s.kg !== undefined && s.reps !== undefined && s.reps !== "";
        const kgPh = sug.kg != null ? num(sug.kg) : (e.bodyweight ? "–" : "kg");
        h += `<span class="n">${i+1}</span>
          <input inputmode="decimal" id="kg-${id}-${i}" data-ex="${id}" data-i="${i}" data-f="kg" value="${s.kg != null ? esc(num(s.kg)) : ""}" placeholder="${kgPh}" aria-label="${esc(e.name)} Satz ${i+1} Gewicht">
          <input inputmode="numeric" id="rp-${id}-${i}" data-ex="${id}" data-i="${i}" data-f="reps" value="${s.reps != null ? esc(s.reps) : ""}" placeholder="${pr.hi}" aria-label="${esc(e.name)} Satz ${i+1} Wiederholungen">
          <button class="setchk" data-chk="${id}" data-i="${i}" aria-pressed="${on}" aria-label="Satz ${i+1} abhaken">✓</button>`;
      }
      h += `</div></div>`;
    });
    h += `</div>`;
    if (x.extra) h += `<p class="muted" style="margin:14px 0 0">${esc(x.extra)}</p>`;
    h += `<p class="muted" style="font-size:13px;margin:12px 0 0">Der Haken übernimmt Vorschlag und Zielwiederholungen, wenn ein Feld leer ist. Bei Schmerzen im unteren Rücken oder in den Knien (nicht Muskelkater): Einheit abbrechen.</p>`;
  } else {
    h += `<ul class="steps">${(x.steps||[]).map(s => `<li>${esc(s)}</li>`).join("")}</ul>`;
    if (x.note) h += `<p class="muted" style="font-size:13px;margin:8px 0 0">${esc(x.note)}</p>`;
  }
  if (x.kind !== "rest") h += `<label class="field" style="margin-top:14px">Notiz<textarea id="note-${d}" data-note="1" placeholder="Wie lief's? Puls, Watt, Gefühl …">${esc(rec.note || "")}</textarea></label>`;
  h += `</section>`;
  $view.innerHTML = h;

  document.getElementById("prevDay").onclick = () => { state.date = addDays(state.date, -1); state.movePick = null; render(); };
  document.getElementById("nextDay").onclick = () => { state.date = addDays(state.date, 1); state.movePick = null; render(); };
  const tt = document.getElementById("toToday"); if (tt) tt.onclick = () => { state.date = TODAY; render(); };
  const mv = document.getElementById("moveBtn"); if (mv) mv.onclick = () => { state.movePick = state.movePick === d ? null : d; renderDay(); };
  const sk = document.getElementById("skipBtn"); if (sk) sk.onclick = () => { setSkip(d, true); state.movePick = null; renderDay(); };
  const us = document.getElementById("unskip"); if (us) us.onclick = () => { setSkip(d, false); renderDay(); };
  $view.querySelectorAll("[data-swap]").forEach(b => b.onclick = () => { swapDays(d, b.dataset.swap); state.movePick = null; renderDay(); });
  const db_ = document.getElementById("doneBtn");
  if (db_) db_.onclick = () => { const r = ensure(d); r.done = !isDone(d, x); persist("sessions/"+d, r, true); renderDay(); };
  $view.querySelectorAll("input[data-ex]").forEach(inp => inp.addEventListener("input", () => {
    const r = ensure(d), id = inp.dataset.ex, i = +inp.dataset.i;
    r.log = r.log || {}; r.log[id] = r.log[id] || [];
    while (r.log[id].length <= i) r.log[id].push({});
    const v = inp.value.trim().replace(",", ".");
    r.log[id][i][inp.dataset.f] = v === "" ? undefined : (inp.dataset.f === "kg" ? Number(v) : parseInt(v, 10));
    if (r.log[id][i][inp.dataset.f] !== undefined && isNaN(r.log[id][i][inp.dataset.f])) r.log[id][i][inp.dataset.f] = undefined;
    persist("sessions/"+d, r);
    const btn = $view.querySelector(`[data-chk="${id}"][data-i="${i}"]`);
    const s = r.log[id][i]; btn.setAttribute("aria-pressed", String(s.kg !== undefined && s.reps !== undefined));
  }));
  $view.querySelectorAll("[data-chk]").forEach(btn => btn.onclick = () => {
    const r = ensure(d), id = btn.dataset.chk, i = +btn.dataset.i, e = EX[id];
    r.log = r.log || {}; r.log[id] = r.log[id] || [];
    while (r.log[id].length <= i) r.log[id].push({});
    const s = r.log[id][i];
    if (btn.getAttribute("aria-pressed") === "true") { r.log[id][i] = {}; }
    else {
      const sug = suggestion(id, d);
      if (s.kg === undefined) s.kg = sug.kg != null ? sug.kg : 0;
      if (s.reps === undefined) s.reps = prescription(id, d).hi;
    }
    persist("sessions/"+d, r, true); renderDay();
  });
  const note = $view.querySelector("[data-note]");
  if (note) note.addEventListener("input", () => { const r = ensure(d); r.note = note.value; persist("sessions/"+d, r); });
}
function ensure(d) { if (!state.sessions[d]) state.sessions[d] = {date:d}; return state.sessions[d]; }

function durHours(dur) {
  if (!dur) return 0;
  const m = dur.match(/([\d,]+)(?:–([\d,]+))?\s*(min|h)/g); if (!m) return 0;
  let tot = 0;
  m.forEach(part => { const mm = part.match(/([\d,]+)(?:–([\d,]+))?\s*(min|h)/); const a = parseFloat(mm[1].replace(",", ".")), b = mm[2] ? parseFloat(mm[2].replace(",", ".")) : a; const v = (a+b)/2; tot += mm[3] === "h" ? v : v/60; });
  return tot;
}
function renderWeek() {
  const ws = state.weekStart, edit = !!state.weekEdit;
  let planned = 0, doneH = 0, doneN = 0, total = 0;
  let rows = "";
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), x = sessionFor(d), r = state.sessions[d] || {}, hrs = durHours(x.dur);
    const dn = isDone(d, x), gm = garminMatch(d, x), gmin = gm.reduce((t, a) => t + (a.min || 0), 0);
    planned += hrs; if (x.kind !== "rest") total++; if (dn) { doneN++; doneH += gm.length && r.done !== true ? gmin / 60 : hrs; }
    const flag = x.skipped ? `<span class="flag">ausgelassen</span>` : x.movedFrom ? `<span class="flag">von ${DAYS[parse(x.movedFrom).getDay()]}</span>` : "";
    const title = x.skipped ? `<s>${esc(x.orig.title)}</s>` : esc(x.title);
    const info = `<div><div class="dname">${DAYS[parse(d).getDay()]}</div><div class="ddate">${fmtShort(d)}</div></div>
      <div style="min-width:0"><div class="wt">${title} ${flag}</div><div class="wd"><span class="tag k-${x.kind}" style="margin-right:6px">${kindLabel[x.kind]}</span>${esc(x.dur || "")}</div></div>`;
    if (edit) {
      const locked = fixedDate(d);
      rows += `<div class="wday editing${d === TODAY ? " is-today" : ""}">${info}
        <span class="wctl">${locked ? `<span class="muted" style="font-size:12px">fest</span>` : `
          <button class="iconbtn sm" data-up="${d}" aria-label="Mit dem Vortag tauschen"${i === 0 || fixedDate(addDays(d, -1)) ? " disabled" : ""}>↑</button>
          <button class="iconbtn sm" data-down="${d}" aria-label="Mit dem nächsten Tag tauschen"${i === 6 || fixedDate(addDays(d, 1)) ? " disabled" : ""}>↓</button>
          ${x.skipped ? `<button class="iconbtn sm" data-unskip="${d}" aria-label="Wieder einplanen">↺</button>`
            : x.kind === "rest" ? `<span class="iconbtn sm ghost"></span>` : `<button class="iconbtn sm" data-skip="${d}" aria-label="Diese Woche auslassen">✕</button>`}`}
        </span></div>`;
    } else {
      rows += `<button class="wday${d === TODAY ? " is-today" : ""}${x.skipped ? " skipped" : ""}" data-go="${d}">${info}
        ${x.kind === "rest" ? "<span></span>" : `<span class="check${dn ? " on" : ""}" aria-label="${dn ? "erledigt" : "offen"}">${dn ? "✓" : ""}</span>`}
      </button>`;
    }
  }
  const x0 = sessionFor(ws);
  const wk = phaseOf(ws).id === "b1" ? `Woche ${block1Week(ws)} von Block 1` : phaseOf(ws).label;
  $view.innerHTML = `<div class="daynav">
      <button class="iconbtn" id="prevW" aria-label="Vorherige Woche">‹</button>
      <div class="daytitle"><div class="d">${fmtShort(ws)} – ${fmtShort(addDays(ws,6))}</div><span class="muted" style="font-size:13px">${esc(wk)}${x0.deload ? " · Entlastung" : ""}</span></div>
      <button class="iconbtn" id="nextW" aria-label="Nächste Woche">›</button></div>
    <div class="weekstats">
      <div class="stat"><div class="v">${num(Math.round(planned*10)/10)} h</div><div class="l">geplant</div></div>
      <div class="stat"><div class="v">${num(Math.round(doneH*10)/10)} h</div><div class="l">erledigt</div></div>
      <div class="stat"><div class="v">${doneN}/${total}</div><div class="l">Einheiten</div></div>
    </div>
    <div class="row between"><span class="muted" style="font-size:13px">${edit ? "↑ ↓ tauscht mit dem Nachbartag, ✕ lässt die Einheit diese Woche aus." : weekChanged(ws) ? "Diese Woche ist angepasst." : ""}</span>
      <button class="chip" id="weekEdit">${edit ? "Fertig" : "Woche bearbeiten"}</button></div>
    <div class="week">${rows}</div>
    ${weekChanged(ws) ? `<button class="btn ghost" id="weekReset">Diese Woche auf den Plan zurücksetzen</button>` : ""}
    ${mondayOf(TODAY) !== ws ? `<button class="btn ghost" id="thisW">Zur aktuellen Woche</button>` : ""}`;
  document.getElementById("prevW").onclick = () => { state.weekStart = addDays(ws, -7); render(); };
  document.getElementById("nextW").onclick = () => { state.weekStart = addDays(ws, 7); render(); };
  document.getElementById("weekEdit").onclick = () => { state.weekEdit = !edit; render(); };
  const tw = document.getElementById("thisW"); if (tw) tw.onclick = () => { state.weekStart = mondayOf(TODAY); render(); };
  const wr = document.getElementById("weekReset");
  if (wr) wr.onclick = () => { if (wr.dataset.armed !== "1") { wr.dataset.armed = "1"; wr.textContent = "Wirklich zurücksetzen? Nochmal tippen"; return; } resetWeek(ws); render(); };
  $view.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { state.date = b.dataset.go; state.movePick = null; setTab("day"); });
  $view.querySelectorAll("[data-up]").forEach(b => b.onclick = () => { swapDays(b.dataset.up, addDays(b.dataset.up, -1)); render(); });
  $view.querySelectorAll("[data-down]").forEach(b => b.onclick = () => { swapDays(b.dataset.down, addDays(b.dataset.down, 1)); render(); });
  $view.querySelectorAll("[data-skip]").forEach(b => b.onclick = () => { setSkip(b.dataset.skip, true); render(); });
  $view.querySelectorAll("[data-unskip]").forEach(b => b.onclick = () => { setSkip(b.dataset.unskip, false); render(); });
}

function renderPlan() {
  const s = state.settings, total = diffDays(s.start, s.event) + 1;
  const seg = (a, b, cls, label) => `<div class="tl-seg ${cls}" style="width:${(diffDays(a,b)+1)/total*100}%">${label}</div>`;
  const nowPct = Math.min(100, Math.max(0, diffDays(s.start, TODAY) / total * 100));
  $view.innerHTML = `
  <section class="card stack">
    <h2>Phasen</h2>
    <div class="timeline">
      <div class="tl-bar">
        ${seg(s.start, s.block1End, "k-strength", "Block 1 · Kraft")}
        ${seg(addDays(s.block1End,1), s.hyrox, "k-hyrox", "Block 2")}
        ${seg(addDays(s.hyrox,1), s.event, "k-bike", "Block 3")}
      </div>
      ${TODAY >= s.start && TODAY <= s.event ? `<div class="tl-now" style="left:${nowPct}%" title="Heute"></div>` : ""}
      <div class="tl-labels"><span>${fmtShort(s.start)}</span><span>Hyrox ${fmtShort(s.hyrox)}</span><span>HE ${fmtShort(s.event)}</span></div>
    </div>
    <p class="muted" style="margin:0">Die Kraft aus dem Winter trägt durch Hyrox, das Radvolumen steigt bis zum Taper vor Heading East.</p>
  </section>
  <section class="card stack">
    <div class="row between"><h2>Plan anpassen</h2>${Object.keys(state.custom.ex || {}).length + Object.keys(state.custom.workouts || {}).length + Object.keys(state.custom.sessions || {}).length ? `<span class="tag k-strength">angepasst</span>` : ""}</div>
    <p class="muted" style="margin:0;font-size:13px">Übungen tauschen, Sätze und Wiederholungen ändern, Ausdauer-Einheiten umschreiben. Deine Einträge und Gewichtsverläufe bleiben erhalten.</p>
    <div class="editlist">
      ${Object.entries(WORKOUTS).map(([id, w]) => `<button class="editrow" data-editw="${id}"><span><span class="tag k-strength">Kraft</span> ${esc(w.title)}</span><span class="muted">${w.ex.length} Übungen ›</span></button>`).join("")}
      <button class="editrow" data-editdays="1"><span><span class="tag k-rest">Woche</span> Trainingstage verschieben</span><span class="muted">${Object.keys(state.custom.days || {}).length ? "angepasst " : ""}›</span></button>
      <button class="editrow" data-edits="list"><span><span class="tag k-bike">Ausdauer</span> Rad-, Lauf- und Hyrox-Einheiten</span><span class="muted">›</span></button>
    </div>
  </section>
  <section class="card">
    <h2>Ziele</h2>
    <ul class="plain">
      <li><b>1 · Heading East</b>, 600 km Ende April: Radausdauer, lange Fahrten, Verpflegung, Sitzfleisch.</li>
      <li><b>2 · Kraft und Muskelaufbau</b>, Nov–Feb: 3 Ganzkörper-Einheiten à 45 min (A Kniebeuge, B Bankdrücken, C Kreuzheben) im 8-Wochen-Zyklus, zweimal hintereinander.</li>
      <li><b>3 · Hyrox Madrid Doubles</b>, Ende März, mit dem Bruder.</li>
      <li><b>Laufend · Körperfett senken</b>: leichtes Defizit, viel Protein, Kraft bleibt Pflicht.</li>
    </ul>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Ziel bis Ende Februar: Kniebeuge 70–80 kg und Kreuzheben 90–100 kg für saubere 5er.</p>
  </section>
  <section class="card">
    <h2>Ernährung und Recomp</h2>
    <ul class="plain">
      <li><b>Defizit:</b> etwa 300–400 kcal unter Bedarf, nicht mehr.</li>
      <li><b>Protein:</b> 1,8–2,2 g pro kg, 4 Mahlzeiten mit je 30–40 g.</li>
      <li><b>Kohlenhydrate</b> vor und nach harten Einheiten, gespart wird an Ruhetagen.</li>
      <li><b>Lange Ausfahrten:</b> Verpflegung nicht ins Defizit rechnen.</li>
      <li><b>Messen:</b> Gewicht als Wochenschnitt, alle 4 Wochen Bauchumfang und Fotos. Ziel 0,25–0,5 kg pro Woche.</li>
      <li><b>Schlaf:</b> 7–9 Stunden.</li>
      <li><b>Ab Mitte März</b> auf Erhaltung essen.</li>
    </ul>
  </section>
  <section class="card">
    <h2>Hyrox-Aufteilung</h2>
    <ul class="plain">
      <li><b>Du:</b> SkiErg, Rudern, Wall Balls</li>
      <li><b>Bruder:</b> Sled Push, Sled Pull, Sandbag Lunges</li>
      <li><b>Geteilt:</b> Burpee Broad Jumps, Farmers Carry</li>
    </ul>
  </section>
  <section class="card stack">
    <h2>Einstellungen</h2>
    <p class="muted" style="margin:0;font-size:13px">Die genauen Eventdaten stehen nicht im Plan. Trag sie hier ein, damit die Wochen stimmen.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
      <label class="field">Start Block 1<input type="date" id="set-start" value="${s.start}"></label>
      <label class="field">Ende Block 1<input type="date" id="set-block1End" value="${s.block1End}"></label>
      <label class="field">Hyrox Madrid<input type="date" id="set-hyrox" value="${s.hyrox}"></label>
      <label class="field">Heading East Start<input type="date" id="set-event" value="${s.event}"></label>
      <label class="field">FTP (Watt)<input type="number" inputmode="numeric" id="set-ftp" value="${s.ftp ?? ""}" placeholder="nach dem FTP-Test"></label>
    </div>
  </section>
  <section class="card stack" id="syncCard">
    <h2>Geräte-Sync</h2>
    ${Sync.on() ? `
      <p style="margin:0">Der Abgleich ist an. Einträge erscheinen auf jedem Gerät, auf dem du denselben Token eingetragen hast, spätestens beim nächsten Öffnen.</p>
      <p class="muted" style="margin:0;font-size:13px" id="syncInfo">${esc(Sync.statusText())}</p>
      <div class="row" style="flex-wrap:wrap"><button class="btn" id="syncNow">Jetzt abgleichen</button><button class="btn ghost" id="syncOff">Auf diesem Gerät ausschalten</button></div>
      <div class="stack" style="border-top:1px solid var(--line);padding-top:12px">
        <h3>Verschlüsselung</h3>
        ${Sync.info().encrypted ? `<p style="margin:0">Verschlüsselung ist an. Deine Daten liegen bei GitHub nur verschlüsselt. Auf jedem weiteren Gerät gibst du dasselbe Passwort ein.</p>`
        : `<p style="margin:0">${Sync.info().status === "needpass" ? "Der Sync-Speicher ist verschlüsselt. Gib das Passwort ein, das du auf dem ersten Gerät gewählt hast." : "Mit einem Passwort liegen deine Daten bei GitHub nur noch verschlüsselt. Ohne Passwort kann sie jeder lesen, der die Adresse des Speichers kennt."}</p>
          <label class="field">Passwort, mindestens 12 Zeichen<input type="password" id="encPass" autocomplete="off"></label>
          <div class="row"><button class="btn" id="encOn">${Sync.info().status === "needpass" ? "Entsperren" : "Verschlüsselung einschalten"}</button></div>
          <p class="muted" style="margin:0;font-size:13px">Merke dir das Passwort gut, es lässt sich nicht zurücksetzen. Deine Daten auf diesem Gerät bleiben auch ohne Passwort lesbar. Der Garmin-Abgleich am Mac braucht dasselbe Passwort.</p>`}
        <p id="encMsg" class="muted" style="margin:0;font-size:13px" aria-live="polite"></p>
      </div>`
    : `
      <p style="margin:0">Deine Einträge werden in einem privaten Gist in deinem GitHub-Konto gespeichert und zwischen deinen Geräten abgeglichen.</p>
      <ol class="steps" style="font-size:14px">
        <li>Auf GitHub einen Token mit nur dem Recht <b>gist</b> erstellen: <a href="https://github.com/settings/tokens/new?scopes=gist&description=Trainingsplan%20App" target="_blank" rel="noopener">Token erstellen</a>. Ablaufdatum: „No expiration“ oder 1 Jahr.</li>
        <li>Den Token hier einfügen und verbinden.</li>
        <li>Auf jedem weiteren Gerät denselben Token eintragen. Die App findet den Speicher dann automatisch.</li>
      </ol>
      <label class="field">GitHub-Token<input type="password" id="syncToken" autocomplete="off" placeholder="ghp_…"></label>
      <div class="row"><button class="btn" id="syncConnect">Verbinden</button></div>`}
    <p id="syncMsg" class="muted" style="margin:0;font-size:13px" aria-live="polite"></p>
  </section>
  <section class="card stack">
    <h2>Backup</h2>
    <p class="muted" style="margin:0;font-size:13px">Alle Einträge liegen nur auf diesem Gerät. Sichere sie ab und zu als Datei, zum Beispiel in iCloud Drive. Mit der Datei kannst du sie auch auf ein anderes Gerät übertragen.</p>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="exportBtn">Backup speichern</button>
      <label class="btn ghost" style="display:inline-flex;align-items:center;cursor:pointer">Backup laden<input type="file" id="importFile" accept="application/json,.json" hidden></label>
    </div>
    <p id="backupMsg" class="muted" style="margin:0;font-size:13px" aria-live="polite"></p>
  </section>`;
  $view.querySelectorAll("[data-editw]").forEach(b => b.onclick = () => { state.edit = {type:"w", id:b.dataset.editw}; setTab("edit"); });
  $view.querySelectorAll("[data-editdays]").forEach(b => b.onclick = () => { state.edit = {type:"days", block:blockOf(TODAY) || "b1"}; setTab("edit"); });
  $view.querySelectorAll("[data-edits]").forEach(b => b.onclick = () => { state.edit = {type:"slots"}; setTab("edit"); });
  const conn = document.getElementById("syncConnect");
  if (conn) conn.onclick = async () => {
    const t = document.getElementById("syncToken").value.trim(), msg = document.getElementById("syncMsg");
    if (!/^(ghp_|github_pat_|gho_)/.test(t)) { msg.textContent = "Das sieht nicht wie ein GitHub-Token aus. Er beginnt mit „ghp_“."; return; }
    conn.disabled = true; msg.textContent = "Verbinde …";
    const st = await Sync.connect(t);
    if (st === "ok") { render(); document.getElementById("syncMsg").textContent = "Verbunden. Deine Einträge sind jetzt in deinem GitHub-Konto gesichert."; }
    else if (st === "needpass") { render(); document.getElementById("syncMsg").textContent = "Verbunden. Der Sync-Speicher ist verschlüsselt: Gib unten das Passwort ein."; }
    else { const i = Sync.info(); Sync.disconnect(); conn.disabled = false; msg.textContent = i.lastErr.startsWith("Token") ? "GitHub hat den Token abgelehnt. Prüfe, ob das Recht „gist“ angehakt ist." : "Verbindung fehlgeschlagen. Bist du online?"; }
  };
  const now_ = document.getElementById("syncNow");
  if (now_) now_.onclick = async () => { now_.disabled = true; await Sync.run(); now_.disabled = false; const i = document.getElementById("syncInfo"); if (i) i.textContent = Sync.statusText(); };
  const eo = document.getElementById("encOn");
  if (eo) eo.onclick = async () => {
    const p = document.getElementById("encPass").value, msg = document.getElementById("encMsg");
    if (p.length < 12) { msg.textContent = "Das Passwort braucht mindestens 12 Zeichen."; return; }
    eo.disabled = true; msg.textContent = "Verschlüssele …";
    const st = await Sync.setPass(p);
    if (st === "ok") { render(); document.getElementById("encMsg").textContent = "Verschlüsselung ist an."; }
    else { eo.disabled = false; msg.textContent = st === "badpass" ? "Das Passwort passt nicht zu den verschlüsselten Daten." : "Das hat nicht geklappt. Bist du online?"; }
  };
  const off = document.getElementById("syncOff");
  if (off) off.onclick = () => { Sync.disconnect(); render(); document.getElementById("syncMsg").textContent = "Abgleich auf diesem Gerät ausgeschaltet. Deine Daten bleiben hier und im Gist erhalten."; };
  document.getElementById("exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify({app:"trainingsplan", version:1, exported:new Date().toISOString(), settings:state.settings, sessions:state.sessions, weights:state.weights, custom:state.custom, garmin:state.garmin}, null, 1)], {type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `trainingsplan-backup-${TODAY}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    document.getElementById("backupMsg").textContent = "Backup erstellt.";
  };
  document.getElementById("importFile").addEventListener("change", ev => {
    const f = ev.target.files && ev.target.files[0]; if (!f) return;
    const msg = document.getElementById("backupMsg");
    f.text().then(t => {
      const j = JSON.parse(t);
      if (!isObj(j) || j.app !== "trainingsplan" || !isObj(j.sessions)) throw new Error("format");
      const c = cleanData(j), now = Date.now();
      // a restored backup is your latest word: stamp it so the next sync keeps it
      c.settings.u = now; c.custom.u = now; Object.values(c.sessions).forEach(r => r.u = now); Object.values(c.weights).forEach(r => r.u = now);
      adopt(c); lsSave(); Sync.schedule(); render();
      document.getElementById("backupMsg").textContent = `Backup vom ${fmtShort((j.exported || TODAY).slice(0,10))} geladen: ${Object.keys(state.sessions).length} Trainingstage, ${Object.keys(state.weights).length} Gewichtseinträge.`;
    }).catch(() => { msg.textContent = "Diese Datei ist kein Backup dieser App. Wähle die Datei „trainingsplan-backup-….json“."; });
  });
  ["start","block1End","hyrox","event","ftp"].forEach(k => {
    const el = document.getElementById("set-"+k);
    el.addEventListener("change", () => {
      const v = el.value; if (k !== "ftp" && !v) return;
      state.settings[k] = k === "ftp" ? (v ? Number(v) : null) : v;
      persist("settings/main", state.settings, true); render();
    });
  });
}

function lineChart(series, opts) {
  // series: [{name,color,pts:[{x:date,y}]}]
  const W = 600, H = 220, L = 40, R = 14, T = 12, B = 28;
  const all = series.flatMap(s => s.pts);
  if (!all.length) return `<p class="muted" style="margin:8px 0 0">${esc(opts.empty)}</p>`;
  const xs = all.map(p => parse(p.x).getTime()), ys = all.map(p => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 3*864e5; x1 += 3*864e5; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad_ = Math.max(1, (y1-y0)*0.15); y0 = Math.floor((y0-pad_)/opts.step)*opts.step; y1 = Math.ceil((y1+pad_)/opts.step)*opts.step;
  const sx = t => L + (t - x0) / (x1 - x0) * (W - L - R), sy = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = []; const n = 4; for (let i = 0; i <= n; i++) ticks.push(y0 + (y1-y0)*i/n);
  let g = ticks.map(v => `<line x1="${L}" x2="${W-R}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)" stroke-width="1"/><text x="${L-6}" y="${sy(v)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${num(Math.round(v*10)/10)}</text>`).join("");
  const d0 = new Date(x0), d1 = new Date(x1);
  g += `<text x="${L}" y="${H-8}" font-size="11" fill="var(--muted)">${fmtShort(iso(d0))}</text><text x="${W-R}" y="${H-8}" text-anchor="end" font-size="11" fill="var(--muted)">${fmtShort(iso(d1))}</text>`;
  series.forEach(s => {
    if (!s.pts.length) return;
    const p = s.pts.map(q => `${sx(parse(q.x).getTime()).toFixed(1)},${sy(q.y).toFixed(1)}`);
    g += `<polyline points="${p.join(" ")}" fill="none" stroke="${s.color}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.pts.forEach((q, i) => { const last = i === s.pts.length-1; g += `<circle cx="${sx(parse(q.x).getTime())}" cy="${sy(q.y)}" r="${last ? 4.5 : 2.5}" fill="${last ? s.color : "var(--surface)"}" stroke="${s.color}" stroke-width="2"><title>${s.name}: ${num(q.y)} ${opts.unit} am ${fmtShort(q.x)}</title></circle>`; });
  });
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label)}">${g}</svg></div>`;
}

function renderProgress() {
  const lifts = [["squat","Kniebeuge","var(--accent)"],["dead","Kreuzheben","var(--bike)"],["bench","Bankdrücken","var(--hyrox)"]];
  const series = lifts.map(([id,name,color]) => ({name, color, pts: history(id).map(h => ({x:h.date, y:Math.max(...h.sets.map(s => Number(s.kg)))}))}));
  const best = lifts.map(([id,name],i) => { const p = series[i].pts; return `<div class="stat"><div class="v">${p.length ? num(p[p.length-1].y) + " kg" : "–"}</div><div class="l">${name}</div></div>`; }).join("");
  const wEntries = Object.entries(state.weights).filter(([,v]) => v && v.kg).sort((a,b) => a[0] < b[0] ? -1 : 1);
  // weekly averages
  const weeks = {}; wEntries.forEach(([d,v]) => { const m = mondayOf(d); (weeks[m] = weeks[m] || []).push(Number(v.kg)); });
  const wAvg = Object.entries(weeks).sort((a,b)=>a[0]<b[0]?-1:1).map(([m,a]) => ({x:addDays(m,3), y:Math.round(a.reduce((s,v)=>s+v,0)/a.length*10)/10}));
  let trend = "";
  if (wAvg.length >= 2) { const a = wAvg[wAvg.length-2].y, b = wAvg[wAvg.length-1].y, dlt = Math.round((b-a)*10)/10; trend = `Letzte Woche ${dlt <= 0 ? "" : "+"}${num(dlt)} kg zum Vorwochenschnitt (Ziel: −0,25 bis −0,5 kg).`; }
  $view.innerHTML = `
  <section class="card stack">
    <div class="row between"><h2>Kraftwerte</h2><span class="muted" style="font-size:12px">schwerster Satz je Einheit</span></div>
    <div class="weekstats">${best}</div>
    ${lineChart(series, {unit:"kg", step:5, label:"Verlauf der Hauptübungen", empty:"Sobald du Sätze einträgst, erscheint hier dein Verlauf. Ziel bis Ende Februar: Kniebeuge 70–80 kg, Kreuzheben 90–100 kg."})}
    <div class="legend">${lifts.map(([,n,c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>
  </section>
  <section class="card stack">
    <h2>Körpergewicht</h2>
    <form class="inline-form" id="wForm">
      <label class="field">Datum<input type="date" id="w-date" value="${TODAY}"></label>
      <label class="field">Gewicht (kg)<input inputmode="decimal" id="w-kg" placeholder="z. B. 78,4"></label>
      <button class="btn" type="submit">Eintragen</button>
    </form>
    ${lineChart([{name:"Wochenschnitt", color:"var(--accent)", pts:wAvg}], {unit:"kg", step:1, label:"Körpergewicht Wochenschnitt", empty:"Trag dein Gewicht ein paarmal pro Woche ein. Die Linie zeigt den Wochenschnitt."})}
    ${trend ? `<p style="margin:0">${esc(trend)}</p>` : ""}
    ${wEntries.length ? `<table class="list num">${wEntries.slice(-8).reverse().map(([d,v]) => `<tr><td>${fmtLong(d)}</td><td>${num(v.kg)} kg <button class="del" data-delw="${d}" aria-label="Eintrag löschen">✕</button></td></tr>`).join("")}</table>` : ""}
  </section>`;
  document.getElementById("wForm").addEventListener("submit", e => {
    e.preventDefault();
    const d = document.getElementById("w-date").value, kg = Number(document.getElementById("w-kg").value.replace(",", "."));
    if (!d || !kg || kg < 30 || kg > 250) { document.getElementById("w-kg").focus(); return; }
    state.weights[d] = {date:d, kg}; persist("weights/"+d, state.weights[d], true); renderProgress();
  });
  $view.querySelectorAll("[data-delw]").forEach(b => b.onclick = () => { const d = b.dataset.delw; delete state.weights[d]; persist("weights/"+d, null, true); renderProgress(); });
}

// ---------- plan editor ----------
const UNITS = [["", "Wdh."], ["s", "Sekunden"], ["m", "Meter"], ["Schritte", "Schritte"]];
const SLOT_GROUPS = {b1:"Block 1 · Nov–Feb", "b1f":"Block 1 · Februar", b2:"Block 2 · März", b3r:"Block 3 · Woche nach Hyrox", b3:"Block 3 · Spitzenwochen", b3t:"Block 3 · Taper"};
const WD_NAMES = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
function cust() { const c = state.custom; c.ex = c.ex || {}; c.workouts = c.workouts || {}; c.sessions = c.sessions || {}; c.days = c.days || {}; return c; }
// stores only the fields you changed, so later updates of the base plan still reach everything else
function saveWorkout(id, patch) {
  const c = cust();
  c.workouts[id] = {...(c.workouts[id] || {}), ...patch};
  persist("custom/main");
}
function saveEx(id, patch) { const c = cust(); c.ex[id] = {...(c.ex[id] || {}), ...patch}; persist("custom/main"); }
const backBtn = label => `<button class="today-link" id="editBack" style="align-self:flex-start;font-size:14px">‹ ${label}</button>`;

function renderEdit() {
  const ed = state.edit || {type:"slots"};
  if (ed.type === "w") return renderEditWorkout(ed.id);
  if (ed.type === "s") return renderEditSlot(ed.key);
  if (ed.type === "days") return renderEditDays(ed.block);
  // list of endurance slots
  const slots = enduranceSlots();
  let h = backBtn("Zurück zum Plan") + `<p class="muted" style="margin:0">Jede Zeile ist ein fester Platz im Wochenplan. Deine Version gilt für alle Wochen dieses Abschnitts.</p>`;
  let group = "";
  slots.forEach(sl => {
    const g = sl.key === "b1-0f" ? "b1f" : sl.key.split("-")[0];
    if (g !== group) { if (group) h += `</div>`; group = g; h += `<h3 style="margin-top:6px">${SLOT_GROUPS[g]}</h3><div class="editlist">`; }
    const o = cust().sessions[sl.key], x = o ? {...sl.base, ...o} : sl.base;
    h += `<button class="editrow" data-slot="${sl.key}"><span style="min-width:0"><span class="muted" style="display:inline-block;width:34px">${DAYS[parseInt(sl.key.split("-")[1])]}</span> <span class="tag k-${x.kind}">${kindLabel[x.kind]}</span> ${esc(x.title)}${o ? ` <span class="tag k-strength">angepasst</span>` : ""}</span><span class="muted">›</span></button>`;
  });
  if (group) h += `</div>`;
  $view.innerHTML = h;
  document.getElementById("editBack").onclick = () => setTab("plan");
  $view.querySelectorAll("[data-slot]").forEach(b => b.onclick = () => { state.edit = {type:"s", key:b.dataset.slot}; render(); window.scrollTo(0,0); });
}

// a normal week of a block, to label the sessions you can place
function blockWeek(b) {
  const s = state.settings;
  let mon = b === "b1" ? mondayOf(s.start) : b === "b2" ? mondayOf(addDays(s.block1End, 1)) : mondayOf(addDays(s.hyrox, 8));
  if (b === "b2" && mon < addDays(s.block1End, 1)) mon = addDays(mon, 7);
  if (b === "b3" && diffDays(s.hyrox, mon) <= 7) mon = addDays(mon, 7);
  const out = {};
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), wd = parse(d).getDay(), x = sessionBase(d);
    let label = x.kind === "strength" ? (b === "b1" ? WORKOUTS[x.w].title : "Kraft (A, B, C im Wechsel)") : x.title;
    if (b === "b1" && wd === 0) label = "Lauf locker (ab Februar: Hyrox-Stationen)";
    out[wd] = {kind: x.kind, label, dur: x.dur};
  }
  return out;
}
function renderEditDays(b) {
  const c = cust(); c.days = c.days || {};
  const week = blockWeek(b), map = c.days[b] || {}, order = [1,2,3,4,5,6,0];
  const cur = wd => map[wd] === undefined ? wd : map[wd];
  const kindOf = v => v === "rest" ? "rest" : week[v].kind;
  // checks
  const warn = [];
  const used = order.map(cur).filter(v => v !== "rest");
  order.forEach(v => { if (week[v].kind !== "rest" && !used.includes(v)) warn.push(`„${week[v].label}“ kommt in der Woche nicht mehr vor.`); });
  order.forEach(v => { const n = used.filter(u => u === v).length; if (n > 1) warn.push(`„${week[v].label}“ steht ${n}× in der Woche.`); });
  for (let i = 0; i < 7; i++) { const a = order[i], z = order[(i + 1) % 7]; if (kindOf(cur(a)) === "strength" && kindOf(cur(z)) === "strength") warn.push(`Kraft am ${WD_NAMES[a]} und ${WD_NAMES[z]}: Zwischen zwei Krafteinheiten sollte mindestens ein Tag liegen.`); }
  if (!order.some(wd => kindOf(cur(wd)) === "rest") && b !== "b1") warn.push("Kein kompletter Ruhetag in der Woche.");
  if (b === "b1" && !order.some(wd => kindOf(cur(wd)) === "rest" || (cur(wd) === 0))) warn.push("Kein Ruhetag in der Woche. Der Sonntag (Lauf oder frei) ist als Ruhetag gedacht.");
  $view.innerHTML = backBtn("Zurück zum Plan") + `
  <div class="seg" role="tablist">${Object.entries(BLOCKS).map(([k, l]) => `<button role="tab" data-blk="${k}" aria-selected="${k === b}">${l.split(" · ")[0]}</button>`).join("")}</div>
  <section class="card stack">
    <div><div class="eyebrow">${BLOCKS[b]}</div><h2 style="margin-top:4px">Welche Einheit an welchem Tag?</h2></div>
    <p class="muted" style="margin:0;font-size:13px">Gilt für jede Woche dieses Blocks. Steigerungen, Entlastungswochen und der Wechsel von A, B und C laufen weiter mit. Hyrox und der Start von Heading East bleiben auf ihrem Datum.</p>
    <div class="daygrid">${order.map(wd => `
      <label class="dayrow"><span class="dname">${DAYS[wd]}</span>
        <select data-day="${wd}">${order.filter(v => week[v].kind !== "rest").map(v => `<option value="${v}"${String(cur(wd)) === String(v) ? " selected" : ""}>${esc(week[v].label)}${week[v].dur ? " · " + esc(week[v].dur) : ""}</option>`).join("")}
          <option value="rest"${kindOf(cur(wd)) === "rest" ? " selected" : ""}>Ruhetag</option></select></label>`).join("")}
    </div>
    ${warn.length ? `<div class="notice">${warn.map(esc).join("<br>")}</div>` : `<p class="muted" style="margin:0;font-size:13px">Jede Einheit kommt genau einmal vor.</p>`}
    <div class="row" style="flex-wrap:wrap">${c.days[b] ? `<button class="btn ghost" id="days-reset">Originale Tage wiederherstellen</button>` : ""}</div>
    <p id="days-msg" class="muted" style="margin:0;font-size:13px" aria-live="polite"></p>
  </section>
  <p class="muted" style="font-size:13px;margin:0">Aus dem Kraftplan: Beintage nicht direkt vor eine harte Lauf- oder Radeinheit legen. Ideal ist Kraft am selben Tag wie eine lockere Ausdauereinheit, Kraft zuerst oder mindestens 6 Stunden Abstand.</p>`;
  document.getElementById("editBack").onclick = () => setTab("plan");
  $view.querySelectorAll("[data-blk]").forEach(t => t.onclick = () => { state.edit = {type:"days", block:t.dataset.blk}; render(); });
  $view.querySelectorAll("[data-day]").forEach(sel => sel.addEventListener("change", () => {
    const wd = Number(sel.dataset.day), v = sel.value === "rest" ? (week[wd].kind === "rest" ? wd : "rest") : Number(sel.value);
    const m = {...(c.days[b] || {})}; m[wd] = v;
    // drop entries that point to their own day; no entries left = original layout
    Object.keys(m).forEach(k => { if (String(m[k]) === String(k)) delete m[k]; });
    if (Object.keys(m).length) c.days[b] = m; else delete c.days[b];
    persist("custom/main"); renderEditDays(b);
    document.getElementById("days-msg").textContent = `${WD_NAMES[wd]}: ${kindOf(v) === "rest" ? "Ruhetag" : week[v].label}. Gespeichert.`;
  }));
  const rs = document.getElementById("days-reset");
  if (rs) rs.onclick = () => { delete c.days[b]; persist("custom/main"); renderEditDays(b); document.getElementById("days-msg").textContent = "Originale Tage wiederhergestellt."; };
}

function renderEditSlot(key) {
  const sl = enduranceSlots().find(s => s.key === key); if (!sl) { state.edit = {type:"slots"}; return render(); }
  const o = cust().sessions[key], x = o ? {...sl.base, ...o, steps: o.steps || sl.base.steps} : sl.base;
  const g = key === "b1-0f" ? "b1f" : key.split("-")[0];
  $view.innerHTML = backBtn("Alle Ausdauer-Einheiten") + `
  <section class="card stack">
    <div><div class="eyebrow">${SLOT_GROUPS[g]} · ${WD_NAMES[parseInt(key.split("-")[1])]}</div><h2 style="margin-top:4px">${esc(x.title)}</h2></div>
    <label class="field">Art<select id="sl-kind">${["bike","run","hyrox","rest"].map(k => `<option value="${k}"${x.kind === k ? " selected" : ""}>${kindLabel[k]}</option>`).join("")}</select></label>
    <label class="field">Titel<input id="sl-title" value="${esc(x.title)}"></label>
    <label class="field">Dauer<input id="sl-dur" value="${esc(x.dur || "")}" placeholder="z. B. 90 min oder 2–3 h"></label>
    <label class="field">Inhalt, eine Zeile pro Punkt<textarea id="sl-steps" rows="5">${esc((x.steps || []).join("\n"))}</textarea></label>
    <p class="muted" style="margin:0;font-size:13px">Die Dauer zählt in die Wochenstunden, wenn sie als „90 min“ oder „2,5 h“ geschrieben ist.${!o && /FTP/.test((sl.base.steps || []).join(" ")) ? " Hinweis: Im Standard rechnet die App Watt aus deinem FTP. In deiner eigenen Version steht der Text so, wie du ihn schreibst." : ""}</p>
    <div class="row" style="flex-wrap:wrap"><button class="btn" id="sl-save">Speichern</button>${o ? `<button class="btn ghost" id="sl-reset">Standard wiederherstellen</button>` : ""}</div>
    <p id="sl-msg" class="muted" style="margin:0;font-size:13px" aria-live="polite"></p>
  </section>
  ${o ? `<section class="card"><div class="eyebrow">Standard aus dem Plan</div><p style="margin:6px 0 0"><b>${esc(sl.base.title)}</b> · ${esc(sl.base.dur || "")}</p><ul class="steps">${(sl.base.steps || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul></section>` : ""}`;
  document.getElementById("editBack").onclick = () => { state.edit = {type:"slots"}; render(); };
  document.getElementById("sl-save").onclick = () => {
    const title = document.getElementById("sl-title").value.trim();
    if (!title) { document.getElementById("sl-msg").textContent = "Gib der Einheit einen Titel."; return; }
    cust().sessions[key] = {kind: document.getElementById("sl-kind").value, title, dur: document.getElementById("sl-dur").value.trim(),
      steps: document.getElementById("sl-steps").value.split("\n").map(t => t.trim()).filter(Boolean)};
    persist("custom/main"); renderEditSlot(key); document.getElementById("sl-msg").textContent = "Gespeichert. Gilt ab sofort für alle Wochen dieses Abschnitts.";
  };
  const rs = document.getElementById("sl-reset");
  if (rs) rs.onclick = () => { delete cust().sessions[key]; persist("custom/main"); renderEditSlot(key); document.getElementById("sl-msg").textContent = "Standard wiederhergestellt."; };
}

function renderEditWorkout(id) {
  const w = WORKOUTS[id], c = cust(), changed = !!c.workouts[id] || WORKOUTS_BASE[id].ex.some(e => c.ex[e]);
  const others = Object.entries(EX).filter(([eid, e]) => !w.ex.includes(eid) && !e.link).sort((a, b) => a[1].name.localeCompare(b[1].name, "de"));
  let h = backBtn("Zurück zum Plan") + `
  <section class="card stack">
    <label class="field">Name der Einheit<input id="w-title" value="${esc(w.title)}"></label>
    <div class="grid2">
      <label class="field">Dauer (min)<input id="w-min" inputmode="numeric" value="${w.min}"></label>
      <label class="field">Intensität<input id="w-int" value="${esc(w.int || "")}"></label>
    </div>
  </section>`;
  w.ex.forEach((eid, i) => {
    const e = EX[eid];
    h += `<section class="card stack exedit" data-eid="${eid}">
      <div class="row between"><span class="eyebrow">Übung ${i + 1}</span><span class="row" style="gap:4px">
        <button class="iconbtn sm" data-mv="-1" data-i="${i}" aria-label="Nach oben"${i === 0 ? " disabled" : ""}>↑</button>
        <button class="iconbtn sm" data-mv="1" data-i="${i}" aria-label="Nach unten"${i === w.ex.length - 1 ? " disabled" : ""}>↓</button>
        <button class="iconbtn sm" data-rm="${i}" aria-label="Übung entfernen">✕</button></span></div>
      <label class="field">Übung<input data-f="name" value="${esc(e.name)}"></label>
      <div class="eyebrow">Wochen 1–3 · Aufbau</div>
      <div class="grid3">
        <label class="field">Sätze<input data-f="sets" inputmode="numeric" value="${e.sets}"></label>
        <label class="field">${e.unit ? "Ziel von" : "Wdh. von"}<input data-f="lo" inputmode="numeric" value="${e.lo}"></label>
        <label class="field">bis<input data-f="hi" inputmode="numeric" value="${e.hi}"></label>
      </div>
      <div class="eyebrow">Wochen 5–7 · Grundkraft</div>
      <div class="grid3">
        <label class="field">Sätze<input data-f="str.sets" inputmode="numeric" value="${(e.str || e).sets}"></label>
        <label class="field">${e.unit ? "Ziel von" : "Wdh. von"}<input data-f="str.lo" inputmode="numeric" value="${(e.str || e).lo}"></label>
        <label class="field">bis<input data-f="str.hi" inputmode="numeric" value="${(e.str || e).hi}"></label>
      </div>
      <div class="grid2">
        <label class="field">Art<select data-f="role">${[["main","Hauptübung"],["acc","Zusatzübung"],["steady","Kettlebell / Carry"]].map(([v, l]) => `<option value="${v}"${(e.role || "acc") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field">Pause<input data-f="pause" value="${esc(e.pause || "")}" placeholder="z. B. 90 s"></label>
      </div>
      <label class="field">Zusatz zur Wiederholungszahl<input data-f="per" value="${esc(e.per || "")}" placeholder="z. B. pro Seite"></label>
      <div class="grid3">
        <label class="field">Einheit<select data-f="unit">${UNITS.map(([v, l]) => `<option value="${v}"${(e.unit || "") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="field">Steigerung kg<input data-f="inc" inputmode="decimal" value="${e.bodyweight ? "" : num(e.inc ?? 2.5)}" ${e.bodyweight ? "disabled" : ""}></label>
        <label class="field">Start kg<input data-f="start" inputmode="decimal" value="${e.start != null ? num(e.start) : ""}" placeholder="frei" ${e.bodyweight ? "disabled" : ""}></label>
      </div>
      <label class="row" style="font-size:14px;gap:8px"><input type="checkbox" data-f="bodyweight"${e.bodyweight ? " checked" : ""}> Ohne Gewicht (z. B. Plank, Klimmzüge mit Körpergewicht)</label>
    </section>`;
  });
  h += `<section class="card stack">
    <h3>Übung hinzufügen</h3>
    <label class="field">Aus deinen Übungen<select id="addExisting"><option value="">Übung wählen …</option>${others.map(([eid, e]) => `<option value="${eid}">${esc(e.name)}</option>`).join("")}</select></label>
    <div class="row" style="flex-wrap:wrap"><button class="btn ghost" id="addNew">Neue Übung anlegen</button></div>
  </section>
  ${changed ? `<button class="btn ghost" id="w-reset">Diese Einheit auf den Originalplan zurücksetzen</button>` : ""}
  <p id="w-msg" class="muted" style="margin:0;font-size:13px" aria-live="polite"></p>`;
  $view.innerHTML = h;
  document.getElementById("editBack").onclick = () => setTab("plan");
  const rerender = msg => { renderEditWorkout(id); if (msg) document.getElementById("w-msg").textContent = msg; };
  document.getElementById("w-title").addEventListener("input", ev => { if (ev.target.value.trim()) saveWorkout(id, {title: ev.target.value.trim()}); });
  document.getElementById("w-min").addEventListener("input", ev => { const v = parseInt(ev.target.value, 10); if (v > 0 && v < 600) saveWorkout(id, {min: v}); });
  document.getElementById("w-int").addEventListener("input", ev => saveWorkout(id, {int: ev.target.value.trim()}));
  $view.querySelectorAll(".exedit").forEach(card => {
    const eid = card.dataset.eid;
    card.querySelectorAll("[data-f]").forEach(inp => inp.addEventListener(inp.type === "checkbox" || inp.tagName === "SELECT" ? "change" : "input", () => {
      const f = inp.dataset.f, raw = inp.value.trim().replace(",", ".");
      if (f === "name") { if (raw) saveEx(eid, {name: inp.value.trim()}); return; }
      if (f === "role") { saveEx(eid, {role: raw}); return; }
      if (f === "pause" || f === "per") { saveEx(eid, {[f]: inp.value.trim() || null}); return; }
      if (f.startsWith("str.")) {
        const v = Math.round(Number(raw)); if (!(v > 0) || v > 1000) return;
        const k = f.slice(4), cur = {...(EX[eid].str || {sets: EX[eid].sets, lo: EX[eid].lo, hi: EX[eid].hi}), [k]: v};
        if (k === "lo" && cur.hi < cur.lo) cur.hi = cur.lo;
        if (k === "hi" && cur.hi < cur.lo) return;
        saveEx(eid, {str: cur}); return;
      }
      if (f === "unit") { saveEx(eid, {unit: raw || null}); return rerender(); }
      if (f === "bodyweight") { saveEx(eid, {bodyweight: inp.checked}); return rerender(); }
      if (f === "start") { if (raw !== "" && !(Number(raw) >= 0)) return; saveEx(eid, {start: raw === "" ? null : Number(raw)}); return; }
      const v = Number(raw); if (!(v > 0) || v > 1000) return;
      const patch = {[f]: f === "inc" ? v : Math.round(v)};
      const cur = {...EX[eid], ...patch};
      if (f === "lo" && cur.hi < cur.lo) patch.hi = cur.lo;
      if (f === "hi" && cur.hi < cur.lo) return;
      saveEx(eid, patch);
    }));
  });
  $view.querySelectorAll("[data-mv]").forEach(b => b.onclick = () => {
    const i = +b.dataset.i, j = i + +b.dataset.mv, list = [...WORKOUTS[id].ex]; [list[i], list[j]] = [list[j], list[i]];
    saveWorkout(id, {ex: list}); rerender();
  });
  $view.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => {
    const i = +b.dataset.rm, list = [...WORKOUTS[id].ex], name = EX[list[i]].name; list.splice(i, 1);
    saveWorkout(id, {ex: list}); rerender(`„${name}“ entfernt. Bisherige Einträge dazu bleiben gespeichert, du kannst die Übung unten wieder hinzufügen.`);
  });
  document.getElementById("addExisting").addEventListener("change", ev => {
    const eid = ev.target.value; if (!eid) return;
    saveWorkout(id, {ex: [...WORKOUTS[id].ex, eid]}); rerender(`„${EX[eid].name}“ hinzugefügt.`); window.scrollTo(0, document.body.scrollHeight);
  });
  document.getElementById("addNew").onclick = () => {
    const eid = "x_" + Date.now().toString(36);
    cust().ex[eid] = {name: "Neue Übung", role: "acc", sets: 3, lo: 8, hi: 10, str: {sets: 3, lo: 6, hi: 8}, inc: 2.5, pause: "90 s"};
    saveWorkout(id, {ex: [...WORKOUTS[id].ex, eid]}); rerender();
    const inp = $view.querySelector(`.exedit[data-eid="${eid}"] [data-f="name"]`); if (inp) { inp.scrollIntoView({block:"center"}); inp.select(); }
  };
  const rs = document.getElementById("w-reset");
  if (rs) rs.onclick = () => {
    if (rs.dataset.armed !== "1") { rs.dataset.armed = "1"; rs.textContent = "Wirklich zurücksetzen? Nochmal tippen"; return; }
    delete c.workouts[id]; WORKOUTS_BASE[id].ex.forEach(e => delete c.ex[e]);
    persist("custom/main"); rerender("Auf den Originalplan zurückgesetzt. Deine Einträge bleiben erhalten.");
  };
}

function render() {
  header();
  ({day:renderDay, week:renderWeek, plan:renderPlan, progress:renderProgress, edit:renderEdit})[state.tab]();
}
function setTab(t) {
  state.tab = t;
  if (t === "week") state.weekStart = mondayOf(state.date);
  if (t !== "week") state.weekEdit = false;
  document.querySelectorAll("nav.tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === (t === "edit" ? "plan" : t) ? "page" : "false"));
  render(); window.scrollTo(0, 0);
}
document.querySelectorAll("nav.tabs button").forEach(b => b.onclick = () => setTab(b.dataset.tab));

// ---------- boot ----------
lsLoad(); render(); setSync();
Sync.schedule(300);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") Sync.schedule(300); else Sync.run(); });
window.addEventListener("online", () => Sync.schedule(300));
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch(e){}
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
})();
