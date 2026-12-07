"""Anonymous share-page responder. Read only published records and verified media paths."""
from functools import lru_cache
from hashlib import sha256
from html import escape, unescape
from io import BytesIO
import json
import os
from pathlib import Path
import re
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler
from PIL import Image
from artwork import render

ORIGIN = "https://delightproductions.org"
API = os.environ.get("SHARE_PUBLIC_API", "http://127.0.0.1:8110").rstrip("/")
DIST = Path(os.environ.get("SHARE_DIST", "/opt/bloom-website/dist"))
HANDLE = r"[a-z0-9][a-z0-9_-]{0,31}"
UUID = r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}"
MEDIA = re.compile(r"/v1/partners/(?:media/[a-f0-9]{64}|assets/"+UUID+"/"+UUID+r"/cape)")
Image.MAX_IMAGE_PIXELS = 12_000_000


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def public_read(path, limit):
    with build_opener(NoRedirect).open(API + path, timeout=4) as res:
        body = res.read(limit+1)
        if len(body)>limit:
            raise ValueError("Oversized public record")
        return body


def image(url):
    ref = urlsplit(url)
    if ref.netloc and ref.netloc not in ("api.north.bloomclient.org","delightproductions.org"):
        raise ValueError("Unsupported media host")
    path = ref.path.removeprefix("/minecraft")
    if not MEDIA.fullmatch(path):
        raise ValueError("Unsupported media path")
    src = Image.open(BytesIO(public_read(path, 8*1024*1024)))
    if src.width*src.height > Image.MAX_IMAGE_PIXELS:
        raise ValueError("Oversized image")
    return src


def tags(html, title, desc, url, art, alt, height=630):
    # Keep the current deployed page shell and assets; replace its head metadata only.
    head, body = html.split("</head>",1)
    head = re.sub(r'<meta\b[^>]*(?:property="og:[^"]+"|name="(?:twitter:[^"]+|description)")[^>]*>|<link\b[^>]*rel="canonical"[^>]*>',"",head,flags=re.I)
    head = re.sub(r"<title>.*?</title>",lambda _: "<title>"+escape(title)+"</title>",head,flags=re.I|re.S)
    meta = {"og:type":"website","og:site_name":"Delight Productions","og:title":title,"og:url":url,
            "og:image":art,"og:image:alt":alt,"og:image:type":"image/jpeg","og:image:width":"1200","og:image:height":str(height),
            "twitter:card":"summary_large_image","twitter:title":title,"twitter:image":art,"twitter:image:alt":alt}
    if desc:
        meta.update({"description":desc,"og:description":desc,"twitter:description":desc})
    lines = [f'<link rel="canonical" href="{escape(url,quote=True)}">']
    for key,value in meta.items():
        attr = "property" if key.startswith("og:") else "name"
        lines.append(f'<meta {attr}="{key}" content="{escape(value,quote=True)}">')
    return (head+"\n"+"\n".join(lines)+"\n</head>"+body).encode()


@lru_cache(maxsize=48)
def rendered(record, item_id):
    profile = json.loads(record)
    item = next((i for i in profile["items"] if i["id"]==item_id),None)
    return render(profile,item,image)


def serve(path, query):
    # The player service decides whether a pack is public or paused.
    if re.fullmatch(r"/share/pack/[23456789A-HJ-NP-Z]{8}/?",path):
        try:
            html = public_read("/minecraft"+path.rstrip("/"), 2*1024*1024).decode()
        except HTTPError as exc:
            return exc.code,"text/html; charset=utf-8",exc.read(2*1024*1024)
        heading = re.search(r"<h1>([^<]+)</h1>",html)
        byline = re.search(r'<p class="byline">([^<]+)</p>',html)
        return 200,"text/html; charset=utf-8",tags(html,unescape(heading[1]) if heading else "Shared modpack",
            unescape(byline[1]) if byline else "",ORIGIN+path.rstrip("/"),ORIGIN+"/social/cards/shared-modpack.jpg","Shared modpack in Delight Launcher")
    is_image = path.startswith("/social/p/")
    match = re.fullmatch(r"/social/p/("+HANDLE+r")/(profile|"+UUID+r")\.jpg",path,re.I) if is_image else re.fullmatch(r"/@("+HANDLE+r")/?",path,re.I)
    if not match:
        return 404,"text/plain",b"Not found"
    handle = match[1].lower()
    item_id = match[2] if is_image else parse_qs(query,keep_blank_values=True).get("item",[None])[0]
    if is_image and item_id=="profile":
        item_id=None
    shell = None if is_image else (DIST/"partners/index.html").read_text(encoding="utf-8")
    try:
        profile = json.loads(public_read("/v1/partners/"+handle, 3*1024*1024))
    except HTTPError as exc:
        if exc.code!=404: raise
        profile=None
    item = None
    if item_id is not None and profile:
        item = next((i for i in profile["items"] if i["id"]==item_id.lower() and i["id"] in profile["catalog"]),None)
    if not profile or item_id is not None and not item:
        if is_image:
            return 404,"text/plain",b"Preview unavailable"
        return 404,"text/html; charset=utf-8",tags(shell,"Partner page unavailable","","https://delightproductions.org/partners/",ORIGIN+"/social/cards/partners.jpg","Partners")
    record = json.dumps(profile,sort_keys=True,separators=(",",":"))
    if is_image:
        return 200,"image/jpeg",rendered(record,item["id"] if item else None)
    canonical = ORIGIN+"/@"+handle+("?item="+item["id"] if item else "")
    rev = sha256(record.encode()).hexdigest()[:16]
    art = ORIGIN+"/social/p/"+handle+"/"+(item["id"] if item else "profile")+".jpg?v=2-"+rev
    name = item["name"] if item else profile["displayName"]
    return 200,"text/html; charset=utf-8",tags(shell,name,"" if item else profile.get("bio",""),canonical,art,name+" cape" if item else name+" partner banner",630 if item else 500)


def application(env,start):
    path = env["PATH_INFO"]
    if env["REQUEST_METHOD"] not in ("GET","HEAD"):
        start("405 Method Not Allowed",[("Allow","GET, HEAD")])
        return []
    try:
        code,kind,body = serve(path,env.get("QUERY_STRING",""))
    except (OSError,ValueError,KeyError,Image.DecompressionBombError):
        code,kind,body = 503,"text/plain",b"Preview temporarily unavailable"
        if re.fullmatch(r"/@"+HANDLE+r"/?",path,re.I):
            # The browser can still open the catalog during an upstream outage.
            kind,body = "text/html; charset=utf-8",(DIST/"partners/index.html").read_bytes()
    from http import HTTPStatus
    status = f"{code} {HTTPStatus(code).phrase}"
    start(status,[("Content-Type",kind),("Content-Length",str(len(body))),("Cache-Control","public, max-age=60" if code==200 else "no-store")])
    return [] if env["REQUEST_METHOD"]=="HEAD" else [body]
