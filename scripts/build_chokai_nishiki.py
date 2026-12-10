"""Build four approximate Kanda-Nishikicho neighborhood-association polygons.

The ward publishes address membership and a district map, but no GIS boundary.
The first two associations use the atlas's town polygons. Kanda-Nishikicho
3-chome is split by numbered parcels in Tokyo's 2026 cadastral reference data;
unlabelled gaps, chiefly roads, are assigned to the nearest numbered parcel.

Usage: python scripts/build_chokai_nishiki.py [--parcel-zip PATH]
Requires shapely and pyproj, as does build_chokai_jimbocho.py.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path

from shapely.geometry import mapping, shape
from shapely.ops import transform

from build_chokai_jimbocho import (
    PARCEL_INFO_URL,
    ROOT,
    TO_LONLAT,
    TO_METERS,
    WARD_ADDRESS_URL,
    continuous_parcel_areas,
    load_towns,
    polygonal,
    read_parcels,
)


REGISTRY = ROOT / "scripts/data/chiyoda-chokai-list.json"
OUTPUT = ROOT / "tmp/nishiki-chokai.json"
WARD_MAP_URL = "https://www.city.chiyoda.lg.jp/documents/645/kandakoen-chokai_1.pdf"
PARCEL_TOWN = "神田錦町3丁目"
MAP_TOWN = "神田錦町三丁目"

NAMES = [
    "錦町一丁目町会",
    "神田錦町二丁目町会",
    "錦町三丁目町会",
    "錦町三丁目第一町会",
]

COLORS = {
    "錦町一丁目町会": "#C8DAE5",
    "神田錦町二丁目町会": "#D7D6A8",
    "錦町三丁目町会": "#E6C7A8",
    "錦町三丁目第一町会": "#C5D9C0",
}


def association_for_lot(lot: int) -> str:
    if (1 <= lot <= 19 and lot % 2 == 1) or lot in (20, 21, 22, 23, 24, 26, 28):
        return "錦町三丁目町会"
    if 2 <= lot <= 18 and lot % 2 == 0:
        return "錦町三丁目第一町会"
    raise ValueError(f"Lot {lot} is not assigned in the ward's Nishikicho list")


def build(parcel_zip: Path | None) -> None:
    towns = load_towns()
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    records = {item["name"]: item for item in registry["associations"]}

    assigned = []
    parcel_counts = Counter()
    unnumbered = Counter()
    for feature in read_parcels(parcel_zip):
        properties = feature["properties"]
        if properties.get("AZANAME") != PARCEL_TOWN:
            continue
        lot_label = properties.get("検索地番", "")
        match = re.match(r"^(\d+)", lot_label)
        if not match:
            unnumbered[lot_label] += 1
            continue
        name = association_for_lot(int(match.group(1)))
        geometry = polygonal(transform(TO_METERS, shape(feature["geometry"])))
        if not geometry.is_empty:
            assigned.append((name, geometry))
            parcel_counts[name] += 1

    if len(assigned) < 250 or len(parcel_counts) != 2:
        raise ValueError("Too few numbered Nishikicho 3-chome parcels; check Tokyo source")
    third_chome = continuous_parcel_areas(towns[MAP_TOWN], assigned)
    territories = {
        NAMES[0]: towns["神田錦町一丁目"],
        NAMES[1]: towns["神田錦町二丁目"],
        NAMES[2]: third_chome[NAMES[2]],
        NAMES[3]: third_chome[NAMES[3]],
    }

    for name, parcel in assigned:
        if parcel.difference(territories[name]).area > 0.001:
            raise ValueError(f"Numbered parcel interior lost from {name}")
    if territories[NAMES[2]].intersection(territories[NAMES[3]]).area > 0.001:
        raise ValueError("Nishikicho 3-chome associations overlap")

    features = []
    for number, name in enumerate(NAMES, 1):
        record = records[name]
        note = (
            "千代田区の住所区分と2020年町丁目境界から作成した非公式の概略区域。"
            if number <= 2 else
            "千代田区の住所区分と東京都の地番参考データ・2020年町丁目境界から作成した非公式の概略区域。"
            "三丁目は番号付きの筆を町会へ割り当て、道路など番号のないすき間は最近接の筆へ割り当てた。"
            "筆界と町丁目境界にはずれがあり、境界線は敷地単位の所属判定に使えない。"
        )
        properties = {
            "n": name,
            "color": COLORS[name],
            "reading": record["reading"],
            "address": record["officialAddress"],
            "officialAddress": record["officialAddress"],
            "area": "神田錦町",
            "federation": record["federation"],
            "u": WARD_ADDRESS_URL,
            "sourceUrl": record["sourceUrl"],
            "mapUrl": WARD_MAP_URL,
            "parcelSourceUrl": PARCEL_INFO_URL if number >= 3 else None,
            "geometryStatus": "非公式・概略",
            "coverage": "approximate",
            "note": note,
            "parcelCount": parcel_counts[name],
            "asOf": "2026-01-01",
        }
        features.append({
            "type": "Feature",
            "id": f"nishiki-chokai-{number:02d}",
            "properties": properties,
            "geometry": mapping(polygonal(transform(TO_LONLAT, territories[name]))),
        })

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUTPUT.relative_to(ROOT)}: {len(features)} associations, {OUTPUT.stat().st_size:,} bytes")
    print("Nishikicho 3-chome parcels:", dict(parcel_counts))
    print("Unnumbered Tokyo parcel labels:", dict(unnumbered))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parcel-zip", type=Path, help="Local copy of Tokyo's chiyoda.zip")
    arguments = parser.parse_args()
    build(arguments.parcel_zip)
