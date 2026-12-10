"""Build the seven Kanda-Ogawamachi neighborhood association areas.

The ward's official address table assigns each association by land lot number.
Kanda-Ogawamachi has no residential street-block numbering, so Tokyo's 2026
parcel reference data can be matched to those lots. Roads and other gaps are
assigned to the nearest numbered parcel for a continuous, approximate map.

Usage: python scripts/build_chokai_ogawamachi.py [--parcel-zip PATH]
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from shapely.geometry import mapping, shape
from shapely.ops import transform, unary_union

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
OUTPUT = ROOT / "tmp/ogawamachi-chokai.json"
WARD_MAP_URL = "https://www.city.chiyoda.lg.jp/documents/645/kandakoen-chokai_1.pdf"

NAMES = [
    "小川町一丁目南部町会",
    "小川町二丁目南部町会",
    "小川町三丁目南部町会",
    "小川町北部一丁目町会",
    "小川町北部二丁目町会",
    "小川町北三町会",
    "小川町三丁目西町会",
]

COLORS = {
    "小川町一丁目南部町会": "#E6C5AF",
    "小川町二丁目南部町会": "#C8D6E8",
    "小川町三丁目南部町会": "#D7C8DF",
    "小川町北部一丁目町会": "#BDD6C2",
    "小川町北部二丁目町会": "#E6D4A7",
    "小川町北三町会": "#BBD6DA",
    "小川町三丁目西町会": "#E7C3CC",
}

TOWN_NAMES = {
    "神田小川町1丁目": "神田小川町一丁目",
    "神田小川町2丁目": "神田小川町二丁目",
    "神田小川町3丁目": "神田小川町三丁目",
}


def association_for_lot(town: str, lot: int) -> str:
    if town == "神田小川町1丁目":
        if 1 <= lot <= 11 and lot % 2:
            return "小川町一丁目南部町会"
        if 2 <= lot <= 10 and lot % 2 == 0:
            return "小川町北部一丁目町会"
    elif town == "神田小川町2丁目":
        if lot in (1, 3, 5):
            return "小川町二丁目南部町会"
        if 2 <= lot <= 14 and lot % 2 == 0:
            return "小川町北部二丁目町会"
    elif town == "神田小川町3丁目":
        if 1 <= lot <= 11 and lot % 2:
            return "小川町三丁目南部町会"
        if lot in (2, 4, 6, 24, 26, 28):
            return "小川町北三町会"
        if 8 <= lot <= 22 and lot % 2 == 0:
            return "小川町三丁目西町会"
    raise ValueError(f"Lot is absent from the ward's Ogawamachi list: {town} {lot}")


def build_features(parcel_zip: Path | None):
    towns = load_towns()
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    records = {item["name"]: item for item in registry["associations"]}
    if any(name not in records for name in NAMES):
        raise ValueError("Ogawamachi association missing from official registry")

    assigned_by_town = defaultdict(list)
    parcel_counts = Counter()
    unnamed = Counter()
    for feature in read_parcels(parcel_zip):
        properties = feature["properties"]
        town = properties.get("AZANAME")
        if town not in TOWN_NAMES:
            continue
        label = properties.get("検索地番", "")
        match = re.match(r"^(\d+)", label)
        if not match:
            unnamed[(town, label)] += 1
            continue
        name = association_for_lot(town, int(match.group(1)))
        geometry = polygonal(transform(TO_METERS, shape(feature["geometry"])))
        if geometry.is_empty:
            raise ValueError(f"Empty numbered parcel: {town} {label}")
        assigned_by_town[town].append((name, geometry))
        parcel_counts[name] += 1

    if len(assigned_by_town) != 3 or sum(parcel_counts.values()) < 700:
        raise ValueError("Too few Ogawamachi parcels; check Tokyo source version")
    if any(label != "道" for _, label in unnamed):
        raise ValueError(f"Unrecognized unnumbered Ogawamachi parcels: {dict(unnamed)}")

    territories = {}
    for parcel_town, map_town in TOWN_NAMES.items():
        territories.update(continuous_parcel_areas(towns[map_town], assigned_by_town[parcel_town]))

    # Verify the lot assignments survive the road-gap interpolation unchanged.
    for assigned in assigned_by_town.values():
        for name, parcel in assigned:
            if parcel.difference(territories[name]).area > 0.001:
                raise ValueError(f"Numbered parcel interior lost from {name}")
    for parcel_town, map_town in TOWN_NAMES.items():
        covered = unary_union([territories[name] for name in {name for name, _ in assigned_by_town[parcel_town]}])
        if towns[map_town].difference(covered).area > 0.001:
            raise ValueError(f"Uncovered area in {map_town}")

    features = []
    for number, name in enumerate(NAMES, 1):
        record = records[name]
        geometry = polygonal(transform(TO_LONLAT, territories[name]))
        if geometry.is_empty or not geometry.is_valid:
            raise ValueError(f"Invalid association geometry: {name}")
        features.append({
            "type": "Feature",
            "id": f"ogawamachi-chokai-{number:02d}",
            "properties": {
                "n": name,
                "color": COLORS[name],
                "reading": record["reading"],
                "address": record["officialAddress"],
                "officialAddress": record["officialAddress"],
                "area": "神田小川町",
                "federation": record["federation"],
                "u": WARD_ADDRESS_URL,
                "sourceUrl": record["sourceUrl"],
                "mapUrl": WARD_MAP_URL,
                "parcelSourceUrl": PARCEL_INFO_URL,
                "geometryStatus": "非公式・概略",
                "coverage": "approximate",
                "note": "千代田区の住所区分と東京都の地番参考データ・2020年町丁目境界から作成した非公式の概略区域。番号付きの筆を町会へ割り当て、道路など番号のないすき間は最近接の筆へ割り当てた。境界線は敷地単位の所属判定に使えない。",
                "parcelCount": parcel_counts[name],
                "asOf": "2026-01-01",
            },
            "geometry": mapping(geometry),
        })
    return features


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parcel-zip", type=Path, help="Local Tokyo chiyoda.zip archive")
    args = parser.parse_args()
    features = build_features(args.parcel_zip)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUTPUT.relative_to(ROOT)}: {len(features)} associations, {OUTPUT.stat().st_size:,} bytes")
