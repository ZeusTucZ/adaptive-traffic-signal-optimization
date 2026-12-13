import unittest
from traffic.model import simulate_interval, FIXED_GREENS
from traffic.controllers import choose, feasible
from traffic.benchmark import load, run, METHODS


class TestSignals(unittest.TestCase):
    def test_arrivals(self):
        self.assertEqual(
            [sum(map(sum, w["rows"])) for w in load().values()], [1777, 1955, 2051]
        )

    def test_reproduces_notebook_in_vehicle_seconds(self):
        for window, expected in zip(
            load().values(),
            [(61379, 61410, 60327), (305344, 74944, 72662), (233235, 101266, 142856)],
        ):
            for method, cost in zip(METHODS, expected):
                r = run(window["rows"], method)
                self.assertEqual(r["wait"], cost)
                self.assertEqual(
                    sum(map(sum, window["rows"])), r["served"] + r["remaining"]
                )

    def test_bad_timing(self):
        for bad in [(9, 20, 30, 25), (46, 10, 10, 18), (15, 15, 15, 15)]:
            with self.assertRaises(ValueError):
                simulate_interval((1, 2, 3, 4), bad)

    def test_queue_accounting(self):
        r = simulate_interval((500, 120, 20, 30), FIXED_GREENS, (31, 0, 5, 2))
        self.assertEqual(len(r["queue_history"]), 900)
        self.assertEqual(sum(map(sum, r["queue_history"])), r["wait_veh_s"])
        self.assertEqual(
            tuple(map(sum, zip(r["served"], r["final_queue"]))), (531, 120, 25, 32)
        )

    def test_empty(self):
        for m in METHODS:
            plan = choose(m, [0] * 4, [0] * 4, None)
            self.assertEqual(simulate_interval([0] * 4, plan)["wait_veh_s"], 0)

    def test_lag_does_not_see_current_row(self):
        for previous in [None, [10, 60, 100, 65]]:
            self.assertEqual(
                choose("Lagged", [10] * 4, [0] * 4, previous),
                choose("Lagged", [170, 2, 3, 4], [0] * 4, previous),
            )

    def test_enumeration(self):
        plans = feasible()
        self.assertEqual(len(set(plans)), 15555)
        self.assertTrue(
            all(sum(g) == 84 and min(g) >= 10 and max(g) <= 45 for g in plans)
        )

    def test_afternoon_optimum(self):
        row = load()["Afternoon"]["rows"][0]
        for m in ["Hybrid", "Exhaustive"]:
            g = choose(m, row, [0] * 4, None)
            self.assertEqual(g, (16, 14, 44, 10))
            self.assertEqual(simulate_interval(row, g)["wait_veh_s"], 29629)
