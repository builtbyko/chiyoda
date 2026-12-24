import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";
import { validateStyleMin, expression } from "@maplibre/maplibre-gl-style-spec";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Chiyoda and adjacent wards atlas shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(
    html,
    /<title>CHiYODA ATLAS \| 千代田まちづくり基礎アトラス<\/title>/i,
  );
  assert.match(html, /CHiYODA ATLAS/);
  assert.match(html, /住民密度/);
  assert.match(html, /昼間人口/);
  assert.match(html, /実土地利用/);
  assert.match(html, /用途地域/);
  assert.match(html, /防火指定/);
  assert.match(html, /洪水浸水/);
  assert.match(html, /公園・緑地/);
  assert.match(html, /地価公示/);
  assert.match(html, /指定避難所/);
  assert.match(html, /町丁目境界/);
  assert.match(
    html,
    /<button(?=[^>]*aria-pressed="false")[^>]*><span>都市計画道路<\/span>/,
  );
  assert.match(html, /地区計画/);
  assert.match(html, /高度地区/);
  assert.match(html, /都市計画の特例（容積・再開発等）/);
  assert.match(html, /<button(?=[^>]*aria-pressed="false")[^>]*><span>特定都市再生緊急整備地域<\/span>/);
  assert.match(html, /<button(?=[^>]*aria-pressed="false")[^>]*><span>再開発・大規模建替え<\/span>/);
  assert.match(html, /<button(?=[^>]*aria-pressed="false")[^>]*><span>市街地再開発区域<\/span>/);
  assert.match(html, /<button(?=[^>]*aria-pressed="false")[^>]*><span>検討中の開発地区<\/span>/);
  assert.doesNotMatch(html, /<span>事業中の再開発<\/span>/);
  assert.match(html, /千代田区の7地域/);
  for (const label of ["都市機能・文化の界隈", "公開空地", "エリアマネジメント・まちづくり団体", "歴史・文化資源", "地形・陰影", "坂", "建物高さ", "駅出入口", "地下歩行リンク", "地域まちづくり（検討・方針）"]) {
    assert.match(html, new RegExp(`<button(?=[^>]*aria-pressed="false")[^>]*><span>${label}</span>`));
  }
  assert.doesNotMatch(html, /<span>景観まちづくり重要物件<\/span>/);
  assert.doesNotMatch(html, /<span>景観の界隈<\/span>/);
  assert.doesNotMatch(html, /<span>地区計画内部区分<\/span>/);
  assert.match(html, /現在地/);
  assert.match(html, /1936–1942年頃/);
  assert.match(
    html,
    /<button(?=[^>]*class="[^"]*atlas-info-toggle)(?=[^>]*aria-expanded="false")[^>]*>/,
  );
  assert.doesNotMatch(html, /id="atlas-info-panel"/);
  assert.match(html, /背景地図/);
  assert.match(html, /value="latest"[^>]*selected/);
  assert.match(html, /最新航空写真/);
  assert.match(html, /<select(?=[^>]*id="background-map")(?=[^>]*aria-label="背景地図")[^>]*>/);
  assert.match(html, /<option value="osm">OSM<\/option>/);
  assert.match(html, /都市計画<\/h2>/);
  assert.match(html, /再開発・まちづくり<\/h2>/);
  assert.match(html, /都市計画の区域・計画。事業の進捗ではありません。/);
  assert.match(html, /事業の区域と参考位置、地域の活動。/);
  const sections = [...html.matchAll(/class="section-title">([^<]+)<\/h2>/g)].map((match) => match[1]);
  assert.deepEqual(sections, ["町会", "国の区域指定", "都市計画", "再開発・まちづくり", "地域・歴史", "土地利用・規制", "交通・公共空間", "都市構造", "統計・参考", "防災"]);
  const menu = [...html.matchAll(/<section><h2 class="section-title">([^<]+)<\/h2>([\s\S]*?)<\/section>/g)].map(([, title, content]) => [title, [...content.matchAll(/<button[^>]*>(?:<span>)?([^<]+)/g)].map(([, label]) => label)]);
  assert.deepEqual(menu, [
    ["町会", ["町会区域"]],
    ["国の区域指定", ["特定都市再生緊急整備地域"]],
    ["都市計画", ["地区計画", "都市計画道路", "高度地区", "都市計画の特例（容積・再開発等）"]],
    ["再開発・まちづくり", ["市街地再開発区域", "検討中の開発地区", "再開発・大規模建替え", "地域まちづくり（検討・方針）", "エリアマネジメント・まちづくり団体"]],
    ["地域・歴史", ["千代田区の7地域", "都市機能・文化の界隈", "歴史・文化資源"]],
    ["土地利用・規制", ["用途地域", "実土地利用", "防火指定"]],
    ["交通・公共空間", ["鉄道・駅", "主要道路", "駅出入口", "地下歩行リンク", "公園・緑地", "公開空地"]],
    ["都市構造", ["地形・陰影", "坂", "建物高さ", "町丁目境界"]],
    ["統計・参考", ["住民密度", "昼間人口", "地価公示"]],
    ["防災", ["洪水浸水", "指定避難所"]],
  ]);
  const sidebar = html.slice(html.indexOf('id="layer-panel"'), html.indexOf('class="map-stage"'));
  assert.equal([...sidebar.matchAll(/class="toggle-row /g)].length, 32);
  assert.equal([...sidebar.matchAll(/class="switch"/g)].length, 32);
  assert.doesNotMatch(sidebar, /segment-button|area-choice-grid|<select/);
  assert.doesNotMatch(html, /界隈（都市機能・文化）/);
  assert.doesNotMatch(html, /<span>まちの記憶(?:保存プレート)?<\/span>/);
  assert.doesNotMatch(html, /表示なし/);
  assert.doesNotMatch(html, /計画・変化<\/h2>/);
});

test("four area association layer follows the ward's official names", async () => {
  const [registry, layer] = await Promise.all([
    readFile(new URL("../scripts/data/chiyoda-chokai-list.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../public/data/layers/chokai-areas.json", import.meta.url), "utf8").then(JSON.parse),
  ]);
  const nishikiNames = new Set(["錦町一丁目町会", "神田錦町二丁目町会", "錦町三丁目町会", "錦町三丁目第一町会"]);
  const official = registry.associations
    .filter(({ federation, name }) =>
      ["神保町地区町会連合会", "富士見地区町会連合会"].includes(federation) || nishikiNames.has(name) || name.startsWith("小川町"))
    .map(({ name }) => name).sort();
  assert.equal(official.length, 33);
  assert.deepEqual(layer.features.map(({ properties }) => properties.n).sort(), official);
  assert.ok(layer.features.every(({ properties, geometry }) =>
    properties.address && properties.sourceUrl === registry.source.url &&
    ["Polygon", "MultiPolygon"].includes(geometry.type) && geometry.coordinates.length > 0));
});

test("redevelopment areas cover every district on the ward's February 2026 map", async () => {
  const layer = JSON.parse(await readFile(new URL("../public/data/layers/redevelopment-areas.json", import.meta.url), "utf8"));
  const features = layer.features;
  assert.equal(features.length, 26);
  assert.deepEqual(features.map(({ properties }) => properties.no).sort((a, b) => a - b), Array.from({ length: 26 }, (_, i) => i + 1));
  assert.equal(features.filter(({ properties }) => properties.status === "完了").length, 16);
  assert.equal(features.filter(({ properties }) => properties.status === "事業中").length, 10);
  assert.equal(features.filter(({ properties }) => properties.progress === "工事中").length, 3);
  assert.equal(features.filter(({ properties }) => properties.progress === "事業中").length, 4);
  assert.equal(features.filter(({ properties }) => properties.progress === "都市計画決定").length, 3);
  assert.ok(features.slice(16).every(({ properties }) =>
    properties.infoSourceDate === "2026-02-27" && properties.areaHa > 0 &&
    properties.infoSourceUrl?.endsWith("20260227kanmachishiryou.pdf") &&
    properties.individualMapUrl?.startsWith("https://")));
  assert.match(features[20].properties.infoNote, /地区全体.*街区南地区/);
  assert.match(features[22].properties.specScope, /約1.0ha.*約0.6ha/);
  assert.equal(features.filter(({ properties }) => properties.urbanPlanRegisterUrl).length, 17);
  assert.equal(features[22].properties.urbanPlanAreaHa, 0.6);
  assert.equal(features[22].properties.urbanPlanRegisterUrl,
    "https://www.city.chiyoda.lg.jp/documents/31559/5-1.pdf#page=18");
  const akihabara = features[25];
  assert.match(akihabara.properties.geometryMethod, /都市計画審議会図/);
  const ring = akihabara.geometry.coordinates[0];
  const [lon0, lat0] = ring[0];
  const squareDegrees = Math.abs(ring.slice(0, -1).reduce((sum, [lon, lat], index) => {
    const [nextLon, nextLat] = ring[index + 1];
    return sum + (lon - lon0) * (nextLat - lat0) - (nextLon - lon0) * (lat - lat0);
  }, 0)) / 2;
  const areaSqm = squareDegrees * (111_195 ** 2) * Math.cos(lat0 * Math.PI / 180);
  assert.ok(areaSqm > 5_500 && areaSqm < 7_000, `Akihabara area: ${areaSqm}m²`);
  assert.ok(features.every(({ properties, geometry }) =>
    properties.n && properties.sourceUrl === "https://www.city.chiyoda.lg.jp/documents/4346/r802saikaihatsu.pdf" &&
    ["Polygon", "MultiPolygon"].includes(geometry.type) && geometry.coordinates.length > 0));
});

test("seven study projects distinguish individual outlines from unresolved locations", async () => {
  const layer = JSON.parse(await readFile(new URL("../public/data/layers/redevelopment-study.json", import.meta.url), "utf8"));
  assert.deepEqual(layer.features.map(({ properties }) => properties.code).sort(), ["F", "H", "I", "J", "P", "Q", "R"]);
  assert.ok(layer.features.every(({ properties, geometry }) =>
    properties.status === "検討中" && properties.areaHa > 0 && properties.sourceDate === "2026-02-27" &&
    properties.sourceUrl?.endsWith("20260227kanmachishiryou.pdf") &&
    ["Point", "Polygon", "MultiPolygon"].includes(geometry.type)));
  assert.deepEqual(layer.features.filter(({ geometry }) => geometry.type !== "Point").map(({ properties }) => properties.code).sort(), ["F", "H", "I", "P", "R"]);
  assert.deepEqual(layer.features.filter(({ geometry }) => geometry.type === "Point").map(({ properties }) => properties.code).sort(), ["J", "Q"]);
  assert.ok(layer.features.filter(({ geometry }) => geometry.type !== "Point").every(({ properties }) =>
    properties.geometrySourceUrl?.startsWith("https://") && properties.geometryNote));
});

test("map data includes the recommended reference layers", async () => {
  const coreText = await readFile(
    new URL("../public/data/map-data.json", import.meta.url),
    "utf8",
  );
  const mapData = JSON.parse(coreText);
  const layerFiles = {
    specialUrgentAreas: "special-urgent-areas.json",
    towns: "towns.json",
    zoning: "zoning.json",
    fire: "fire.json",
    flood: "flood.json",
    parks: "parks.json",
    landPrices: "land-prices.json",
    shelters: "shelters.json",
    roads: "roads.json",
    urbanPlanningRoads: "urban-planning-roads.json",
    rail: "rail.json",
    stations: "stations.json",
    stationEntrances: "station-entrances.json",
    undergroundWalkways: "underground-walkways.json",
    districtPlans: "district-plans.json",
    districtPlanSubareas: "district-plan-subareas.json",
    planningMovements: "planning-movements.json",
    heightDistricts: "height-districts.json",
    specialZones: "special-zones.json",
    redevelopment: "urban-change-projects.json",
    chiyodaRegions: "chiyoda-regions.json",
    landscapeProperties: "landscape-properties.json",
    functionalKaiwai: "functional-kaiwai.json",
    openSpaces: "open-spaces.json",
    areaManagement: "area-management.json",
    memoryPlates: "memory-plates.json",
    culturalAssets: "cultural-assets.json",
    slopes: "slopes.json",
  };
  const layers = Object.fromEntries(
    await Promise.all(
      Object.entries(layerFiles).map(async ([key, filename]) => [
        key,
        JSON.parse(
          await readFile(new URL(`../public/data/layers/${filename}`, import.meta.url), "utf8"),
        ),
      ]),
    ),
  );

  for (const [key, layer] of Object.entries(layers)) {
    assert.equal(layer.type, "FeatureCollection");
    assert.ok(layer.features.length > 0, `${key} should not be empty`);
    assert.equal(mapData[key], undefined, `${key} should be lazy-loaded`);
  }

  assert.ok(Buffer.byteLength(coreText) < 250_000, "initial map data should stay compact");
  assert.ok(Array.isArray(mapData.searchTypes));
  assert.ok(Array.isArray(mapData.search));
  assert.ok(mapData.search.length > 0);
  for (const [name, ward, typeIndex, featureIndex] of mapData.search) {
    const searchType = mapData.searchTypes[typeIndex];
    const target = layers[searchType.d]?.features[featureIndex];
    assert.ok(target, `${name} search target should resolve`);
    if (searchType.d === "slopes") assert.ok(name === target.properties.n || name.startsWith(`${target.properties.n}（`));
    else assert.equal(target.properties.n, name);
    assert.equal(String(target.properties.w ?? (searchType.d.startsWith("chiyoda") || searchType.d === "culturalAssets" ? "千代田区" : "")), ward);
    assert.equal(typeof searchType.k, "string");
    assert.equal(typeof searchType.l, "string");
  }

  assert.equal(mapData.meta.parkCount, layers.parks.features.length);
  assert.equal(mapData.meta.stationCount, layers.stations.features.length);
  assert.equal(mapData.meta.landPriceCount, layers.landPrices.features.length);
  assert.equal(mapData.meta.shelterCount, layers.shelters.features.length);
  assert.equal(mapData.meta.districtPlanCount, layers.districtPlans.features.length);
  assert.equal(mapData.meta.heightDistrictCount, layers.heightDistricts.features.length);
  assert.equal(mapData.meta.specialZoneCount, layers.specialZones.features.length);
  assert.equal(mapData.meta.redevelopmentCount, layers.redevelopment.features.length);
  assert.equal(mapData.meta.chiyodaRegionCount, layers.chiyodaRegions.features.length);
  assert.equal(
    mapData.meta.landscapePropertyCount,
    layers.landscapeProperties.features.length,
  );
  assert.equal(mapData.meta.chiyodaRegionDate, "2021-05");
  assert.equal(mapData.meta.urbanPlanningRoadYear, "2020年度");
  assert.equal(mapData.meta.urbanPlanningRoadCount, layers.urbanPlanningRoads.features.length);
  assert.equal(mapData.meta.landscapePropertyDate, "2024-12");
  assert.equal(mapData.meta.chiyodaDaytimePopulation, 903780);
  assert.ok(mapData.meta.chiyodaArea > 11.5);
  assert.ok(
    layers.towns.features.every(({ properties }) =>
      Number.isFinite(properties.dd) && typeof properties.lu === "string",
    ),
  );
  assert.ok(
    layers.redevelopment.features.every(({ geometry, properties }) =>
      geometry.type === "Point" && ["町丁目代表点", "town_centroid", "gsi_geocode"].includes(properties.locationQuality),
    ),
  );
  assert.ok(
    layers.flood.features.every(({ properties }) =>
      Number.isInteger(properties.c) && properties.c >= 1 && properties.c <= 6,
    ),
  );
  assert.ok(
    layers.heightDistricts.features.every(({ properties }) =>
      !["千代田区", "中央区"].includes(properties.w),
    ),
  );

  const expectedRegions = [
    "麹町・番町地域",
    "飯田橋・富士見地域",
    "神保町地域",
    "神田公園地域",
    "万世橋地域",
    "和泉橋地域",
    "大手町・丸の内・有楽町・永田町地域",
  ];
  assert.equal(layers.chiyodaRegions.features.length, 7);
  assert.deepEqual(
    layers.chiyodaRegions.features.map(({ properties }) => properties.n).sort(),
    expectedRegions.sort(),
  );
  assert.ok(
    layers.chiyodaRegions.features.every(({ geometry, properties }) =>
      ["Polygon", "MultiPolygon"].includes(geometry.type) &&
      Number.isInteger(properties.i) &&
      typeof properties.s === "string" &&
      properties.s.length > 0 &&
      Number.isFinite(properties.x) &&
      Number.isFinite(properties.y) &&
      properties.u ===
        "https://www.city.chiyoda.lg.jp/documents/17862/toshimasu-4_2.pdf",
    ),
  );

  const landscapeProperties = layers.landscapeProperties.features;
  assert.equal(landscapeProperties.length, 64);
  const landscapeTypeCounts = Object.groupBy(
    landscapeProperties,
    ({ properties }) => properties.t,
  );
  assert.equal(landscapeTypeCounts["建築物等"]?.length, 45);
  assert.equal(landscapeTypeCounts["橋梁"]?.length, 19);
  assert.deepEqual(Object.keys(landscapeTypeCounts).sort(), ["建築物等", "橋梁"].sort());
  assert.ok(
    landscapeProperties.every(({ geometry, properties }) =>
      geometry.type === "Point" &&
      geometry.coordinates.length === 2 &&
      geometry.coordinates.every(Number.isFinite) &&
      typeof properties.i === "string" &&
      properties.i.length > 0 &&
      typeof properties.n === "string" &&
      properties.n.length > 0 &&
      ["建築物等", "橋梁"].includes(properties.t) &&
      typeof properties.a === "string" &&
      properties.a.length > 0 &&
      typeof properties.d === "string" &&
      properties.d.length > 0 &&
      /^https:\/\/www\.city\.chiyoda\.lg\.jp\//.test(properties.u) &&
      ["chiyoda-official-gis", "gsi-address-search"].includes(properties.c) &&
      ["official-point", "block"].includes(properties.p),
    ),
  );
  const coordinateSourceCounts = Object.groupBy(
    landscapeProperties,
    ({ properties }) => properties.c,
  );
  assert.equal(coordinateSourceCounts["chiyoda-official-gis"]?.length, 56);
  assert.equal(coordinateSourceCounts["gsi-address-search"]?.length, 8);
});

test("history resources load both datasets under one toggle and preserve the corrected plate name", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  assert.match(source, /culturalAssets: \["culturalAssets", "memoryPlates"\]/);
  assert.match(source, /culturalAssets: \["cultural-assets-hit", "cultural-assets-fill", "memory-plates-hit"\]/);
  assert.match(source, /MEMORY_PLATE_LAYER_IDS, overlays\.culturalAssets/);
  assert.doesNotMatch(source, /overlays\.memoryPlates/);
  const plates = JSON.parse(await readFile(new URL("../public/data/layers/memory-plates.json", import.meta.url), "utf8"));
  assert.equal(plates.features.length, 23);
  assert.ok(plates.features.some(({ properties }) => properties.n === "有島武郎・有島生馬・里見弴旧居跡"));
  assert.ok(!plates.features.some(({ properties }) => String(properties.n).includes("里見?")));
});

test("active guides distinguish official GIS, prepared records, derived data and OSM references", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const start = source.indexOf("const activeGuides =");
  const end = source.indexOf("\n  return (", start);
  const js = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const bindings = { useMemo: (fn) => fn(), areaLayer: "none", overlays: { culturalAssets: true, functionalKaiwai: true, planningMovements: true, chiyodaRegions: true, stationEntrances: true, undergroundWalkways: true, redevelopment: true, urbanPlanningRoads: true, slopes: true }, meta: {}, photoEpoch: "pale", PHOTO_OPTIONS: [{ value: "pale", label: "淡色地図" }] };
  for (const match of source.matchAll(/const (\w+(?:SOURCE|NOTE)) = "([^"]+)";/g)) bindings[match[1]] = match[2];
  const guides = new Function(...Object.keys(bindings), `${js}; return activeGuides;`)(...Object.values(bindings));
  const nature = (label) => guides.find((guide) => guide.label === label)?.nature;
  assert.equal(nature("都市機能・文化の界隈"), "公式GIS");
  assert.equal(nature("千代田区の7地域"), "派生データ");
  assert.equal(nature("地域まちづくり（検討・方針）"), "公式資料をATLASで整理");
  assert.equal(nature("再開発・大規模建替え"), "公式資料をATLASで整理");
  assert.equal(nature("駅出入口"), "OpenStreetMap参考");
  assert.equal(nature("地下歩行リンク"), "OpenStreetMap参考");
  assert.equal(nature("まちの記憶保存プレート"), "公式GIS");
  assert.equal(nature("坂"), "公式資料をATLASで整理");
  assert.match(guides.find(({ label }) => label === "坂").text, /観光協会の地図掲載地点/);
  assert.equal(nature("第五次事業化計画（参考）"), "公式統計・公式表");
  const priority = guides.find(({ label }) => label === "第五次事業化計画（参考）");
  assert.match(priority.text, /区間形状は表示していません/);
  assert.match(priority.url, /yusenseibirosen5$/);
  assert.ok(guides.find(({ label }) => label === "都市計画道路").text.includes("現行GISへの置換を見送り"));
  assert.ok(guides.every(({ asOf, source, url, nature }) => asOf && source && url && nature));
});

test("clicking the selected area button clears it without another fetch", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const start = source.indexOf("const changeArea =");
  const end = source.indexOf("const toggleOverlay =", start);
  const js = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  let selected = "zoning";
  const bindings = { areaActionRef: { current: 0 }, clearSelection() {}, areaLayer: selected, setAreaLayer: (value) => { selected = value; }, setLayerNotice() {}, ready: true };
  const change = new Function(...Object.keys(bindings), `${js}; return changeArea;`)(...Object.values(bindings));
  await change("zoning");
  assert.equal(selected, "none");
});

test("urban planning road linework stays lightweight and covers all six wards", async () => {
  const text = await readFile(
    new URL("../public/data/layers/urban-planning-roads.json", import.meta.url),
    "utf8",
  );
  const { features } = JSON.parse(text);
  assert.ok(Buffer.byteLength(text) < 450_000, "road linework should remain compact");
  assert.deepEqual(
    [...new Set(features.map(({ properties }) => properties.w))].sort(),
    ["千代田区", "中央区", "港区", "新宿区", "文京区", "台東区"].sort(),
  );
  const classes = {
    "都計線（一般道）": "general",
    "高速道路": "highway",
    "立体（計画）": "highway",
    "交通広場": "plaza",
    "駅付近広場": "plaza",
  };
  for (const { geometry, properties } of features) {
    assert.equal(properties.n, "都市計画道路");
    assert.ok(Object.hasOwn(classes, properties.t));
    assert.equal(classes[properties.t], properties.c);
    assert.ok(["LineString", "MultiLineString"].includes(geometry.type));
    const lines = geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
    assert.ok(lines.length > 0);
    for (const line of lines) {
      assert.ok(line.length >= 2);
      assert.ok(line.every((point) => point.length === 2 && point.every(Number.isFinite)));
      assert.ok(line.some(([x, y]) => x !== line[0][0] || y !== line[0][1]));
      assert.ok(line.every(([x, y]) => x >= 139.6732 && x <= 139.8098 && y >= 35.6229 && y <= 35.736));
    }
  }
});

test("desktop map keeps its low-cost rendering settings", async () => {
  const source = await readFile(
    new URL("../app/MapAtlas.tsx", import.meta.url),
    "utf8",
  );

  assert.match(source, /pixelBudget = moving \? 1_200_000 : 4_000_000/);
  assert.match(source, /minimumRatio = moving \? 0\.5 : 1/);
  assert.match(source, /maximumRatio = moving \? 0\.65 : 1\.25/);
  assert.match(source, /if \(window\.innerWidth <= 760\) return Math\.min\(deviceRatio, 1\.5\)/);
  assert.match(source, /getWorkerCount\(\) < 2/);
  assert.match(source, /setWorkerCount\(2\)/);
  assert.match(source, /maxTileCacheZoomLevels: isMobileViewport \? 1 : 2/);
  assert.match(source, /map\.scrollZoom\.disable\(\)/);
  assert.match(source, /currentZoom \+ \(delta > 0 \? -0\.5 : 0\.5\)/);
  assert.match(
    source,
    /addEventListener\("wheel", handleDiscreteWheel, \{ passive: false \}\)/,
  );
  assert.doesNotMatch(source, /sources: Object\.fromEntries\(PHOTO_OPTIONS/);
  assert.doesNotMatch(source, /id: `base-photo-\$\{option\.value\}`/);
  assert.match(source, /if \(!map\.getSource\(sourceId\) \|\| !map\.getLayer\("base-photo"\)\)/);
  assert.match(source, /\{ buffer: 64, tolerance: 1\.25 \}/);
  assert.equal(source.match(/\.\.\.geoJsonOptions/g)?.length, 27);
  assert.equal(
    source.match(/"(?:fill|line|circle)-opacity": 0(?:,|\s*})/g)?.length,
    19,
  );
  assert.doesNotMatch(source, /"(?:fill|line|circle)-opacity": 0\.01/);
  assert.match(source, /urbanPlanningRoads: false/);
  assert.match(source, /urbanPlanningRoads: \["urbanPlanningRoads"\]/);
  assert.match(source, /urbanPlanningRoads: \["urban-planning-roads-hit"\]/);
  assert.match(source, /map\.addSource\("urban-planning-roads", \{\s*type: "geojson",\s*data: EMPTY_COLLECTION/);
  for (const id of ["casing", "line", "hit"]) {
    assert.match(source, new RegExp(`id: "urban-planning-roads-${id}",[^}]*visibility: "none"`));
  }
});

test("background switching keeps one raster source, readable map colours and correct attribution", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = [];
  let callback;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === "PHOTO_OPTIONS") declarations.push(`const ${node.getText(tree)};`);
    if (ts.isFunctionDeclaration(node) && node.name?.text === "backgroundRasterPaint") declarations.push(node.getText(tree));
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "useEffect" && node.arguments[0].getText(tree).includes("const option = PHOTO_OPTIONS.find")) callback = node.arguments[0].getText(tree);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.equal(declarations.length, 2);
  const definitions = ts.transpileModule(declarations.join("\n"), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const { PHOTO_OPTIONS, backgroundRasterPaint } = new Function(`${definitions}; return { PHOTO_OPTIONS, backgroundRasterPaint };`)();
  assert.equal(PHOTO_OPTIONS[0].value, "latest");
  assert.match(source, /useState<PhotoEpoch>\("latest"\)/);
  assert.equal(PHOTO_OPTIONS.find(({ value }) => value === "osm").tile, "https://tile.openstreetmap.org/{z}/{x}/{y}.png");
  assert.equal(PHOTO_OPTIONS.length, 10, "eight photo epochs plus OSM and pale map");
  assert.ok(callback);
  const js = ts.transpileModule(`const change = ${callback};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const sources = { "photo-latest": { type: "raster", tiles: [PHOTO_OPTIONS[0].tile] }, towns: { type: "geojson", data: { type: "FeatureCollection", features: [] } } };
  const layers = [{ id: "base-photo", type: "raster", source: "photo-latest" }, { id: "population-fill", type: "fill", source: "towns" }];
  let zoom = 12;
  const map = {
    getSource: (id) => sources[id], getLayer: (id) => layers.find((layer) => layer.id === id),
    removeSource(id) { assert.ok(sources[id]); delete sources[id]; },
    removeLayer(id) { const index = layers.findIndex((layer) => layer.id === id); assert.ok(index >= 0); layers.splice(index, 1); },
    addSource(id, data) { assert.equal(sources[id], undefined); sources[id] = data; },
    addLayer(layer, beforeId) { assert.equal(this.getLayer(layer.id), undefined); const index = layers.findIndex(({ id }) => id === beforeId); assert.ok(index >= 0); layers.splice(index, 0, layer); },
    getZoom: () => zoom, easeTo(value) { zoom = value.zoom; },
  };
  for (const epoch of ["osm", "pale", "latest", "1936", "1987", "osm", "osm"]) {
    const change = new Function("mapRef", "ready", "PHOTO_OPTIONS", "photoEpoch", "backgroundRasterPaint", `${js}; return change;`)({ current: map }, true, PHOTO_OPTIONS, epoch, backgroundRasterPaint);
    change();
    const backgrounds = Object.keys(sources).filter((id) => id.startsWith("photo-"));
    assert.deepEqual(backgrounds, [`photo-${epoch}`]);
    assert.deepEqual(layers.map(({ id }) => id), ["base-photo", "population-fill"]);
    assert.deepEqual(validateStyleMin({ version: 8, sources, layers }), []);
    const raster = layers[0].paint;
    assert.equal(raster["raster-fade-duration"], 0);
    if (epoch === "osm" || epoch === "pale") {
      assert.equal(raster["raster-saturation"], 0);
      assert.equal(raster["raster-contrast"], 0);
      assert.equal(raster["raster-brightness-max"], 1);
    }
    assert.match(sources[`photo-${epoch}`].attribution, epoch === "osm" ? /OpenStreetMap/ : /国土地理院/);
    if (epoch === "1936") assert.equal(zoom, 13);
  }
  assert.match(source, /photoEpoch === "osm" && \(\s*<a className="background-map-credit"/);
  assert.match(source, /paint: backgroundRasterPaint\(initialPhoto.value\)/);
});

test("prepared official layers retain names, provenance and unique identities", async () => {
  const files = ["functional-kaiwai", "open-spaces", "area-management", "memory-plates", "cultural-assets"];
  for (const file of files) {
    const text = await readFile(new URL(`../public/data/layers/${file}.json`, import.meta.url), "utf8");
    const { features } = JSON.parse(text);
    assert.ok(Buffer.byteLength(text) < 250_000, `${file} stays lightweight`);
    assert.equal(new Set(features.map(({ properties }) => properties.i)).size, features.length);
    for (const { geometry, properties: p } of features) {
      assert.ok(["Point", "Polygon", "MultiPolygon"].includes(geometry.type));
      assert.ok(typeof p.n === "string" && p.n.length > 0);
      assert.match(p._source_url, /^https:\/\/www\.city\.chiyoda\.lg\.jp\//);
      assert.ok(["official_gis", "official_address_representative_point"].includes(p._data_quality));
      if (p._data_quality === "official_address_representative_point") assert.equal(p._coordinate_quality, "block");
      if (p["件名"] && p._category !== "景観資源") assert.equal(p.n, p["件名"]);
    }
    if (file === "functional-kaiwai") {
      assert.equal(new Set(features.map(({ properties }) => properties._source_id)).size, 16);
      assert.ok(features.every(({ properties }) => properties.n === properties["界隈名"]));
    }
    if (file === "cultural-assets") {
      const categories = Object.groupBy(features, ({ properties }) => properties._category);
      assert.deepEqual(Object.keys(categories).sort(), ["国文化財", "東京都文化財", "千代田区文化財", "景観資源"].sort());
      const previous = JSON.parse(await readFile(new URL("../public/data/layers/landscape-properties.json", import.meta.url), "utf8"));
      for (const { properties: old } of previous.features) {
        const matches = features.filter(({ properties }) => properties.i === `landscape:${old.i}`);
        assert.equal(matches.length, 1, `${old.n} is integrated exactly once`);
        assert.equal(matches[0].properties.n, old.n);
        assert.equal(matches[0].properties.d, old.d);
        assert.equal(matches[0].properties._source_url, old.u);
      }
      assert.ok(features.some(({ properties }) => properties.t.includes("景観重要建造物")));
      const core = JSON.parse(await readFile(new URL("../public/data/map-data.json", import.meta.url), "utf8"));
      assert.equal(core.searchTypes.filter(({ d }) => d === "culturalAssets").length, 1);
      assert.equal(core.searchTypes.filter(({ d }) => d === "landscapeProperties").length, 0);
    }
  }
});

function sourceFunction(source, name, nextName, bindings = {}) {
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf(`function ${nextName}(`, start);
  assert.ok(start >= 0 && end > start);
  const { outputText } = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } });
  return new Function(...Object.keys(bindings), `${outputText}; return ${name};`)(...Object.values(bindings));
}

test("urban change preserves three categories, official sources and adjacent reference projects", async () => {
  const text = await readFile(new URL("../public/data/layers/urban-change-projects.json", import.meta.url), "utf8");
  const { features } = JSON.parse(text);
  const report = JSON.parse(await readFile(new URL("../scripts/data/urban-change-build-report.json", import.meta.url), "utf8"));
  const groups = Object.groupBy(features, ({ properties }) => properties.category);
  assert.deepEqual(Object.keys(groups).sort(), ["large_building", "legal_redevelopment", "planning_proposal"]);
  assert.equal(groups.legal_redevelopment.length, report.currentRedevelopmentCount + report.adjacentRedevelopmentCount);
  assert.equal(groups.large_building.length, report.largeBuildingCount);
  assert.equal(groups.planning_proposal.length, report.planningProposalCount);
  assert.ok(Buffer.byteLength(text) < 150_000);
  assert.equal(new Set(features.map(({ properties }) => properties.i)).size, features.length);
  for (const { properties: p, geometry } of features) {
    assert.equal(geometry.type, "Point");
    assert.equal(geometry.coordinates.length, 2);
    assert.ok(geometry.coordinates.every(Number.isFinite));
    assert.ok(p.n && p.w && p.sourceDate && p.locationQuality);
    assert.match(p.sourceUrl, /^https:\/\/(?:www\.city\.chiyoda\.lg\.jp|www\.toshiseibi\.metro\.tokyo\.lg\.jp)\//);
    assert.ok(!Object.values(p).includes("nan"));
    if (p.category === "large_building") {
      assert.ok(p.grossFloorArea >= 3000);
      assert.notEqual(p.status, "完了");
      assert.ok(!p.n.includes("市街地再開発事業"));
      assert.equal(p.scale, p.grossFloorArea >= 100000 ? "XXL" : p.grossFloorArea >= 50000 ? "XL" : p.grossFloorArea >= 10000 ? "L" : "M");
    }
  }
  const old = JSON.parse(await readFile(new URL("../public/data/layers/redevelopment.json", import.meta.url), "utf8"));
  for (const item of old.features.filter(({ properties }) => !properties.w.includes("千代田区"))) {
    const matches = features.filter(({ properties }) => properties.n === item.properties.n && properties.w === item.properties.w);
    assert.equal(matches.length, 1);
    assert.deepEqual(matches[0].geometry, item.geometry);
    assert.equal(matches[0].properties.sourceDate, "2025-10-31");
  }
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  assert.match(source, /redevelopment: "urban-change-projects\.json"/);
  assert.match(source, /redevelopment: false/);
  assert.match(source, /redevelopment: \["redevelopment"\]/);
  assert.match(source, /fetch\("data\/map-data\.json", \{ cache: "no-cache" \}\)/);
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let optionsSource;
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "createLazyGeoJsonLoader") optionsSource = node.arguments[0].getText(tree);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.ok(optionsSource);
  const js = ts.transpileModule(`const options = ${optionsSource};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const calls = [];
  const options = new Function("DATASET_FILES", "DATASET_LABELS", "fetch", `${js}; return options;`)({}, {}, (...args) => { calls.push(args); });
  assert.deepEqual(calls, []);
  options.fetcher("data/layers/urban-change-projects.json");
  options.fetcher("data/layers/roads.json");
  assert.deepEqual(calls, [["data/layers/urban-change-projects.json", { cache: "no-cache" }], ["data/layers/roads.json", undefined]]);
});

test("urban change popups distinguish project categories and omit unknown completion dates", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const numberValue = sourceFunction(source, "numberValue", "percentValue", { NUMBER: new Intl.NumberFormat("ja-JP") });
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", { numberValue });
  const p = { n: "建替え計画", category: "large_building", categoryLabel: "大規模建替え・新築", status: "計画", grossFloorArea: 15000, uses: "事務所", sourceDate: "2026-09-08", locationQuality: "gsi_geocode", sourceName: "千代田区公式一覧", sourceUrl: "https://www.city.chiyoda.lg.jp/example.html" };
  const detail = detailFor("redevelopment-hit-m", p);
  assert.equal(detail.eyebrow, "大規模建替え・新築｜参考位置");
  assert.ok(detail.rows.some(({ label, value }) => label === "区分" && value === p.categoryLabel));
  assert.ok(detail.rows.some(({ label, value }) => label === "延べ面積" && value.includes("15,000")));
  assert.ok(!detail.rows.some(({ label }) => label === "竣工予定"));
  assert.match(detail.note, /住所検索による参考位置/);
  assert.match(detail.note, /敷地境界・事業区域を示しません/);
  assert.ok(detail.rows.some(({ label, value }) => label === "公表区分" && value === "計画"));
  assert.match(detail.note, /着工・完成状況ではありません/);
  assert.equal(detail.sources[0].url, p.sourceUrl);
  const proposal = detailFor("redevelopment-hit", { ...p, category: "planning_proposal", categoryLabel: "構想・都市計画提案", locationQuality: "town_centroid", proposalUrl: "https://www.toshiseibi.metro.tokyo.lg.jp/documents/example" });
  assert.equal(proposal.eyebrow, "構想・提案｜参考位置");
  assert.match(proposal.note, /町丁目の代表点/);
  assert.equal(proposal.sources[1].url, "https://www.toshiseibi.metro.tokyo.lg.jp/documents/example");
  const legal = detailFor("redevelopment-hit", { ...p, category: "legal_redevelopment", categoryLabel: "市街地再開発事業" });
  assert.equal(legal.eyebrow, "市街地開発事業｜参考位置");
  assert.ok(legal.rows.some(({ label, value }) => label === "都市計画上の分類" && value === "市街地開発事業"));
});

test("urban change styles use three disjoint zoom tiers and quiet height-independent symbols", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const start = source.indexOf("const URBAN_CHANGE_TIERS =");
  const end = source.indexOf("const CHIYODA_REGION_LAYER_IDS", start);
  assert.ok(start >= 0 && end > start);
  const constants = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const bindings = new Function(`${constants}; return { URBAN_CHANGE_TIERS, URBAN_CHANGE_IS_CHIYODA, URBAN_CHANGE_RADIUS, URBAN_CHANGE_COLOR, URBAN_CHANGE_LABEL_FILTER, REDEVELOPMENT_LAYER_IDS };`)();
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let loop;
  const visit = (node) => {
    if (ts.isForOfStatement(node) && node.expression.getText(tree) === "URBAN_CHANGE_TIERS") loop = node.getText(tree);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.ok(loop);
  const layers = [];
  const js = ts.transpileModule(loop, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("map", ...Object.keys(bindings), js)({ addLayer: (layer) => layers.push(layer) }, ...Object.values(bindings));
  assert.equal(layers.length, 9);
  assert.deepEqual([...layers.map(({ id }) => id), "redevelopment-label"], bindings.REDEVELOPMENT_LAYER_IDS);
  assert.deepEqual(bindings.URBAN_CHANGE_TIERS.map(({ minzoom }) => minzoom), [12.5, 13, 14]);
  assert.deepEqual(bindings.URBAN_CHANGE_TIERS[0].filter, ["any", ["!=", ["get", "category"], "large_building"], ["in", ["get", "scale"], ["literal", ["XL", "XXL"]]]]);
  for (const tier of bindings.URBAN_CHANGE_TIERS.slice(1)) {
    assert.deepEqual(tier.filter, ["all", ["==", ["get", "category"], "large_building"], ["==", ["get", "scale"], tier.suffix === "-l" ? "L" : "M"]]);
  }
  for (const layer of layers) {
    assert.equal(layer.layout.visibility, "none");
    assert.equal(layer.source, "redevelopment");
    assert.ok(layer.minzoom >= 12.5);
    if (layer.id.startsWith("redevelopment-points")) {
      assert.deepEqual(layer.paint["circle-radius"], bindings.URBAN_CHANGE_RADIUS);
      assert.deepEqual(layer.paint["circle-color"], bindings.URBAN_CHANGE_COLOR);
      assert.deepEqual(layer.paint["circle-opacity"], ["case", ["==", ["get", "category"], "planning_proposal"], 0, bindings.URBAN_CHANGE_IS_CHIYODA, 0.9, 0.35]);
      assert.deepEqual(layer.paint["circle-stroke-opacity"], ["case", bindings.URBAN_CHANGE_IS_CHIYODA, 1, 0.35]);
    }
  }
  assert.deepEqual(validateStyleMin({ version: 8, sources: { redevelopment: { type: "geojson", data: { type: "FeatureCollection", features: [] } } }, layers }), []);
  const evaluate = (value, properties) => {
    const compiled = expression.createExpression(value, "layers[0].paint.circle-radius");
    assert.equal(compiled.result, "success");
    return compiled.value.evaluate({ zoom: 15 }, { type: "Point", properties });
  };
  const points = layers.find(({ id }) => id === "redevelopment-points");
  for (const w of ["千代田区", "千代田区・中央区"]) {
    const properties = { w, category: "legal_redevelopment", grossFloorArea: 100000 };
    assert.equal(evaluate(points.paint["circle-radius"], properties), 7);
    assert.equal(evaluate(points.paint["circle-opacity"], properties), 0.9);
    assert.equal(evaluate(points.paint["circle-stroke-opacity"], properties), 1);
  }
  const adjacent = { w: "中央区", category: "legal_redevelopment", grossFloorArea: 100000 };
  assert.ok(Math.abs(evaluate(points.paint["circle-radius"], adjacent) - 5.6) < 1e-10);
  assert.equal(evaluate(points.paint["circle-opacity"], adjacent), 0.35);
  assert.equal(evaluate(points.paint["circle-stroke-opacity"], adjacent), 0.35);
  assert.equal(evaluate(points.paint["circle-opacity"], { ...adjacent, category: "planning_proposal" }), 0);
  let labelSource;
  const findLabel = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "map.addLayer" && node.arguments[0]?.getText(tree).includes('id: "redevelopment-label"')) labelSource = node.getText(tree);
    ts.forEachChild(node, findLabel);
  };
  findLabel(tree);
  assert.ok(labelSource);
  const labelJs = ts.transpileModule(labelSource, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("map", ...Object.keys(bindings), labelJs)({ addLayer: (layer) => layers.push(layer) }, ...Object.values(bindings));
  const label = layers.at(-1);
  assert.equal(label.minzoom, 13.5);
  assert.equal(label.layout.visibility, "none");
  assert.equal(label.layout["text-allow-overlap"], false);
  assert.equal(label.layout["text-ignore-placement"], false);
  for (const properties of [
    { w: "千代田区", category: "legal_redevelopment" },
    { w: "千代田区・中央区", category: "large_building", scale: "XXL" },
    { w: "千代田区", category: "large_building", scale: "XL" },
  ]) assert.equal(evaluate(label.filter, properties), true);
  for (const properties of [
    { w: "中央区", category: "legal_redevelopment", scale: "XXL" },
    { w: "千代田区", category: "large_building", scale: "L" },
    { w: "千代田区", category: "large_building", scale: "M" },
  ]) assert.equal(evaluate(label.filter, properties), false);
  assert.deepEqual(validateStyleMin({ version: 8, glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf", sources: { redevelopment: { type: "geojson", data: { type: "FeatureCollection", features: [] } } }, layers }), []);
  assert.match(source, /redevelopment: \[\.\.\.URBAN_CHANGE_TIERS\.flatMap/);
  assert.match(source, /REDEVELOPMENT_LAYER_IDS, overlays\.redevelopment/);
});

test("urban point selection prefers the nearest screen centre and rendered order breaks ties", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const nearest = sourceFunction(source, "nearestUrbanFeature", "setLayerVisibility", {});
  const point = (id, x, y, layer = "redevelopment-hit") => ({ properties: { i: id }, layer: { id: layer }, geometry: { type: "Point", coordinates: [x, y] } });
  const map = { project: ([x, y]) => ({ x, y }) };
  const far = point("far", 12, 10), near = point("near", 10, 10);
  assert.equal(nearest([far, near], { x: 10, y: 10 }, map), near);
  assert.equal(nearest([near, point("behind", 10, 10)], { x: 10, y: 10 }, map), near);
  assert.equal(nearest([point("other", 10, 10, "stations"), far], { x: 10, y: 10 }, map), far);
  assert.equal(nearest([], { x: 10, y: 10 }, map), undefined);
  assert.match(source, /feature\?\.layer\.id\.startsWith\("redevelopment-"\)/);
});

test("urban and slope searches load data, enable only their overlay and show the selected detail", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const start = source.indexOf("const selectSearchItem =");
  const end = source.indexOf("const legendGroups", start);
  assert.ok(start >= 0 && end > start);
  const js = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const events = [];
  const feature = { type: "Feature", geometry: { type: "Point", coordinates: [139.75, 35.69] }, properties: { n: "案件" } };
  let overlays = { redevelopment: false, roads: true };
  const bindings = {
    cancelPendingLocation() {}, mapRef: { current: { flyTo: (options) => { assert.equal(options.zoom, 15.5); events.push("zoom"); }, getSource: () => ({ setData() {} }) } },
    setQuery() {}, setPanelOpen() {}, noticeActionRef: { current: 0 }, setLayerNotice() {},
    DATASET_LABELS: { redevelopment: "再開発・大規模建替え", core: "町丁目" },
    ensureDataset: async () => { events.push("load"); return { features: [feature] }; },
    setOverlays: (update) => { overlays = update(overlays); events.push("enable"); },
    detailFor: () => ({ title: "案件" }), meta: {}, boundsFor() {}, setDetail: (detail) => { assert.equal(detail.title, "案件"); events.push("detail"); },
  };
  const select = new Function(...Object.keys(bindings), `${js}; return selectSearchItem;`)(...Object.values(bindings));
  await select({ kind: "再開発・大規模建替え", dataset: "redevelopment", featureIndex: 0, layerId: "redevelopment-hit" });
  assert.deepEqual(events, ["load", "enable", "zoom", "detail"]);
  assert.deepEqual(overlays, { redevelopment: true, roads: true });
  events.length = 0;
  overlays = { redevelopment: false, roads: true };
  await select({ kind: "町丁目", dataset: "core", featureIndex: 0, layerId: "towns" });
  assert.deepEqual(events, ["load", "zoom", "detail"]);
  assert.equal(overlays.redevelopment, false);
  events.length = 0;
  overlays = { redevelopment: false, roads: true, slopes: false };
  await select({ kind: "坂", dataset: "slopes", featureIndex: 0, layerId: "slopes-points" });
  assert.deepEqual(events, ["load", "enable", "zoom", "detail"]);
  assert.deepEqual(overlays, { redevelopment: false, roads: true, slopes: true });
});

test("named slopes retain publisher guide coordinates and a synchronized search index", async () => {
  const layer = JSON.parse(await readFile(new URL("../public/data/layers/slopes.json", import.meta.url), "utf8"));
  const report = JSON.parse(await readFile(new URL("../scripts/data/slopes-build-report.json", import.meta.url), "utf8"));
  const notes = JSON.parse(await readFile(new URL("../scripts/data/slopes-notes.json", import.meta.url), "utf8"));
  const core = JSON.parse(await readFile(new URL("../public/data/map-data.json", import.meta.url), "utf8"));
  assert.equal(layer.type, "FeatureCollection");
  assert.ok(layer.features.length > 0);
  assert.equal(layer.features.length, report.featureCount);
  assert.equal(new Set(layer.features.map(({ properties }) => properties.i)).size, layer.features.length);
  for (const { properties: p, geometry: g } of layer.features) {
    assert.equal(g.type, "Point", "guide points must not be turned into guessed slope routes");
    assert.equal(g.coordinates.length, 2);
    assert.ok(g.coordinates.every(Number.isFinite));
    assert.equal(p._coordinate_quality, "tourism-guide-point");
    assert.equal(p.positionSourceUrl, p.sourceUrl);
    assert.match(p.sourceUrl, /^https:\/\/visit-chiyoda\.tokyo\/app\/spot\/detail\/\d+$/);
    assert.match(p.dataNature, /公式資料をATLASで整理/);
    assert.ok(p.n && p.r && p.a && p.summary);
    const published = report.sources.find((item) => `visit-chiyoda-${item.id}` === p.i);
    assert.ok(published);
    assert.ok(p.n === published.name || notes.items.some((item) => item.name === p.n && item.tourismName === published.name && `visit-chiyoda-${item.tourismSpotId}` === p.i));
    assert.equal(p.a, published.address);
    assert.deepEqual(g.coordinates, published.coordinates);
    if (p.citySourceUrl) assert.match(p.citySourceUrl, /^https:\/\/www\.city\.chiyoda\.lg\.jp\/koho\/kuse\/gaiyo\/yokoso\/saka\.html(?:#.*)?$/);
  }
  const types = core.searchTypes.map((type, index) => ({ ...type, index })).filter(({ d }) => d === "slopes");
  assert.equal(types.length, 1);
  assert.equal(types[0].k, "坂");
  assert.equal(types[0].l, "slopes-points");
  const entries = core.search.filter((row) => row[2] === types[0].index);
  assert.equal(entries.length, layer.features.length);
  assert.deepEqual(entries.map((row) => row[3]).sort((a, b) => a - b), layer.features.map((_, index) => index));
  assert.ok(entries.every((row) => row[1] === "千代田区"));
  for (const name of ["三年坂", "富士見坂", "新坂", "中坂", "鍋割坂"]) {
    const indices = layer.features.map(({ properties: p }, index) => p.n === name ? index : -1).filter((index) => index >= 0);
    if (indices.length < 2) continue;
    const labels = entries.filter((row) => indices.includes(row[3])).map((row) => row[0]);
    assert.equal(new Set(labels).size, indices.length, "same-named slopes need distinct published town labels");
  }
});

test("slopes stay lazy and muted, with collision-managed names only above zoom 14", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  assert.match(source, /slopes: false/);
  assert.match(source, /slopes: \["slopes"\]/);
  assert.match(source, /map\.addSource\("slopes", \{\s*type: "geojson",\s*data: EMPTY_COLLECTION/);
  assert.match(source, /SLOPE_LAYER_IDS, overlays\.slopes/);
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const layers = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "map.addLayer") {
      const object = node.arguments[0];
      if (object && /^\{\s*id: "slopes-/.test(object.getText(tree))) {
        const js = ts.transpileModule(`const layer = ${object.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
        layers.push(new Function(`${js}; return layer;`)());
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.deepEqual(layers.map(({ id }) => id), ["slopes-hit", "slopes-halo", "slopes-points", "slopes-label"]);
  assert.ok(layers.every((layer) => layer.layout.visibility === "none"));
  assert.equal(layers.find(({ id }) => id === "slopes-points").minzoom, 13);
  const label = layers.find(({ id }) => id === "slopes-label");
  assert.equal(label.minzoom, 14);
  assert.equal(label.layout["text-allow-overlap"], false);
  assert.equal(label.layout["text-ignore-placement"], false);
  assert.deepEqual(label.layout["text-field"], ["get", "n"]);
  assert.ok(label.paint["text-halo-width"] > 0);
  assert.deepEqual(validateStyleMin({ version: 8, glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf", sources: { slopes: { type: "geojson", data: { type: "FeatureCollection", features: [] } } }, layers }), []);
});

test("slope details are short and distinguish guide points from slope extent or gradient", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const note = source.match(/const SLOPE_POSITION_NOTE = "([^"]+)";/)[1];
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    textValue: (value) => value == null || value === "" ? "—" : String(value),
    SLOPE_POSITION_NOTE: note,
    SLOPE_TOURISM_SOURCE: "https://visit-chiyoda.tokyo/app/spot?searchSubCategory%5B0%5D=16",
  });
  const layer = JSON.parse(await readFile(new URL("../public/data/layers/slopes.json", import.meta.url), "utf8"));
  for (const { properties: p } of layer.features) {
    const detail = detailFor("slopes-points", p);
    assert.equal(detail.eyebrow, "坂");
    assert.equal(detail.title, p.n);
    assert.deepEqual(detail.rows, [{ label: "読み", value: p.r }, { label: "所在地", value: p.a }, { label: "由来・特徴", value: p.summary }]);
    assert.match(detail.note, /全区間や勾配を示すものではありません/);
    assert.ok(detail.sources.some(({ url }) => url === p.sourceUrl));
    assert.equal(detail.sources.some(({ label }) => label === "千代田区の坂案内"), Boolean(p.citySourceUrl));
  }
  assert.deepEqual(detailFor("slopes-hit", {}).rows, []);
});

test("OSM walking reference layers stay lazy, muted and hidden below zoom 14", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const files = { stationEntrances: "station-entrances", undergroundWalkways: "underground-walkways" };
  const sources = {};
  for (const [key, filename] of Object.entries(files)) {
    assert.match(source, new RegExp(`${key}: false`));
    assert.match(source, new RegExp(`${key}: \\["${key}"\\]`));
    assert.match(source, new RegExp(`map\\.addSource\\("${filename}", \\{\\s*type: "geojson",\\s*data: EMPTY_COLLECTION`));
    const data = JSON.parse(await readFile(new URL(`../public/data/layers/${filename}.json`, import.meta.url), "utf8"));
    assert.ok(data.features.length > 0);
    for (const { properties: p, geometry: g } of data.features) {
      assert.equal(g.type, key === "stationEntrances" ? "Point" : "LineString");
      assert.equal(p._source_name, "OpenStreetMap");
      assert.equal(p._data_quality, "community_osm");
      assert.equal(p._license, "ODbL");
      assert.equal(p._source_url, "https://www.openstreetmap.org/copyright");
      assert.ok(Number.isSafeInteger(p._osm_id) && p._osm_id > 0);
      const coordinates = g.type === "Point" ? [g.coordinates] : g.coordinates;
      assert.ok(coordinates.length >= (g.type === "Point" ? 1 : 2));
      assert.ok(coordinates.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && x >= 139.725 && x <= 139.790 && y >= 35.665 && y <= 35.710));
    }
    sources[filename] = { type: "geojson", data };
  }
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const layers = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "map.addLayer") {
      const object = node.arguments[0];
      if (object && /^\{\s*id: "(?:station-entrances|underground-walkways)-/.test(object.getText(tree))) {
        const js = ts.transpileModule(`const layer = ${object.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
        layers.push(new Function(`${js}; return layer;`)());
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.deepEqual(layers.map(({ id }) => id).sort(), ["station-entrances-hit", "station-entrances-points", "underground-walkways-hit", "underground-walkways-line"].sort());
  for (const layer of layers) {
    assert.equal(layer.minzoom, 14);
    assert.equal(layer.layout.visibility, "none");
  }
  assert.deepEqual(validateStyleMin({ version: 8, sources, layers }), []);
  assert.ok(layers.find(({ id }) => id === "underground-walkways-line").paint["line-opacity"] < 0.8);
  assert.match(source, /OpenStreetMap上の地下・屋内歩行リンク。網羅性は保証されません。/);
  assert.match(source, /STATION_ENTRANCE_LAYER_IDS, overlays\.stationEntrances/);
  assert.match(source, /UNDERGROUND_WALKWAY_LAYER_IDS, overlays\.undergroundWalkways/);
});

test("walking popups use OSM reference attribution and never infer missing station information", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    OSM_REFERENCE_SOURCE: "https://www.openstreetmap.org/copyright",
    UNDERGROUND_WALKWAY_NOTE: "OpenStreetMap上の地下・屋内歩行リンク。網羅性は保証されません。",
  });
  const entrance = detailFor("station-entrances-hit", { n: "A1", ref: "A1", operator: "東京メトロ", wheelchair: "limited", _osm_type: "node", _osm_id: 123 });
  assert.equal(entrance.eyebrow, "Station entrance");
  assert.equal(entrance.title, "A1");
  assert.deepEqual(entrance.rows, [{ label: "出口番号", value: "A1" }, { label: "事業者", value: "東京メトロ" }, { label: "車いす", value: "一部対応（OSM）" }]);
  assert.deepEqual(entrance.sources, [{ label: "OpenStreetMap（参考）", url: "https://www.openstreetmap.org/node/123" }]);
  assert.deepEqual(detailFor("station-entrances-hit", {}).rows, []);
  const walkway = detailFor("underground-walkways-hit", { n: "通路", _osm_type: "way", _osm_id: 456 });
  assert.match(walkway.note, /網羅性は保証されません/);
  assert.equal(walkway.sources[0].label, "OpenStreetMap（参考）");
  assert.equal(walkway.sources[0].url, "https://www.openstreetmap.org/way/456");
});

test("planning movement metadata preserves the registry and representative-point caveats", async () => {
  const registry = JSON.parse(await readFile(new URL("../scripts/data/planning-movements-registry.json", import.meta.url), "utf8"));
  const layer = JSON.parse(await readFile(new URL("../public/data/layers/planning-movements.json", import.meta.url), "utf8"));
  assert.equal(layer.features.length, registry.items.length);
  assert.equal(new Set(layer.features.map(({ properties }) => properties.id)).size, registry.items.length);
  for (const item of registry.items) {
    const feature = layer.features.find(({ properties }) => properties.id === item.id);
    assert.ok(feature);
    for (const [key, value] of Object.entries(item)) assert.deepEqual(feature.properties[key], value);
    assert.equal(feature.properties.n, item.name);
    assert.equal(feature.properties.locationQuality, "town_centroid");
    assert.equal(feature.properties._coordinate_quality, "town_representative_point");
    assert.ok(["exact_town", "town_name_only"].includes(feature.properties.anchorResolution));
    assert.equal(feature.geometry.type, "Point");
    assert.ok(feature.geometry.coordinates.every(Number.isFinite));
    assert.match(feature.properties.sourceUrl, /^https:\/\/www\.city\.chiyoda\.lg\.jp\//);
  }
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    PLANNING_MOVEMENT_SOURCE: "https://www.city.chiyoda.lg.jp/",
  });
  const detail = detailFor("planning-movements-hit", layer.features[0].properties);
  assert.equal(detail.title, registry.items[0].name);
  assert.deepEqual(detail.rows, [
    { label: "現在の状態", value: registry.items[0].status },
    { label: "検討内容", value: registry.items[0].summary },
    { label: "次のステップ", value: registry.items[0].next },
    { label: "基準日", value: registry.items[0].sourceDate },
  ]);
  assert.match(detail.note, /位置は町丁目の代表点/);
  assert.match(detail.note, /丁目は未特定/);
  assert.equal(detail.sources[0].url, registry.items[0].sourceUrl);
  const noNext = detailFor("planning-movements-hit", { n: "地域対話", status: "検討中" });
  assert.deepEqual(noNext.rows, [{ label: "現在の状態", value: "検討中" }]);
});

test("official district divisions exclude outer-only features and retain source attributes", async () => {
  const data = JSON.parse(await readFile(new URL("../public/data/layers/district-plan-subareas.json", import.meta.url), "utf8"));
  assert.equal(data.type, "FeatureCollection");
  assert.ok(data.features.length > 0);
  assert.equal(new Set(data.features.map(({ properties }) => properties.i)).size, data.features.length);
  for (const { properties: p, geometry: g } of data.features) {
    assert.ok(["Polygon", "MultiPolygon"].includes(g.type));
    assert.ok(p["区分"] && p["名称"]);
    assert.equal(p.n, p["区分"]);
    assert.equal(p.planName, p["名称"]);
    assert.equal(p._data_quality, "official_gis");
    assert.equal(p._source_layer_id, 6);
    assert.equal(p._source_url, "https://tokei-gis2.chiyodatoshikei.jp/server/rest/services/Map_services/chikukeikaku/MapServer/6");
  }
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    DISTRICT_PLAN_SUBAREA_SOURCE: data.features[0].properties._source_url,
  });
  const p = data.features[0].properties;
  const detail = detailFor("district-plan-subareas-fill", p);
  assert.equal(detail.eyebrow, "地区計画等｜内部区分");
  assert.equal(detail.title, p.n);
  assert.equal(detail.rows[0].value, p.planName);
  assert.equal(detail.rows[1].value, p.n);
  assert.equal(detail.sources[0].url, p._source_url);
  assert.equal(detail.sources[1].url, p["詳細資料"]);
});

test("new planning styles are lazy, quiet and integrated into the existing district plan toggle", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const sources = {};
  for (const name of ["planning-movements", "district-plan-subareas"]) {
    assert.match(source, new RegExp(`map\\.addSource\\("${name}", \\{\\s*type: "geojson",\\s*data: EMPTY_COLLECTION`));
    sources[name] = { type: "geojson", data: { type: "FeatureCollection", features: [] } };
  }
  assert.match(source, /planningMovements: false/);
  assert.match(source, /planningMovements: \["planningMovements"\]/);
  assert.match(source, /districtPlans: \["districtPlans", "districtPlanSubareas", "specialZones"\]/);
  assert.match(source, /PLANNING_MOVEMENT_LAYER_IDS, overlays\.planningMovements/);
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const layers = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "map.addLayer") {
      const object = node.arguments[0];
      if (object && /^\{\s*id: "(?:planning-movements|district-plan-subareas)-/.test(object.getText(tree))) {
        const js = ts.transpileModule(`const layer = ${object.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
        layers.push(new Function(`${js}; return layer;`)());
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.equal(layers.length, 5);
  for (const layer of layers) assert.equal(layer.layout.visibility, "none");
  for (const layer of layers.filter(({ id }) => id.startsWith("district-plan-subareas"))) assert.ok(layer.minzoom >= 14);
  assert.equal(layers.find(({ id }) => id === "district-plan-subareas-label").minzoom, 16);
  assert.ok(layers.find(({ id }) => id === "district-plan-subareas-fill").paint["fill-opacity"] <= 0.08);
  assert.ok(layers.find(({ id }) => id === "district-plan-subareas-line").paint["line-width"] <= 1);
  const ring = layers.find(({ id }) => id === "planning-movements-points");
  assert.equal(ring.type, "circle");
  assert.equal(ring.paint["circle-opacity"], 0);
  assert.ok(ring.paint["circle-stroke-width"] > 0);
  assert.deepEqual(validateStyleMin({ version: 8, sources, layers }), []);
  assert.ok(source.indexOf('id: "district-plan-subareas-fill"') < source.indexOf('id: "district-plans-casing"'));
  const start = source.indexOf("let feature =");
  const end = source.indexOf('const source = map.getSource("selection")', start);
  assert.ok(start >= 0 && end > start);
  const js = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const pick = new Function("rendered", `${js}; return feature;`);
  const outer = { layer: { id: "district-plans-hit" } };
  const promotion = { layer: { id: "district-plans-promotion-hit" } };
  const inner = { layer: { id: "district-plan-subareas-fill" } };
  const point = { layer: { id: "planning-movements-hit" } };
  assert.equal(pick([outer, inner]), inner);
  assert.equal(pick([point, outer, inner]), point);
  assert.equal(pick([outer]), outer);
  assert.equal(pick([promotion, inner]), inner);
  assert.equal(pick([promotion]), promotion);
});

test("special urban regeneration areas are a separate, low-priority outline with official links", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const data = JSON.parse(await readFile(new URL("../public/data/layers/special-urgent-areas.json", import.meta.url), "utf8"));
  const expected = ["東京都心・臨海地域", "品川駅・田町駅周辺地域", "新宿駅周辺地域"];
  assert.deepEqual(data.features.map(({ properties }) => properties.n).sort(), expected.sort());
  for (const { properties, geometry } of data.features) {
    assert.ok(["Polygon", "MultiPolygon"].includes(geometry.type));
    assert.ok(properties.a > 0);
    assert.match(properties.u, /^https:\/\/www\.chisou\.go\.jp\/tiiki\/toshisaisei\//);
    assert.match(properties.note, /概略|参考/);
  }
  assert.match(source, /specialUrgentAreas: false/);
  assert.match(source, /specialUrgentAreas: \["specialUrgentAreas"\]/);
  assert.match(source, /specialUrgentAreas: \["special-urgent-areas-hit"\]/);
  assert.match(source, /SPECIAL_URGENT_AREA_LAYER_IDS, overlays\.specialUrgentAreas/);
  assert.match(source, /feature\.layer\.id\.startsWith\("special-urgent-areas"\)/);
  assert.ok(source.indexOf('id: "special-urgent-areas-fill"') < source.indexOf('id: "district-plans-casing"'));

  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const layers = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "map.addLayer") {
      const object = node.arguments[0];
      if (object && /^\{\s*id: "special-urgent-areas-/.test(object.getText(tree))) {
        const js = ts.transpileModule(`const layer = ${object.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
        layers.push(new Function(`${js}; return layer;`)());
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.deepEqual(layers.map(({ id }) => id), ["special-urgent-areas-fill", "special-urgent-areas-line", "special-urgent-areas-hit"]);
  assert.ok(layers.every(({ layout }) => layout.visibility === "none"));
  assert.equal(layers[2].type, "line");
  assert.deepEqual(validateStyleMin({ version: 8, sources: { "special-urgent-areas": { type: "geojson", data: { type: "FeatureCollection", features: [] } } }, layers }), []);

  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    numberValue: (value, unit) => `${value}${unit}`,
    textValue: (value) => String(value ?? "—"),
    SPECIAL_URGENT_AREA_SOURCE: "https://www.chisou.go.jp/tiiki/toshisaisei/kinkyuseibi_list/index.html",
  });
  const detail = detailFor("special-urgent-areas-hit", data.features[0].properties);
  assert.equal(detail.eyebrow, "国の区域指定｜概略");
  assert.equal(detail.title, data.features[0].properties.n);
  assert.ok(detail.sources.some(({ url }) => url === data.features[0].properties.u));
  assert.match(detail.note, /敷地ごとの指定境界/);
});

test("official promotion district outlines reuse the shared lazy source without new toggles", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const tree = ts.createSourceFile("MapAtlas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const layers = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(tree) === "map.addLayer") {
      const object = node.arguments[0];
      if (object && /^\{\s*id: "district-plans-promotion-/.test(object.getText(tree))) {
        const js = ts.transpileModule(`const layer = ${object.getText(tree)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
        layers.push(new Function(`${js}; return layer;`)());
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.equal(layers.length, 4);
  for (const layer of layers) {
    assert.equal(layer.source, "special-zones");
    assert.equal(layer.layout.visibility, "none");
    assert.deepEqual(layer.filter, layer.id.endsWith("old-label")
      ? ["==", ["get", "_boundary_status"], "outdated"]
      : ["==", ["get", "c"], "redevelopmentPlan"]);
  }
  assert.deepEqual(validateStyleMin({ version: 8, sources: { "special-zones": { type: "geojson", data: { type: "FeatureCollection", features: [] } } }, layers }), []);
  assert.match(source, /DISTRICT_PLAN_PROMOTION_LAYER_IDS, overlays\.districtPlans && !overlays\.specialZones/);
  const specials = JSON.parse(await readFile(new URL("../public/data/layers/special-zones.json", import.meta.url), "utf8"));
  const parents = specials.features.filter(({ properties }) => properties.c === "redevelopmentPlan");
  assert.equal(parents.length, 59);
  assert.ok(parents.every(({ properties }) => properties.t === "再開発等促進区"));
  assert.ok(parents.some(({ properties }) => properties.n === "九段南一丁目地区"));
  const textValue = (value) => String(value ?? "—");
  const planningDateValue = sourceFunction(source, "planningDateValue", "isAomiPromotionFragment", { textValue });
  const isAomiPromotionFragment = sourceFunction(source, "isAomiPromotionFragment", "searchWardLabel", {
    AOMI_DISTRICT_PLAN_NAME: "臨海副都心青海地区",
  });
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    textValue, numberValue: (value) => String(value ?? "—"), planningDateValue, isAomiPromotionFragment,
  });
  const detail = detailFor("district-plans-promotion-hit", parents[0].properties);
  assert.equal(detail.eyebrow, "地区計画等｜指定区域");
  assert.equal(detail.rows[0].value, "再開発等促進区");
  assert.match(detail.note, /個別敷地の制限・区域/);
  const heightDetail = detailFor("height-districts-hit", { n: "第一種高度地区", w: "新宿区" });
  assert.equal(heightDetail.eyebrow, "地域地区｜高さの指定");
  assert.match(heightDetail.note, /高度利用地区とは別の制度/);
  const specialDetail = detailFor("special-zones-hit", { n: "高度利用地区", t: "高度利用地区", w: "新宿区" });
  assert.equal(specialDetail.eyebrow, "地域地区｜容積・建物の特例");
  assert.match(specialDetail.note, /事業の進捗を示すものではありません/);
  const old = parents.find(({ properties }) => properties.n === "後楽二丁目地区");
  const oldDetail = detailFor("district-plans-promotion-hit", old.properties);
  assert.equal(oldDetail.eyebrow, "地区計画等｜旧区域");
  assert.match(oldDetail.note, /灰色の線は旧区域/);
  assert.doesNotMatch(oldDetail.note, /地区計画等の指定区域/);
  assert.equal(oldDetail.rows.find(({ label }) => label === "現行公表面積").value, "6.6");
  assert.equal(oldDetail.rows.find(({ label }) => label === "現行最終変更").value, "2026-03-05");
  assert.ok(oldDetail.sources.some(({ url }) => url === old.properties._current_source_url));
});

test("all co-located memory plates are readable without changing official coordinates", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const atLocation = sourceFunction(source, "culturalPropertiesAtLocation", "MapAtlas");
  const groupDetail = sourceFunction(source, "culturalGroupDetail", "culturalPropertiesAtLocation", {
    textValue: (value) => String(value ?? "—"),
    OFFICIAL_ELEMENT_SOURCE: "https://www.city.chiyoda.lg.jp/koho/machizukuri/toshi/walkable/yoso-bumpujokyo.html",
  });
  const plates = JSON.parse(await readFile(new URL("../public/data/layers/memory-plates.json", import.meta.url), "utf8"));
  const rendered = plates.features.map((feature) => ({ ...feature, layer: { id: "memory-plates-hit" } }));
  let sharedPoints = 0;
  for (const selected of rendered) {
    const expected = rendered.filter((item) => JSON.stringify(item.geometry.coordinates) === JSON.stringify(selected.geometry.coordinates));
    const properties = atLocation([...rendered, selected], selected);
    assert.equal(properties.length, expected.length, "tile repetitions must not duplicate items");
    assert.ok(properties.some((item) => item.i === selected.properties.i));
    if (properties.length > 1) {
      sharedPoints++;
      const detail = groupDetail(properties);
      assert.equal(detail.eyebrow, "まちの記憶保存プレート");
      assert.equal(detail.items.length, expected.length);
      assert.ok(detail.items.every((item) => item.type === "まちの記憶保存プレート" && item.url.endsWith("/kioku/index.html")));
    }
  }
  assert.equal(sharedPoints, 11);
  const mixed = { ...rendered[0], layer: { id: "cultural-assets-hit" }, properties: { i: "culture:1", n: "文化財", t: "文化財" } };
  const nearby = { ...mixed, properties: { ...mixed.properties, i: "culture:2" }, geometry: { type: "Point", coordinates: [0, 0] } };
  const grouped = atLocation([rendered[0], mixed, nearby], mixed);
  assert.equal(grouped.length, 2);
  assert.equal(groupDetail(grouped).eyebrow, "歴史・文化資源");
});

test("remote tile overlays are created once with valid 2D styles and stable background order", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const addTileOverlay = sourceFunction(source, "addTileOverlay", "mapPixelRatioForViewport", {
    PLATEAU_BUILDING_SOURCE: "https://github.com/indigo-lab/plateau-tokyo23ku-building-mvt-2020",
  });
  for (const keys of [["terrain", "buildingHeight"], ["buildingHeight", "terrain"]]) {
    const sources = {
      photo: { type: "raster", tiles: ["https://example.com/{z}/{x}/{y}.png"], tileSize: 256 },
      towns: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    };
    const layers = [{ id: "base-photo", type: "raster", source: "photo" }, { id: "population-fill", type: "fill", source: "towns" }];
    const map = {
      getSource: (id) => sources[id],
      getLayer: (id) => layers.find((layer) => layer.id === id),
      addSource(id, value) { assert.equal(sources[id], undefined); sources[id] = value; },
      addLayer(layer, beforeId) {
        assert.equal(this.getLayer(layer.id), undefined);
        const index = layers.findIndex(({ id }) => id === beforeId);
        assert.ok(index >= 0);
        layers.splice(index, 0, layer);
      },
    };
    assert.equal(map.getSource("terrain-hillshade"), undefined);
    for (const key of [...keys, ...keys]) addTileOverlay(map, key);
    assert.deepEqual(layers.map(({ id }) => id), ["base-photo", "terrain-hillshade", "plateau-building-height-fill", "population-fill"]);
    const terrain = map.getSource("terrain-hillshade");
    assert.equal(terrain.type, "raster");
    assert.deepEqual(terrain.tiles, ["https://cyberjapandata.gsi.go.jp/xyz/hillshademap/{z}/{x}/{y}.png"]);
    const buildings = map.getSource("plateau-buildings");
    assert.equal(buildings.type, "vector");
    assert.deepEqual(buildings.tiles, ["https://indigo-lab.github.io/plateau-tokyo23ku-building-mvt-2020/{z}/{x}/{y}.pbf"]);
    const fill = map.getLayer("plateau-building-height-fill");
    assert.equal(fill.type, "fill");
    assert.equal(fill["source-layer"], "bldg");
    assert.match(JSON.stringify(fill.paint), /measuredHeight/);
    assert.equal(fill.layout.visibility, "none");
    assert.equal(map.getLayer("terrain-hillshade").layout.visibility, "none");
    assert.deepEqual(validateStyleMin({ version: 8, sources, layers }), []);
  }
  assert.match(source, /terrain: \[\]/);
  assert.match(source, /buildingHeight: \[\]/);
  assert.match(source, /terrain: false/);
  assert.match(source, /buildingHeight: false/);
  assert.match(source, /map\.getLayer\("terrain-hillshade"\) \? "terrain-hillshade" : map\.getLayer\("plateau-building-height-fill"\)/);
});

test("new details omit missing attributes and distinguish historical building heights", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const detailFor = sourceFunction(source, "detailFor", "culturalGroupDetail", {
    textValue: (value) => value == null || value === "" ? "—" : String(value),
    OFFICIAL_ELEMENT_SOURCE: "https://www.city.chiyoda.lg.jp/koho/machizukuri/toshi/walkable/yoso-bumpujokyo.html",
    PLATEAU_BUILDING_SOURCE: "https://github.com/indigo-lab/plateau-tokyo23ku-building-mvt-2020",
  });
  const memory = detailFor("memory-plates-hit", { n: "旧居跡" });
  assert.equal(memory.title, "旧居跡");
  assert.deepEqual(memory.rows, [{ label: "種別", value: "まちの記憶保存プレート" }]);
  assert.equal(memory.eyebrow, "まちの記憶保存プレート");
  assert.ok(memory.sources.some(({ url }) => url.endsWith("/kioku/index.html")));
  const culture = detailFor("cultural-assets-points", { n: "物件", _category: "景観資源", _coordinate_quality: "block" });
  assert.deepEqual(culture.rows, [{ label: "区分", value: "景観資源" }]);
  assert.match(culture.note, /代表点/);
  const building = detailFor("plateau-building-height-fill", { measuredHeight: 25.3 });
  assert.equal(building.title, "建物高さ 25.3 m");
  assert.match(building.note, /2020年度/);
  assert.match(building.note, /最新.*ではありません/);
  assert.equal(detailFor("plateau-building-height-fill", {}).title, "建物高さ不明");
});

test("desktop map restores readable resolution without increasing motion pixel cost", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const viewport = { innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1 };
  const ratioFor = sourceFunction(source, "mapPixelRatioForViewport", "configureMapResolution", { window: viewport });
  const container = { clientWidth: 1634, clientHeight: 1022 };
  assert.equal(ratioFor(container), 1);
  assert.equal(ratioFor(container, true), 0.65);
  viewport.devicePixelRatio = 2;
  assert.equal(ratioFor(container), 1.25);
  assert.equal(ratioFor(container, true), 0.65);
  const large = { clientWidth: 3840, clientHeight: 2160 };
  assert.equal(ratioFor(large), 1);
  assert.equal(ratioFor(large, true), 0.5);
  viewport.innerWidth = 390;
  assert.equal(ratioFor(container), 1.5);
  assert.equal(ratioFor(container, true), 1.5);
});

test("resolution switches before input, debounces recovery and never interrupts active movement", async () => {
  const source = await readFile(new URL("../app/MapAtlas.tsx", import.meta.url), "utf8");
  const timers = new Map();
  const events = new Map();
  const inputs = new Map();
  let nextTimer = 0;
  const viewport = {
    innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1,
    setTimeout(fn) { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(type, fn) { events.set(type, fn); },
    removeEventListener(type, fn) { assert.equal(events.get(type), fn); events.delete(type); },
  };
  const ratioFor = sourceFunction(source, "mapPixelRatioForViewport", "configureMapResolution", { window: viewport });
  const configure = sourceFunction(source, "configureMapResolution", "boundsFor", { window: viewport, mapPixelRatioForViewport: ratioFor });
  const callbacks = new Map();
  const ratios = [];
  let ratio = 1;
  let moving = false;
  const target = {
    addEventListener(type, fn, options) { assert.equal(options.capture, true); inputs.set(type, fn); },
    removeEventListener(type, fn, capture) { assert.equal(capture, true); assert.equal(inputs.get(type), fn); inputs.delete(type); },
  };
  const map = {
    on(type, fn) { callbacks.set(type, fn); },
    off(type, fn) { assert.equal(callbacks.get(type), fn); callbacks.delete(type); },
    isMoving: () => moving,
    getCanvasContainer: () => target,
    getPixelRatio: () => ratio,
    setPixelRatio(value) {
      assert.equal(moving, false, "active dragging must not be interrupted by resize");
      ratio = value;
      ratios.push(value);
      assert.ok(ratios.length < 10, "synthetic resize movement must not loop");
      callbacks.get("movestart")();
      callbacks.get("moveend")();
    },
  };
  const flush = () => { const pending = [...timers.values()]; timers.clear(); pending.forEach((fn) => fn()); };
  const dispose = configure(map, () => ({ clientWidth: 1634, clientHeight: 1022 }));
  inputs.get("wheel")({ type: "wheel" });
  assert.equal(ratio, 0.65);
  moving = true;
  callbacks.get("movestart")();
  assert.equal(timers.size, 0);
  inputs.get("wheel")({ type: "wheel" });
  events.get("resize")();
  flush();
  assert.deepEqual(ratios, [0.65]);
  moving = false;
  callbacks.get("moveend")();
  inputs.get("mousedown")({ type: "mousedown" });
  assert.equal(timers.size, 0, "held input cancels pending sharp redraw");
  events.get("resize")();
  flush();
  assert.equal(ratio, 0.65, "holding before dragging must retain low-cost resolution");
  events.get("mouseup")();
  assert.equal(timers.size, 1);
  flush();
  assert.deepEqual(ratios, [0.65, 1]);
  inputs.get("touchstart")({ type: "touchstart" });
  dispose();
  assert.equal(timers.size, 0);
  assert.equal(inputs.size, 0);
  assert.equal(callbacks.size, 0);
  assert.equal(events.size, 0);
});

test("regular map controls and labels no longer use tiny text", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\.toggle-row \{[^}]*font-size: 0\.875rem;/);
  assert.match(css, /\.photo-select \{[^}]*font-size: 0\.875rem;/);
  assert.match(css, /\.ward-map-label \{[^}]*font-size: 0\.75rem;/);
  assert.doesNotMatch(css, /\.ward-map-label \{[^}]*font-size: 8px;/);
});
