"""Build approximate outlines for the 26 areas in Chiyoda's February 2026 map.

Ten completed areas use matching site shapes in the ward's public GIS
open-space layer. The other sixteen are traced from the colored outlines in
the ward's one-page PDF and calibrated against eight GIS polygon centroids.
All boundaries are approximate, not authoritative project polygons. The
tracing points are in redevelopment-pdf-pixels.json, measured
on a 180-dpi render of the A4 PDF.
"""

from __future__ import annotations

import json
from pathlib import Path

from shapely import set_precision
from shapely.geometry import Polygon, mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/data/layers/redevelopment-areas.json"
PDF_POINTS = ROOT / "scripts/data/redevelopment-pdf-pixels.json"
OPEN_SPACES = ROOT / "public/data/layers/open-spaces.json"
PDF_URL = "https://www.city.chiyoda.lg.jp/documents/4346/r802saikaihatsu.pdf"
GIS_URL = "https://www.city.chiyoda.lg.jp/koho/machizukuri/toshi/walkable/yoso-bumpujokyo.html"

# x, y in a 180-dpi render of the PDF's single landscape A4 page. This affine
# fit uses eight corresponding public GIS redevelopment polygons; residuals
# at the control locations were around 10 m or less.
def pixel_to_lonlat(x: float, y: float) -> tuple[float, float]:
    return (
        139.727225 + 0.0000371630595 * x - 0.0000000272729566 * y,
        35.7108959 - 0.0000000372005002 * x - 0.0000301750812 * y,
    )


AREAS: tuple[tuple[int, str, str, str | None], ...] = (
    (1, "飯田橋地区", "完了", "セントラルプラザ・ラムラ"),
    (2, "麹町四丁目地区", "完了", "麹町クリスタルシティ"),
    (3, "西神田三丁目北部東地区", "完了", "千代田ファーストビル東館"),
    (4, "神保町一丁目南部地区", "完了", "ジェイシティ東京"),
    (5, "西神田三丁目北部西地区", "完了", "千代田ファーストビル西館"),
    (6, "霞が関三丁目南地区", "完了", "霞が関コモンゲート"),
    (7, "有楽町駅前第１地区", "完了", "有楽町イトシア"),
    (8, "富士見二丁目北部地区", "完了", "飯田橋プラーノ"),
    (9, "大手町一丁目地区", "完了", "日経ビル・JAビル・経団連会館"),
    (10, "平河町二丁目東部南地区", "完了", "平河町森タワー"),
    (11, "大手町一丁目第２地区", "完了", "大手町フィナンシャルシティ ノースタワー・サウスタワー"),
    (12, "淡路町二丁目西部地区", "完了", "ワテラス"),
    (13, "飯田橋駅西口地区", "完了", "飯田橋サクラパーク"),
    (14, "大手町一丁目第３地区", "完了", "大手町フィナンシャルシティ グランキューブ"),
    (15, "大手町二丁目地区", "完了", "大手町プレイス"),
    (16, "神田練塀町地区", "完了", "住友不動産秋葉原駅前ビル"),
    (17, "大手町二丁目常盤橋地区", "事業中", None),
    (18, "内神田一丁目地区", "事業中", None),
    (19, "神田小川町三丁目西部南地区", "事業中", None),
    (20, "飯田橋駅東地区", "事業中", None),
    (21, "内幸町一丁目街区南地区", "事業中", None),
    (22, "富士見二丁目３番地区", "事業中", None),
    (23, "九段南一丁目地区", "事業中", None),
    (24, "外神田一丁目南部地区", "事業中", None),
    (25, "飯田橋駅中央地区", "事業中", None),
    (26, "秋葉原駅前東地区", "事業中", None),
)

# Keyed to the scheme name in the ward's open-space GIS. Item 4 has two
# contiguous source features, combined into one mapped redevelopment area.
GIS_MATCHES = {
    1: "飯田橋地区第一種市街地再開発事業",
    3: "西神田三丁目北部東地区第一種市街地再開発事業",
    4: "神保町一丁目南部地区第一種市街地再開発事業",
    5: "西神田三丁目北部西地区第一種市街地再開発事業",
    7: "有楽町駅前地区第一種市街地再開発事業",
    8: "富士見二丁目北部地区第一種市街地再開発事業",
    10: "平河町二丁目東部地区第一種市街地再開発事業",
    12: "淡路町二丁目西部地区第一種市街地再開発事業",
    13: "飯田橋駅西口地区第一種市街地再開発事業",
    16: "神田練塀町地区第一種市街地再開発事業",
}


def round_geometry(geom, *, simplify: bool = True):
    """Keep roughly decimetre resolution without oversized source polygons."""
    if simplify:
        geom = geom.simplify(0.000001, preserve_topology=True)
    return mapping(set_precision(geom, 0.000001))


def build() -> dict:
    pixels = json.loads(PDF_POINTS.read_text(encoding="utf-8"))
    open_spaces = json.loads(OPEN_SPACES.read_text(encoding="utf-8"))["features"]
    features = []
    for number, name, status, facility in AREAS:
        if number in GIS_MATCHES:
            matches = [f for f in open_spaces if f["properties"].get("計画名") == GIS_MATCHES[number]]
            if not matches:
                raise ValueError(f"Missing public GIS shape for {number}: {name}")
            geom = unary_union([shape(f["geometry"]) for f in matches])
            method = "公開空地GIS形状を参照"
        else:
            coords = [pixel_to_lonlat(x, y) for x, y in pixels[str(number)]]
            geom = Polygon(coords)
            method = "現況図の輪郭を図化"
        if geom.is_empty or not geom.is_valid or geom.area <= 0:
            raise ValueError(f"Invalid area for {number}: {name}")
        properties = {
            "n": name,
            "no": number,
            "status": status,
            "sourceUrl": PDF_URL,
            "sourceDate": "2026-02",
            "geometryStatus": "概略",
            "geometryMethod": method,
        }
        if number in GIS_MATCHES:
            properties["geometrySourceUrl"] = GIS_URL
        if facility:
            properties["facility"] = facility
        if number == 2:
            properties["note"] = "市街地再開発促進区域（現況図の注記）"
        if number in (24, 25, 26):
            properties["stage"] = "都市計画決定"
        features.append({"type": "Feature", "properties": properties, "geometry": round_geometry(geom)})
    # Shared colored outlines and the GIS comparison differ by a pixel or so.
    # Remove only these tiny alignment slivers; keep any substantive overlap.
    for i, feature in enumerate(features):
        geom = shape(feature["geometry"])
        for earlier in features[:i]:
            prior = shape(earlier["geometry"])
            overlap = geom.intersection(prior)
            if not overlap.is_empty and overlap.area < 0.000000005:
                geom = geom.difference(prior)
        feature["geometry"] = round_geometry(geom, simplify=False)
    if len(features) != 26 or [f["properties"]["no"] for f in features] != list(range(1, 27)):
        raise ValueError("Expected PDF districts 1–26 in order")
    return {"type": "FeatureCollection", "features": features}


if __name__ == "__main__":
    output = build()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {len(output['features'])} areas to {OUTPUT}")
