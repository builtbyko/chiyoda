# CHiYODA ATLAS

都市・地理・まちづくりを横断して千代田区を理解するための、自分用の都市アトラスです。基礎データは千代田区と、境界を接する中央区・港区・新宿区・文京区・台東区を表示します。区独自GIS・駅出入口・地下歩行リンク等は千代田区中心の収録で、レイヤーごとに対象範囲・時点・網羅性が異なります。

公開URL：<https://builtbyko.github.io/chiyoda/>

## データの精査記録

2026-09-14に、保存済み原資料と基準main `4b0cecf` をオフライン精査しました。最新公式資料を全件取り直したという意味ではありません。

- [全27表示レイヤーの台帳](docs/audit/layer-ledger.md)：目的・範囲・資料時点・取得日・加工・更新方法
- [課題一覧と修正記録](docs/audit/issue-list.md)：確認済み不具合と、原資料へ戻る未解決事項を区別
- [地区計画の精査](docs/audit/district-plans-audit.md)：通常117・促進区59・内部181件の保存原資料との照合
- [地区計画の現行資料照合](docs/audit/district-plans-current-2026-11.md)：6区の変更情報、旧区域表示、区境片の扱い
- [特定都市再生緊急整備地域の作成記録](docs/audit/special-urgent-areas.md)：指定の区別、概略境界の精度と出典
- [再開発・大規模建替えの精査](docs/audit/urban-change-audit.md)：77件の収録条件・位置・規模・進捗の読み方
- [検証結果と再現コマンド](docs/audit/validation.md)：テスト成功範囲とWindowsビルド終了エラーを区別

再点検は `node scripts/audit_atlas_data.mjs`、続けてShapely・pyproj導入済み環境で `python scripts/audit_atlas_geometry.py`。データを変更せず、`scripts/data/atlas-data-audit.json`／`atlas-geometry-audit.json`だけを生成します。資料の最新性・法的解釈は機械検査の対象外です。

## できること

- 対象６区にかかる３つの特定都市再生緊急整備地域を概略線で表示。指定の有無と正確な境界は内閣府の区域図で確認
- 6区・658町丁目の住民人口密度と2020年昼間人口密度を比較
- 2021年度の実土地利用を町丁目ごとの主用途に集約して俯瞰
- 用途地域を6分類の色で俯瞰し、クリックで正式名称・容積率・建ぺい率を確認
- 地区計画、高度地区、再開発等促進区・高度利用地区・特定街区・都市再生特別地区を表示
- 千代田区公式GISの地区計画内部区分181件（40計画）を、既存の地区計画スイッチ内でズーム14以上から表示
- 地域ルール形成・協議・対話・公共施設構想等の「地域まちづくり（検討・方針）」6件を、必要なときだけ代表点のリングで表示
- 千代田区の市街地再開発事業26地区を概略区域で表示。進行中10地区は2026年2月27日資料の進捗・計画諸元を確認
- 同資料で検討中の7地区は、個別資料で範囲が確認できた地区を概略の面、区域図が確認できない地区を記号付きの参考位置で表示
- 「再開発・大規模建替え」で区内の市街地再開発7件、大規模建替え・新築40件、都市計画提案1件を区別し、隣接区の再開発29件も従来の基準日で維持
- 千代田区都市計画マスタープランの7地域を、地域名付きの薄い色面で確認
- 神保町・富士見・神田錦町・小川町周辺の町会区域を淡い色面で区分。拡大すると町会名を確認
- 都市機能・文化の界隈16界隈、公開空地173区域、エリアマネジメント・まちづくり団体12区域、まちの記憶23地点を公式GISで確認
- 国・都・区文化財と景観資源111地点を統合。既存景観物件64件の指定日・個別公式資料も保持
- 地形・陰影と2020年度PLATEAU建物高さを、必要なときだけタイルで表示
- 坂54地点を表示し、拡大で坂名、クリックで読み・短い由来と出典を確認。坂名検索にも対応
- 防火地域・準防火地域と、洪水浸水想定区域（想定最大規模）を確認
- 主要道路を「首都高速／国道／都道・幹線／地区幹線」に整理
- 6区の都市計画道路（PLATEAU 2020年度）を、一般道の計画線・高速道路等・広場の3色で表示
- JR・東京メトロ・都営地下鉄など32路線と141駅を表示
- 駅出入口243地点・地下／屋内歩行リンク1,357件をOSM参考データとしてズーム14以上で表示
- 735件の公園等、383地点の地価公示、374施設の指定避難所を必要なときだけ表示
- 町丁目・駅・公園・地区計画・特例地区・再開発・大規模建替え・7地域・歴史・文化資源を横断検索
- 地図上の色や点をクリックして、名称・区分・価格・所管等の要点を確認
- 「現在地」で端末の位置と測位精度の範囲を表示
- 最新から1936〜1942年頃まで、8区分の航空写真を切替

背景は国土地理院の最新航空写真が初期表示です。地図右上の「背景地図」から、OSM・淡色地図・最新／歴史航空写真へ切り替えられます。背景タイルは1種類ずつ表示し、航空写真は少し減彩しています。千代田区は黄線、6区の区界は白線で常時表示します。

PCでは操作開始前に既存の軽量な描画比率へ切り替え、操作停止の約260ms後に1〜1.25倍へ戻して文字・航空写真を鮮明に描き直します。ドラッグ中は解像度を変更しません。モバイルの描画比率は従来どおりです。

## 操作

1. 左側のレイヤーはすべて同じON/OFFトグルです。用途地域・実土地利用・防火指定・洪水浸水・住民密度・昼間人口は、異なるカテゴリでも同時に1種類だけの面表示です。選択中のトグルをもう一度押すとOFFになります。
2. 町会、国の区域指定、都市計画、再開発・まちづくり、地域・歴史、土地利用・規制、交通・公共空間、都市構造、統計・参考、防災の順に並ぶレイヤーを、必要な分だけ重ねます。
3. 右上の情報ボタンを押すと、千代田区の統計、各レイヤーの見方・データ時点・出典を確認できます。パネルは初期状態では閉じています。
4. 地図上の面・線・点をクリックすると詳細が表示されます。凡例は左下で開閉できます。
5. 地図右上で背景を切り替えます。最新航空写真・OSM・淡色地図に加え、歴史航空写真の年代から市街地の変化を比較できます。
6. 「現在地」を押して位置情報を許可すると、現在地とおおよその精度範囲が青色で表示されます。

## データ時点・出典

| レイヤー | データ時点 | 出典 |
|---|---:|---|
| 特定都市再生緊急整備地域 | 2026-12-01に指定一覧・政令を確認。地図線は概略 | [内閣府・地域一覧と区域図](https://www.chisou.go.jp/tiiki/toshisaisei/kinkyuseibi_list/index.html)と[e-Govの政令](https://laws.e-gov.go.jp/law/414CO0000000257/20250702_507CO0000000239)を参照してATLASが作成。東京都心・臨海、新宿駅周辺、品川駅・田町駅周辺の３地域を表示。秋葉原・神田は通常の緊急整備地域であり含まない。敷地単位の境界判定には使用しない |
| 人口 | 2026-01-01 | [東京都「住民基本台帳による東京都の世帯と人口」第5表](https://www.toukei.metro.tokyo.lg.jp/juukiy/2026/jy26q10501.htm) |
| 昼間人口 | 2020年国勢調査 | [東京都「令和2年国勢調査による東京都の昼間人口」](https://www.toukei.metro.tokyo.lg.jp/tyukanj/2020/tj-20index.htm) |
| 実土地利用 | 2021年度調査 | [東京都「令和3年区部土地利用現況調査」](https://www.toshiseibi.metro.tokyo.lg.jp/about/chousa/tochi_c/tochi_kekka_r3) |
| 町丁目境界・面積 | 2020年国勢調査 | [国勢調査町丁・字等別境界データセット](https://geoshape.ex.nii.ac.jp/ka/resource/) |
| 町会区域 | 区の一覧は2026-07-31更新、東京都地番参考データは2026-01-01時点。境界は概略 | [千代田区・町会一覧](https://www.city.chiyoda.lg.jp/koho/kurashi/volunteer/chokai-rengochokai/ichiran-kensaku/index.html)と各地区の区域図を参照してATLASが図化。神保町・富士見・神田錦町・小川町周辺を収録。住所ごとの所属は[区の検索ページ](https://www.city.chiyoda.lg.jp/koho/kurashi/volunteer/chokai-rengochokai/ichiran-kensaku/kensaku.html)で確認 |
| 用途地域 | 2025年度（東京都は2026-07-01修正版） | [国土交通省「都市計画決定GISデータ」](https://www.mlit.go.jp/toshi/tosiko/toshi_tosiko_tk_000087.html) |
| 防火指定 | 2025年度（東京都は2026-07-01修正版） | [国土交通省「都市計画決定GISデータ」](https://www.mlit.go.jp/toshi/tosiko/toshi_tosiko_tk_000087.html) |
| 地区計画 | 外枠元データ：通常2025-05-02・促進区2025-03-31／個別の変更情報：2026-11-01確認 | [東京都「都市計画決定情報GISデータ」](https://catalog.data.metro.tokyo.lg.jp/dataset/t000008d0000000028)、各区の現行計画図書（地物詳細にリンク） |
| 高度地区・各種特例地区 | 2024-11-11〜2025-03-31現在 | [東京都「都市計画決定情報GISデータ」](https://catalog.data.metro.tokyo.lg.jp/dataset/t000008d0000000028) |
| 市街地再開発区域 | 区域は令和8年2月、進捗・計画諸元は2026-02-27。境界は概略 | [千代田区「市街地再開発事業地区の現況図」](https://www.city.chiyoda.lg.jp/documents/4346/r802saikaihatsu.pdf)の26地区を図化。進行中10地区の進捗・諸元は[区議会・環境まちづくり部資料3「地域まちづくりの動向」](https://gikai-chiyoda-tokyo.jp/about/nittei/files/20260227kanmachishiryou.pdf)を整理。[区「市街地開発事業」](https://www.city.chiyoda.lg.jp/documents/31559/5-1.pdf)の都市計画決定17地区は施行区域面積を照合し、該当ページにリンク |
| 検討中の開発地区 | 進捗・諸元は2026-02-27。面の資料時点は各地区の詳細に記載 | [区議会・環境まちづくり部資料3](https://gikai-chiyoda-tokyo.jp/about/nittei/files/20260227kanmachishiryou.pdf)の7地区のうち、個別資料で範囲を確認できた5地区は概略の面、区域図を確認できない2地区は参考地点。個別資料は地物詳細にリンク |
| 再開発・大規模建替え | 区内2026-09-14整理（資料基準日は各点）／隣接区2025-10-31時点 | [千代田区・事業中の市街地再開発](https://www.city.chiyoda.lg.jp/koho/machizukuri/toshi/yotochiiki/saikaihatsu.html)、[環境計画書等一覧](https://www.city.chiyoda.lg.jp/koho/machizukuri/kankyo/gaiyoichiran/index.html)、[東京都・都市計画提案図書](https://www.toshiseibi.metro.tokyo.lg.jp/basic/singikai/aramashi/seido_3)。取得記録なしの過去キャッシュに取得日は付けない |
| 千代田区の7地域 | 2021-05 | [千代田区「千代田区都市計画マスタープラン」第4章](https://www.city.chiyoda.lg.jp/documents/17862/toshimasu-4_2.pdf)／[地域区分と町丁目の対応表](https://www.city.chiyoda.lg.jp/documents/26577/r2shingikai1-shiryo2-4-1.pdf) |
| 景観まちづくり重要物件 | 2024-12現在（一覧ページ更新2026-02-05） | [千代田区「景観まちづくり重要物件一覧表」](https://www.city.chiyoda.lg.jp/koho/machizukuri/kekan/ichiranhyo.html)／[千代田区GIS公開案内](https://www.city.chiyoda.lg.jp/koho/machizukuri/toshi/walkable/yoso-bumpujokyo.html) |
| 洪水浸水想定区域 | 2025年度（2026-05更新） | [国土数値情報「洪水浸水想定区域」](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A31a-2025.html) |
| 公園・緑地 | 公開ファイル更新 2026-02-02 | [東京都「緑のオープンデータ」](https://catalog.data.metro.tokyo.lg.jp/dataset/t000008d2000000024) |
| 地価公示 | 2026-01-01 | [国土数値情報「地価公示データ」](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-L01-2026.html) |
| 指定避難所 | 2026-09-07取得 | [国土地理院「地理院タイル一覧」](https://maps.gsi.go.jp/development/ichiran.html) |
| 鉄道・駅 | 2025-12-31 | [国土数値情報「鉄道データ」](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html) |
| 主要道路 | 2026-08-30取得 | [OpenStreetMap](https://www.openstreetmap.org/)／[BBBike 東京抽出データ](https://download.bbbike.org/osm/bbbike/Tokyo/) |
| 都市計画道路 | 2020年度データ | [国土交通省PLATEAU「東京都23区（3D Tiles / GeoPackage / JSON 2020年度）」都市計画道路](https://www.geospatial.jp/ckan/dataset/plateau-tokyo23ku-3dtiles-2020) |
| 航空写真・淡色地図 | 閲覧時取得 | [国土地理院「地理院タイル一覧」](https://maps.gsi.go.jp/development/ichiran.html) |
| OSM背景地図 | 閲覧時取得・参考 | [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。背景選択中は地図右上にも出典を表示 |
| 都市機能・文化の界隈・公開空地・エリアマネジメント・まちづくり団体・まちの記憶・文化財・景観資源 | 公式GIS公開ページ2025-06-06更新。景観物件は既存指定一覧も統合 | [千代田区「まちなかのウォーカブルな要素の分布状況」](https://www.city.chiyoda.lg.jp/koho/machizukuri/toshi/walkable/yoso-bumpujokyo.html) |
| 地形・陰影 | 閲覧時取得 | [国土地理院・陰影起伏タイル](https://maps.gsi.go.jp/development/ichiran.html) |
| 坂 | 区一覧更新2023-03-08／観光協会の掲載地点2026-09-14取得 | [千代田区「千代田区内の坂」](https://www.city.chiyoda.lg.jp/koho/kuse/gaiyo/yokoso/saka.html)／[千代田区観光協会の坂案内](https://visit-chiyoda.tokyo/app/spot?searchSubCategory%5B0%5D=16)。公式資料をATLASで整理（公式GISではない） |
| 建物高さ | 2020年度・学習用 | [Project PLATEAU](https://www.mlit.go.jp/plateau/)／[indigo-labによる建築物MVT（CC BY 4.0）](https://github.com/indigo-lab/plateau-tokyo23ku-building-mvt-2020) |
| 駅出入口・地下歩行リンク | 取得日未記録・参考 | [OpenStreetMap contributors（ODbL）](https://www.openstreetmap.org/copyright) |
| 地区計画内部区分 | 2026-09-13取得 | [千代田区公式ArcGIS・地区計画](https://tokei-gis2.chiyodatoshikei.jp/server/rest/services/Map_services/chikukeikaku/MapServer/6) |
| 地域まちづくり（検討・方針） | 同梱registryの各基準日 | `scripts/data/planning-movements-registry.json` の千代田区公式ページ6件。状態・基準日は各点の詳細に表示 |

町丁目境界データは『国勢調査町丁・字等別境界データセット』（CODH作成）を使用しています。道路データは © OpenStreetMap contributors。公園等は東京都、洪水・地価・都市計画は国土交通省、指定避難所は国土地理院の公開データを加工しています。各データの利用条件は提供元の案内に従ってください。

町会の正式名称と担当区域の原文は千代田区の一覧に従います。現在は富士見地区10、神保町地区12、神田錦町4、小川町7の計33町会を収録しています。神田神保町一・二丁目、神田錦町三丁目、神田小川町一～三丁目の番地分割には、東京都主税局の[地番参考データ](https://catalog.data.metro.tokyo.lg.jp/dataset/t000005d0000000016)（CC BY 4.0）を使用しました。町丁目全体が一つの町会となる場所は2020年国勢調査の町丁目境界を使い、住居表示の番・号で分かれる場所は区の町会区域図を参照して概略線を引いています。図示した線は公式の境界データではありません。`python scripts/build_chokai_areas.py` で公開データから再生成できます。

都市計画道路は「東京都23区都市計画道路（2020年度・Project PLATEAU）」を加工して作成しています。[PLATEAUサイトポリシー](https://www.mlit.go.jp/plateau/site-policy/)に従い、対象6区を抽出し、同じ区・分類の線を結合、概ね1m相当の簡略化をしています。公開GeoPackageのファイル名は `13101_toshikeikakudoro.gpkg` ですが、内容は全23区です。最新の国交省全国GISでは都心6区の道路形状を確認できなかったため、既知の公式オープンデータを年度明記で採用しています。

## ローカルで動かす

Node.js 22.13.0以上が必要です。

```bash
npm install
npm run dev
```

背景地図・陰影・建物高さタイルの表示にはインターネット接続が必要です。

```bash
npm run lint
npm test
```

## データの再生成

### 都市計画道路の現行GIS探索（2026-09-13）

添付の `scripts/upgrade_urban_planning_roads.py` と `requirements-road-upgrade.txt` を配置しました。依存はリポジトリ外の `../work/chiyoda_map/road-upgrade-venv` にインストールし、取得レスポンスは `../work/chiyoda_map/data/next-stage/urban-planning-roads` に保存します。

今回の公式ArcGIS「都市計画道路」はID・線長のみで路線名を確認できず、安全条件を満たさないためcurrent GeoJSONは生成しませんでした。第五次事業化計画の放射9号線の公表表は取得しましたが、区間形状も生成していません。6区の既存PLATEAU 2020を維持し、既存情報パネルで参考情報と出典を示します。全路線の完成・事業中・未着手を推測分類しません。

再実行：

```powershell
../work/chiyoda_map/road-upgrade-venv/Scripts/python.exe -m pip install -r requirements-road-upgrade.txt
../work/chiyoda_map/road-upgrade-venv/Scripts/python.exe scripts/upgrade_urban_planning_roads.py
../work/chiyoda_map/road-upgrade-venv/Scripts/python.exe tests/test_road_upgrade.py
```

探索・公表表は `scripts/data/urban-planning-road-upgrade-report.json` と `scripts/data/urban-planning-road-priority-metadata.json` に記録しています。道路台帳・名称未確認の候補・曖昧な交点は採用しません。

`scripts/build_map_data.py` は、町丁目境界、人口・昼間人口、実土地利用、都市計画、再開発、洪水、公園、地価、避難所、鉄道、OpenStreetMapの東京抽出データから、初期表示と軽量な検索索引を収めた `public/data/map-data.json` と、選択・表示時だけ読む `public/data/layers/` 以下のレイヤーファイルを作ります。詳細な地物形状を初期データへ重複収録しないため、レイヤー数が増えても最初の地図表示を妨げにくい構成です。Python環境には Shapely、GeoPandas、Pyogrio、PyProj、Requests が必要です。追加レイヤーの公式ファイルは、既存の基礎データキャッシュへ次のスクリプトで取得・展開できます。

```bash
python scripts/fetch_map_sources.py --source-root ../work/chiyoda_map/data
python scripts/build_map_data.py --source-root ../work/chiyoda_map/data
python scripts/normalize_geojson.py
```

`build_map_data.py` は `scripts/data/district-plan-official-updates.json` の確認済み変更情報も地区計画へ付加します。既存の地区計画GeoJSONだけを更新するときは `python scripts/apply_district_plan_updates.py` を実行します。元データの日付・面積は残し、現行公表値を別属性として表示します。

今回の公式GISレイヤーは添付前処理スクリプトを利用し、基礎データとは別に再生成します。原ZIPは `../work/chiyoda_map/data/chiyoda/official-layers` に保存し、軽量GeoJSONと属性スキーマだけをリポジトリへ生成します。生成時に旧景観検索索引を統合済み歴史・文化資源の単一索引へ置き換えます。基礎データ再生成後にも既存の統合済み索引を復元します。

```bash
python -m pip install -r scripts/requirements-atlas-data.txt
python scripts/prepare_chiyoda_official_layers.py
python scripts/fetch_next_stage_sources.py
python scripts/resolve_plateau_metadata.py
python scripts/discover_chiyoda_arcgis.py
python scripts/prepare_river_guideline.py
```

次段階のPDF、河川SHP、ArcGIS属性カタログ、PLATEAUメタデータは `../work/chiyoda_map/data/next-stage` に保存します。PLATEAU原データ・タイルは保存しません。指定の道路網PDF URLは取得時に404でした。道路RESTには道路種別と文字列の幅員属性がありますが、再利用条件・幅員の値・単位は未確認、明示的な管理者属性もないため新しい道路レイヤーは公開しません。道路台帳PDFのデジタイズも行いません。

河川SHPは河川名属性がなく、安全に3河川へ対応付けできませんでした。`scripts/data/river-source-schema.json` の検査報告だけを生成し、「川沿いまちづくり」は追加していません。12の景観界隈も境界未取得のメタデータであり、16の都市機能・文化の界隈とは別物です。推測境界や200m範囲は作成していません。

景観界隈・地下歩行用の添付スクリプトは次の手順で実行します。取得元と原データ・探索報告は `../work/chiyoda_map/data/next-stage` に保存し、原データはGitに入れません。

```bash
python -m pip install -r scripts/requirements-network-data.txt
python scripts/discover_landscape_kaiwai.py
python scripts/build_underground_network.py
```

12景観界隈は今回の公式ArcGIS Server・Sharing Portal探索で特定できませんでした。地名一致が11/12に達した候補2件は町丁目・ベースマップのデータで、界隈字段がなく不採用です。3地域、7地域、16界隈、町丁目を代用せず、「景観の界隈」スイッチは追加していません。探索報告は `../work/chiyoda_map/data/next-stage/chiyoda/arcgis/landscape-kaiwai-discovery.json` にあります。添付スクリプトの空fieldsエラーを修正し、正式12名称・専用字段・対象資料・取得件数・ポリゴンの確認を採用条件へ追加しています。

駅出入口243地点・地下／屋内歩行リンク1,357件は、添付の抽出条件でOSMから取得し、千代田区境界へ切り出しています。OverpassのPOSTが406/429となったため、同じ指定エンドポイントへのGETを使用しています。原レスポンスと件数報告は `next-stage/osm/chiyoda-underground-overpass.json`／`chiyoda-underground-report.json` です。新規2レイヤーは初期OFF・GeoJSON遅延読込・ズーム14以上表示とし、出入口の常時名称ラベルは出しません。駅名・事業者・バリアフリー情報は取得された属性だけを表示し、出口から駅名を推測していません。

地区計画内部区分・地域まちづくり（検討・方針）は次の添付スクリプトで再生成します。Webで一覧を拡張せず、同梱registryを正としています。

```bash
python -m pip install -r scripts/requirements-planning.txt
python scripts/fetch_district_plan_subareas.py
python scripts/build_planning_movements.py
```

公式地区計画レイヤー6は外枠のみ5件と内部区分181件を含んでいました。「区分」・親計画「名称」の実属性、186件すべてのObject ID取得一致、ポリゴン妥当性を確認し、区分が空の5件を除外しました。40計画の区分181件だけを6桁座標の軽量GeoJSONへ保存しています。公式属性・指定日・告示番号・資料リンクを保持し、地名の部分一致を採用根拠にしていません。原レスポンスと探索報告は `../work/chiyoda_map/data/next-stage/planning/district-plan-subareas-layer-6.geojson`／`district-plan-subareas-discovery.json` に保存します。原データ・PDFはGitに入れません。

地域まちづくり（検討・方針）は同梱6案件を町丁目代表点で収録し、状態・検討内容・次ステップ（記載がある場合）・基準日・公式リンクを表示します。規模や事業敷地ではなく、ルール形成・検討段階を読むレイヤーです。神田神保町・神田錦町はregistryに丁目指定がなく、同梱スクリプトによる二丁目の任意代表点です。公式な対象丁目・地区中心を意味しません。`anchorResolution: town_name_only` を付け、詳細に「町名のみ指定・丁目未特定」を表示します。`locationQuality: town_centroid` は添付仕様との互換値で、実際の座標生成は重心でなく `representative_point()`。座標品質を `_coordinate_quality: town_representative_point` と分離しています。

将来の再開発評価系9項目は `planning-source-manifest.json` に拡張候補として記録しています。地物属性は従来どおり `Record<string, unknown>` で追加可能とし、評価値・採点・新しい評価UIは作っていません。「地域まちづくり（検討・方針）」と「再開発・大規模建替え」は検討・対話と物理的な更新を読む別レイヤーです。

再開発・大規模建替えは添付セットのスクリプトを用い、指定された公式ページだけから再生成します。

市街地再開発区域は `python scripts/build_redevelopment_areas.py` で再生成できます。区の現況図にある26地区のうち10地区は区の公開空地GIS、秋葉原駅前東地区は区都市計画審議会の区域図、残る15地区は現況図の輪郭を参照して概略図化しています。事業区域の測量境界ではありません。進行中10地区の進捗・諸元は `scripts/data/redevelopment-status-2026-02.json` を結合し、各地区の都計審等の個別区域図を詳細画面から開けます。都市計画決定17地区は区の都市計画資料に載る施行区域面積も確認できます。検討中7地区は `scripts/data/redevelopment-study-geometries.json` の個別資料に基づく概略図と、未確認地区の参考地点から `python scripts/build_redevelopment_study_areas.py` で再生成します。

```bash
python -m pip install -r scripts/requirements-urban-change.txt
python scripts/build_urban_change_projects.py
python tests/test_urban_change_builder.py
```

原HTML・住所検索レスポンスは `../work/chiyoda_map/data/next-stage/urban-change/pages`／`geocode` に保存します。Web検索で案件を拡張せず、HTMLや必須列が取得できない場合は停止し、固定7案件への補完をしません。XHTMLは文字コードを維持してパースし、NaNを空値へ正規化。現行年度を優先して完了・3,000㎡未満の行を除外するため、過去年次の計画行が復活しないようにしています。複数の異なる延べ面積があるセルは最大値を推測採用しません。

77点の内訳は区内の市街地再開発7件・大規模建替え40件・都市計画提案1件と、既存隣接区の法定再開発29件です。建築物環境計画書に市街地再開発事業と明記された3棟は重複表示から除きました。公式ページの「都市計画法」区分は案件なしですが、「都市再生特別措置法等」区分の現行表にある同梱対象の神田錦町三丁目南部東地区だけを収録しています。他の案件名や過去の名称掲載だけで提案を追加しません。

位置は住所検索の参考位置41点・既存の町丁目代表点35点・提案の町丁目代表点1点です。住所検索の区名・該当町丁目・千代田区内の妥当性を確認し、敷地そのものの座標とは表現しません。`locationQuality: town_centroid` は同梱仕様の互換値で、実際は `representative_point()`。竣工予定は取得された値だけを表示し、予定日が過ぎても独自に竣工済みとは判定しません。

`urban-change-build-report.json` に件数・未解決事項を保存し、生成時に軽量な検索索引を新データ順へ同期します。基礎データ全体の再生成でも `build_map_data.py` は新GeoJSONがあれば再開発・大規模建替えの索引を使用し、旧 `redevelopment.json` は隣接区維持・再生成の入力として保存します。UIでは参考位置の点と、市街地再開発の概略区域を別スイッチで表示します。どちらも初期OFFです。参考位置の点は、市街地再開発・提案・XL/XXLがズーム12.5、Lが13、Mが14以上から描画されます。

検索索引と初回の再開発・大規模建替えGeoJSONだけはHTTPキャッシュを再検証し、更新後に旧索引・新しい点データが混ざらないようにしています。再開発・大規模建替えの初期OFF・ページ内での遅延読込済みデータの再利用・他レイヤーのHTTPキャッシュは従来どおりです。

7地域は `scripts/data/chiyoda-regions.json` の公式町丁目対応表を、ビルド時に町丁目境界へ結合します。景観まちづくり重要物件の一覧を更新するときは、千代田区の現行一覧HTMLと、公式GISのポイントをWGS84へ変換したGeoJSONを用意し、次の順でスナップショットと地図データを再生成します。

```bash
node scripts/build_reference_snapshot.mjs path/to/ichiranhyo.html path/to/official-points-wgs84.geojson scripts/data/landscape-important-properties.json
python scripts/build_map_data.py --source-root ../work/chiyoda_map/data
```

## 注意事項

坂データは `python -m pip install -r scripts/requirements-slopes.txt`、`python scripts/build_slopes.py` で保存済みの公式HTMLから再生成します。再取得時のみ `--refresh` を指定してください。原HTML60ページと取得記録は `../work/chiyoda_map/data/next-stage/slopes`、軽量な点データのみ `public/data/layers/slopes.json` に保存します。`python tests/test_slopes_builder.py` で位置・同名照合・取得日・検索索引の安全性を確認できます。

坂は初期OFF、ズーム13以上で小さな点、14以上で重複を避けた名称を表示します。「都市構造」の「地形・陰影」と重ねると地形を読みやすくなります。位置は観光協会の案内掲載地点で、坂の全区間・勾配・坂上や坂下を示しません。昌平坂は区公式資料に記載された区境の坂として掲載位置を保持しています。永井坂・胸突坂は掲載座標が所在地と矛盾するため除外し、観音坂は協会カテゴリに掲載地点がないため未収録です。区の56坂を完全収録したレイヤーではありません。照合・除外記録は `scripts/data/slopes-build-report.json` に残しています。

この地図は、異なる時点・定義の公開データを組み合わせた学習・概況把握用の資料です。行政上・法令上の正式な判断には使用できません。

- 人口密度は2026年1月1日の住民基本台帳人口を2020年国勢調査の町丁目面積で割った概算値です。
- 昼間人口は2020年国勢調査を基準に経済センサス・学校基本調査等から推計された値です。2026年住民人口との増減比較には使えません。
- 実土地利用は東京都の2021年度調査を町丁目単位に面積集計したものです。公開版には元の筆・画地ポリゴンを含めず、主用途と構成上位だけを収録しています。色の主用途判定では道路・鉄道・水面を除外しています。
- 用途地域を個別敷地について確認する場合は、各区・東京都の都市計画図等の公式資料を参照してください。
- 再開発に関係する制度は分類が異なります。高度地区・高度利用地区・特定街区・都市再生特別地区は地域地区、再開発等促進区を定める地区計画は地区計画等、市街地再開発事業は市街地開発事業です。「高度地区」は高さの指定、「高度利用地区」は敷地の統合や容積率の緩和に関わる別制度です。総合設計は個別建築計画の許可制度で、この地図の制度区域には含めていません。[国土交通省の都市計画分類](https://www.mlit.go.jp/plateaudocument/toc4/toc4_10/toc4_10_02/toc4_10_02_01/)／[東京都の都市開発諸制度](https://www.toshiseibi.metro.tokyo.lg.jp/basic/keikaku/description_1)
- 地区計画・高度地区・各種特例地区は区域を探すための索引です。高度地区は千代田区・中央区には指定がなく、地図には隣接4区の指定だけが表示されます。区域の重なりから実効容積率・実効高さを算定していません。個別敷地は公式の計画書・計画図で確認してください。
- 地区計画の後楽二丁目・田町駅東口は現行の区域が拡大しました。灰色の線は旧区域を示し、現行区域は未反映です。最新の区域は地物詳細から公式計画図を確認してください。
- 地区計画内部区分は千代田区の公式GIS属性を概況表示しています。区分名が「制限なし」等でも、他制度を含む敷地の制限全体がないことを意味するものとして判定しません。
- 地域まちづくり（検討・方針）は各基準日時点の情報です。町丁目代表点であり事業敷地・対象区域ではありません。未記載の次ステップや丁目は推測せず、検討中案件を確定事業として扱いません。
- 再開発・大規模建替えの点は住所検索・町丁目の参考位置であり、敷地・施行区域を示しません。市街地再開発・大規模建替え・構想提案を同じ意味で「再開発」と呼ばず、基準日・位置精度を各点に表示します。隣接区の再開発は従来の2025-10-31時点のスナップショットで、今回の最新確認範囲は千代田区です。
- 市街地再開発区域は千代田区の現況図を地図化した概略線です。完了16地区は現況図の2026年2月時点、進行中10地区の詳しい進捗・諸元は2月27日資料によります。計画値は今後変わり得ます。内幸町一丁目地区の諸元は着色した街区南地区より広い地区全体の値です。九段南一丁目地区の資料上の約1.0haも、着色した北街区の施行区域約0.6haとは対象範囲が異なります。
- 検討中7地区のうち個別図で範囲が読める地区は概略の面、区域図を確認できない地区は参考地点です。面の資料年月・対象範囲は各詳細に表示します。確定した施行区域や敷地境界を示しません。
- 7地域は、千代田区の公式な町丁目対応表に従って2020年国勢調査の町丁目境界を結合し、マスタープラン最終版の地域区分図・地域別記載と照合した学習用ポリゴンです。個別敷地の行政上の区域確認には原典を使用してください。
- 景観まちづくり重要物件の名称・種別・所在地・指定日・個別資料は千代田区の現行一覧によります。旧56地点は千代田区公式GISの座標、追加指定8件（指定25・60〜66）は公式所在地を国土地理院住所検索で位置化した街区等の代表点です。
- 歴史・文化資源は国・都・区文化財と景観物件・景観重要建造物を一つのレイヤーへ統合しています。景観物件を別レイヤーで二重表示しません。同じ物件の複数景観指定も一地点にまとめ、異なる文化財指定は保持します。
- 公開空地・団体区域は公式GISの掲載範囲です。欠落している施設名、所在地、年度等は補完していません。団体区域は法定計画区域と同じ意味ではありません。
- 建物高さは2020年度PLATEAUの `measuredHeight` を2Dで可視化したものです。最新建物情報・高さ規制ではありません。広域ズームでは小規模建物が省略され、タイルの提供は第三者のindigo-labです。高さ不明を0mとは表示しません。
- 防火指定は概況把握用です。敷地の法令上の指定は各区・東京都の都市計画図等で確認してください。
- 洪水は複数の河川別「想定最大規模」を重ね、各地点で最も深い区分を表示しています。避難判断には各区の最新ハザードマップと発表情報を使用してください。
- 公園・緑地は概略位置を示す参考データで、境界・網羅性・現況を保証するものではありません。属性面積と表示ポリゴンの面積が異なる場合があります。
- 地価公示は標準地の1㎡当たり価格を示す点データで、個別の土地・建物の価格を示すものではありません。
- 指定避難所は取得時点の国土地理院データです。未掲載または最新でない場合があるため、実際の避難時は各区の案内を確認してください。
- 道路区分はOpenStreetMapの道路分類を学習用に整理したもので、法令上の道路種別・管理区分とは一致しない場合があります。
- 都市計画道路は2020年度の公開計画線を保持した概況表示で、現況道路や未整備区間だけを示すものではありません。元データには路線名・計画幅員・整備状況・決定年月日がないため補完していません。「立体（構想）」だけを除外し、一般道・高速道路・立体（計画）・交通広場・駅付近広場の分類を維持しています。最新の計画区域や敷地との関係は各区・東京都の公式図書で確認してください。
- 駅は国土数値情報の駅範囲から置いた代表位置で、出入口位置を示すものではありません。
- 駅出入口・地下歩行リンクはOpenStreetMapの参考データで、公式駅データ・網羅的な地下ネットワークではありません。屋内リンクも含み、営業時間・立入条件・現在の通行可否やバリアフリー対応を保証しません。欠落通路は補完していません。最新の移動案内は鉄道事業者・現地で確認してください。
- 航空写真の年代名は撮影年の幅で、区域全体が同一年撮影とは限りません。古い写真には未整備・範囲外の空白があります。
- 現在地はブラウザの測位結果で、建物内などでは大きくずれる場合があります。位置情報は保存しません。

## 更新履歴

- 2026-09-14：公式坂案内から54地点の坂レイヤーを追加。初期OFF・遅延読込で、拡大時の名称・読みと由来・検索に対応。未確認位置を推測補完せず、公式GISとは区別
- 2026-09-13：「事業中の再開発」を都市更新へ置換。区内48件と隣接区29件を分類・規模別の控えめな点で表示し、検索索引を同期。初期OFF・遅延読込・既存の軽量化を維持
- 2026-09-13：公式地区計画内部区分181件を地区計画へ統合し、同梱registryの「まちづくりの動き」6件を初期OFF・遅延読込で追加。常設UIは増やさず、新規メニューは1項目のみ
- 2026-09-13：駅出入口・地下歩行ネットワークをOSM参考レイヤーとして追加。12景観界隈は公式GISを特定できず保留。都市計画道路を都市構造、7地域を暮らし・景観へ移動
- 2026-09-13：PCの静止時解像度を改善し、操作中の低負荷設定は維持。地図ラベル・操作・凡例・詳細の文字サイズを調整
- 2026-09-12：添付前処理セットによる公式GIS5レイヤーを追加し、文化・歴史資源へ景観物件を統合。地形・陰影とPLATEAU2020建物高さを初回ON時のタイル読込で追加。新規レイヤーは全て初期OFF
- 2026-09-12：都市計画道路（PLATEAU 2020年度）を6区へ追加。3色の計画線とクリック時の分類・年度・出典を表示。初期OFF・遅延読込で初期表示の負荷を維持
- 2026-09-10：名称をCHiYODA ATLASへ変更。UIを簡素化し、統計・出典を開閉式に変更。千代田区の7地域と景観まちづくり重要物件64件を追加
- 2026-09-09：重い地図データをレイヤー別の遅延読込へ変更。高度地区の指定がない区を画面内に明記。現在地表示を追加
- 2026-09-08：昼間人口、実土地利用、地区計画・高度地区・各種特例、事業中の再開発、歴史航空写真を追加。学習用の章立てと出典表示を整理
- 2026-09-07：防火指定、洪水浸水、公園・緑地、地価公示、指定避難所を6区へ追加
- 2026-09-06：中央・港・新宿・文京・台東区を全レイヤーへ追加。航空写真固定と配色整理
- 2026-08-31：初版作成
