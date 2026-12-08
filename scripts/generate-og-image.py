"""Generate the social sharing image (og-image.png) from og-image.svg.

SVG text only renders with fonts available on the viewer's machine, so the
shared preview broke when the crawlers had no Korean font. This script renders
the same layout to a 1200x630 PNG with PIL, using locally installed fonts.

Usage:
    python scripts/generate-og-image.py

Requires Pillow. On Windows it uses Malgun Gothic (Korean) and Georgia
(italic serif); on other systems install a Korean font named
"Noto Sans KR" or "NanumGothic".
"""

from __future__ import annotations

import os
import sys

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("Pillow is required: pip install Pillow")

WIDTH, HEIGHT = 1200, 630
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT = os.path.join(ROOT, "og-image.png")


def font_candidates(*names: str) -> list[str]:
    windows_fonts = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts")
    local_fonts = os.path.join(os.environ.get("LOCALAPPDATA", ""), r"Microsoft\Windows\Fonts")
    roots = [windows_fonts, local_fonts, "/usr/share/fonts", "/Library/Fonts"]
    found: list[str] = []
    for name in names:
        for root in roots:
            path = os.path.join(root, name)
            if os.path.isfile(path):
                found.append(path)
                break
    return found


def load_font(candidates: list[str], size: int, index: int = 0):
    for path in candidates:
        try:
            font = ImageFont.truetype(path, size, index=index)
            # Skip variable-font defaults that render far too thin/thick.
            face = font.getname()[1].lower()
            if "thin" in face or "light" in face:
                continue
            return font
        except (OSError, IOError):
            continue
    raise SystemExit(f"No usable font for size {size} among: {candidates}")


# Windows' Noto Sans KR ships as a variable font whose default weight is Thin,
# so prefer the dedicated Bold/Regular files and fall back to Malgun Gothic.
KR_BOLD = font_candidates("NotoSansKR-Bold.ttf", "malgunbd.ttf", "NanumGothicBold.ttf", "NotoSansKR-VF.ttf")
KR_REGULAR = font_candidates("NotoSansKR-Regular.ttf", "malgun.ttf", "NanumGothic.ttf", "NotoSansKR-VF.ttf")
LATIN_BOLD = font_candidates("arialbd.ttf", "Inter-Bold.ttf", "DejaVuSans-Bold.ttf")
LATIN_REGULAR = font_candidates("arial.ttf", "Inter-Regular.ttf", "DejaVuSans.ttf")
SERIF_ITALIC = font_candidates("georgiai.ttf", "DejaVuSerif-Italic.ttf")


def lerp_color(c1: tuple, c2: tuple, t: float) -> tuple:
    return tuple(round(a + (b - a) * t) for a, b in zip(c1, c2))


def diagonal_gradient(width: int, height: int, stops: list[tuple[float, tuple]]) -> Image.Image:
    """Render a diagonal linear gradient matching the SVG background."""
    # Render at reduced size then upscale: gradient is smooth, so this is cheap
    # and looks identical once upscaled.
    small_w, small_h = 300, 158
    img = Image.new("RGB", (small_w, small_h))
    px = img.load()
    for y in range(small_h):
        for x in range(small_w):
            t = (x / (small_w - 1) * 0.7 + y / (small_h - 1) * 0.3)
            for i in range(len(stops) - 1):
                o1, c1 = stops[i]
                o2, c2 = stops[i + 1]
                if o1 <= t <= o2:
                    local = 0.0 if o2 == o1 else (t - o1) / (o2 - o1)
                    px[x, y] = lerp_color(c1, c2, local)
                    break
    return img.resize((width, height), Image.BILINEAR)


def horizontal_gradient_text(draw: ImageDraw.ImageDraw, xy, text, font, stops):
    """Draw text filled with a horizontal multi-stop gradient (like the SVG)."""
    x, y = xy
    bbox = draw.textbbox((0, 0), text, font=font)
    w = bbox[2] - bbox[0]
    h = bbox[3] - bbox[1]
    mask = Image.new("L", (w + 8, h + 8), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.text((-bbox[0] + 4, -bbox[1] + 4), text, font=font, fill=255)
    gradient = Image.new("RGB", (w + 8, h + 8))
    gpx = gradient.load()
    for gx in range(w + 8):
        t = gx / max(1, w + 7)
        for i in range(len(stops) - 1):
            o1, c1 = stops[i]
            o2, c2 = stops[i + 1]
            if o1 <= t <= o2:
                local = 0.0 if o2 == o1 else (t - o1) / (o2 - o1)
                color = lerp_color(c1, c2, local)
                for gy in range(h + 8):
                    gpx[gx, gy] = color
                break
    return mask, gradient, (x - 4, y - 4)


def draw_tracked_text(draw, xy, text, font, fill, tracking):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + tracking


def draw_logo(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float):
    """ASTRA mark: two folded ribbon paths, white + blue (from og-image.svg)."""
    path1 = [(3.5, 5.7), (5.4, 3.8), (20.3, 3.8), (28.1, 15.4), (24.0, 20.5),
             (17.6, 11.3), (11.1, 11.3), (11.1, 21.1), (3.5, 21.1)]
    path2 = [(28.9, 26.8), (27.0, 28.6), (12.2, 28.6), (4.3, 17.0), (8.4, 11.9),
             (14.9, 21.1), (21.3, 21.1), (21.3, 11.3), (28.9, 11.3)]

    def transform(points):
        return [(cx + (px - 16.2) * scale, cy + (py - 16.2) * scale) for px, py in points]

    draw.polygon(transform(path1), fill=(255, 255, 255))
    draw.polygon(transform(path2), fill=(158, 183, 238))


def text_top(draw: ImageDraw.ImageDraw, xy, text, font):
    """Return (x, top) for text whose SVG baseline sits at xy[1]."""
    bbox = draw.textbbox(xy, text, font=font, anchor="ls")
    return xy[0], bbox[1]


def main() -> None:
    bg_stops = [(0.0, (4, 11, 26)), (0.55, (7, 22, 52)), (1.0, (29, 68, 143))]
    img = diagonal_gradient(WIDTH, HEIGHT, bg_stops).convert("RGBA")
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)

    # Decorative concentric circles (right side)
    ring_color = (158, 183, 238, 71)  # ~0.28 opacity
    for r in (190, 150, 110):
        odraw.ellipse([1010 - r, 315 - r, 1010 + r, 315 + r], outline=ring_color, width=2)

    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    draw_logo(draw, 1010, 315, 2.2)

    # --- Text block: smaller type, wider tracking, generous line spacing ---
    LEFT = 90
    label_font = load_font(KR_REGULAR, 21)
    headline_font = load_font(KR_BOLD, 52)
    astra_font = load_font(LATIN_BOLD, 72)
    sub_font = load_font(KR_REGULAR, 24)
    tag_font = load_font(SERIF_ITALIC, 34)

    def baseline(top: float, font, sample: str) -> float:
        bbox = draw.textbbox((0, 0), sample, font=font, anchor="ls")
        return top - bbox[1]

    def draw_tracked(xy, text, font, fill, tracking):
        x0, y0 = xy
        for ch in text:
            draw.text((x0, y0), ch, font=font, fill=fill)
            x0 += draw.textlength(ch, font=font) + tracking

    # Eyebrow: "ASTRA / 수능 수학 콘텐츠 제작" (Latin + Korean, tracked out)
    eyebrow_top = 118
    eyebrow_base = baseline(eyebrow_top, label_font, "수")
    eyebrow_latin = load_font(LATIN_REGULAR, 21)
    label_latin = "ASTRA / "
    label_kr = "수능 수학 콘텐츠 제작"
    x = LEFT
    for ch in label_latin:
        draw.text((x, eyebrow_base), ch, font=eyebrow_latin, fill=(205, 219, 255), anchor="ls")
        x += draw.textlength(ch, font=eyebrow_latin) + 8
    for ch in label_kr:
        draw.text((x, eyebrow_base), ch, font=label_font, fill=(205, 219, 255), anchor="ls")
        x += draw.textlength(ch, font=label_font) + 8

    # Headline (Korean, bold) — comfortable gap below the eyebrow
    headline = "수학 콘텐츠의 새로운 기준,"
    headline_top = 168
    headline_base = baseline(headline_top, headline_font, headline)
    draw.text((LEFT, headline_base), headline, font=headline_font, fill=(255, 255, 255), anchor="ls")

    # "ASTRA" with horizontal gradient fill, clear space below the headline
    accent_stops = [(0.0, (255, 255, 255)), (0.55, (188, 210, 255)), (1.0, (138, 228, 255))]
    astra_top = 238
    astra_base = baseline(astra_top, astra_font, "ASTRA")
    mask, gradient, pos = horizontal_gradient_text(draw, (LEFT, astra_base), "ASTRA", astra_font, accent_stops)
    img.paste(gradient, pos, mask)
    draw = ImageDraw.Draw(img)

    # Subtitle (Korean, regular) — two short lines, relaxed line height
    subtitle_lines = ["기획 · 출제 · 검수 · 납품까지", "하나의 흐름으로 제작합니다."]
    sub_top = 368
    line_h = 38
    for i, line in enumerate(subtitle_lines):
        sub_base = baseline(sub_top + i * line_h, sub_font, line)
        draw.text((LEFT, sub_base), line, font=sub_font, fill=(194, 209, 242), anchor="ls")

    # Tagline (Latin italic serif)
    tag_top = 478
    tag_base = baseline(tag_top, tag_font, "Be the next, ad astra")
    draw.text((LEFT, tag_base), "Be the next, ad astra", font=tag_font, fill=(138, 228, 255), anchor="ls")

    img.convert("RGB").save(OUTPUT, format="PNG", optimize=True)
    print(f"Wrote {OUTPUT} ({WIDTH}x{HEIGHT})")


if __name__ == "__main__":
    main()
