import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from io import BytesIO
from PIL import Image
import previews

ITEM = "20089f30-14f4-4a59-a939-5eeacf66b18b"
PROFILE = {"handle":"birch","displayName":"Birch <Studio>","bio":"A & B","coverUrl":None,
           "avatarUrl":None,"catalog":[ITEM],"items":[{"id":ITEM,"name":"Cloak","textureUrl":"art"}]}


class Previews(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        (root/"partners").mkdir()
        (root/"partners/index.html").write_text('<html><head><title>Old</title><meta property="og:title" content="Old"></head><body>app</body></html>')
        self.enterContext(patch.object(previews,"DIST",root))
        self.data=self.enterContext(patch.object(previews,"public_read",return_value=json.dumps(PROFILE).encode()))
        self.enterContext(patch.object(previews,"image",return_value=Image.new("RGB",(64,32),"#b80887")))
        previews.rendered.cache_clear()

    def test_share_metadata(self):
        _,_,card=previews.serve("/@birch","item="+ITEM)
        self.assertEqual(card.count(b'property="og:title"'),1)
        self.assertIn((b"/@birch?item="+ITEM.encode()),card)
        self.assertNotIn(b'og:description',card)
        _,_,meta=previews.serve("/@birch","")
        self.assertIn(b"Birch &lt;Studio&gt;",meta)
        self.assertIn(b"A &amp; B",meta)
        self.assertEqual(Image.open(BytesIO(previews.serve("/social/p/birch/profile.jpg","")[2])).size,(1200,500))
        self.assertEqual(Image.open(BytesIO(previews.serve("/social/p/birch/"+ITEM+".jpg","")[2])).size,(1200,630))

    def test_withdrawal_overrides_cached_art(self):
        path="/social/p/birch/"+ITEM+".jpg"
        self.assertEqual(previews.serve(path,"")[0],200)
        self.data.return_value=json.dumps(dict(PROFILE,catalog=[])).encode()
        self.assertEqual(previews.serve(path,"")[0],404)
        self.assertEqual(previews.serve("/@birch","item="+ITEM)[0],404)

    def test_media_must_be_public_art(self):
        for url in ["https://elsewhere.example/a","/v1/partner/profile","/v1/partners/media/../secret"]:
            with self.assertRaises(ValueError):
                real_image(url)

    def test_pack_uses_the_public_player_page(self):
        self.data.return_value=b"<head><title>Pack</title></head><body><h1>Sky &amp; Sea</h1></body>"
        status,_,html=previews.serve("/share/pack/ABCD2345","")
        self.assertEqual(status,200)
        self.assertIn(b'Sky &amp; Sea',html)
        self.assertIn(b'shared-modpack.jpg',html)
        self.data.assert_called_once_with("/minecraft/share/pack/ABCD2345",2*1024*1024)


real_image=previews.image
