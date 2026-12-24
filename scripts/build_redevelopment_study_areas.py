"""Build the seven study districts with individually sourced outlines where available.

The ward's 2026-02-27 overview gives a named point and area for each district,
but not a boundary. Individual public diagrams supply five indicative outlines.
J and Q remain reference points because no verifiable district outline was found.
None of the drawn outlines should be treated as a cadastral boundary.
"""

from __future__ import annotations

import json
from pathlib import Path

from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/data/layers/redevelopment-study.json"
STATUS_SNAPSHOT = ROOT / "scripts/data/redevelopment-status-2026-02.json"
OUTLINES = ROOT / "scripts/data/redevelopment-study-geometries.json"

# Pixel centres of the lettered circles on the overview's first page, rendered
# at 115 dpi (1902 x 1345 px). Only J and Q use these as displayed locations.
STUDY_POINTS = (
    ("F", 962, 196),
    ("H", 1299, 512),
    ("I", 1482, 515),
    ("J", 1568, 480),
    ("P", 1027, 1157),
    ("Q", 1347, 443),
    ("R", 928, 240),
)


def pixel_to_lonlat(x: float, y: float) -> list[float]:
    """Affine fit to seven known locations on the overview, residuals 4–48 m."""
    return [
        round(139.71069428113643 + 0.00003943386258 * x - 0.00000068271036 * y, 6),
        round(35.70772096287095 + 0.00000056580409 * x - 0.00003297836465 * y, 6),
    ]


def build() -> dict:
    snapshot = json.loads(STATUS_SNAPSHOT.read_text(encoding="utf-8"))
    specs = {item["code"]: item for item in snapshot["projects"]}
    outlines = json.loads(OUTLINES.read_text(encoding="utf-8"))
    if set(outlines) != {"F", "H", "I", "P", "R"}:
        raise ValueError("Expected individually sourced outlines for F, H, I, P and R")
    features = []
    for code, x, y in STUDY_POINTS:
        spec = specs[code]
        if spec["status"] != "検討中":
            raise ValueError(f"Expected study status for {code}")
        outline = outlines.get(code)
        geometry = outline["geometry"] if outline else {
            "type": "Point", "coordinates": pixel_to_lonlat(x, y)
        }
        if outline and (not shape(geometry).is_valid or shape(geometry).is_empty):
            raise ValueError(f"Invalid individual outline: {code}")
        properties = {
            "code": code,
            "n": spec["officialName"],
            "address": spec["address"],
            "status": spec["status"],
            "areaHa": spec["areaHa"],
            "areaApproximate": spec["areaApproximate"],
            "schedule": spec["schedule"],
            "sourceDate": snapshot["sourceDate"],
            "sourceName": snapshot["sourceTitle"],
            "sourceUrl": snapshot["sourceUrl"],
            "sourcePage": spec["sourcePage"],
            "locationQuality": "個別資料から図化した概略範囲" if outline else "現況図の参考位置",
        }
        if outline:
            properties.update({
                "geometrySourceUrl": outline["sourceUrl"],
                "geometrySourcePage": outline["sourcePage"],
                "geometrySourceDate": outline["sourceDate"],
                "geometrySourceAreaHa": outline.get("sourceAreaHa"),
                "geometryStatus": outline["geometryStatus"],
                "geometryNote": outline["geometryNote"],
                "tracedAreaSqm": outline["tracedAreaSqm"],
            })
            if outline.get("supportUrl"):
                properties["geometrySupportUrl"] = outline["supportUrl"]
                properties["geometrySupportLabel"] = outline["supportLabel"]
        features.append({"type": "Feature", "properties": properties, "geometry": geometry})
    if len(features) != 7 or len({feature["properties"]["code"] for feature in features}) != 7:
        raise ValueError("Expected seven distinct study projects")
    return {"type": "FeatureCollection", "features": features}


if __name__ == "__main__":
    output = build()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {len(output['features'])} study districts to {OUTPUT}")
