import math
import numpy as np

def compute_ndwi(green: np.ndarray, nir: np.ndarray) -> np.ndarray:
    g = green.astype(np.float64)
    n = nir.astype(np.float64)
    denom = g + n
    out = np.full(denom.shape, np.nan, dtype=np.float64)
    valid = np.abs(denom) > 1e-9
    out[valid] = (g[valid] - n[valid]) / denom[valid]
    return out

def compute_mndwi(green: np.ndarray, swir11: np.ndarray) -> np.ndarray:
    g = green.astype(np.float64)
    s = swir11.astype(np.float64)
    denom = g + s
    out = np.full(denom.shape, np.nan, dtype=np.float64)
    valid = np.abs(denom) > 1e-9
    out[valid] = (g[valid] - s[valid]) / denom[valid]
    return out

def water_area_ha(index_grid: np.ndarray, threshold: float = 0.0, pixel_size_m: float = 10.0) -> dict:
    valid = np.isfinite(index_grid)
    water_mask = valid & (index_grid > threshold)
    water_pixels = int(np.count_nonzero(water_mask))
    valid_pixels = int(np.count_nonzero(valid))
    pixel_area_m2 = pixel_size_m * pixel_size_m
    area_ha = (water_pixels * pixel_area_m2) / 10000.0
    return {
        "water_pixels": water_pixels,
        "valid_pixels": valid_pixels,
        "threshold": threshold,
        "pixel_size_m": pixel_size_m,
        "water_area_ha": round(area_ha, 4),
    }

def main() -> None:
    green = np.full((100, 100), 1200.0)
    nir = np.full((100, 100), 2600.0)
    swir11 = np.full((100, 100), 2400.0)
    green[10:40, 10:50] = 2200.0
    nir[10:40, 10:50] = 600.0
    swir11[10:40, 10:50] = 400.0
    ndwi = compute_ndwi(green, nir)
    mndwi = compute_mndwi(green, swir11)
    print("NDWI summary:", water_area_ha(ndwi, threshold=0.0, pixel_size_m=10.0))
    print("MNDWI summary:", water_area_ha(mndwi, threshold=0.0, pixel_size_m=10.0))
    assert not math.isnan(ndwi[20, 20]) and not math.isnan(mndwi[20, 20])


import rasterio
from rasterio.crs import CRS
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.windows import from_bounds

import time
import time
def load_bbox_band(path: str, bbox: list, dst_shape: tuple = None, dst_transform = None, resampling = Resampling.bilinear) -> tuple:
    env_opts = {"GDAL_HTTP_MULTIRANGE": "NO", "GDAL_HTTP_TIMEOUT": "25", "GDAL_HTTP_MAX_RETRY": "3", "GDAL_HTTP_RETRY_DELAY": "1", "GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR"}
    for _att in range(1, 4):
        try:
            with rasterio.Env(**env_opts), rasterio.open(path) as src:
                src_crs = src.crs or CRS.from_epsg(4326)
                w, s, e, n = transform_bounds(CRS.from_epsg(4326), src_crs, *bbox)
                win = from_bounds(w, s, e, n, transform=src.transform).round_offsets().round_lengths()
                data = src.read(1, window=win, out_dtype="float64", boundless=True, fill_value=0.0)
                win_transform = src.window_transform(win)
                if dst_shape is None or dst_transform is None:
                    return data, win_transform, src_crs
                aligned = np.zeros(dst_shape, dtype=np.float64)
                reproject(source=data, destination=aligned, src_transform=win_transform, src_crs=src_crs, dst_transform=dst_transform, dst_crs=src_crs, resampling=resampling)
                return aligned, dst_transform, src_crs
        except Exception:
            if _att == 3: raise
            time.sleep(1.0 * _att)

if __name__ == "__main__":
    main()
