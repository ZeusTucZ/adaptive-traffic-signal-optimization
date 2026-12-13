// Replay the Python controller's selected plans, checking the accounting at load time.
function replay(win, method) {
  const r = win.runs[method],
    q = [0, 0, 0, 0],
    frames = [],
    departures = [];
  let wait = 0,
    served = 0,
    peak = 0;
  for (let t = 0; t < 3600; t++) {
    const k = Math.floor(t / 900),
      u = t % 900,
      plan = r.plans[k];
    let i = 0,
      s = t % 100;
    while (s >= plan[i] + 4) {
      s -= plan[i] + 4;
      i++;
    }
    frames.push({
      q: q.slice(),
      i,
      color: s < plan[i] ? 0 : s < plan[i] + 3 ? 1 : 2,
    });
    win.rows[k].forEach(
      (n, j) =>
        (q[j] += Math.floor((n * (u + 1)) / 900) - Math.floor((n * u) / 900)),
    );
    if (q[i] && s < plan[i] && s % 4) {
      q[i]--;
      served++;
      departures.push({ t: t + 1, i });
    }
    peak = Math.max(peak, ...q);
    wait += q.reduce((a, b) => a + b);
  }
  frames.push({ q: q.slice(), color: 2, i: -1 });
  if (
    wait !== r.wait ||
    served !== r.served ||
    peak !== r.peak ||
    q.reduce((a, b) => a + b) !== r.remaining
  )
    throw Error("Replay mismatch: " + method);
  return { frames, departures };
}
