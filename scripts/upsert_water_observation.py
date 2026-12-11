import json, os, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path

def load_env(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip(), v.strip()
        if k and k not in os.environ:
            os.environ[k] = v

def sb_req(method: str, path: str, payload: dict, url: str, key: str, prefer: str = "resolution=merge-duplicates,return=representation") -> list:
    req = urllib.request.Request(f"{url}/rest/v1/{path}", data=json.dumps(payload).encode("utf-8"), method=method, headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": prefer})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            txt = r.read().decode("utf-8")
            return json.loads(txt) if txt else []
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Supabase HTTP {e.code}: {e.read().decode("utf-8", errors="replace")}")

def main() -> None:
    load_env(Path(__file__).resolve().parent.parent / ".env")
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        raise RuntimeError("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
    now = datetime.now(timezone.utc).isoformat()
    obs = {"id": "hussain-sagar_MNDWI_2026-12-09", "lake_id": "hussain-sagar", "scene_id": "S2A_DRYRUN_20261209_T43QFV", "satellite_source": "Sentinel-2 L2A", "acquisition_date": "2026-12-09", "cloud_cover_pct": 5.0, "valid_pixel_pct": 100.0, "index_type": "MNDWI", "threshold_value": 0.0, "estimated_water_area_ha": 12.0, "methodology": "MNDWI > 0.0 at 10m grid (B11 resampled bilinearly)", "processing_info": {"water_pixels": 1200, "valid_pixels": 10000, "pixel_size_m": 10.0, "mode": "dry_run_test"}, "source_url": "https://dataspace.copernicus.eu/", "retrieved_at": now}
    saved_obs = sb_req("POST", "water_spread_observations?on_conflict=id", obs, url, key, "resolution=merge-duplicates,return=representation")
    print(f"Saved {len(saved_obs)} row(s) to public.water_spread_observations.")
    run_row = {"pipeline_name": "sentinel2_water_spread", "status": "success", "started_at": now, "finished_at": now, "records_processed": len(saved_obs), "notes": "Dry-run observation write verified for hussain-sagar."}
    saved_runs = sb_req("POST", "pipeline_runs", run_row, url, key, "resolution=merge-duplicates,return=representation")
    print(f"Logged {len(saved_runs)} row(s) in public.pipeline_runs.")

if __name__ == "__main__":
    main()