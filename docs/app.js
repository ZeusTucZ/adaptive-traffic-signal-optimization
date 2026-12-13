const $ = (id) => document.getElementById(id),
  colors = ["#3ddc97", "#ffb547", "#5aa9ff", "#c58cff"];
const names = Object.keys(DATA),
  methods = Object.keys(DATA.Morning.runs);
let period = "Afternoon",
  method = "Greedy",
  pos = 780,
  playing = false,
  last = 0,
  series,
  win;
const sum = (a) => a.reduce((x, y) => x + y, 0),
  pad = (n) => String(n).padStart(2, "0");
function clock(s, sec = true) {
  const [h, m] = win.start.split(":").map(Number),
    t = 3600 * h + 60 * m + s;
  return (
    pad(Math.floor(t / 3600)) +
    ":" +
    pad(Math.floor(t / 60) % 60) +
    (sec ? ":" + pad(t % 60) : "")
  );
}
function init() {
  win = DATA[period];
  series = Object.fromEntries(methods.map((m) => [m, replay(win, m)]));
  $("windows").replaceChildren(
    ...names.map((n) => {
      const b = document.createElement("button");
      b.textContent = n;
      b.setAttribute("aria-pressed", period === n);
      b.onclick = () => {
        period = n;
        init();
      };
      return b;
    }),
  );
  $("ticks").innerHTML = $("labels").innerHTML = [0, 900, 1800, 2700, 3600]
    .map((t) => "<div>" + clock(t, false) + "</div>")
    .join("");
  select(method);
}
function select(m) {
  method = m;
  $("method").value = m;
  const n = sum(win.rows.flat()),
    r = win.runs[m],
    base = win.runs.Fixed.wait;
  const max = Math.max(...methods.map((x) => win.runs[x].wait));
  $("comp").replaceChildren(
    ...methods.map((x) => {
      const b = document.createElement("button"),
        w = win.runs[x].wait;
      b.innerHTML =
        x +
        '<em style="width:' +
        (100 * w) / max +
        '%"></em><b>' +
        (w / n).toFixed(2) +
        " s</b>";
      b.setAttribute("aria-pressed", x === m);
      b.dataset.m = x;
      b.onclick = () => select(x);
      return b;
    }),
  );
  $("detail").textContent =
    (m === "Fixed"
      ? "Baseline"
      : Math.abs(100 * (1 - r.wait / base)).toFixed(2) +
        "% " +
        (r.wait > base ? "above" : "below") +
        " fixed") +
    " · " +
    r.served.toLocaleString("en-US") +
    " of " +
    n.toLocaleString("en-US") +
    " served · " +
    r.remaining +
    " left";
  $("legend").innerHTML =
    m === "Fixed"
      ? '<span style="color:#ef4f3f">●</span> Fixed timer (baseline)'
      : '<span style="color:#0f9c6c">●</span> ' + m + '   <span style="color:#f0a397">●</span> Fixed timer';
  draw();
}
function scene(f) {
  const c = $("scene").getContext("2d");
  c.setTransform(2, 0, 0, 2, 700, 410);
  c.shadowBlur = 0;
  function box(x, y, w, h, k, r = 0) {
    c.fillStyle = k;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function dot(x, y, r, k) {
    c.fillStyle = k;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  function label(s, x, y, z, k, w = 700, font = "Inter, system-ui") {
    c.font = w + " " + z + "px " + font;
    c.fillStyle = k;
    c.textAlign = "center";
    c.fillText(s, x, y);
  }
  function car(x, y, k) {
    box(x - 6, y - 10, 12, 21, "rgba(0,0,0,.35)", 4);
    box(x - 6, y - 11, 12, 20, k, 4);
    box(x - 4.5, y - 7, 9, 5, "rgba(10,20,25,.55)", 2);
    box(x - 4.5, y + 4, 9, 3, "rgba(10,20,25,.4)", 1);
    box(x - 5, y + 7, 3, 1.6, "#ff6b5b");
    box(x + 2, y + 7, 3, 1.6, "#ff6b5b");
  }
  // asphalt
  box(-350, -205, 700, 410, "#1b2226");
  // city blocks with buildings (deterministic layout)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const x0 = sx > 0 ? 58 : -350,
        y0 = sy > 0 ? 58 : -205,
        w = 292,
        h = 147;
      box(x0, y0, w, h, "#273035", 10);
      box(x0 + 6, y0 + 6, w - 12, h - 12, "#20282c", 8);
      for (let gx = 0; gx < 6; gx++)
        for (let gy = 0; gy < 3; gy++) {
          const bw = 30 + rnd() * 12,
            bh = 30 + rnd() * 10,
            bx = x0 + 14 + gx * 47 + rnd() * 4,
            by = y0 + 12 + gy * 44 + rnd() * 3,
            tone = rnd();
          if (bx + bw > x0 + w - 8 || by + bh > y0 + h - 8) continue;
          if (tone < 0.18) {
            dot(bx + bw / 2, by + bh / 2, 12, "#1f3a31");
            dot(bx + bw / 2 - 2, by + bh / 2 - 3, 9, "#285043");
            continue;
          }
          box(bx + 2, by + 3, bw, bh, "rgba(0,0,0,.35)", 4);
          box(bx, by, bw, bh, tone < 0.6 ? "#2c363c" : "#323d44", 4);
          box(bx + 4, by + 4, bw - 8, bh - 8, tone < 0.6 ? "#323d43" : "#38444b", 3);
          if (tone > 0.8) box(bx + bw / 2 - 4, by + bh / 2 - 4, 8, 8, "#2a3439", 2);
        }
    }
  // markings per approach
  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);
    box(-1, 58, 2, 300, "#d4a948");
    for (let y = 82; y < 350; y += 22) box(24, y, 1.5, 11, "#5d686d");
    for (let x = -46; x < 47; x += 9) box(x, 54, 5, 9, "#c9d0d2");
    box(3, 67, 44, 2.5, "#f2f4f4");
    // signal head
    const lit = i === f.i && f.color < 2 ? ["#3df29b", "#ffc24a"][f.color] : "#ff5a4a";
    box(52, 50, 26, 26, "#0b0f11", 8);
    c.shadowColor = lit;
    c.shadowBlur = 14;
    dot(65, 63, 7, lit);
    c.shadowBlur = 0;
    const cap = i % 2 ? 22 : 10;
    for (let j = 0; j < Math.min(cap, f.q[i]); j++)
      car(13 + 23 * (j % 2), 86 + 24 * Math.floor(j / 2), colors[i]);
    c.restore();
  }
  for (const d of series[method].departures) {
    const age = pos - d.t;
    if (age < 0 || age > 4) continue;
    c.save();
    c.rotate((d.i * Math.PI) / 2);
    car(13, 71 - age * 110, colors[d.i]);
    c.restore();
  }
  [
    [-150, 128],
    [-206, -128],
    [150, -128],
    [206, 128],
  ].forEach(([x, y], i) => {
    c.shadowColor = "rgba(0,0,0,.5)";
    c.shadowBlur = 12;
    box(x - 56, y - 20, 112, 40, "rgba(11,15,17,.92)", 20);
    c.shadowBlur = 0;
    dot(x - 36, y, 5, colors[i]);
    label("P" + (i + 1), x - 15, y + 5, 13, "#aeb8bc", 600);
    label(f.q[i] + "", x + 26, y + 8, 21, "white", 600, "JetBrains Mono, monospace");
  });
}
function plot() {
  const el = $("plot"),
    c = el.getContext("2d"),
    w = el.clientWidth,
    h = el.clientHeight;
  el.width = w * 2;
  el.height = h * 2;
  c.scale(2, 2);
  const ymax =
    Math.ceil(
      Math.max(
        ...methods.flatMap((m) => series[m].frames.map((f) => sum(f.q))),
      ) / 20,
    ) * 20;
  const x = (t) => 32 + ((w - 42) * t) / 3600,
    y = (v) => h - 9 - ((h - 22) * v) / ymax;
  c.font = "500 11px JetBrains Mono, monospace";
  c.fillStyle = "#8a9196";
  c.strokeStyle = "#eeebe4";
  c.lineWidth = 1;
  for (let v of [0, ymax / 2, ymax]) {
    c.fillText(v, 0, y(v) + 3);
    c.beginPath();
    c.moveTo(32, y(v));
    c.lineTo(w - 10, y(v));
    c.stroke();
  }
  for (let t of [900, 1800, 2700]) {
    c.beginPath();
    c.moveTo(x(t), 9);
    c.lineTo(x(t), h - 9);
    c.stroke();
  }
  const line = (m) => {
    c.beginPath();
    series[m].frames.forEach((f, t) => c.lineTo(x(t), y(sum(f.q))));
  };
  if (method !== "Fixed") {
    line("Fixed");
    c.strokeStyle = "#f0a397";
    c.lineWidth = 1.3;
    c.stroke();
  }
  line(method);
  c.lineTo(x(3600), y(0));
  c.lineTo(x(0), y(0));
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, method === "Fixed" ? "rgba(239,79,63,.22)" : "rgba(20,179,125,.25)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fill();
  line(method);
  c.strokeStyle = method === "Fixed" ? "#ef4f3f" : "#0f9c6c";
  c.lineWidth = 1.6;
  c.stroke();
  c.fillStyle = "#15191c";
  c.fillRect(x(pos) - 0.5, 6, 1, h - 10);
  c.beginPath();
  c.arc(x(pos), y(sum(series[method].frames[Math.floor(pos)].q)), 4.5, 0, 7);
  c.fill();
  c.strokeStyle = "white";
  c.lineWidth = 2;
  c.stroke();
}
let lastState = "";
function draw() {
  const t = Math.floor(pos),
    f = series[method].frames[t],
    k = Math.min(3, Math.floor(t / 900)),
    plan = win.runs[method].plans[k];
  scene(f);
  const key = period + method + t;
  if (key === lastState) return;
  lastState = key;
  $("clock").textContent = clock(t);
  $("seek").value = t;
  $("block").textContent =
    clock(k * 900, false) + " – " + clock(k * 900 + 900, false);
  $("bar").innerHTML = plan
    .map(
      (g, i) =>
        '<div style="width:' +
        g +
        "%;background:" +
        colors[i] +
        ';margin-right:4%;border-radius:99px"></div>',
    )
    .join("");
  $("phases").innerHTML = plan
    .map(
      (g, i) =>
        '<tr><td><b style="background:' +
        colors[i] +
        '"></b>Phase ' +
        (i + 1) +
        "</td><td>" +
        g +
        " s</td><td>" +
        win.rows[k][i] +
        "</td><td>" +
        f.q[i] +
        "</td></tr>",
    )
    .join("");
  plot();
}
function pause() {
  playing = false;
  $("play").textContent = "▶ Play";
}
function tick(now) {
  if (!playing) return;
  pos = Math.min(
    3600,
    pos + (Math.min(150, now - last) * Number($("speed").value)) / 1000,
  );
  last = now;
  draw();
  if (pos >= 3600) pause();
  else frame = requestAnimationFrame(tick);
}
let frame;
$("play").onclick = () => {
  cancelAnimationFrame(frame);
  if (playing) return pause();
  if (pos >= 3600) pos = 0;
  playing = true;
  last = performance.now();
  $("play").textContent = "Ⅱ Pause";
  frame = requestAnimationFrame(tick);
};
$("restart").onclick = () => {
  pause();
  pos = 0;
  draw();
};
$("seek").oninput = (e) => {
  pos = Number(e.target.value);
  draw();
};
$("plot").onclick = (e) => {
  pos = Math.round(
    3600 *
      Math.min(1, Math.max(0, (e.offsetX - 32) / ($("plot").clientWidth - 42))),
  );
  draw();
};
methods.forEach((m) => $("method").add(new Option(m, m)));
$("method").onchange = (e) => select(e.target.value);
window.onresize = plot;
const presets = document.querySelectorAll(".presets button");
presets.forEach((b) => {
  b.onclick = () => {
    pause();
    presets.forEach((x) => x.classList.toggle("on", x === b));
    method = b.dataset.m;
    if (period !== b.dataset.p) {
      period = b.dataset.p;
      pos = Number(b.dataset.t);
      init();
    } else {
      pos = Number(b.dataset.t);
      select(method);
    }
  };
});
const clearPresets = () => presets.forEach((x) => x.classList.remove("on"));
["windows", "comp", "method"].forEach((id) =>
  $(id).addEventListener("click", (e) => e.target.closest("button,select") && clearPresets()),
);
init();
