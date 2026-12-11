import argparse, json, os, sys, time, urllib.request
from datetime import datetime, timezone
from pathlib import Path as _Path
import numpy as np

try:
    import certifi
    _ca = certifi.where()
    os.environ.setdefault("CURL_CA_BUNDLE", _ca)
    os.environ.setdefault("GDAL_CURL_CA_BUNDLE", _ca)
    os.environ.setdefault("SSL_CERT_FILE", _ca)
except Exception:
    pass

os.environ.setdefault("GDAL_HTTP_TIMEOUT", "20")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "2")
os.environ.setdefault("GDAL_HTTP_MERGE_CONSECUTIVE_RANGES", "YES")
os.environ.setdefault("VSI_CACHE", "TRUE")
os.environ.setdefault("GDAL_HTTP_RETRY_DELAY", "1")
os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif,.tiff")
os.environ.setdefault("GDAL_HTTP_MERGE_CONSECUTIVE_RANGES", "YES")

ROOT = _Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import sentinel2_water_index as swi
import upsert_water_observation as uwo

STAC_URL = "https://earth-search.aws.element84.com/v1/search"
DEFAULT_BBOX = [78.455, 17.410, 78.490, 17.440]
BAD_SCL_CLASSES = {3, 8, 9, 10, 11}
def parse_args():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lake", default=None)
    ap.add_argument("--max-cloud", type=float, default=35.0)
    ap.add_argument("--max-dates", type=int, default=1)
    return ap.parse_args()

def fetch_lakes(url, key, lake_filter=None):
    ep = f"{url}/rest/v1/lakes?id=eq.{lake_filter}&select=*" if lake_filter else f"{url}/rest/v1/lakes?select=*"
    req = urllib.request.Request(ep, headers={"apikey": key, "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=20) as r:
        rows = json.loads(r.read().decode("utf-8"))
    return rows or [{"id": "hussain-sagar", "bbox": DEFAULT_BBOX}]

def extract_bbox(lake):
    for k in ("bbox", "bounds"):
        v = lake.get(k)
        if isinstance(v, list) and len(v) == 4: return [float(x) for x in v]
    return DEFAULT_BBOX

def find_scenes(bbox, max_cloud=35.0):
    body = {"collections": ["sentinel-2-l2a"], "bbox": bbox, "limit": 20, "query": {"eo:cloud_cover": {"lt": max_cloud}}}
    req = urllib.request.Request(STAC_URL, data=json.dumps(body).encode("utf-8"), method="POST", headers={"Content-Type": "application/json", "Accept": "application/geo+json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        feats = json.loads(r.read().decode("utf-8")).get("features", [])
    feats.sort(key=lambda f: f.get("properties", {}).get("datetime", ""), reverse=True)
    return feats

def asset_href(assets, names, required=True):
    for n in names:
        if n in assets and assets[n].get("href"): return assets[n]["href"]
    if required: raise KeyError(f"Missing asset {names}: {list(assets.keys())}")
    return None

def apply_scl_mask(arr, scl_href, bbox, shape, transform):
    if not scl_href: return arr, False
    try:
        try:
            from rasterio.enums import Resampling as _R
            scl, _, _ = swi.load_bbox_band(scl_href, bbox, dst_shape=shape, dst_transform=transform, resampling=_R.nearest)
        except Exception:
            scl, _, _ = swi.load_bbox_band(scl_href, bbox, dst_shape=shape, dst_transform=transform)
        bad = np.isin(np.rint(scl).astype(np.int32), list(BAD_SCL_CLASSES))
        return np.where(bad, np.nan, arr.astype(np.float32)), True
    except Exception:
        return arr, False
def try_load_scene(item, bbox):
    scene_id = item.get("id", "unknown")
    props = item.get("properties", {})
    acq_dt = props.get("datetime", "2026-01-01")[:10]
    cloud_pct = float(props.get("eo:cloud_cover", 0.0) or 0.0)
    assets = item.get("assets", {})
    h_g = asset_href(assets, ["green", "B03"], required=True)
    h_n = asset_href(assets, ["nir", "B08"], required=True)
    h_s = asset_href(assets, ["swir16", "B11"], required=True)
    h_scl = asset_href(assets, ["scl", "SCL"], required=False)
    b03, tf, _ = swi.load_bbox_band(h_g, bbox)
    b08, _, _ = swi.load_bbox_band(h_n, bbox, dst_shape=b03.shape, dst_transform=tf)
    b11, _, _ = swi.load_bbox_band(h_s, bbox, dst_shape=b03.shape, dst_transform=tf)
    scl_used = False
    if h_scl:
        try:
            from rasterio.enums import Resampling as _R
            scl, _, _ = swi.load_bbox_band(h_scl, bbox, dst_shape=b03.shape, dst_transform=tf, resampling=_R.nearest)
            bad = np.isin(np.rint(scl).astype(np.int32), list(BAD_SCL_CLASSES))
            b03 = np.where(bad, np.nan, b03.astype(np.float32))
            b08 = np.where(bad, np.nan, b08.astype(np.float32))
            b11 = np.where(bad, np.nan, b11.astype(np.float32))
            scl_used = True
        except Exception:
            pass
    return scene_id, acq_dt, cloud_pct, b03, b08, b11, tf, scl_used

def process_lake(lake, url, key, max_cloud=35.0, max_dates=1):
    lake_id = str(lake.get("id") or lake.get("slug") or "unknown-lake")
    bbox = extract_bbox(lake)
    print(f"[{lake_id}] bbox={bbox} max_dates={max_dates}", flush=True)
    scenes = find_scenes(bbox, max_cloud=max_cloud)
    by_date = {}
    for sc in scenes:
        dt = sc.get("properties", {}).get("datetime", "")[:10]
        if dt: by_date.setdefault(dt, []).append(sc)
    target_dates = sorted(by_date.keys(), reverse=True)[:max(1, max_dates)]
    saved = 0
    tags = []
    now = datetime.now(timezone.utc).isoformat()
    for dt in target_dates:
        loaded = None
        last_err = None
        for sc in by_date[dt][:4]:
            sid = sc.get("id", "unknown")
            try:
                loaded = try_load_scene(sc, bbox)
                break
            except Exception as exc:
                last_err = exc
                print(f"  date {dt} scene {sid} failed: {exc}", flush=True)
                time.sleep(0.2)
        if loaded is None:
            print(f"  date {dt} skipped: {last_err}", flush=True)
            continue
        scene_id, acq_dt, cloud_pct, b03, b08, b11, tf, scl_used = loaded
        ndwi = swi.compute_ndwi(b03, b08)
        mndwi = swi.compute_mndwi(b03, b11)
        px_m = abs(float(tf.a)) if hasattr(tf, "a") and abs(float(tf.a)) > 0 else 10.0
        r_ndwi = swi.water_area_ha(ndwi, threshold=0.0, pixel_size_m=px_m)
        r_mndwi = swi.water_area_ha(mndwi, threshold=0.0, pixel_size_m=px_m)
        valid_px = int(r_ndwi["valid_pixels"])
        valid_pct = round(100.0 * valid_px / max(1, b03.size), 2)
        wa, mwa = r_ndwi["water_area_ha"], r_mndwi["water_area_ha"]; print(f"  {scene_id} ({acq_dt}) NDWI={wa} ha / MNDWI={mwa} ha / valid={valid_pct}% / scl={scl_used}", flush=True)
        for idx_name, res in [("NDWI", r_ndwi), ("MNDWI", r_mndwi)]:
            obs = {"id": f"{lake_id}_{idx_name}_{acq_dt}", "lake_id": lake_id, "scene_id": scene_id, "satellite_source": "Sentinel-2 L2A", "acquisition_date": acq_dt, "cloud_cover_pct": cloud_pct, "valid_pixel_pct": valid_pct, "index_type": idx_name, "threshold_value": 0.0, "estimated_water_area_ha": float(res["water_area_ha"]), "methodology": f"{idx_name}  at 10m grid (SCL={scl_used})", "processing_info": {"water_pixels": int(res["water_pixels"]), "valid_pixels": valid_px, "pixel_size_m": px_m, "scl_masked": scl_used}, "source_url": STAC_URL, "retrieved_at": now}
            uwo.sb_req("POST", "water_spread_observations?on_conflict=id", obs, url, key, "resolution=merge-duplicates,return=representation")
            saved += 1
        tags.append(f"{lake_id}:{scene_id}")
    if saved == 0: raise RuntimeError(f"No dates succeeded for {lake_id}")
    return saved, ", ".join(tags)

def main():
    args = parse_args()
    uwo.load_env(ROOT / ".env")
    url = os.environ["SUPABASE_URL"].rstrip("/")
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    started = datetime.now(timezone.utc).isoformat()
    lakes = fetch_lakes(url, key, lake_filter=args.lake)
    print(f"Found {len(lakes)} lakes in public.lakes", flush=True)
    total_obs = 0
    ok_lakes, err_lakes = [], []
    for lake in lakes:
        lid = str(lake.get("id") or lake.get("slug") or "unknown")
        try:
            cnt, info = process_lake(lake, url, key, max_cloud=args.max_cloud, max_dates=args.max_dates)
            total_obs += cnt
            ok_lakes.append(info)
        except Exception as exc:
            err_lakes.append(f"{lid}: {exc}")
    status = "success" if ok_lakes and not err_lakes else ("partial" if ok_lakes else "failed")
    notes = f"Lakes ok={len(ok_lakes)}/{len(lakes)} [" + ", ".join(ok_lakes) + "]"
    if err_lakes: notes += " / errors: " + "; ".join(err_lakes)
    uwo.sb_req("POST", "pipeline_runs", {"pipeline_name": "sentinel2_water_spread_all_lakes", "status": status, "started_at": started, "finished_at": datetime.now(timezone.utc).isoformat(), "records_processed": total_obs, "notes": notes[:1000]}, url, key, "return=representation")
    print(f"Summary logged: status={status} records_processed={total_obs}", flush=True)

if __name__ == "__main__":
    main()
