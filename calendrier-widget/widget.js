// Calendrier : la page du jour, le mois avec les numéros de semaine, et les rendez-vous de Google Agenda.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const LOCALE = "fr-FR", FIRST = 1;   // semaine du lundi au dimanche
const AHEAD = 35;                     // jours de rendez-vous chargés
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const RED = P("#D92B3A", "#B5202E");
const S = system({ ground: P("#2046B4", "#132D77"), well: P("#173796", "#0B1F5B"), ink: "#FFFFFF", gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: "#F6DA6F", muted: P("#FFFFFFBF", "#FFFFFF9E") });
const { t, second, round, well, accent, muted, gray, root: base } = S;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

const info = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
  return { today, p, weekday: cap(sayDay(today, LOCALE, { weekday: "long" })), short: cap(sayDay(today, LOCALE, { weekday: "short" })) + " " + p.n, month: sayDay(today, LOCALE, { month: "long" }),
    week: weekNumber(today), doy: dayOfYear(today), len: dayOfYear(dayAt(p.year, 12, 31)) };
};
const shown = (ctx, d) => {   // le mois affiché, selon le décalage de cette taille
  const off = (ctx.state.offset || {})[ctx.family] || 0, m0 = d.p.month - 1 + off, y = d.p.year + Math.floor(m0 / 12), m = ((m0 % 12) + 12) % 12 + 1;
  return { y, m, off, title: cap(sayDay(dayAt(y, m, 1), LOCALE, { month: "long", year: "numeric" })) };
};

// --- Rendez-vous ---
const okLink = u => typeof u === "string" && (u.startsWith("https://www.google.com/") || u.startsWith("https://calendar.google.com/")) ? u : null;
const toItem = e => {
  const s = (e && e.start) || {}, en = (e && e.end) || {}, title = String(e.summary || "Sans titre").slice(0, 120), id = String(e.id || title);
  if (s.dateTime) { const a = Date.parse(s.dateTime), b = Date.parse(en.dateTime); if (isNaN(a)) return null; return { id, title, start: a, end: isNaN(b) ? a : b, link: okLink(e.htmlLink) }; }
  if (s.date) { const a = dayOf(s.date), b = en.date ? dayOf(en.date) : a + 1; if (isNaN(a)) return null; return { id, title, allDay: true, day: a, endDay: Math.max(b, a + 1), link: okLink(e.htmlLink) }; }
  return null;
};
const upcoming = ctx => { const today = dayOf(ctx.now, ctx.timeZone);
  return (ctx.state.events || []).filter(e => e.allDay ? e.endDay > today : e.end > ctx.now)
    .map(e => ({ ...e, now: !e.allDay && e.start <= ctx.now, sort: e.allDay ? Math.max(e.day, today) * DAY - 1 : e.start })).sort((a, b) => a.sort - b.sort); };
const busyDays = ctx => { const set = new Set();
  for (const e of ctx.state.events || []) { if (e.allDay) for (let x = e.day; x < e.endDay && x < e.day + 60; x++) set.add(x); else set.add(dayOf(e.start, ctx.timeZone)); }
  return set; };
const hm = (ms, zone) => formatOf(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: zone }).format(new Date(ms));
const dayLabel = (day, today) => day === today ? "Aujourd'hui" : day === today + 1 ? "Demain" : cap(sayDay(day, LOCALE, { weekday: "short", day: "numeric", month: "short" }));
const when = (e, ctx) => { const today = dayOf(ctx.now, ctx.timeZone);   // [le jour, l'heure]
  if (e.now) return ["En cours", "fin " + hm(e.end, ctx.timeZone)];
  const day = e.allDay ? Math.max(e.day, today) : dayOf(e.start, ctx.timeZone);
  const top = day === today ? "Auj." : day === today + 1 ? "Demain" : cap(sayDay(day, LOCALE, { weekday: "short", day: "numeric" }));
  return [top, e.allDay ? "Journée" : hm(e.start, ctx.timeZone)]; };
const compact = (e, ctx) => { const [a, b] = when(e, ctx); return e.now ? "Jusqu'à " + hm(e.end, ctx.timeZone) : e.allDay ? a : a + " " + b; };

const linked = (e, body) => e.link ? Link(e.link, body) : body;
const row = (ctx, e, h, font) => { const [a, b] = when(e, ctx);
  return linked(e, HStack({ spacing: 10, height: h, ...LEFT },
    VStack({ align: "leading", spacing: font > 13 ? 6 : 4, width: font > 13 ? 72 : 64 },
      t(a, font, e.now ? "semibold" : "regular", { color: e.now ? accent : gray }),
      t(b, font, "regular", { color: gray, monospacedDigit: true })),
    t(e.title, font, "semibold", { lineLimit: 2, privacy: true, ...LEFT }))); };
const smallRow = (ctx, e, h) => linked(e, VStack({ align: "leading", spacing: 0, height: h, ...LEFT, frameAlign: "topLeading" },
  t(e.title, 17, "semibold", { lineLimit: 3, privacy: true, ...LEFT }), Spacer({ minLength: 6 }),
  t(compact(e, ctx), 15, e.now ? "semibold" : "regular", { color: e.now ? accent : gray })));
const refreshBtn = () => round("arrow-clockwise", "Actualiser l'agenda", "refresh", {}, { frameAlign: "trailing" });
const agenda = (ctx, title, font, n, listH, o = {}) => {
  const items = upcoming(ctx), withRefresh = o.refresh !== false, h = Math.floor((listH - 32) / n);
  const head = t(title, font, "semibold", { ...LEFT, minScale: 0.8 });
  if (!items.length)
    return ZStack({ align: "topTrailing", ...FULL },
      VStack({ spacing: 8, ...FULL }, HStack({ height: 32, ...LEFT, padding: { trailing: withRefresh ? 32 : 0 } }, head),
        VStack({ spacing: 6, ...FULL }, Icon("calendar-check", { font: 28, style: "duotone", color: S.ink, fill: accent, label: "Agenda" }),
          second(ctx.state.events ? "Rien de prévu" : "Agenda à charger", 15))),
      withRefresh ? refreshBtn() : null);
  return ZStack({ align: "topTrailing", ...FULL },
    List({ id: "rdv", spacing: 0 }, Header({ height: 32, padding: { trailing: withRefresh ? 32 : 0 } }, head), items.map(e => o.small ? smallRow(ctx, e, h) : row(ctx, e, h, o.font || font))),
    withRefresh ? VStack({ height: 32 }, refreshBtn()) : null);
};

// Le motif : une page d'éphéméride, bande rouge du jour sur une page bleue.
const leaf = (d, o = {}, big = 48, band = 34, sub = d.month) => VStack({ spacing: 0, background: well, ...o },
  t(d.weekday, 15, "bold", { height: band, maxWidth: "infinity", background: RED }),
  VStack({ spacing: 0, ...FULL }, t(d.p.n, big, "bold", { accentable: true, contentTransition: "numericText" }), sub ? second(sub, 15) : null));

const isWeekend = i => { const wd = (FIRST + i) % 7; return wd === 0 || wd === 6; };
const cell = (n, today, w, h, weekend, busy) => { const r = Math.min(w, h);
  return ZStack({ width: w, height: h },
    Circle({ stroke: accent, lineWidth: 2.5, width: r - 2, height: r - 2, hidden: !today }),
    t(n, 15, today ? "bold" : "regular", { color: weekend && !today ? muted : S.ink, monospacedDigit: true, offset: { x: 0, y: -3 } }),
    Circle({ fill: accent, width: 4, height: 4, offset: { x: 0, y: r / 2 - 6 }, hidden: !busy, privacy: true, label: "Rendez-vous" })); };
// La semaine en cours : les 7 jours, aujourd'hui entouré, un point les jours avec rendez-vous.
const strip = (ctx, d, W) => { const cw = W / 7, busy = busyDays(ctx);
  return VStack({ spacing: 4, width: W },
    HStack({ spacing: 0 }, weekdayLabels(LOCALE, FIRST, "narrow").map(l => t(l.toUpperCase(), 13, "semibold", { color: muted, width: cw }))),
    HStack({ spacing: 0 }, weekOf(d.today, FIRST).map((day, i) => cell(partsOf(day).n, day === d.today, cw, 28, isWeekend(i), busy.has(day))))); };

const WK = 34;
const grid = (ctx, d, W, rowH) => {
  const s = shown(ctx, d), weeks = monthGrid(s.y, s.m, FIRST), cw = (W - WK) / 7, busy = busyDays(ctx);
  return VStack({ spacing: 0, align: "leading", width: W },
    HStack({ spacing: 8, height: 32, margin: { trailing: -4 } },
      t(s.title, 15, "semibold", LEFT),
      round("arrow-counter-clockwise", "Revenir à aujourd'hui", "today", {}, { hidden: s.off === 0 }),
      round("caret-left", "Mois précédent", "move", { by: -1 }),
      round("caret-right", "Mois suivant", "move", { by: 1 })),
    HStack({ spacing: 0, height: 18 }, Rectangle({ fill: "clear", width: WK, height: 18 }),
      weekdayLabels(LOCALE, FIRST, "narrow").map(l => t(l.toUpperCase(), 13, "semibold", { color: muted, width: cw }))),
    VStack({ spacing: 0, height: rowH * 6, frameAlign: "top" },
      weeks.map(wk => HStack({ spacing: 0, height: rowH },
        t(weekNumber(wk[0].day), 13, "regular", { color: muted, width: WK, frameAlign: "leading", monospacedDigit: true }),
        wk.map((c, i) => c.inMonth ? cell(c.n, c.day === d.today, cw, rowH, isWeekend(i), busy.has(c.day)) : Rectangle({ fill: "clear", width: cw, height: rowH }))))));
};
const GRID = rowH => 32 + 18 + rowH * 6;

widget = {
  layout: 2,
  initialState: { offset: {}, events: null, loadedAt: 0, cals: null, calsAt: 0 },
  refreshMinutes: 30,
  async load(ctx) {
    const today = dayOf(ctx.now, ctx.timeZone), iso = day => { const p = partsOf(day), z = n => String(n).padStart(2, "0"); return p.year + "-" + z(p.month) + "-" + z(p.n) + "T00:00:00"; };
    // La liste des agendas est relue 1 fois par jour : 8 appels au plus par chargement.
    let cals = ctx.state.cals, max = 8;
    if (!Array.isArray(cals) || ctx.now - (ctx.state.calsAt || 0) > DAY) {
      const c = (await connector.call("list_calendars", { pageSize: 50 })).data;
      if (!c || typeof c !== "object") throw new Error("Google Agenda : liste des agendas illisible");
      const all = Array.isArray(c.calendars) ? c.calendars : [];
      cals = all.filter(x => x && typeof x.id === "string").map(x => x.id);
      ctx.state.cals = cals.slice(0, 30); ctx.state.calsAt = ctx.now; max = 7;
    }
    const ids = cals.length ? cals.slice(0, max) : [null];
    const answers = await Promise.all(ids.map(id => connector.call("list_events", { ...(id ? { calendarId: id } : {}), startTime: iso(today), endTime: iso(today + AHEAD), orderBy: "startTime", pageSize: 15 })
      .then(r => r.data, () => undefined)));
    if (answers.every(d => d === undefined)) throw new Error("Google Agenda : aucun agenda n'a répondu");
    const list = [];
    for (const d of answers) {
      if (!d || typeof d !== "object") continue;
      if (Array.isArray(d.events)) list.push(...d.events);
    }
    const seen = new Set();
    ctx.state.events = list.filter(e => e && typeof e === "object" && e.status !== "cancelled" && (!e.eventType || String(e.eventType).toLowerCase() === "default"))
      .map(toItem).filter(Boolean)
      .filter(e => { const k = e.id + "|" + (e.allDay ? e.day : e.start); if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => (a.allDay ? a.day * DAY - 1 : a.start) - (b.allDay ? b.day * DAY - 1 : b.start)).slice(0, 40);
    ctx.state.loadedAt = ctx.now;
  },
  timeline(ctx) {
    const marks = [];
    for (const e of upcoming(ctx).slice(0, 6)) if (!e.allDay) { if (e.start > ctx.now) marks.push(e.start); if (e.end > ctx.now) marks.push(e.end); }
    return [...midnights(ctx.now), ...[...new Set(marks)].sort((a, b) => a - b).slice(0, 8).map(at => ({ at, state: {} }))].sort((a, b) => a.at - b.at);
  },
  actions: {
    async move(ctx, args) { const o = { ...(ctx.state.offset || {}) }; o[ctx.family] = (o[ctx.family] || 0) + (args?.by || 0); ctx.state.offset = o; },
    async today(ctx) { const o = { ...(ctx.state.offset || {}) }; o[ctx.family] = 0; ctx.state.offset = o; },
    async refresh(ctx) { return widget.load(ctx); },
  },
  leftOut: { small: ["move", "today", "refresh"], medium: ["move", "today"], large: ["move", "today"] },
  render(ctx) {
    const f = ctx.family, d = info(ctx), W = ctx.width, H = ctx.height;
    if (f === "small") {
      if (!upcoming(ctx).length) return VStack({ ...base, padding: 0 }, leaf(d, { cornerRadius: "concentric", ...FULL }, 48, 34, ctx.state.events ? "Rien de prévu" : d.month));
      return VStack(base, agenda(ctx, d.short, 15, 1, H - 40, { refresh: false, small: true }));
    }
    if (f === "medium")
      return HStack({ ...base, padding: 0, spacing: 16, align: "top" },
        leaf(d, { width: 92, maxHeight: "infinity", cornerRadius: "concentric" }, 48, 34),
        VStack({ spacing: 0, padding: { vertical: 4, trailing: 4 }, ...FULL }, agenda(ctx, "À venir", 15, 2, H - 40, { font: 13 })));
    if (f === "extraWide") {
      const cw = (W - 40 - 32) / 2;
      return HStack({ ...base, spacing: 32, align: "top" },
        grid(ctx, d, cw, (H - 40 - 50) / 6),
        VStack({ spacing: 0, width: cw, maxHeight: "infinity" }, agenda(ctx, "Prochains rendez-vous", 17, 5, H - 40, { font: 13 })));
    }
    if (f === "large") {
      const sw = W - 40 - 80 - 16;
      return VStack({ ...base, spacing: 12, align: "leading" },
        HStack({ spacing: 16, height: 80, align: "top", ...LEFT },
          leaf(d, { width: 80, height: 80, cornerRadius: "concentric" }, 34, 26, null),
          VStack({ align: "leading", spacing: 6, width: sw }, t("Semaine " + d.week, 15, "semibold"), strip(ctx, d, sw))),
        agenda(ctx, "À venir", 15, 4, H - 40 - 92, { font: 13 }));
    }
    const rowH = 28;
    return VStack({ ...base, spacing: 12, align: "leading" },
      grid(ctx, d, W - 40, rowH),
      agenda(ctx, "Prochains rendez-vous", 15, 5, H - 40 - GRID(rowH) - 12, { font: 13 }));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const d = info(ctx); return VStack({ spacing: 0 }, Text("Sem.", { font: 13, color: "secondary", lineLimit: 1 }), Text(String(d.week), { font: 22, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const d = info(ctx), e = upcoming(ctx)[0]; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(d.weekday + " " + d.p.n + " " + d.month, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(e ? e.title : "Rien de prévu", { font: 15, lineLimit: 1, privacy: !!e }),
      Text(e ? compact(e, ctx) : "Semaine " + d.week, { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const e = upcoming(ctx)[0], d = info(ctx); return Text(e ? (e.allDay ? "" : hm(e.start, ctx.timeZone) + " ") + e.title : "Semaine " + d.week + " · jour " + d.doy, { lineLimit: 1, privacy: !!e }); },
  },
};
