# scripts/cutouts/make.py: photographs as things with depth, for the homepage.
#
# Each picture named below is lifted off its background and given a depth map,
# and src/three/teardown/relief.js draws the two as one: at rest the photograph
# exactly, turned, the thing in it. Everything runs on this machine; no picture
# leaves it.
#
#   uv run --with torch --with transformers --with pillow --with numpy --with scipy scripts/cutouts/make.py
#
# The background is lifted by macOS's own Vision (lift.swift, so this needs a
# Mac), the depth is Depth Anything V2 Small (Apache-2.0). Writes
# src/assets/front/cutouts/<name>.webp and <name>-depth.webp.
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from scipy import ndimage
from transformers import pipeline

root = Path(__file__).resolve().parents[2]
photos = root / "src/assets/Photos"
front = root / "src/assets/front/photos/large"
out = root / "src/assets/front/cutouts"
# name: (picture, the longest side of what is written)
PICTURES = {
    "ali": (front / "selfie.webp", 1200),
    "robot": (photos / "sumo-robot-1600.webp", 1200),
    "phone": (photos / "iphone-teardown-1600.webp", 1000),
    "module": (photos / "bmw-tuning-module-1600.webp", 1000),
    "wrestling": (photos / "wrestling-1600.webp", 900),
}

with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    (tmp / "masks").mkdir()
    for name, (path, _) in PICTURES.items():
        Image.open(path).convert("RGB").save(tmp / f"{name}.png")
    lift = tmp / "lift"
    subprocess.run(["swiftc", "-O", str(Path(__file__).with_name("lift.swift")), "-o", str(lift)], check=True)
    subprocess.run([str(lift), str(tmp / "masks"), *[str(tmp / f"{n}.png") for n in PICTURES]], check=True)
    depth_of = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device="mps" if torch.backends.mps.is_available() else "cpu")
    out.mkdir(parents=True, exist_ok=True)
    for name, (_, longest) in PICTURES.items():
        image = Image.open(tmp / f"{name}.png")
        mask = np.asarray(Image.open(tmp / "masks" / f"{name}.png").convert("L").resize(image.size), dtype=np.float32) / 255
        depth = depth_of(image)["predicted_depth"].squeeze().float().cpu().numpy()
        depth = np.asarray(Image.fromarray(depth).resize(image.size, Image.BICUBIC))
        # Room all round, for the border and for the shadow's softness.
        room = round(0.09 * max(image.size))
        mask = np.pad(mask, room)
        depth = np.pad(depth, room, mode="edge")
        image = Image.fromarray(np.pad(np.asarray(image), ((room, room), (room, room), (0, 0)), mode="edge"))
        # Crumbs off, and the edge drawn in a pixel, past the old background's
        # colour.
        parts, count = ndimage.label(mask > 0.5)
        sizes = ndimage.sum(mask > 0.5, parts, range(1, count + 1))
        keep = np.isin(parts, 1 + np.flatnonzero(sizes > 0.02 * sizes.max()))
        mask = mask * ndimage.binary_dilation(keep, iterations=3)
        mask = np.clip((ndimage.gaussian_filter(ndimage.grey_erosion(mask, size=3), 0.8) - 0.12) / 0.8, 0, 1)
        # Outside it, colour and depth are the nearest inside, so neither the
        # edge's blend nor the relief's skirt picks up the background.
        solid = ndimage.binary_erosion(mask > 0.9, iterations=2)
        near = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
        rgb = np.asarray(image)[tuple(near)]
        depth = depth[tuple(near)]
        low, high = np.percentile(depth[solid], [1, 99])
        depth = np.clip((depth - low) / (high - low), 0, 1)
        depth = ndimage.gaussian_filter(depth, 0.0035 * max(image.size))
        # Die-cut, as the page's stickers are: a white border that follows the
        # outline, and squares off where the photograph ended.
        border = 0.013 * max(image.size)
        away = ndimage.distance_transform_edt(mask < 0.5)
        alpha = np.clip(border - away + 0.5, 0, 1)
        rgb = (rgb * mask[..., None] + 255 * (1 - mask[..., None])).astype(np.uint8)
        rows, cols = np.flatnonzero((alpha > 0).any(1)), np.flatnonzero((alpha > 0).any(0))
        edge = round(room - border) - 1
        box = (cols[0] - edge, rows[0] - edge, cols[-1] + 1 + edge, rows[-1] + 1 + edge)
        rgba = Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)])).crop(box)
        grey = Image.fromarray((depth * 255).astype(np.uint8)).crop(box)
        scale = min(1, longest / max(rgba.size))
        size = tuple(round(s * scale) for s in rgba.size)
        rgba.resize(size, Image.LANCZOS).save(out / f"{name}.webp", quality=84, alpha_quality=90, method=6)
        small = min(1, 420 / max(size))
        grey.resize(tuple(round(s * small) for s in size), Image.LANCZOS).save(out / f"{name}-depth.webp", quality=92, method=6)
        print(name, size, (out / f"{name}.webp").stat().st_size, (out / f"{name}-depth.webp").stat().st_size)
