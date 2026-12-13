const $ = (id) => document.getElementById(id),
  colors = ["#60e3b7", "#ffba63", "#74bdff", "#d7a6ff"];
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
  $("legend").textContent =
    m.toUpperCase() + "  /  " + (m === "Fixed" ? "BASELINE" : "FIXED IN GRAY");
  draw();
}
function scene(f) {
  const c = $("scene").getContext("2d");
  c.setTransform(2, 0, 0, 2, 700, 410);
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
  function label(s, x, y, z, k) {
    c.font = "bold " + z + "px system-ui";
    c.fillStyle = k;
    c.textAlign = "center";
    c.fillText(s, x, y);
  }
  function car(x, y, k) {
    box(x - 6, y - 10, 12, 20, "#0c1925", 3);
    box(x - 6, y - 11, 12, 20, k, 3);
    box(x - 5, y - 7, 10, 5, "#283f50", 2);
    box(x - 5, y + 4, 10, 3, "#314958", 1);
    box(x - 5, y + 7, 3, 2, "#ff806e");
    box(x + 2, y + 7, 3, 2, "#ff806e");
  }
  box(-350, -205, 700, 410, "#153b38");
  for (let x = -350; x < 350; x += 35)
    for (let y = -205; y < 205; y += 35) dot(x, y, 1, "#27534c");
  for (let sx of [-1, 1])
    for (let sy of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        let x = sx * (100 + k * 36),
          y = sy * (87 + ((k * 47) % 100));
        dot(x, y, 13, "#10302e");
        dot(x + 2, y - 3, 11, "#22534b");
        dot(x + 1, y - 5, 7, "#296055");
      }
    }
  for (let i = 0; i < 2; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);
    box(-54, -355, 108, 710, "#55706e");
    c.restore();
  }
  for (let i = 0; i < 2; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);
    box(-50, -355, 100, 710, "#253640");
    c.restore();
  }
  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2);
    box(-1, 55, 2, 305, "#beac70");
    for (let y = 80; y < 350; y += 21) box(25, y, 1, 11, "#88999c");
    for (let x = -47; x < 48; x += 9) box(x, 55, 5, 8, "#a3b5b5");
    box(3, 68, 45, 3, "white");
    box(53, 53, 23, 23, "#092024", 6);
    dot(
      64,
      64,
      7,
      i === f.i && f.color < 2 ? ["#42f29b", "#ffca55"][f.color] : "#ff746c",
    );
    const cap = i % 2 ? 22 : 10;
    for (let j = 0; j < Math.min(cap, f.q[i]); j++)
      car(14 + 23 * (j % 2), 86 + 24 * Math.floor(j / 2), colors[i]);
    c.restore();
  }
  for (const d of series[method].departures) {
    const age = pos - d.t;
    if (age < 0 || age > 4) continue;
    c.save();
    c.rotate((d.i * Math.PI) / 2);
    car(14, 71 - age * 110, colors[d.i]);
    c.restore();
  }
  [
    [-143, 122],
    [-210, -107],
    [143, -122],
    [210, 107],
  ].forEach(([x, y], i) => {
    box(x - 59, y - 21, 118, 42, "#0d2328", 11);
    label("P" + (i + 1), x - 32, y + 6, 17, colors[i]);
    label(f.q[i] + "", x + 21, y + 8, 24, "white");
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
  c.font = "11px system-ui";
  c.fillStyle = "#47606b";
  c.strokeStyle = "#d8e2e4";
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
  for (let m of new Set(["Fixed", method])) {
    c.beginPath();
    series[m].frames.forEach((f, t) => c.lineTo(x(t), y(sum(f.q))));
    c.strokeStyle = m === method ? "#00826b" : "#a9b8c3";
    c.lineWidth = 1.6;
    c.stroke();
  }
  c.fillStyle = "#172c34";
  c.fillRect(x(pos), 6, 1, h - 10);
  c.beginPath();
  c.arc(x(pos), y(sum(series[method].frames[Math.floor(pos)].q)), 4, 0, 7);
  c.fill();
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
        ';margin-right:4%"></div>',
    )
    .join("");
  $("phases").innerHTML = plan
    .map(
      (g, i) =>
        '<tr><td><b style="background:' +
        colors[i] +
        '"></b>P' +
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
init();
