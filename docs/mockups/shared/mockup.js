// Shared sample data and small SVG chart helpers for the Accountable mockups.
// Today is 25 November 2026. Figures follow docs/spec.md.

const C = {
  green: "#06D6A0", marigold: "#FFC145", coral: "#F78C6B", cerulean: "#118AB2",
  raspberry: "#EF476F", midnight: "#073B4C", mist: "#CDD8DB",
  greenInk: "#048A67", marigoldInk: "#9A6B00",
};

const STAGES = [
  { key: "new", name: "New", color: C.cerulean, ink: "#fff", prob: 10 },
  { key: "qualified", name: "Qualified", color: C.marigold, ink: C.midnight, prob: 25 },
  { key: "proposal", name: "Proposal", color: C.coral, ink: C.midnight, prob: 50 },
  { key: "negotiation", name: "Negotiation", color: C.midnight, ink: "#fff", prob: 75 },
  { key: "won", name: "Won", color: C.green, ink: C.midnight, prob: 100 },
  { key: "lost", name: "Lost", color: C.raspberry, ink: "#fff", prob: 0 },
];

const DEALS = [
  { name: "Fleet tracking pilot", org: "Northwind Logistics", stage: "new", value: 18000, prob: 10, close: "30 Jan 2027" },
  { name: "Clinic scheduling rollout", org: "Bluepeak Health", stage: "new", value: 24000, prob: 10, close: "14 Feb 2027" },
  { name: "Store analytics trial", org: "Lumen Retail Group", stage: "new", value: 9500, prob: 10, close: "15 Jan 2027" },
  { name: "Contract review suite", org: "Harbor & Finch Legal", stage: "qualified", value: 32000, prob: 25, close: "19 Dec 2026" },
  { name: "Kitchen ops platform", org: "Cobalt Foods", stage: "qualified", value: 27500, prob: 25, close: "14 Nov 2026", late: true },
  { name: "Plant maintenance plan", org: "Arden Manufacturing", stage: "proposal", value: 64000, prob: 50, close: "12 Dec 2026" },
  { name: "Guest app redesign", org: "Marlow Hotels", stage: "proposal", value: 41000, prob: 60, close: "20 Nov 2026", late: true },
  { name: "Data platform renewal", org: "Sable Analytics", stage: "negotiation", value: 46500, prob: 75, close: "21 Nov 2026", late: true },
  { name: "Grid monitoring licence", org: "Tideway Energy", stage: "negotiation", value: 88000, prob: 75, close: "5 Dec 2026" },
  { name: "Warehouse sensors", org: "Northwind Logistics", stage: "won", value: 47500, prob: 100, close: "6 Nov 2026" },
  { name: "Patient portal", org: "Bluepeak Health", stage: "won", value: 61000, prob: 100, close: "22 Oct 2026" },
  { name: "Menu pricing tool", org: "Cobalt Foods", stage: "won", value: 36000, prob: 100, close: "25 Sep 2026" },
  { name: "Sales dashboards", org: "Kestrel Software", stage: "won", value: 48500, prob: 100, close: "10 Sep 2026" },
  { name: "Matter tracking", org: "Harbor & Finch Legal", stage: "won", value: 29000, prob: 100, close: "19 Aug 2026" },
  { name: "Loyalty program", org: "Lumen Retail Group", stage: "won", value: 52500, prob: 100, close: "28 Jul 2026" },
  { name: "Energy audit app", org: "Tideway Energy", stage: "won", value: 38000, prob: 100, close: "17 Jun 2026" },
  { name: "Room sensor pilot", org: "Marlow Hotels", stage: "lost", value: 22000, prob: 0, close: "3 Nov 2026" },
  { name: "ERP connector", org: "Arden Manufacturing", stage: "lost", value: 34000, prob: 0, close: "9 Oct 2026" },
  { name: "Billing migration", org: "Sable Analytics", stage: "lost", value: 18500, prob: 0, close: "5 Aug 2026" },
  { name: "Mobile ordering", org: "Cobalt Foods", stage: "lost", value: 15000, prob: 0, close: "14 Jul 2026" },
];

const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const REVENUE_WON = [38000, 52500, 29000, 84500, 61000, 47500];
const DEALS_WON = [1, 1, 1, 2, 1, 1];
const DEALS_LOST = [0, 1, 1, 0, 1, 1];

// Value reaching each stage, deals created in the last 6 months (spec Decision 4).
const FUNNEL = [
  { stage: "new", value: 752500, count: 20 },
  { stage: "qualified", value: 686000, count: 16 },
  { stage: "proposal", value: 608000, count: 13 },
  { stage: "negotiation", value: 481000, count: 10 },
  { stage: "won", value: 312500, count: 7 },
];

const KPIS = {
  openValue: 350500, openCount: 9,
  expected: 177500,
  wonThisMonth: 47500, wonLastMonth: 61000,
  dealsWonThisMonth: 1, dealsWonLastMonth: 1,
  winRate: 64, won6: 7, lost6: 4,
};

const ACTIVITY = [
  { kind: "stage", text: "Moved from Proposal to Negotiation", on: "Data platform renewal", when: "Today, 10:42" },
  { kind: "call", text: "Agreed renewal terms, waiting on legal sign-off", on: "Priya Raman", when: "Today, 09:15" },
  { kind: "email", text: "Sent revised licence quote", on: "Tom Becker", when: "Yesterday, 16:30" },
  { kind: "note", text: "Budget confirmed for Q1", on: "Guest app redesign", when: "Yesterday, 11:05" },
  { kind: "call", text: "Discussed kitchen rollout timeline", on: "Elena Ruiz", when: "23 Nov, 14:20" },
  { kind: "stage", text: "Moved from Qualified to Proposal", on: "Plant maintenance plan", when: "21 Nov, 09:48" },
  { kind: "note", text: "Asked for references from other clinics", on: null, when: "20 Nov, 15:12" },
  { kind: "stage", text: "Moved from New to Qualified", on: "Contract review suite", when: "19 Nov, 10:30" },
  { kind: "email", text: "Shared case study and pricing sheet", on: "Grace Okafor", when: "18 Nov, 13:55" },
  { kind: "stage", text: "Moved from Negotiation to Won", on: "Warehouse sensors", when: "6 Nov, 17:02" },
];

const FOLLOWUPS = [
  { text: "Call back about kitchen rollout", who: "Marcus Hale · Cobalt Foods", due: "18 Nov", overdue: true, days: "7 days overdue" },
  { text: "Send proposal draft", who: "Guest app redesign · Marlow Hotels", due: "21 Nov", overdue: true, days: "4 days overdue" },
  { text: "Chase legal sign-off on renewal", who: "Data platform renewal · Sable Analytics", due: "24 Nov", overdue: true, days: "1 day overdue" },
  { text: "Check legal comments on licence", who: "Tom Becker · Tideway Energy", due: "26 Nov", overdue: false, days: "Tomorrow" },
  { text: "Product demo for clinic managers", who: "Clinic scheduling rollout · Bluepeak Health", due: "28 Nov", overdue: false, days: "In 3 days" },
  { text: "Intro call with store ops lead", who: "Ana Silva · Lumen Retail Group", due: "3 Dec", overdue: false, days: "In 8 days" },
];

// ---------- formatting ----------
const fmt = (n) => n.toLocaleString("en-US");
const money = (n) => `$${fmt(n)} USD`;
const moneyBare = (n) => `$${fmt(n)}`;
const short = (n) => {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 2).replace(/\.?0+$/, "")}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return `$${n}`;
};
const stage = (k) => STAGES.find((s) => s.key === k);
const dealsIn = (k) => DEALS.filter((d) => d.stage === k);
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const expected = (d) => Math.round((d.value * d.prob) / 100);

// ---------- SVG helpers ----------
const NS = "http://www.w3.org/2000/svg";
function svg(w, h) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", `0 0 ${w} ${h}`);
  s.setAttribute("width", "100%");
  s.style.display = "block";
  s.style.overflow = "visible";
  return s;
}
function el(tag, attrs, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
}
function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

// Line chart with optional area fill.
function lineChart(host, opts) {
  const { values, labels, color = C.green, w = 560, h = 220, area = true, ticks = 4,
    tickFmt = short, ink = C.midnight, grid = "#E3EAEC", dotLast = true, smooth = true } = opts;
  const pad = { l: 44, r: 12, t: 14, b: 28 };
  const max = niceMax(Math.max(...values) * 1.1);
  const s = svg(w, h);
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const x = (i) => pad.l + (iw * i) / (values.length - 1);
  const y = (v) => pad.t + ih - (ih * v) / max;
  for (let i = 0; i <= ticks; i++) {
    const v = (max * i) / ticks, yy = y(v);
    s.appendChild(el("line", { x1: pad.l, x2: w - pad.r, y1: yy, y2: yy, stroke: grid, "stroke-width": 1 }));
    s.appendChild(el("text", { x: pad.l - 8, y: yy + 4, "text-anchor": "end", "font-size": 11, fill: ink, opacity: 0.6, "font-family": "JetBrains Mono" }, tickFmt(v)));
  }
  labels.forEach((l, i) => s.appendChild(el("text", { x: x(i), y: h - 6, "text-anchor": "middle", "font-size": 12, fill: ink, opacity: 0.7, "font-family": "Instrument Sans" }, l)));
  const pts = values.map((v, i) => [x(i), y(v)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    if (smooth) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2;
      d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    } else d += ` L${pts[i][0]},${pts[i][1]}`;
  }
  if (area) {
    const id = "g" + Math.random().toString(36).slice(2);
    const defs = el("defs", {});
    const lg = el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 });
    lg.appendChild(el("stop", { offset: "0%", "stop-color": color, "stop-opacity": 0.28 }));
    lg.appendChild(el("stop", { offset: "100%", "stop-color": color, "stop-opacity": 0 }));
    defs.appendChild(lg); s.appendChild(defs);
    s.appendChild(el("path", { d: `${d} L${pts.at(-1)[0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z`, fill: `url(#${id})` }));
  }
  s.appendChild(el("path", { d, fill: "none", stroke: color, "stroke-width": 3, "stroke-linecap": "round" }));
  pts.forEach(([px, py], i) => {
    const last = i === pts.length - 1;
    s.appendChild(el("circle", { cx: px, cy: py, r: last && dotLast ? 6 : 3.5, fill: last && dotLast ? color : "#fff", stroke: color, "stroke-width": 2.5 }));
  });
  if (dotLast) {
    const [px, py] = pts.at(-1);
    s.appendChild(el("text", { x: px - 10, y: py - 14, "text-anchor": "end", "font-size": 12, "font-weight": 600, fill: ink, "font-family": "JetBrains Mono" }, short(values.at(-1))));
  }
  host.appendChild(s);
}

// Grouped bar chart.
function barChart(host, opts) {
  const { series, labels, w = 560, h = 220, ticks = 3, ink = C.midnight, grid = "#E3EAEC", radius = 5, tickFmt = (v) => v } = opts;
  const pad = { l: 30, r: 8, t: 14, b: 28 };
  const max = Math.max(3, ...series.flatMap((s) => s.values));
  const s = svg(w, h);
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const y = (v) => pad.t + ih - (ih * v) / max;
  for (let i = 0; i <= ticks; i++) {
    const v = Math.round((max * i) / ticks), yy = y(v);
    s.appendChild(el("line", { x1: pad.l, x2: w - pad.r, y1: yy, y2: yy, stroke: grid }));
    s.appendChild(el("text", { x: pad.l - 8, y: yy + 4, "text-anchor": "end", "font-size": 11, fill: ink, opacity: 0.6, "font-family": "JetBrains Mono" }, tickFmt(v)));
  }
  const gw = iw / labels.length, bw = Math.min(22, (gw * 0.6) / series.length), gap = 4;
  labels.forEach((l, i) => {
    const gx = pad.l + gw * i + gw / 2;
    const total = series.length * bw + (series.length - 1) * gap;
    series.forEach((ser, j) => {
      const v = ser.values[i], bx = gx - total / 2 + j * (bw + gap);
      if (v > 0) s.appendChild(el("rect", { x: bx, y: y(v), width: bw, height: pad.t + ih - y(v), rx: radius, fill: ser.color }));
      else s.appendChild(el("rect", { x: bx, y: pad.t + ih - 2, width: bw, height: 2, rx: 1, fill: ser.color, opacity: 0.35 }));
    });
    s.appendChild(el("text", { x: gx, y: h - 6, "text-anchor": "middle", "font-size": 12, fill: ink, opacity: 0.7, "font-family": "Instrument Sans" }, l));
  });
  host.appendChild(s);
}

// Small ring for a probability or win rate.
function ring(host, pct, { size = 64, stroke = 8, color = C.green, track = "#E3EAEC", label = true, ink = C.midnight } = {}) {
  const s = svg(size, size);
  s.setAttribute("width", size);
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  s.appendChild(el("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: track, "stroke-width": stroke }));
  s.appendChild(el("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: color, "stroke-width": stroke, "stroke-linecap": "round",
    "stroke-dasharray": `${(c * pct) / 100} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})` }));
  if (label) s.appendChild(el("text", { x: size / 2, y: size / 2 + 4, "text-anchor": "middle", "font-size": size / 4.6, "font-weight": 600, fill: ink, "font-family": "JetBrains Mono" }, `${pct}%`));
  host.appendChild(s);
}

const ICONS = {
  note: '<path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/>',
  call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  org: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><path d="M15 10h4a1 1 0 0 1 1 1v10M8 8h3M8 12h3M8 16h3M3 21h18"/>',
  contacts: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
  deals: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="7" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  unlink: '<path d="M9 17H7A5 5 0 0 1 7 7M15 7h2a5 5 0 0 1 4 8M8 12h3M2 2l20 20"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
};
const icon = (name, size = 18, stroke = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// Navigation markup shared by every mockup; each direction styles it.
const NAV = [
  ["dashboard", "Dashboard"], ["org", "Organizations"], ["contacts", "Contacts"],
  ["deals", "Deals"], ["pipeline", "Pipeline"],
];
function renderSidebar(id = "sidebar") {
  const host = document.getElementById(id);
  const active = host.dataset.active;
  host.innerHTML = `
    <div class="brand"><span class="mark">A</span><span class="word">Accountable</span></div>
    <nav>${NAV.map(([k, n]) => `<a href="#" class="${k === active ? "active" : ""}" title="${n}">${icon(k, 18)}<span>${n}</span></a>`).join("")}</nav>
    <div class="me"><span class="saved">${icon("check", 14, 2.5)}</span><span><b>All changes saved</b><small>On this computer</small></span></div>`;
}
