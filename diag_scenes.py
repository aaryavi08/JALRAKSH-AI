import os, json, sys, time, urllib.request
from urllib.error import URLError
os.environ["GDAL_HTTP_TIMEOUT"]="25"
os.environ["GDAL_HTTP_MAX_RETRY"]="3"
os.environ["GDAL_HTTP_RETRY_DELAY"]="1"
os.environ["GDAL_HTTP_MULTIRANGE"]="YES"
os.environ["VSI_CACHE"]="TRUE"
os.environ["GDAL_DISABLE_READDIR_ON_OPEN"]="EMPTY_DIR"
sys.path.insert(0, "scripts")
import sentinel2_water_index as swi

def post_json(url, payload, retries=3, timeout=25):
    last = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(url, data=json.dumps(payload).encode(), method="POST", headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode())
        except (URLError, TimeoutError, OSError) as exc:
            last = exc
            print(f"  STAC attempt {attempt}/{retries} failed: {exc}", flush=True)
            time.sleep(1.5 * attempt)
    raise last

bbox = [78.456, 17.406, 78.492, 17.44]
data = post_json("https://earth-search.aws.element84.com/v1/search", {"collections": ["sentinel-2-l2a"], "bbox": bbox, "limit": 8, "query": {"eo:cloud_cover": {"lt": 35.0}}})
feats = data.get("features", [])
print("Found scenes:", len(feats), flush=True)
for f in feats[:4]:
    sid = f["id"]
    dt = f["properties"]["datetime"][:10]
    try:
        g, _, _ = swi.load_bbox_band(f["assets"]["green"]["href"], bbox)
        n, _, _ = swi.load_bbox_band(f["assets"]["nir"]["href"], bbox, dst_shape=g.shape)
        s, _, _ = swi.load_bbox_band(f["assets"]["swir16"]["href"], bbox, dst_shape=g.shape)
        print("PASS", dt, sid, g.shape, flush=True)
        break
    except Exception as e:
        print("FAIL", dt, sid, type(e).__name__, str(e)[:140], flush=True)
