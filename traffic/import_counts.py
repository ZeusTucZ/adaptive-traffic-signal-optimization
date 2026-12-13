"""Import the three original Intersection 02 workbooks. No cell formulas are executed."""

import csv, sys
from datetime import time
from pathlib import Path
from openpyxl import load_workbook

WINDOWS = {480: "Morning", 765: "Midday", 1050: "Afternoon"}


def extract(folder):
    result = {}
    for file in Path(folder).glob("Int. 02 *.xlsx"):
        book = load_workbook(file, data_only=True)
        start = next(c.value for c in book.active[5] if isinstance(c.value, time))
        minute = start.hour * 60 + start.minute
        phase_counts = []
        for i in range(1, 13):
            counts = {}
            for row in book[str(i)].values:
                if isinstance(row[0], time):
                    stamp = row[0].hour * 60 + row[0].minute
                    if minute <= stamp < minute + 60:
                        if (
                            stamp in counts
                            or type(row[16]) not in (float, int)
                            or row[16] < 0
                            or int(row[16]) != row[16]
                        ):
                            raise ValueError((file, i, stamp, row[16]))
                        counts[stamp] = int(row[16])
            phase_counts.append(counts)
        if minute in result:
            raise ValueError("Duplicate peak hour")
        result[minute] = [
            (
                WINDOWS[minute],
                f"{j//60:02}:{j%60:02}",
                *[sum(m[j] for m in phase_counts[k : k + 3]) for k in (9, 6, 0, 3)],
            )
            for j in range(minute, minute + 60, 15)
        ]
    if result.keys() != WINDOWS.keys():
        raise ValueError("Expected all three peak hours")
    return [row for key in sorted(result) for row in result[key]]


if __name__ == "__main__":
    rows = extract(sys.argv[1])
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["window", "start", "P1", "P2", "P3", "P4"])
    writer.writerows(rows)
