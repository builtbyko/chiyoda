"""Map seven projects marked 検討中 on Chiyoda's 2026-02-27 overview.

The source drawing marks these projects with lettered circles, not boundaries.
Circle centres were measured on page 1 rendered at 115 dpi (1902 x 1345 px).
An affine image-to-WGS84 transform was fit to seven of the drawing's other
lettered circles (A, B, G, K, L, M, N) and their approximate GIS locations.
Residuals at those controls were 4–48 m. These coordinates are reference
locations only and must never be interpreted as project sites or boundaries.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/data/layers/redevelopment-study-points.json"
STATUS_SNAPSHOT = ROOT / "scripts/data/redevelopment-status-2026-02.json"

# Pixel coordinates of the source PDF's circular labels, not site centroids.
STUDY_POINTS = (
    ("F", "飯田橋３－９周辺地区", "飯田橋三丁目", 962, 196),
    ("H", "神田錦町三丁目南部東地区", "神田錦町三丁目", 1299, 512),
    ("I", "神田駅西口地区", "内神田二丁目・三丁目", 1482, 515),
    ("J", "鍛冶町二丁目地区", "鍛冶町二丁目", 1568, 480),
    ("P", "霞が関・虎ノ門地区", "霞が関一丁目・港区虎ノ門一丁目", 1027, 1157),
    ("Q", "神田錦町二丁目・神田小川町二丁目地区", "神田錦町二丁目・神田小川町二丁目", 1347, 443),
    ("R", "飯田橋四丁目５・６・７番地区", "飯田橋四丁目", 928, 240),
)


def pixel_to_lonlat(x: float, y: float) -> list[float]:
    return [
        round(139.71069428113643 + 0.00003943386258 * x - 0.00000068271036 * y, 6),
        round(35.70772096287095 + 0.00000056580409 * x - 0.00003297836465 * y, 6),
    ]


def build() -> dict:
    snapshot = json.loads(STATUS_SNAPSHOT.read_text(encoding="utf-8"))
    specs = {item["code"]: item for item in snapshot["projects"]}
    features = []
    for code, name, address, x, y in STUDY_POINTS:
        spec = specs[code]
        if spec["status"] != "検討中":
            raise ValueError(f"Expected study status for {code}")
        if spec["address"].replace("、", "・") != address:
            raise ValueError(f"Study location and source address differ for {code}")
        features.append({
            "type": "Feature",
            "properties": {
                "code": code,
                "n": name,
                "address": spec["address"],
                "status": spec["status"],
                "areaHa": spec["areaHa"],
                "areaApproximate": spec["areaApproximate"],
                "schedule": spec["schedule"],
                "sourceDate": snapshot["sourceDate"],
                "sourceName": snapshot["sourceTitle"],
                "sourceUrl": snapshot["sourceUrl"],
                "sourcePage": spec["sourcePage"],
                "locationQuality": "現況図の参考位置",
            },
            "geometry": {"type": "Point", "coordinates": pixel_to_lonlat(x, y)},
        })
    if len(features) != 7 or len({feature["properties"]["code"] for feature in features}) != 7:
        raise ValueError("Expected seven distinct study projects")
    return {"type": "FeatureCollection", "features": features}


if __name__ == "__main__":
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    output = build()
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {len(output['features'])} study locations to {OUTPUT}")
