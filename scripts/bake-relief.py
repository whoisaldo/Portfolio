"""The film's paintings in relief: bake-relief.py <Intro dir> [names]. For each, depth/<name>.webp: three grey pictures side by side, how near (white is near), and which way it faces, across and up (grey is straight at the lens)."""
import sys, os, numpy as np, torch
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, maximum_filter
from transformers import pipeline
src = Path(sys.argv[1]); out = src / "depth"; out.mkdir(exist_ok=True)
pipe = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device="mps" if torch.backends.mps.is_available() else "cpu")
SHEETS = {  # several drawings to a sheet, each with its own depth
    "turn": [(0, 0, 623, 619), (634, 0, 618, 619), (0, 628, 623, 617), (637, 628, 616, 617)],
    "window": [(0, 0, 622, 623), (633, 0, 618, 623), (0, 632, 623, 618), (629, 632, 624, 618)],
    "hands": [(0, 0, 1254, 640), (0, 660, 1254, 594)],
    "crew": [(0, 0, 627, 627), (627, 0, 627, 627), (0, 627, 627, 627), (627, 627, 627, 627)],
    "crew-two": [(0, 0, 627, 627), (627, 0, 627, 627), (0, 627, 627, 627), (627, 627, 627, 627)],
    "dive": [(0, 0, 602, 632), (602, 0, 652, 632), (0, 632, 1254, 622)],
    "plunge": [(0, 0, 602, 632), (602, 0, 652, 632), (0, 632, 1254, 622)],
    "margins": [(0, 0, 1774, 441), (0, 445, 1774, 442)],
}
LONG = 512
for name in sys.argv[2:] or "chrome plant lucy lucy-portrait david david-portrait promise leap turn window hands night-wide crew crew-two d dive plunge stride margins".split():
    im = Image.open(src / f"{name}.webp"); im = im.convert("RGBA") if "A" in im.getbands() else im.convert("RGB")
    W, H = im.size; k = LONG / max(W, H); w2, h2 = round(W * k), round(H * k); sheet = np.zeros((3, h2, w2), np.float32); sheet[1:] = 0.5
    for x, y, w, h in SHEETS.get(name, [(0, 0, W, H)]):
        part = im.crop((x, y, x + w, y + h)); flat = Image.new("RGB", part.size, (40, 30, 70)); cut = part.mode == "RGBA"
        flat.paste(part.convert("RGB"), mask=part.getchannel("A") if cut else None)
        d = pipe(flat)["predicted_depth"].float().cpu().numpy().squeeze()
        x0, y0, x1, y1 = round(x * k), round(y * k), min(w2, round((x + w) * k)), min(h2, round((y + h) * k)); size = (x1 - x0, y1 - y0)
        d = np.array(Image.fromarray(d).resize(size, Image.BICUBIC)); inside = np.ones(d.shape, bool)
        if cut: inside = np.array(part.getchannel("A").resize(size, Image.LANCZOS)) > 150
        lo, hi = np.percentile(d[inside], 0.5), np.percentile(d[inside], 99.5); d = np.clip((d - lo) / (hi - lo), 0, 1)
        if cut:  # past its outline a cut-out goes on as near as its edge is: the cut is the painting's own
            solid = distance_transform_edt(inside) > 2; near = distance_transform_edt(~solid, return_distances=False, return_indices=True); d = d[tuple(near)]
        soft = gaussian_filter(d, 3.2); d = gaussian_filter(maximum_filter(d, 7), 0.8)  # (an outline's ink goes with what is in front)
        gy, gx = np.gradient(soft); s = LONG / 7.0
        n = np.stack([-gx * s, -gy * s, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=0)
        sheet[0, y0:y1, x0:x1] = d; sheet[1, y0:y1, x0:x1] = 0.5 + 0.5 * n[0]; sheet[2, y0:y1, x0:x1] = 0.5 + 0.5 * n[1]
    strip = np.concatenate(list(sheet), axis=1); f = out / f"{name}.webp"
    Image.fromarray((strip * 255).round().astype("uint8")).convert("RGB").save(f, "WEBP", quality=90, method=6); print(name, strip.shape, os.path.getsize(f))
