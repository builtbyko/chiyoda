"""Regenerate the four area 町会 overlay from official address data.

Usage: python scripts/build_chokai_areas.py [--parcel-zip PATH]
Without --parcel-zip, the two parcel based builders download Tokyo's public
Chiyoda reference ZIP. The output is a compact, approximate atlas overlay.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from build_chokai_fujimi import build_features as build_fujimi_features
from build_chokai_jimbocho import OUTPUT, build as build_jimbocho
from build_chokai_nishiki import OUTPUT as NISHIKI_OUTPUT, build as build_nishiki
from build_chokai_ogawamachi import build_features as build_ogawamachi_features


def build(parcel_zip: Path | None) -> None:
    build_jimbocho(parcel_zip)
    jimbocho = json.loads(OUTPUT.read_text(encoding="utf-8"))["features"]
    build_nishiki(parcel_zip)
    nishiki = json.loads(NISHIKI_OUTPUT.read_text(encoding="utf-8"))["features"]
    fujimi = build_fujimi_features()
    ogawamachi = build_ogawamachi_features(parcel_zip)

    features = fujimi + jimbocho + nishiki + ogawamachi
    names = [feature["properties"]["n"] for feature in features]
    if len(features) != 33 or len(set(names)) != 33:
        raise ValueError("Expected 33 distinct 富士見・神保町・神田錦町・小川町町会")
    if any(feature["properties"].get("sourceUrl") is None for feature in features):
        raise ValueError("Every 町会 feature needs an official source")
    result = {"type": "FeatureCollection", "features": features}
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT}: {len(features)} 町会区域")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parcel-zip", type=Path, help="Local Tokyo chiyoda.zip archive")
    arguments = parser.parse_args()
    build(arguments.parcel_zip)
