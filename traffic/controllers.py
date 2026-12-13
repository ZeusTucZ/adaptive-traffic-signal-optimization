"""Signal policies. Hybrid changes only the initial solution."""

from .model import simulate_interval, FIXED_GREENS


def dynamic_greedy(demand, queues):

    GREEN_MIN = 10
    GREEN_MAX = 45
    GREEN_TOTAL = 84

    weights = [demand[i] + queues[i] for i in range(4)]

    if sum(weights) == 0:
        weights = [1, 1, 1, 1]

    greens = [GREEN_MIN] * 4
    remaining = GREEN_TOTAL - sum(greens)

    while remaining > 0:

        candidates = [i for i in range(4) if greens[i] < GREEN_MAX]

        if not candidates:
            break

        chosen_phase = max(candidates, key=lambda i: weights[i] / (greens[i] + 1))

        greens[chosen_phase] += 1
        remaining -= 1

    return tuple(greens)


def dynamic_hill_climbing(demand, queues, max_iterations=200, start=FIXED_GREENS):

    current_greens = list(start)

    def evaluate(greens):
        result = simulate_interval(
            demand, tuple(greens), initial_queues=queues, save_history=False
        )

        return result["wait_veh_s"]

    best_cost = evaluate(current_greens)

    for _ in range(max_iterations):

        best_neighbor = None
        neighbor_cost = best_cost

        for source in range(4):
            if current_greens[source] <= 10:
                continue

            for target in range(4):
                if source == target:
                    continue

                if current_greens[target] >= 45:
                    continue

                candidate = current_greens.copy()
                candidate[source] -= 1
                candidate[target] += 1

                cost = evaluate(candidate)

                if cost < neighbor_cost:
                    neighbor_cost = cost
                    best_neighbor = candidate

        if best_neighbor is None:
            break

        current_greens = best_neighbor
        best_cost = neighbor_cost

    return tuple(current_greens)


def feasible():
    return [
        (a, b, c, 84 - a - b - c)
        for a in range(10, 46)
        for b in range(10, 46)
        for c in range(10, 46)
        if 10 <= 84 - a - b - c <= 45
    ]


def exhaustive(demand, queues):
    """Score every split for ONE interval. Reuse identical phase schedules."""
    import numpy as np

    plans = np.array(feasible())
    cost = np.zeros(len(plans), dtype=np.int64)
    for i, n in enumerate(demand):
        starts = plans[:, :i].sum(axis=1) + 4 * i
        pairs, inverse = np.unique(
            np.stack([starts, plans[:, i]], axis=1), axis=0, return_inverse=True
        )
        start, duration = pairs.T
        q = np.full_like(start, queues[i])
        wait = np.zeros_like(q)
        for t in range(900):
            q += n * (t + 1) // 900 - n * t // 900
            age = t % 100 - start
            # floor(3(k+1)/4)-floor(3k/4) skips seconds 0,4,8,...
            q -= (q > 0) & (age >= 0) & (age < duration) & (age % 4 != 0)
            wait += q
        cost += wait[inverse.ravel()]
    j = int(cost.argmin())
    winner = tuple(map(int, plans[j]))
    assert (
        simulate_interval(demand, winner, queues, save_history=False)["wait_veh_s"]
        == cost[j]
    )
    return winner


def choose(method, row, queues, previous):
    if method == "Fixed":
        return FIXED_GREENS
    if method == "Lagged":
        return FIXED_GREENS if previous is None else dynamic_greedy(previous, queues)
    if method == "Greedy":
        return dynamic_greedy(row, queues)
    if method == "Hill climbing":
        return dynamic_hill_climbing(row, queues)
    if method == "Hybrid":
        return dynamic_hill_climbing(row, queues, start=dynamic_greedy(row, queues))
    if method == "Exhaustive":
        return exhaustive(row, queues)
    raise ValueError(method)
