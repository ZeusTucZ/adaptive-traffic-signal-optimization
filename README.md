# Adaptive traffic signal optimization

**[Open Signal Lab ↗](https://zeustucz.github.io/adaptive-traffic-signal-optimization/)** · [Demand data](data/demand.csv) · [18 benchmark runs](data/benchmarks.csv) · [Controller code](traffic/controllers.py)

How should an intersection distribute 84 seconds of green time when demand shifts? We compared three policies using **5,783 recorded arrivals** at Fernando García Roel and Junco de la Vega in Monterrey, Mexico. A simple greedy policy reduced simulated waiting time per arrival from **103.75 to 41.09 seconds** compared with a fixed schedule based on morning traffic.

The result depends on what the controller knows. In a follow-up experiment that used the previous 15 minutes of demand instead of the upcoming counts, the average rose to **78.32 seconds**. These are model estimates for three peak hours. No signals were changed in the field.

## Explore the intersection

Open the [browser replay](https://zeustucz.github.io/adaptive-traffic-signal-optimization/) and try these two comparisons. Switching policies preserves the clock.

- **Midday at 13:00.** Phase 4 demand rises from 58 to 135 arrivals per interval. Compare Fixed and Greedy as Phase 4 moves from 10 to 20 seconds of green.
- **Afternoon at 17:45.** Compare the remaining Phase 3 queue after the first interval. Hill climbing leaves 56 vehicles. Greedy leaves 32. Step back one second to inspect the splits that produced those queues.

The animation shows a schematic queue, not the street geometry. Counters include cars beyond the visible lane. The plot shows total queued vehicles, while the peak metric in the CSV measures the maximum for any single phase.

## Results

Seconds of accumulated waiting per arrival. The last column weights each window by its arrivals. Policies start each hour with empty queues.

| Study | Policy | Morning · 1,777 | Midday · 1,955 | Afternoon · 2,051 | Weighted |
| --- | --- | ---: | ---: | ---: | ---: |
| Team submission | Fixed | 34.54 | 156.19 | 113.72 | 103.75 |
| Team submission | Greedy | 34.56 | 38.33 | 49.37 | **41.09** |
| Team submission | Hill climbing | **33.95** | **37.17** | 69.65 | 47.70 |
| Follow-up | Hybrid | 34.04 | 37.21 | 44.82 | 38.93 |
| Follow-up | Exhaustive per interval | 33.17 | 36.89 | 44.66 | 38.50 |
| Follow-up | Lagged Greedy | 34.62 | 105.40 | 90.39 | 78.32 |

Hill climbing wins two of the three original comparisons. Its afternoon loss outweighs both gains. Greedy saves 362,338 simulated vehicle-seconds (100.65 vehicle-hours) against Fixed across these windows. In the morning it is slightly worse than Fixed.

## System architecture

```mermaid
flowchart TD
    X["12 movement sheets per workbook"] --> I["Excel importer"]
    I --> D["Phase counts every 15 minutes"]
    D --> P["Select timing policy"]
    P --> S["Simulate 900 one-second ticks"]
    S -->|Carry queues to next interval| P
    S --> B["Aggregate wait and throughput"]
    B --> C["Benchmark CSV"]
    B --> J["Demand and signal plans"]
    J --> R["Browser replay"]
    R --> V["Intersection and queue chart"]
    C --> T["Check Python metrics"]
    R --> T
```

Python selects four plans per policy per hour. JavaScript reconstructs the queues from the exported demand and plans, checking total wait, served vehicles, final queues and peak queue against Python. The site runs without a server-side process.

### Model

- Each 100-second cycle has four greens of 10–45 whole seconds, each followed by three seconds of yellow and one all-red second. Greens sum to 84.
- Phases 1–4 aggregate movements 10–12, 7–9, 1–3 and 4–6 respectively. This grouping is a modeling assumption.
- For interval volume N, arrivals in second t equal the difference between floor(N(t+1)/900) and floor(Nt/900). This distributes counts evenly and preserves totals.
- During green, service capacity uses the same floor difference at 0.75 vehicles per second, restarting the fractional counter at each green. Unused slots expire. After arrivals and departures, the simulator adds the remaining queue to accumulated vehicle-seconds.
- Waiting accrued after the hour ends is excluded. Compare final queues as well as the averages. Arrival timing, lane geometry, turning conflicts, pedestrian phases and adjacent intersections would require field calibration.

### Policies

| Policy | How it chooses green time |
| --- | --- |
| Fixed | Repeat 18, 17, 39, 10. This is a study baseline, not a measured municipal plan. |
| Greedy | Start at 10 per phase. Award each remaining second to the eligible phase maximizing (arrivals + queue) / (green + 1). Phase order breaks ties. |
| Hill climbing | Start at Fixed. Simulate every feasible one-second transfer. Accept only the best strict improvement, up to 200 iterations. |
| Hybrid | Use Greedy as the initial split for the same local search. |
| Exhaustive | Score all 15,555 feasible splits per interval. Reuse identical phase start and duration pairs with NumPy. Break ties in lexicographic order. |
| Lagged | Start with Fixed, then use the previous interval’s demand and current queues. |

Except for Fixed and Lagged, policies use the upcoming interval totals. Exhaustive search minimizes delay in the current interval given its starting queues. It does not optimize all four intervals jointly.

### Why initialization matters

From 17:30 to 17:45 the third phase receives 325 arrivals. The team report proposed a different starting point for local search. The follow-up implementation tests that idea.

| Policy | Green split in seconds | Vehicle-seconds waiting |
| --- | --- | ---: |
| Hill climbing | 19 / 14 / 40 / 11 | 38,892 |
| Greedy | 16 / 13 / 45 / 10 | 31,274 |
| Hybrid and exhaustive | 16 / 14 / 44 / 10 | 29,629 |

Giving Phase 3 either 44 or 45 seconds produces 33 whole service slots per cycle. Moving that last second to Phase 2 raises its capacity from 9 to 10 slots. The hybrid finds the interval optimum here. Other intervals differ.

## Reproduce the study

Use Python 3.11 or newer. The bundled aggregate CSV is sufficient.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m traffic.benchmark
python -m unittest discover -s tests -v
node tests/replay.cjs
python -m http.server 8000 --directory docs
```

Open [localhost:8000](http://localhost:8000). Node.js is only required for the replay test. On Windows use `.venv\Scripts\activate` instead of the shell activation command. To view the existing replay offline, open `docs/index.html` directly.

**Optional data audit.** With authorized copies of the original three Distrito Tec workbooks named `Int. 02 *.xlsx`, run `python -m traffic.import_counts /path/to/Datasets > imported.csv`. Compare that file with [data/demand.csv](data/demand.csv). The importer reads the active summary sheet’s peak start and column Q in sheets 1–12. It expects cached numeric totals. The raw spreadsheets and student records are excluded.

## Credits and scope

Tecnológico de Monterrey, Campus Monterrey · TC2038, Analysis and Design of Advanced Algorithms · Situation Problem 3, Team 1 · December 2026.

Original team: Lorenzo Orrante Román, Alejandro Rubalcava Vargas, Carlos Eduardo Arias Capetillo, Isabel Vaca Sánchez, Ilan David Narváez Martínez and Óscar Tristán Olivares Servín.

The baseline, Greedy and Hill Climbing reproduce the team’s submitted notebook. Data source: SEMEX / Tecnológico de Monterrey, Distrito Tec traffic-volume study, Intersection 02. This portfolio version adds the importer, modular implementation, hybrid and lagged policies, exhaustive benchmarks, tests and interactive replay. No deployment or endorsement by SEMEX is implied.
