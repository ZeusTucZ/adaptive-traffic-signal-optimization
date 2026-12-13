"""Build the benchmark table and the browser's input from identical runs."""

import csv, json
from pathlib import Path
from .model import simulate_interval
from .controllers import choose

ROOT = Path(__file__).resolve().parents[1]
METHODS = ["Fixed", "Greedy", "Hill climbing", "Hybrid", "Exhaustive", "Lagged"]


def load():
    data = {}
    with (ROOT / "data/demand.csv").open() as stream:
        for row in csv.DictReader(stream):
            window = data.setdefault(row["window"], dict(start=row["start"], rows=[]))
            window["rows"].append([int(row["P" + str(i)]) for i in range(1, 5)])
    return data


def run(rows, method):
    q = (0,) * 4
    prev = None
    wait = served = peak = 0
    plans = []
    for row in rows:
        plan = choose(method, row, q, prev)
        r = simulate_interval(tuple(row), plan, q, save_history=False)
        assert all(
            a + b == c + d for a, b, c, d in zip(q, row, r["served"], r["final_queue"])
        )
        wait += r["wait_veh_s"]
        served += sum(r["served"])
        peak = max(peak, *r["max_queue"])
        q = r["final_queue"]
        plans.append(plan)
        prev = row
    return dict(wait=wait, served=served, peak=peak, remaining=sum(q), plans=plans)


def build():
    data = load()
    with (ROOT / "data/benchmarks.csv").open("w") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(
            [
                "window",
                "method",
                "arrivals",
                "wait_s_per_arrival",
                "vehicle_seconds",
                "served",
                "end_queue",
                "max_phase_queue",
            ]
        )
        for name, w in data.items():
            w["runs"] = {}
            n = sum(map(sum, w["rows"]))
            for m in METHODS:
                r = run(w["rows"], m)
                w["runs"][m] = r
                writer.writerow(
                    [
                        name,
                        m,
                        n,
                        round(r["wait"] / n, 4),
                        r["wait"],
                        r["served"],
                        r["remaining"],
                        r["peak"],
                    ]
                )
    (ROOT / "docs/plans.js").write_text(
        "const DATA = " + json.dumps(data, indent=2) + ";\n"
    )


if __name__ == "__main__":
    build()
