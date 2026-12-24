"""Build approximate outlines for the 26 areas in Chiyoda's February 2026 map.

Ten completed areas use matching site shapes in the ward's public GIS
open-space layer. Akihabara Station East follows an individual city planning
council diagram. The other fifteen are traced from the colored outlines in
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
STATUS_SNAPSHOT = ROOT / "scripts/data/redevelopment-status-2026-02.json"
INDIVIDUAL_GEOMETRIES = ROOT / "scripts/data/redevelopment-individual-geometries.json"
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

STATUS_CODE_BY_AREA = {
    17: "L", 18: "K", 19: "G", 20: "C", 21: "M",
    22: "E", 23: "N", 24: "A", 25: "D", 26: "B",
}

# Individual project diagrams are more useful for checking an outline than
# the overview map. These are the corresponding council or Tokyo project sheets.
INDIVIDUAL_MAPS = {
    17: ("東京都・事業区域図", "https://www.toshiseibi.metro.tokyo.lg.jp/documents/d/toshiseibi/pdf_bosai_pdf_kushi_data_17#page=4"),
    18: ("東京都・内神田一丁目地区の区域図", "https://www.toshiseibi.metro.tokyo.lg.jp/documents/d/toshiseibi/pdf_bosai_pdf_kushi_data_1_18"),
    19: ("千代田区都市計画審議会・施行区域図", "https://www.city.chiyoda.lg.jp/documents/27053/6jigyokettei.pdf#page=4"),
    20: ("千代田区都市計画審議会・施行区域図", "https://www.city.chiyoda.lg.jp/documents/27171/r3-1gian3.pdf#page=4"),
    21: ("東京都・街区南地区の事業区域図", "https://www.toshiseibi.metro.tokyo.lg.jp/documents/d/toshiseibi/pdf_bosai_pdf_kushi_data_1_21#page=3"),
    22: ("千代田区都市計画審議会・施行区域図", "https://www.city.chiyoda.lg.jp/documents/28221/r4-1gian1.pdf#page=5"),
    23: ("千代田区都市計画審議会・施行区域図", "https://www.city.chiyoda.lg.jp/documents/30896/shiryo-5.pdf#page=4"),
    24: ("千代田区都市計画審議会・施行区域図", "https://www.city.chiyoda.lg.jp/documents/30326/shiryo-6.pdf#page=4"),
    25: ("千代田区都市計画審議会・計画図", "https://www.city.chiyoda.lg.jp/documents/30896/shiryo-8.pdf#page=4"),
    26: ("千代田区都市計画審議会・施行区域図", "https://www.city.chiyoda.lg.jp/documents/32716/gian3.pdf#page=4"),
}

# The ward's urban planning register lists the legally planned redevelopment
# areas. It has 17 of the 26 projects; non-urban-planning projects are omitted.
# Values below are page numbers in the 20-page PDF and stated area in hectares.
URBAN_PLAN_REGISTER_URL = "https://www.city.chiyoda.lg.jp/documents/31559/5-1.pdf"
URBAN_PLAN_REGISTER = {
    7: (4, 1.8), 1: (5, 2.3), 3: (6, 0.9), 4: (7, 2.5),
    5: (8, 0.9), 8: (9, 1.0), 10: (10, 0.7), 12: (11, 2.2),
    13: (12, 2.5), 16: (13, 0.5), 19: (14, 0.6), 20: (15, 0.7),
    22: (16, 0.5), 24: (17, 1.7), 23: (18, 0.6), 25: (19, 1.1),
    26: (20, 0.6),
}


def round_geometry(geom, *, simplify: bool = True):
    """Keep roughly decimetre resolution without oversized source polygons."""
    if simplify:
        geom = geom.simplify(0.000001, preserve_topology=True)
    return mapping(set_precision(geom, 0.000001))


def build() -> dict:
    pixels = json.loads(PDF_POINTS.read_text(encoding="utf-8"))
    open_spaces = json.loads(OPEN_SPACES.read_text(encoding="utf-8"))["features"]
    status_snapshot = json.loads(STATUS_SNAPSHOT.read_text(encoding="utf-8"))
    individual_shapes = json.loads(INDIVIDUAL_GEOMETRIES.read_text(encoding="utf-8"))
    project_specs = {item["code"]: item for item in status_snapshot["projects"]}
    if len(project_specs) != 17 or any(code not in project_specs for code in STATUS_CODE_BY_AREA.values()):
        raise ValueError("Expected 17 distinct projects and the ten mapped ongoing districts")
    features = []
    for number, name, status, facility in AREAS:
        if str(number) in individual_shapes:
            geom = shape(individual_shapes[str(number)]["geometry"])
            method = "個別の都市計画審議会図を図化"
        elif number in GIS_MATCHES:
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
        if str(number) in individual_shapes:
            properties["geometryNote"] = individual_shapes[str(number)]["geometryNote"]
        if number in URBAN_PLAN_REGISTER:
            register_page, register_area_ha = URBAN_PLAN_REGISTER[number]
            properties["urbanPlanAreaHa"] = register_area_ha
            properties["urbanPlanRegisterUrl"] = f"{URBAN_PLAN_REGISTER_URL}#page={register_page}"
        if facility:
            properties["facility"] = facility
        if number in STATUS_CODE_BY_AREA:
            spec = project_specs[STATUS_CODE_BY_AREA[number]]
            individual_label, individual_url = INDIVIDUAL_MAPS[number]
            properties.update({
                "progress": spec["status"],
                "address": spec["address"],
                "areaHa": spec["areaHa"],
                "grossFloorAreaSqm": spec["grossFloorAreaSqm"],
                "grossFloorAreaApproximate": spec["grossFloorAreaApproximate"],
                "maxHeightM": spec["maxHeightM"],
                "plannedFarPct": spec["plannedFarPct"],
                "uses": spec["uses"],
                "schedule": spec["schedule"],
                "infoSourceDate": status_snapshot["sourceDate"],
                "infoSourceUrl": status_snapshot["sourceUrl"],
                "infoSourcePage": spec["sourcePage"],
                "individualMapLabel": individual_label,
                "individualMapUrl": individual_url,
            })
            if number in (18, 21):
                properties["infoProjectName"] = spec["officialName"]
            if number == 18:
                properties["infoNote"] = "新しい資料では「内神田一丁目南部地区」と表記されています。"
            elif number == 21:
                properties["specScope"] = "内幸町一丁目地区全体。着色区域は街区南地区のみ"
                properties["infoNote"] = "区域面積・延床面積・高さは内幸町一丁目地区全体の計画値で、地図で着色した街区南地区より広い範囲です。"
            elif number == 23:
                properties["specScope"] = "2026年2月資料の約1.0haは道路等を含む範囲。着色区域は北街区の再開発施行区域約0.6haの概略"
                properties["infoNote"] = "区の個別計画図では第一種市街地再開発事業の施行区域を約0.6haとしています。2月資料の約1.0haと着色区域は対象範囲が異なります。"
                properties["geometryNote"] = "現況図から図化した概略線の地図上の面積は約0.51haで、都市計画上の施行区域約0.6haより小さめです。正確な境界は個別の施行区域図を確認してください。"
        if number == 2:
            properties["note"] = "市街地再開発促進区域（現況図の注記）"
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
