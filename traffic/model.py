"""Team 1 queue model. One tick is one second."""

from fractions import Fraction

FIXED_GREENS = (18, 17, 39, 10)


def simulate_interval(
    interval_demand,
    greens,
    initial_queues=(0, 0, 0, 0),
    interval_s=900,
    cycle_s=100,
    yellow_s=3,
    all_red_s=1,
    capacity_veh_s=0.75,
    save_history=True,
):

    if len(interval_demand) != 4 or len(greens) != 4:
        raise ValueError("Four phases are required.")

    if len(initial_queues) != 4:
        raise ValueError("Four initial queues are required.")

    if any(type(n) is not int or n < 0 for n in interval_demand):
        raise ValueError("Demand must contain non-negative integers.")

    if any(type(n) is not int or n < 0 for n in initial_queues):
        raise ValueError("Queues must be non-negative integers.")

    if any(type(g) is not int or not 10 <= g <= 45 for g in greens):
        raise ValueError("Greens must be between 10 and 45 seconds.")

    if sum(greens) + 4 * (yellow_s + all_red_s) != cycle_s:
        raise ValueError("Times do not add up to the cycle.")

    if interval_s % cycle_s != 0:
        raise ValueError("The interval must contain whole cycles.")

    capacity = Fraction(str(capacity_veh_s))

    schedule = []

    for phase, green in enumerate(greens):
        for second in range(green):
            slots = (capacity * (second + 1)) // 1 - (capacity * second) // 1
            schedule.append((phase, slots))

        schedule.extend([(None, 0)] * (yellow_s + all_red_s))

    queues = list(initial_queues)
    served = [0] * 4
    max_queue = queues.copy()
    wait = 0
    history = []

    for t in range(interval_s):

        inflow = [
            n * (t + 1) // interval_s - n * t // interval_s for n in interval_demand
        ]

        queues = [queue + arrival for queue, arrival in zip(queues, inflow)]

        phase, slots = schedule[t % cycle_s]

        if phase is not None:
            departures = min(queues[phase], slots)
            queues[phase] -= departures
            served[phase] += departures

        for i, queue in enumerate(queues):
            max_queue[i] = max(max_queue[i], queue)

        wait += sum(queues)

        if save_history:
            history.append(tuple(queues))

    return {
        "arrivals": tuple(interval_demand),
        "served": tuple(served),
        "final_queue": tuple(queues),
        "max_queue": tuple(max_queue),
        "wait_veh_s": wait,
        "queue_history": history,
    }
