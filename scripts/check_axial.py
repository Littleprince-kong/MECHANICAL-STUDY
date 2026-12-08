"""Independent, exact arithmetic checks for the first axial-load unit."""
import json
from fractions import Fraction as F
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "src/units/axial.json").read_text(encoding="utf-8"))

def elongation(newtons, length_mm, area_mm2, modulus_gpa):
    return F(newtons * length_mm, area_mm2 * modulus_gpa * 1000)

def check_value(label, answer, value, unit):
    amount, answer_unit = answer.rsplit(" ", 1)
    if answer_unit != unit or F(amount.replace(",", "")) != value:
        raise ValueError(f"{label}: {answer!r} != {value} {unit}")

answers = {
    "axial-strain-micro": (F("0.12") / 240 * 10**6, "με"),
    "axial-stiffness-load": (F(80 * 200_000, 400) * F("0.06"), "N"),
    "axial-series-displacement": ((F("0.18") - F("0.08")) / 500 * 10**6, "με"),
    "axial-series-stiffness": (1 / (F(1, 30) + F(1, 15)), "kN/mm"),
    "axial-series-stepped": (elongation(12_000, 300, 120, 200) + elongation(12_000, 200, 80, 100), "mm"),
}
numeric = {item["id"]: item for item in DATA["questions"] if item["type"] == "calculation"}
if numeric.keys() != answers.keys():
    raise ValueError("Calculation check coverage differs from the unit bank")
for ident, (value, unit) in answers.items():
    item = numeric[ident]
    check_value(ident, item["choices"][item["correct"]], value, unit)

examples = {
    "f-axial-strain": (F("0.30") / 150 * 10**6, "με"),
    "f-axial-stiffness": (F(100 * 70_000, 350), "N/mm"),
    "f-axial-series": (F("0.12") - F("0.04"), "mm"),
}
for formula in DATA["formulas"]:
    value, unit = examples[formula["id"]]
    result = formula["example"].removesuffix("이다.").removesuffix(".").split(" = ")[-1]
    check_value(formula["id"], result, value, unit)

legacy = {
    "normal-stress": (F(1000, 20), "MPa"),
    "extension": (elongation(1000, 1000, 100, 200), "mm"),
}
for row in (ROOT / "src/topics.ts").read_text(encoding="utf-8").splitlines():
    cells = row.split("|")
    if cells[0] in legacy:
        value, unit = legacy.pop(cells[0])
        check_value(cells[0], f"{cells[15]} {cells[16]}", value, unit)
if legacy:
    raise ValueError(f"Missing legacy calculations: {legacy.keys()}")
print("10 axial calculations verified")
