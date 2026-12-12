import json, os, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path

def load_env(p: Path) -> None:
    if not p.exists():
        return
    for raw in p.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip()
        if k and k not in os.environ:
            os.environ[k] = v

def main() -> None:
    load_env(Path(__file__).resolve().parent.parent / ".env")
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        raise RuntimeError("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment or .env")
    now = datetime.now(timezone.utc).isoformat()
    lakes = [
        {"id": "hussain-sagar", "name": "Hussain Sagar", "alternate_names": ["Tank Bund Lake"], "official_lake_id": None, "mandal_district": "Khairatabad / Secunderabad, Hyderabad District", "basin_zone": "Hussain Sagar Sub-Basin", "lat": 17.4239, "lng": 78.4738, "bbox": [78.456, 17.406, 78.492, 17.440], "notified_status": "Notified", "ftl_elevation_m": 513.43, "official_area_ha": None, "source_url": "https://www.hmda.gov.in/", "source_organisation": "HMDA / JICA Hussain Sagar Conservation Project", "retrieved_at": now, "verification_status": "Partially Verified", "notes": "Phase 1 baseline coordinates, bbox, and +513.43 m MSL FTL benchmark; official ID and notified area pending direct portal confirmation."},
        {"id": "durgam-cheruvu", "name": "Durgam Cheruvu", "alternate_names": ["Secret Lake"], "official_lake_id": None, "mandal_district": "Serilingampally Mandal, Rangareddy District", "basin_zone": "West / IT Corridor", "lat": 17.4301, "lng": 78.3897, "bbox": [78.379, 17.420, 78.400, 17.439], "notified_status": "Notified", "ftl_elevation_m": None, "official_area_ha": None, "source_url": "https://lakes.hmda.gov.in/", "source_organisation": "HMDA Lakes Portal", "retrieved_at": now, "verification_status": "Partially Verified", "notes": "Phase 1 baseline coordinates and bbox; official ID, FTL elevation, and notified area pending HMDA portal confirmation."},
        {"id": "osman-sagar", "name": "Osman Sagar", "alternate_names": ["Gandipet Lake"], "official_lake_id": None, "mandal_district": "Gandipet Mandal, Rangareddy District", "basin_zone": "Upper Musi / Osmansagar", "lat": 17.3761, "lng": 78.2995, "bbox": [78.250, 17.345, 78.340, 17.405], "notified_status": "Notified", "ftl_elevation_m": 545.6, "official_area_ha": None, "source_url": "https://www.hyderabadwater.gov.in/", "source_organisation": "HMWSSB / Telangana Irrigation Dept", "retrieved_at": now, "verification_status": "Partially Verified", "notes": "Phase 1 baseline coordinates, bbox, and ~545.6 m (1790 ft) FTL reference; official area and lake ID pending confirmation."},
        {"id": "himayat-sagar", "name": "Himayat Sagar", "alternate_names": ["Himayatsagar Reservoir"], "official_lake_id": None, "mandal_district": "Rajendranagar / Moinabad, Rangareddy District", "basin_zone": "Upper Musi / Osmansagar", "lat": 17.3267, "lng": 78.3567, "bbox": [78.315, 17.295, 78.395, 17.358], "notified_status": "Notified", "ftl_elevation_m": 537.5, "official_area_ha": None, "source_url": "https://www.hyderabadwater.gov.in/", "source_organisation": "HMWSSB / Telangana Irrigation Dept", "retrieved_at": now, "verification_status": "Partially Verified", "notes": "Phase 1 baseline coordinates, bbox, and ~537.5 m (1763.5 ft) FTL reference; official area and lake ID pending confirmation."},
        {"id": "ameenpur-lake", "name": "Ameenpur Lake", "alternate_names": ["Pedda Cheruvu (Ameenpur)"], "official_lake_id": None, "mandal_district": "Ameenpur Mandal, Sangareddy District", "basin_zone": "West / IT Corridor", "lat": 17.5197, "lng": 78.3283, "bbox": [78.313, 17.509, 78.343, 17.530], "notified_status": "Notified", "ftl_elevation_m": None, "official_area_ha": None, "source_url": "https://tsbiodiversity.telangana.gov.in/", "source_organisation": "Telangana State Biodiversity Board", "retrieved_at": now, "verification_status": "Partially Verified", "notes": "Biodiversity Heritage Site reference; coordinates and bbox from Phase 1 baseline; official FTL boundary and area pending survey import."},
    ]
    req = urllib.request.Request(f"{url}/rest/v1/lakes?on_conflict=id", data=json.dumps(lakes).encode("utf-8"), method="POST", headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=representation"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            rows = json.loads(r.read().decode("utf-8"))
            print(f"Upserted {len(rows)} lakes into public.lakes.")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Supabase HTTP {e.code}: {e.read().decode("utf-8", errors="replace")}")

if __name__ == "__main__": main()