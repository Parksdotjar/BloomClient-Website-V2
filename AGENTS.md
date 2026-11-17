# Delight Client Website Assistant Rules

- Read `DESIGN.md` and `UI_CHANGE_HISTORY.md` before changing the website.
- Match the user's portfolio screenshots and sibling `subscribetoparks.com` source closely: locally bundled DM Sans, `#0c0c0c` canvas, 1180px framed composition, vertical corner navigation, static margin grids/hatching, and cut-corner controls. This latest request supersedes the oversized masthead, Instrument Sans, literal OLED-black canvas, and earlier ban on static texture patterns.
- Use the user-supplied Delight wing logo and original Home screenshot. The user explicitly removed all interactive homepage previews; do not restore embeds, sample-data captions, Reset controls, or try-it instructions. Never redraw the logo, generate fake launcher UI, or substitute Minecraft artwork.
- Keep wording direct. Do not add slogans, fake rankings, testimonials, statistics, lore, Minecraft jokes, or captions that restate visible content.
- Every visible button and link must have a real destination. Do not expose Sign in until Delight account OAuth works end to end.
- Keep restrained Delight blue within the portfolio's dark neutral palette. Static CSS grids, dots, hatching, and masks are allowed only as noninteractive presentation. No hover lift, card scaling, glows, CSS particles, parallax, or decorative animation.
- Preserve account, ticket, publishing, approval, and API behavior; a visual match does not authorize replacing working systems. Native app behavior remains unchanged.
- Preserve open space. Do not fill unused areas with badges, icons, feature cards, or repeated brand copy.
- Run `npm test` and `npm run build` before handoff.
