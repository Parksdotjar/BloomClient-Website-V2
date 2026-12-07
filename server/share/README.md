# Website link previews

Static entries use the route metadata in `scripts/site-metadata.mjs` and the committed 1200 × 630 JPEGs in `public/social/cards`. To regenerate them, run `node scripts/generate-social-cards.mjs` with Playwright installed or set `PLAYWRIGHT_MODULE` to its local module path. `CHROME_PATH` can select an existing Chrome installation.

Partner links serve the same published page shell to people and crawlers. The responder reads the public partner record and the public media endpoint. It matches cosmetic IDs to the partner's published catalog, applies the website's atlas UVs and uses the partner's banner and avatar crop. Profile previews are 1200 × 500. A record revision changes the image URL. The renderer caches up to 48 images per worker and checks publication again before serving one. Private Replay, account, ticket and Studio pages use static artwork.

On the website host install the distro packages `gunicorn` and `python3-pil`, copy this directory to `/opt/delight-share-previews`, install the supplied systemd unit, and start it. The default upstream is the anonymous local API at port 8110. The responder reads deployed HTML from `/opt/bloom-website/dist`. Install `deploy/share-previews.caddy` beside the production Caddyfile and import it before the public pack route. Preserve the deployment's account and API proxy configuration. Public pack unfurls read the original player page, including its published/paused decision.

For local checks set `SHARE_DIST` to the absolute Vite build directory and `SHARE_PUBLIC_API` to an anonymous service. Run `python -m unittest discover -s server/share` with Pillow installed.
