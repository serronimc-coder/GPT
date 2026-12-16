// Calendrier : la page du jour, la semaine et le mois, avec les numéros de semaine.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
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
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));

const LOCALE = "fr-FR", FIRST = 1;   // semaine du lundi au dimanche
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const RED = P("#D92B3A", "#B5202E"), NAVY = "#132D77";
const S = system({ ground: P("#2046B4", "#132D77"), well: P("#173796", "#0B1F5B"), ink: "#FFFFFF", gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: "#F6DA6F", muted: P("#FFFFFFBF", "#FFFFFF9E") });
const { t, second, hero, round, well, accent, muted, root: base } = S;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

const info = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
  return { today, p, weekday: cap(sayDay(today, LOCALE, { weekday: "long" })), month: sayDay(today, LOCALE, { month: "long" }),
    week: weekNumber(today), doy: dayOfYear(today), len: dayOfYear(dayAt(p.year, 12, 31)) };
};
const shown = (ctx, d) => {   // le mois affiché, selon le décalage de cette taille
  const off = (ctx.state.offset || {})[ctx.family] || 0, m0 = d.p.month - 1 + off, y = d.p.year + Math.floor(m0 / 12), m = ((m0 % 12) + 12) % 12 + 1;
  return { y, m, off, title: cap(sayDay(dayAt(y, m, 1), LOCALE, { month: "long", year: "numeric" })) };
};

// Le motif : une page d'éphéméride, bande rouge du jour sur une page bleue.
const leaf = (d, o = {}, big = 48, band = 34, withMonth = true) => VStack({ spacing: 0, background: well, ...o },
  t(d.weekday, 15, "bold", { height: band, maxWidth: "infinity", background: RED }),
  VStack({ spacing: 0, ...FULL }, t(d.p.n, big, "bold", { accentable: true, contentTransition: "numericText" }), withMonth ? second(d.month, 15) : null));

const isWeekend = i => { const wd = (FIRST + i) % 7; return wd === 0 || wd === 6; };
const cell = (n, today, w, h, weekend) => ZStack({ width: w, height: h },
  Circle({ stroke: accent, lineWidth: 2.5, width: Math.min(w, h) - 2, height: Math.min(w, h) - 2, hidden: !today }),
  t(n, 15, today ? "bold" : "regular", { color: weekend && !today ? muted : S.ink, monospacedDigit: true }));

const WK = 34;
const grid = (ctx, d, W, rowH) => {
  const s = shown(ctx, d), weeks = monthGrid(s.y, s.m, FIRST), cw = (W - WK) / 7;
  return VStack({ spacing: 0, align: "leading", width: W },
    HStack({ spacing: 8, height: 32, margin: { trailing: -4 } },
      t(s.title, 15, "semibold", LEFT),
      round("arrow-counter-clockwise", "Revenir à aujourd'hui", "today", {}, { hidden: s.off === 0 }),
      round("caret-left", "Mois précédent", "move", { by: -1 }),
      round("caret-right", "Mois suivant", "move", { by: 1 })),
    HStack({ spacing: 0, height: 22 }, Rectangle({ fill: "clear", width: WK, height: 22 }),
      weekdayLabels(LOCALE, FIRST, "narrow").map((l, i) => t(l.toUpperCase(), 13, "semibold", { color: muted, width: cw }))),
    VStack({ spacing: 0, height: rowH * 6, frameAlign: "top" },
      weeks.map(wk => HStack({ spacing: 0, height: rowH },
        t(weekNumber(wk[0].day), 13, "regular", { color: muted, width: WK, frameAlign: "leading", monospacedDigit: true }),
        wk.map((c, i) => c.inMonth ? cell(c.n, c.day === d.today, cw, rowH, isWeekend(i)) : Rectangle({ fill: "clear", width: cw, height: rowH }))))));
};

const year = (d, W) => {   // l'année : 1 ligne par mois, 1 point par jour
  const cols = 31, size = W / cols, data = [];
  for (let m = 1; m <= 12; m++) for (let n = 1; n <= cols; n++) data.push(n > daysInMonth(d.p.year, m) ? null : dayAt(d.p.year, m, n) <= d.today ? 1 : 0);
  const todayAt = (d.p.month - 1) * cols + d.p.n - 1, left = d.len - d.doy;
  return VStack({ spacing: 6, align: "leading", width: W },
    HStack({ spacing: 8 }, t("Année " + d.p.year, 15, "semibold", LEFT), second(left + (left > 1 ? " jours restants" : " jour restant"), 15)),
    Dots({ data, columns: cols, gap: 0.3, color: accent, empty: { color: "#FFFFFF", opacity: 0.2 }, today: todayAt, width: W, height: size * 12, label: "Jours passés de l'année" }));
};

const top = d => HStack({ spacing: 16, height: 96, align: "top", frameAlign: "leading", ...LEFT },
  leaf(d, { width: 96, height: 96, cornerRadius: "concentric" }, 48, 30, false),
  VStack({ align: "leading", spacing: 8, ...LEFT }, hero("Semaine", String(d.week)), second("Jour " + d.doy + " sur " + d.len)));

widget = {
  layout: 2,
  initialState: { offset: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    async move(ctx, args) { const o = { ...(ctx.state.offset || {}) }; o[ctx.family] = (o[ctx.family] || 0) + (args?.by || 0); ctx.state.offset = o; },
    async today(ctx) { const o = { ...(ctx.state.offset || {}) }; o[ctx.family] = 0; ctx.state.offset = o; },
  },
  leftOut: { small: ["move", "today"], medium: ["move", "today"] },
  render(ctx) {
    const f = ctx.family, d = info(ctx), W = ctx.width, H = ctx.height;
    if (f === "small")
      return VStack({ ...base, padding: 0 }, leaf(d, { cornerRadius: "concentric", ...FULL }, 48, 34));
    if (f === "medium") {
      const sw = W - 32 - 110 - 20, cw = sw / 7, week = weekOf(d.today, FIRST);
      return HStack({ ...base, padding: 0, spacing: 16, align: "top" },
        leaf(d, { width: 110, maxHeight: "infinity", cornerRadius: "concentric" }, 48, 34),
        VStack({ align: "leading", spacing: 0, padding: { vertical: 4, trailing: 4 }, ...FULL },
          t("Semaine " + d.week, 17, "semibold"),
          second("Jour " + d.doy + " sur " + d.len, 15, { padding: { top: 8 } }),
          Spacer(),
          HStack({ spacing: 0 }, weekdayLabels(LOCALE, FIRST, "narrow").map(l => t(l.toUpperCase(), 13, "semibold", { color: muted, width: cw }))),
          HStack({ spacing: 0, padding: { top: 4 } }, week.map((day, i) => cell(partsOf(day).n, day === d.today, cw, 30, isWeekend(i))))));
    }
    if (f === "extraWide") {
      const cw = (W - 40 - 32) / 2;
      return HStack({ ...base, spacing: 32, align: "top" },
        VStack({ spacing: 16, align: "leading", width: cw, maxHeight: "infinity", frameAlign: "top" }, top(d), Spacer({ minLength: 0 }), year(d, cw)),
        grid(ctx, d, cw, (H - 40 - 32 - 22) / 6));
    }
    const room = H - 40, xl = f === "extraLarge", yearH = xl ? 16 + 24 + (W - 40) / 31 * 12 : 0;
    const rowH = (room - 96 - 16 - 32 - 22 - yearH) / 6;
    return VStack({ ...base, spacing: 0, align: "leading" },
      top(d), Spacer({ minLength: 16 }), grid(ctx, d, W - 40, rowH),
      xl ? VStack({ spacing: 0, padding: { top: 16 } }, year(d, W - 40)) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const d = info(ctx); return VStack({ spacing: 0 }, Text("Sem.", { font: 13, color: "secondary", lineLimit: 1 }), Text(String(d.week), { font: 22, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const d = info(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(d.weekday + " " + d.p.n + " " + d.month, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text("Semaine " + d.week, { font: 15, lineLimit: 1 }),
      Text("Jour " + d.doy + " sur " + d.len, { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => { const d = info(ctx); return Text("Semaine " + d.week + " · jour " + d.doy, { lineLimit: 1 }); },
  },
};
