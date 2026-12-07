"""Render public partner artwork at social-card size using the website's approved crops."""
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

SIZE = (1200, 630)
FONT = Path(__file__).with_name("dm-sans.ttf")


def font(size, weight):
    face = ImageFont.truetype(str(FONT), size)
    axes = face.get_variation_axes()
    face.set_variation_by_axes([weight if a["name"] == b"Weight" else a["default"] for a in axes])
    return face


def fitted(draw, text, face, width):
    text = " ".join(text.split())[:300]
    # Keep the full bio in the page metadata. Skip missing glyphs in the raster.
    missing = bytes(face.getmask("\uffff"))
    text = "".join(ch for ch in text if ch.isascii() or bytes(face.getmask(ch)) != missing).rstrip()
    if draw.textlength(text, font=face) <= width:
        return text
    while text and draw.textlength(text + "…", font=face) > width:
        text = text[:-1]
    return text.rstrip() + "…"


def photo(source, size, crop):
    point = tuple(max(0, min(1, float(crop.get(k, 50)) / 100)) for k in ("x", "y"))
    zoom = max(1, min(3, float(crop.get("zoom", 1))))
    w, h = size
    scaled = ImageOps.fit(source.convert("RGBA"), (round(w * zoom), round(h * zoom)), centering=point)
    x, y = (round((a - b) * p) for a, b, p in zip(scaled.size, size, point))
    return scaled.crop((x, y, x+w, y+h))


def round_paste(canvas, layer, xy, radius):
    mask = Image.new("L", layer.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, layer.width-1, layer.height-1), radius, fill=255)
    canvas.paste(layer, xy, mask)


def render(profile, item, read_image):
    height = 630 if item else 500
    canvas = Image.new("RGB", (1200, height), "#111112")
    layer = Image.new("RGB", (1168, height-32), "#242326")
    if item:
        atlas = read_image(item["textureUrl"]).convert("RGBA")
        # Same 10 x 16 back face and one-pixel UV inset as the site's catalog tile.
        sx, sy = atlas.width / 64, atlas.height / 32
        face = atlas.crop((round(sx), round(sy), round(11*sx), round(17*sy)))
        face = face.resize((292, 468), Image.Resampling.NEAREST).rotate(-5, Image.Resampling.BICUBIC, expand=True)
        layer.paste(face, ((layer.width-face.width)//2, (layer.height-face.height)//2), face)
    else:
        if profile.get("coverUrl"):
            layer = photo(read_image(profile["coverUrl"]), layer.size, profile.get("coverCrop") or {}).convert("RGB")
        fade = Image.new("L", (1, layer.height))
        fade.putdata([round(239*max(0, (y/layer.height-.25)/.75)**1.4) for y in range(layer.height)])
        layer.paste((9, 8, 10), (0, 0, *layer.size), fade.resize(layer.size))
        avatar = Image.new("RGB", (108,108), "#39373e")
        draw = ImageDraw.Draw(layer)
        name = profile.get("displayName") or profile["handle"]
        if profile.get("avatarUrl"):
            avatar = photo(read_image(profile["avatarUrl"]), avatar.size, profile.get("avatarCrop") or {})
        else:
            ImageDraw.Draw(avatar).text((54,54), name[:1].upper(), font=font(53,650), fill="white", anchor="mm")
        round_paste(layer, avatar, (32,layer.height-136), 22)
        title, body = font(48,700), font(28,450)
        bio = profile.get("bio","")
        draw.text((164,layer.height-(132 if bio else 114)), fitted(draw,name,title,960), font=title, fill="#ffffff", anchor="lt")
        if bio:
            draw.text((165,layer.height-69), fitted(draw,bio,body,958), font=body, fill="#e4e1e4",anchor="lt")
    round_paste(canvas,layer,(16,16),34)
    result = BytesIO()
    canvas.save(result,format="JPEG",quality=90,optimize=True)
    return result.getvalue()
