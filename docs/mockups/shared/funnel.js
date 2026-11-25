// Top-down funnel: an open rim at the top, curved slices narrowing by the value that
// reaches each stage, a spout under Won, and labels with leader lines on the right.
function drawFunnel(host, data = FUNNEL) {
  const W = 480, FW = 250, cx = FW / 2, H = 62, y0 = 18, maxW = 240;
  const widths = data.map((f) => (maxW * f.value) / data[0].value);
  widths.push(widths.at(-1) * 0.56);                      // spout width under Won
  const ry = (w) => w * 0.11;
  const shade = { new: "#0C6A8A", qualified: "#E0A62F", proposal: "#D9734F", negotiation: "#04232E", won: "#04A97E" };
  const s = svg(W, y0 + data.length * H + 46);

  // Open rim: the inside of the funnel seen from above.
  const r0 = widths[0] / 2;
  s.appendChild(el("ellipse", { cx, cy: y0, rx: r0, ry: ry(widths[0]), fill: shade[data[0].stage] }));
  s.appendChild(el("ellipse", { cx, cy: y0 + 3, rx: r0 * 0.82, ry: ry(widths[0]) * 0.62, fill: "#04232E", opacity: 0.35 }));

  data.forEach((f, i) => {
    const st = stage(f.stage), wt = widths[i], wb = widths[i + 1];
    const yt = y0 + i * H, yb = yt + H, rt = ry(wt), rb = ry(wb);
    // Front face: front half of the top ellipse, down the side, back along the bottom ellipse.
    const d = `M${cx - wt / 2},${yt} A${wt / 2},${rt} 0 0 0 ${cx + wt / 2},${yt}
      L${cx + wb / 2},${yb} A${wb / 2},${rb} 0 0 1 ${cx - wb / 2},${yb} Z`;
    s.appendChild(el("path", { d, fill: st.color }));
    // Soft sheen on the left side for depth (flat, no gradient).
    const sheen = `M${cx - wt / 2 + 10},${yt + rt * 0.6} L${cx - wt / 4},${yt + rt * 0.95} L${cx - wb / 4},${yb + rb * 0.95} L${cx - wb / 2 + 7},${yb + rb * 0.6} Z`;
    s.appendChild(el("path", { d: sheen, fill: "#fff", opacity: 0.14 }));
    // Seam between slices.
    if (i > 0) s.appendChild(el("path", { d: `M${cx - wt / 2},${yt} A${wt / 2},${rt} 0 0 0 ${cx + wt / 2},${yt}`, fill: "none", stroke: "#fff", "stroke-width": 2.5 }));

    // Value on the slice.
    const my = yt + H / 2 + (rt + rb) / 2 + 4;
    s.appendChild(el("text", { x: cx, y: my, "text-anchor": "middle", "font-size": 13, "font-weight": 600, fill: st.ink, "font-family": "JetBrains Mono" }, short(f.value)));

    // Leader line and label.
    const ex = cx + (wt + wb) / 4 + 4, ly = yt + H / 2 + 6;
    s.appendChild(el("line", { x1: ex, y1: ly, x2: FW + 14, y2: ly, stroke: "#C5D2D6", "stroke-width": 1.5, "stroke-dasharray": "2 4", "stroke-linecap": "round" }));
    s.appendChild(el("circle", { cx: FW + 16, cy: ly, r: 3.5, fill: st.color }));
    const conv = i ? `${Math.round((f.value / data[i - 1].value) * 100)}% carried on` : "Every deal starts here";
    s.appendChild(el("text", { x: FW + 28, y: ly - 9, "font-size": 13.5, "font-weight": 600, fill: C.midnight, "font-family": "Instrument Sans" }, st.name));
    s.appendChild(el("text", { x: FW + 28, y: ly + 7, "font-size": 12.5, "font-weight": 600, fill: C.midnight, "font-family": "JetBrains Mono" }, `${money(f.value)}`));
    s.appendChild(el("text", { x: FW + 28, y: ly + 22, "font-size": 11.5, fill: C.midnight, opacity: 0.6, "font-family": "Instrument Sans" }, `${f.count} deals · ${conv}`));
  });

  // Spout under the last slice.
  const ws = widths.at(-1), ys = y0 + data.length * H, rs = ry(ws), last = data.at(-1).stage;
  s.appendChild(el("path", { d: `M${cx - ws / 2},${ys} A${ws / 2},${rs} 0 0 0 ${cx + ws / 2},${ys} L${cx + ws / 2.6},${ys + 26} A${ws / 2.6},${rs * 0.8} 0 0 1 ${cx - ws / 2.6},${ys + 26} Z`, fill: shade[last] }));
  s.appendChild(el("path", { d: `M${cx - ws / 2},${ys} A${ws / 2},${rs} 0 0 0 ${cx + ws / 2},${ys}`, fill: "none", stroke: "#fff", "stroke-width": 2.5 }));
  host.appendChild(s);
}
