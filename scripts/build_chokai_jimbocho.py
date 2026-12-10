"""Build a sourced, approximate Jinbocho neighborhood-association layer.

The ward publishes address membership, not GIS boundaries. In the three
Kanda-Jimbocho chome, addresses still use land lot numbers, so the 2026 Tokyo
parcel reference GeoJSON can distinguish the odd/even lot assignments. Other
whole-chome assignments use this atlas's existing town polygons. Split areas
of Nishikanda 2-chome and Kanda-Misakicho 2-chome are sketched from the ward's
official area map; the exact subdivision of Misakicho 2-chome block 22 by
house number remains approximate.

Requires shapely and pyproj (both are already used by the atlas data scripts).
Usage: python scripts/build_chokai_jimbocho.py [--parcel-zip PATH]
"""

from __future__ import annotations

import argparse
import json
import re
import urllib.request
import zipfile
from collections import defaultdict
from io import BytesIO
from pathlib import Path

from pyproj import Transformer
from shapely import make_valid, voronoi_polygons
from shapely.geometry import GeometryCollection, LineString, MultiPoint, mapping, shape
from shapely.ops import split, transform, unary_union


ROOT = Path(__file__).resolve().parents[1]
TOWNS = ROOT / "public/data/layers/towns.json"
REGISTRY = ROOT / "scripts/data/chiyoda-chokai-list.json"
OUTPUT = ROOT / "public/data/layers/chokai-areas.json"
PARCEL_URL = "https://data.storage.data.metro.tokyo.lg.jp/syuzei/chiyoda.zip"
WARD_ADDRESS_URL = (
    "https://www.city.chiyoda.lg.jp/koho/kurashi/volunteer/"
    "chokai-rengochokai/ichiran-kensaku/kagyoichiran.html"
)
WARD_MAP_URL = "https://www.city.chiyoda.lg.jp/documents/639/jimbocho-chokai_1.pdf"
PARCEL_INFO_URL = "https://catalog.data.metro.tokyo.lg.jp/dataset/t000005d0000000016"
TO_METERS = Transformer.from_crs(4326, 32654, always_xy=True).transform
TO_LONLAT = Transformer.from_crs(32654, 4326, always_xy=True).transform

# The twelve names are the 神保町地区町会連合会 entries in the ward's official list.
NAMES = [
    "神保町一丁目町会",
    "神保町一丁目北部町会",
    "神西町会",
    "北神町会",
    "神保町三丁目町会",
    "西神田町会",
    "西神田三丁目町会",
    "神田三崎町一丁目町会",
    "神田三崎町町会",
    "神田猿楽町町会",
    "一神町会",
    "駿河台西町会",
]

# Quiet colors adapted to the area distinctions on the ward's printed map.
COLORS = {
    "神保町一丁目町会": "#B8DCC8",
    "神保町一丁目北部町会": "#E6B6A2",
    "神西町会": "#EBDD91",
    "北神町会": "#E8AFB6",
    "神保町三丁目町会": "#E6D692",
    "西神田町会": "#BDC9DC",
    "西神田三丁目町会": "#BADED0",
    "神田三崎町一丁目町会": "#B8DCEF",
    "神田三崎町町会": "#E7C8DE",
    "神田猿楽町町会": "#D6E4A9",
    "一神町会": "#C9BFD3",
    "駿河台西町会": "#BEC2E3",
}

WHOLE_TOWNS = {
    "神保町三丁目町会": ["神田神保町三丁目"],
    "西神田町会": ["西神田一丁目"],
    "西神田三丁目町会": ["西神田三丁目"],
    "神田三崎町一丁目町会": ["神田三崎町一丁目"],
    "神田三崎町町会": ["神田三崎町三丁目"],
    "神田猿楽町町会": ["神田猿楽町一丁目", "神田猿楽町二丁目"],
    "一神町会": ["一ツ橋二丁目"],
    "駿河台西町会": ["神田駿河台一丁目", "神田駿河台二丁目"],
}

SKETCH_NOTES = {
    "神西町会": "西神田二丁目の境界は区の町会マップを参考に概略で引いた。",
    "西神田町会": "西神田二丁目の境界は区の町会マップを参考に概略で引いた。",
    "神田三崎町一丁目町会": "神田三崎町二丁目の境界は区の町会マップを参考に概略で引いた。22番1～7号の細分は正確に示していない。",
    "神田三崎町町会": "神田三崎町二丁目の境界は区の町会マップを参考に概略で引いた。22番8号以降の細分は正確に示していない。",
}

# A hand-drawn division on the ward's 神保町地区町会マップ. Map pixel coordinates
# refer to an 1,800 px raster of its first page. Three recognizable corner
# points were fitted to the town-boundary layer; this is only a rough affine
# registration because the published illustration is stylized.
PDF_AFFINE = (
    (0.0000142359412, -0.000000657036119),
    (-0.00000124110083, -0.00000961929430),
    (139.746402, 35.7035113),
)
PDF_CUTS = {
    # town polygon name: (start pixel, end pixel, western association, eastern association)
    "西神田二丁目": ((635, 250), (745, 650), "西神田町会", "神西町会"),
    "神田三崎町二丁目": ((545, 50), (690, 460), "神田三崎町町会", "神田三崎町一丁目町会"),
}


def polygonal(geometry):
    """Keep only polygon members after intersections and validity repair."""
    geometry = make_valid(geometry)
    if geometry.geom_type in ("Polygon", "MultiPolygon"):
        return geometry
    if hasattr(geometry, "geoms"):
        return unary_union(
            [g for g in geometry.geoms if g.geom_type in ("Polygon", "MultiPolygon")]
        )
    return GeometryCollection()


def read_parcels(parcel_zip: Path | None):
    payload = parcel_zip.read_bytes() if parcel_zip else urllib.request.urlopen(PARCEL_URL).read()
    with zipfile.ZipFile(BytesIO(payload)) as archive:
        member = next(name for name in archive.namelist() if name.endswith("T_Tochi_Polygon.geojson"))
        return json.loads(archive.read(member))['features']


def load_towns():
    features = json.loads(TOWNS.read_text(encoding="utf-8"))["features"]
    towns = {}
    for feature in features:
        props = feature["properties"]
        if props.get("wc") == "13101":
            towns[props["n"]] = polygonal(transform(TO_METERS, shape(feature["geometry"])))
    return towns


def parcel_assignment(town: str, lot: int):
    if town == "神田神保町1丁目":
        return "神保町一丁目町会" if lot % 2 else "神保町一丁目北部町会"
    if town == "神田神保町2丁目":
        if lot % 2:
            return "一神町会"
        if lot == 2 or 12 <= lot <= 30 or 42 <= lot <= 48:
            return "神西町会"
        if 4 <= lot <= 10 or 32 <= lot <= 40:
            return "北神町会"
        raise ValueError(f"Unlisted even lot: {town} {lot}")
    if town == "神田駿河台4丁目" and lot == 5:
        return "駿河台西町会"
    return None


def parcel_parts(features):
    by_town = defaultdict(list)
    counts = defaultdict(int)
    skipped = defaultdict(list)
    for feature in features:
        props = feature["properties"]
        town = props["AZANAME"]
        if town not in ("神田神保町1丁目", "神田神保町2丁目", "神田駿河台4丁目"):
            continue
        match = re.match(r"^(\d+)", props["検索地番"])
        if match is None:
            skipped[town].append(props["検索地番"])
            continue
        association = parcel_assignment(town, int(match.group(1)))
        if association:
            geom = polygonal(transform(TO_METERS, shape(feature["geometry"])))
            if not geom.is_empty:
                by_town[town].append((association, geom))
                counts[association] += 1
    return by_town, counts, skipped


def continuous_parcel_areas(town_geometry, assigned_parcels):
    """Fill gaps between labeled parcels by nearest parcel representative point.

    This gives a readable continuous territory rather than thousands of lot
    outlines. The ward's lot assignment remains exact; the drawn road center
    and other gap boundaries remain approximate.
    """
    points = [geometry.representative_point() for _, geometry in assigned_parcels]
    if len({(p.x, p.y) for p in points}) != len(points):
        raise ValueError("Duplicate parcel representative points")
    cells = voronoi_polygons(
        MultiPoint(points), extend_to=town_geometry.envelope.buffer(100), ordered=True
    ).geoms
    if len(cells) != len(assigned_parcels):
        raise ValueError("Voronoi cell count differs from parcel count")
    by_association = defaultdict(list)
    exact_parcels = defaultdict(list)
    for (name, _), cell in zip(assigned_parcels, cells, strict=True):
        by_association[name].append(cell.intersection(town_geometry))
    for name, parcel in assigned_parcels:
        exact_parcels[name].append(parcel)
    exact_areas = {
        name: polygonal(unary_union(parts)) for name, parts in exact_parcels.items()
    }
    # The Voronoi cells decide only unlabelled gaps (chiefly roads). They must
    # never cut a parcel whose lot number the ward explicitly assigned.
    unlabelled_gap = polygonal(town_geometry.difference(unary_union(list(exact_areas.values()))))
    return {
        name: polygonal(exact_areas[name].union(unary_union(parts).intersection(unlabelled_gap)))
        for name, parts in by_association.items()
    }


def pdf_pixel_to_meters(pixel):
    x, y = pixel
    lon = PDF_AFFINE[0][0] * x + PDF_AFFINE[1][0] * y + PDF_AFFINE[2][0]
    lat = PDF_AFFINE[0][1] * x + PDF_AFFINE[1][1] * y + PDF_AFFINE[2][1]
    return TO_METERS(lon, lat)


def sketched_split(town_geometry, start, end, west_name, east_name):
    cut = LineString([pdf_pixel_to_meters(start), pdf_pixel_to_meters(end)])
    divided = [part for part in split(town_geometry, cut).geoms if part.area > 1]
    if len(divided) != 2:
        raise ValueError(f"PDF sketch should split town into two pieces, got {len(divided)}")
    west, east = sorted(divided, key=lambda part: part.representative_point().x)
    return {west_name: west, east_name: east}


def build(parcel_zip: Path | None):
    towns = load_towns()
    parcels, parcel_counts, skipped = parcel_parts(read_parcels(parcel_zip))
    if len(parcels["神田神保町1丁目"]) < 700 or len(parcels["神田神保町2丁目"]) < 450:
        raise ValueError("Too few numbered Jinbocho parcels; check Tokyo source version")

    pieces = defaultdict(list)
    for name, names in WHOLE_TOWNS.items():
        for town in names:
            pieces[name].append(towns[town])

    for parcel_town, map_town in (
        ("神田神保町1丁目", "神田神保町一丁目"),
        ("神田神保町2丁目", "神田神保町二丁目"),
    ):
        partition = continuous_parcel_areas(towns[map_town], parcels[parcel_town])
        for name, geometry in partition.items():
            pieces[name].append(geometry)

    for town_name, (start, end, west_name, east_name) in PDF_CUTS.items():
        for name, geometry in sketched_split(towns[town_name], start, end, west_name, east_name).items():
            pieces[name].append(geometry)

    # 駿河台四丁目5番地 is an isolated pocket in an otherwise different 町会.
    pieces["駿河台西町会"].append(
        polygonal(unary_union([geom for _, geom in parcels["神田駿河台4丁目"]]))
    )

    # The statistical town polygons do not always trace the official lot
    # boundary. Preserve every classified parcel in full, even where a census
    # town edge cuts it, then resolve small source-polygon overlaps once.
    exact_parts = defaultdict(list)
    for assigned in parcels.values():
        for name, geom in assigned:
            exact_parts[name].append(geom)
    exact_owned = {}
    already_owned = GeometryCollection()
    for name in NAMES:
        raw = polygonal(unary_union(exact_parts[name])) if exact_parts[name] else GeometryCollection()
        exact_owned[name] = polygonal(raw.difference(already_owned))
        already_owned = unary_union([already_owned, exact_owned[name]])
    all_exact = already_owned

    territories = {}
    occupied = GeometryCollection()
    for name in NAMES:
        sketched = polygonal(unary_union(pieces[name])).simplify(0.25, preserve_topology=True)
        free_part = polygonal(sketched.difference(all_exact).difference(occupied))
        territories[name] = polygonal(free_part.union(exact_owned[name]))
        occupied = unary_union([occupied, free_part])

    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    records = {item["name"]: item for item in registry["associations"]}
    features = []
    for number, name in enumerate(NAMES, 1):
        if name not in records or not pieces[name]:
            raise ValueError(f"Missing neighborhood-association geometry: {name}")
        geometry = territories[name]
        if geometry.is_empty:
            raise ValueError(f"Empty neighborhood-association geometry: {name}")
        geometry = polygonal(transform(TO_LONLAT, geometry))
        record = records[name]
        note = (
            "千代田区の住所区分と東京都の地番参考データ・町丁目境界から作成した非公式の概略区域。"
            "神保町一・二丁目の番地は筆ごとに照合し、道路等のすき間は最近接の筆へ割り当てた。"
        )
        if name in SKETCH_NOTES:
            note += SKETCH_NOTES[name]
        properties = {
            "n": name,
            "color": COLORS[name],
            "reading": record["reading"],
            "address": record["officialAddress"],
            "officialAddress": record["officialAddress"],
            "area": "神保町地区",
            "federation": record["federation"],
            "u": WARD_ADDRESS_URL,
            "sourceUrl": record["sourceUrl"],
            "mapUrl": WARD_MAP_URL,
            "parcelSourceUrl": PARCEL_INFO_URL,
            "geometryStatus": "非公式・概略",
            "coverage": "approximate",
            "note": note,
            "parcelCount": parcel_counts[name],
            "asOf": "2026-01-01",
        }
        features.append(
            {
                "type": "Feature",
                "id": f"jimbocho-chokai-{number:02d}",
                "properties": properties,
                "geometry": mapping(geometry),
            }
        )
    result = {"type": "FeatureCollection", "features": features}
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.relative_to(ROOT)}: {len(features)} associations, {OUTPUT.stat().st_size:,} bytes")
    print("Excluded non-numbered lots:", dict(skipped))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parcel-zip", type=Path, help="Local copy of Tokyo's chiyoda.zip")
    arguments = parser.parse_args()
    build(arguments.parcel_zip)
