"""Build approximate polygons for the ten Fujimi neighborhood associations.

Most association areas match whole town polygons. Kudan-kita 1-chome is split
between 九段一丁目町会 and 飯田町町会 by a rough outline from the ward's printed
Fujimi map. The ward's address list, not this sketch, is authoritative.

Usage: python scripts/build_chokai_fujimi.py
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

from pyproj import Transformer
from shapely import make_valid
from shapely.geometry import GeometryCollection, Polygon, mapping, shape
from shapely.ops import transform, unary_union


ROOT = Path(__file__).resolve().parents[1]
TOWNS = ROOT / "public/data/layers/towns.json"
REGISTRY = ROOT / "scripts/data/chiyoda-chokai-list.json"
OUTPUT = ROOT / "tmp/fujimi-chokai.json"
WARD_LIST_URL = (
    "https://www.city.chiyoda.lg.jp/koho/kurashi/volunteer/"
    "chokai-rengochokai/ichiran-kensaku/index.html"
)
WARD_MAP_URL = "https://www.city.chiyoda.lg.jp/documents/637/fujimi-chokai_2.pdf"
FEDERATION = "富士見地区町会連合会"
TO_METERS = Transformer.from_crs(4326, 32654, always_xy=True).transform
TO_LONLAT = Transformer.from_crs(32654, 4326, always_xy=True).transform


# All associations except the shared Kudan-kita 1-chome block are whole towns.
WHOLE_TOWNS = {
    "九段一丁目町会": ["九段南一丁目"],
    "九段二丁目町会": ["九段北二丁目", "九段南二丁目"],
    "九段三丁目町会": ["九段北三丁目", "九段南三丁目"],
    "九段四丁目町会": ["九段北四丁目", "九段南四丁目"],
    "富士見一丁目町会": ["富士見一丁目"],
    "富士見二丁目町会": ["富士見二丁目"],
    "飯田町町会": ["飯田橋一丁目", "飯田橋二丁目"],
    "飯田橋町会": ["飯田橋三丁目", "飯田橋四丁目"],
    "北の丸（準）町会": ["北の丸公園"],
    "皇居内（準）町会": ["千代田"],
}

# Quiet colors, one per association. These are display colors, not source data.
COLORS = {
    "九段一丁目町会": "#C9D6AE",
    "九段二丁目町会": "#C4CCE4",
    "九段三丁目町会": "#E2C6D2",
    "九段四丁目町会": "#D8D3AB",
    "富士見一丁目町会": "#B9D7D5",
    "富士見二丁目町会": "#D8C5E2",
    "飯田町町会": "#E7C8AE",
    "飯田橋町会": "#BFD3E6",
    "北の丸（準）町会": "#C9DDBD",
    "皇居内（準）町会": "#D9DBE0",
}

# Rough placement of 九段北一丁目8～10番 near the northern side of 九段下.
# The ward publishes the block assignment and a visual map, but this outline
# is not a digitization of exact block boundaries.
IIDA_KUDANKITA_APPROX = Polygon(
    [
        (139.74995, 35.69695),
        (139.75008, 35.69835),
        (139.75288, 35.69835),
        (139.75288, 35.69711),
        (139.75193, 35.69692),
    ]
)


def polygonal(geometry):
    geometry = make_valid(geometry)
    if geometry.geom_type in ("Polygon", "MultiPolygon"):
        return geometry
    if hasattr(geometry, "geoms"):
        return unary_union(
            [part for part in geometry.geoms if part.geom_type in ("Polygon", "MultiPolygon")]
        )
    return GeometryCollection()


def rounded(value):
    if isinstance(value, float):
        return round(value, 6)
    if isinstance(value, tuple | list):
        return [rounded(item) for item in value]
    if isinstance(value, dict):
        return {key: rounded(item) for key, item in value.items()}
    return value


def load_towns():
    features = json.loads(TOWNS.read_text(encoding="utf-8"))["features"]
    return {
        feature["properties"]["n"]: polygonal(transform(TO_METERS, shape(feature["geometry"])))
        for feature in features
        if feature["properties"].get("wc") == "13101"
    }


def build_features():
    """Return ten GeoJSON features in the official list's association order."""
    towns = load_towns()
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    records = [item for item in registry["associations"] if item["federation"] == FEDERATION]
    if len(records) != 10 or set(WHOLE_TOWNS) != {item["name"] for item in records}:
        raise ValueError("Fujimi registry and town assignment no longer match")

    pieces = defaultdict(list)
    for name, names in WHOLE_TOWNS.items():
        for town in names:
            pieces[name].append(towns[town])

    kudan_kita = towns["九段北一丁目"]
    iidamachi_part = polygonal(
        kudan_kita.intersection(transform(TO_METERS, IIDA_KUDANKITA_APPROX))
    )
    kudan_part = polygonal(kudan_kita.difference(iidamachi_part))
    if iidamachi_part.is_empty or kudan_part.is_empty:
        raise ValueError("Approximate 九段北一丁目 split is empty")
    pieces["飯田町町会"].append(iidamachi_part)
    pieces["九段一丁目町会"].append(kudan_part)

    features = []
    for number, record in enumerate(records, 1):
        name = record["name"]
        geometry = polygonal(unary_union(pieces[name])).simplify(0.8, preserve_topology=True)
        if geometry.is_empty:
            raise ValueError(f"Empty association geometry: {name}")
        note = "千代田区の住所区分を町丁目境界に当てはめた非公式の概略区域。"
        if name in ("飯田町町会", "九段一丁目町会"):
            note += "九段北一丁目8～10番の境界は区の町会マップを参考に概略で描いた。"
        if "（準）" in name:
            note += "区の一覧では準町会。"
        official_address = record["officialAddress"]
        features.append(
            {
                "type": "Feature",
                "id": f"fujimi-chokai-{number:02d}",
                "properties": {
                    "n": name,
                    "color": COLORS[name],
                    "reading": record["reading"],
                    "address": official_address,
                    "officialAddress": official_address,
                    "area": "富士見地区",
                    "federation": FEDERATION,
                    "u": WARD_LIST_URL,
                    "sourceUrl": record["sourceUrl"],
                    "mapUrl": WARD_MAP_URL,
                    "geometryStatus": "非公式・概略",
                    "coverage": "approximate",
                    "note": note,
                    "parcelCount": 0,
                    "asOf": record["sourceUpdated"],
                },
                "geometry": rounded(mapping(transform(TO_LONLAT, geometry))),
            }
        )
    return features


if __name__ == "__main__":
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    result = {"type": "FeatureCollection", "features": build_features()}
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.relative_to(ROOT)}: {len(result['features'])} associations")
