"""
生成 README 轮播动图（animated WebP + GIF），并保留静态原图供折叠区对比。
用法：python scripts/build-carousel.py
依赖：Pillow
"""
from pathlib import Path
from PIL import Image

ASSETS = Path(__file__).resolve().parent.parent / 'docs' / 'assets' / 'v2'
SIZE = (880, 550)
HOLD_MS = 2200
FADE_MS = 200
FADE_STEPS = 2

SCENES = [
    'preview-overview.png',
    'preview-dam.png',
    'preview-detail.png',
    'preview-locate-transformer.png',
    'preview-outlet-off.png',
    'preview-flood.png',
    'preview-catalog.png'
]


def load_scenes():
    frames = []
    for name in SCENES:
        p = ASSETS / name
        if not p.exists():
            raise FileNotFoundError(p)
        img = Image.open(p).convert('RGB')
        # 按目标比例居中裁切，避免拉伸
        w, h = img.size
        target_ratio = SIZE[0] / SIZE[1]
        if w / h > target_ratio:
            nw = int(h * target_ratio)
            img = img.crop(((w - nw) // 2, 0, (w + nw) // 2, h))
        else:
            nh = int(w / target_ratio)
            img = img.crop((0, (h - nh) // 2, w, (h + nh) // 2))
        frames.append(img.resize(SIZE, Image.Resampling.LANCZOS))
    return frames


def build_sequence(scenes):
    frames, durations = [], []
    for i, img in enumerate(scenes):
        frames.append(img)
        durations.append(HOLD_MS)
        nxt = scenes[(i + 1) % len(scenes)]
        for s in range(1, FADE_STEPS + 1):
            frames.append(Image.blend(img, nxt, s / (FADE_STEPS + 1)))
            durations.append(FADE_MS)
    return frames, durations


def main():
    frames, durations = build_sequence(load_scenes())
    webp_path = ASSETS / 'preview-carousel.webp'
    frames[0].save(
        webp_path, save_all=True, append_images=frames[1:],
        duration=durations, loop=0, quality=82, method=4
    )
    gif_frames = [f.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG) for f in frames]
    gif_path = ASSETS / 'preview-carousel.gif'
    gif_frames[0].save(
        gif_path, save_all=True, append_images=gif_frames[1:],
        duration=durations, loop=0, optimize=False, disposal=2
    )
    print(f'WEBP {webp_path.stat().st_size / 1024:.0f} KB | GIF {gif_path.stat().st_size / 1024:.0f} KB | frames={len(frames)}')


if __name__ == '__main__':
    main()
