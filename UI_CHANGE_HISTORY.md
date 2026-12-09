# Bloom Client Website UI History

## December 2, 2026 — Hover exit and Community action labels

On December 2 Parks reported a single flash as the black button fill retracted and blank Discord buttons on the first Community visit. The primary action now keeps one painted background throughout the exit, and Community actions have readable labels before interaction. Confirmed a monotonic exit in 31 rendered frames in the shared preview and verified all three Community controls on fresh desktop and mobile loads. All 86 tests and the Vite build passed. Available in the local preview pending review.

## December 2, 2026 — Rounded interactions and page coverage

Parks flagged the text chevron in the launcher project picker, requested rounded corners in the page transition and a circular download hover, and reported white pixels on the black button corners. Replaced text arrows with stroke icons, flattened the settled dark button face, and synchronized rounding with page scale in native and fallback navigation. Restored missing destinations to the fallback. Corrected cascade order across Vite entries, sign-in provider recovery and remaining controls in the changelog, account, support and Replay pages. Parks's follow-up screenshot exposed a one-pixel pale line during expansion. Switched to one opaque background for the button and checked the covered perimeter in 168 Edge frames across four display-scale and zoom settings. The mobile account menu also now fits the viewport. Verified locally with real browser captures in review-20261202-2200. Publication awaits Parks’s review.

## December 2, 2026 — Site-wide local redesign

Parks approved three concepts and retired the technical framing, hatching, edge labels and cut-corner direction. Implemented local website presentation across marketing, accounts, support, Replay and connection pages. Review images and checks are in review-20261202-2150. Publication requires separate approval after screenshot review.

## November 25, 2026 — Catalog screenshot hover

Delight Client and Delight Studio screenshots zoom to 106% on hover or keyboard focus and return to their original size after exit. The card, gradient, title, description, and action stay in place. Touch and reduced-motion checks remain still.

All 86 tests and the build passed. Verified both cards locally and on delightproductions.org. Published the catalog stylesheet and updated its homepage reference. Rollback copy is at `/opt/bloom-backups/catalog-hover.EfLLKSNI/index.html.before`.

## November 24, 2026 — Replay edge labels

Replay uses the dashboard’s bold, faded vertical lettering in both outer margins. Studio reads “Replay Studio” across its tabs. The library, channels and tutorial pages read “Replay.” Labels follow the site’s existing wide-screen breakpoint.

## November 24, 2026 — Transitions into Replay Studio

The account menu opens `/replay/studio/` as a separate page. The library, channel and account dashboard can now use the shared page transition into Studio. Studio tabs still switch in place. Existing `/replay/home/#studio` bookmarks retain their section and sign-in return address.

The Replay shell loads the transition setup after its stylesheets. The compatibility animation keeps the outgoing page’s linked stylesheets so they can load under Replay’s content security policy. Reduced motion opens Studio immediately.

Verified the live account-menu transition from Dashboard, the tutorial library and a channel page in fresh Chromium sessions with isolated account data. The native animation and compatibility animation both played, and reduced-motion navigation skipped both. All 86 tests passed.

## November 24, 2026 — Replay Studio dashboard

Replay Studio uses the Delight account dashboard’s sidebar, active marker, section dividers, settings rows and cut-corner controls. Overview shows the signed-in channel and its publishing access. Content, Customize and Upload open in the same workspace. Customize previews the channel’s banner and avatar, and the owner’s publishing section links to creator invitations.

Deployed to delightproductions.org. The public Replay page and its ten bundled assets matched the production build. At 1360px and 390px the Overview sections and rows matched the account dashboard’s dimensions. At 320px descriptions wrapped without horizontal overflow. Browser checks exercised the deployed interface with isolated account data, and all 85 repository tests passed.

## November 24, 2026 — Replay profile banner and navigation

The avatar, display name and handle sit over the banner’s lower-left corner on desktop and mobile. The same banner layout appears in Studio’s channel preview. A circular vignette starts at 65% black in the corner and fades uniformly to transparent. Its position and size are independent of the channel name.

The account dropdown holds Tutorial library and Replay Studio. Open Customize in Studio to edit the channel. The Replay wing and wordmark also open the feed. Removed the persistent three-link bar and the duplicate Studio shortcut from channel options.

## Delight Replay tutorial workspace

The Replay feed and channel pages at `/replay/@handle/` are available to every signed-in account. Desktop channel headers pair the banner with an avatar and identity panel across a vertical divider. The two stack on phones. The channel menu holds sharing and the channel owner's Studio shortcut.

The account menu opens Dashboard, Replay Studio, and Replay profile. Studio groups channel customization, drafts and uploads in one workspace and previews changes using the channel's own layout. Uploads are in limited beta. Parks manages invitations in the owner dashboard after signing in with the bound Google account.

Deployed to delightproductions.org on November 24, 2026. All 85 website tests and the production build passed. The deployed API image passed eight isolated permission and OAuth tests. Production rejected anonymous grant and upload requests, and the Google sign-in flow opened with the Delight callback. The public Replay files match the build, and the old Bloom links redirect to the matching Delight page. The website rollback is in `/opt/bloom-backups/replay-web-20261124-104035-dqkfgX`. The API rollback image is `bloom-minecraft-api:before-replay-studio-3rcx8pww`.

The live Parks profile and Studio customization loaded in the existing browser session. The owner upload gate required a new Google sign-in. Google reached account selection, and the sign-in window expired before a selection was made. Opening Owner dashboard → Replay uploads starts a fresh check. Replay and Owner page responses now revalidate cached shells on navigation.

## November 22, 2026 — Project catalog and account row

- Made the homepage account row one Dashboard link and removed the project screenshot blur and hover zoom.
- Matched Downloads and Account to the other hamburger links' cube flip on the homepage and Downloads page.
- Published the reviewed homepage and Downloads changes to delightproductions.org. All 75 tests and the build passed. Live Chromium checks confirmed that both images stay sharp at 390px, the account heading opens the Dashboard flow on tap, and Downloads and Account flip on hover on both updated pages. Rollback files are in `/opt/bloom-backups/delight-catalog-20261123-032945`.

## November 22, 2026 — Current Delight launcher screenshot

- Updated the screenshot shared by the Delight Client catalog card and product hero with Parks's real capture of the redesigned Home screen.

## November 17, 2026 — Delight Client rebrand

- Parks requested a rename to Delight Client because an unrelated hacked Minecraft client uses the former Bloom Client name. The top-of-Home notice explains that there is no affiliation and that cheating is outside this project's intent.
- Use the supplied wing logo for Home, shared branding, favicon and share preview. Updated page titles, metadata, account/support messages and legal-page name references. Static Home outlines now derive from the wing rather than the obsolete flower masks.
- Preserved functional links, existing domain, published installer filenames, persistence, API contracts, transitions, native applications and historical published content. The original launcher screenshot remains authentic.
- Requested name/logo are explicit user direction; notice placement and styling are implemented for review, not recorded as visual approval.
- Verification: 75 website tests and the isolated content API test pass; both website builds pass. Reviewed desktop and 390px/320px layouts, the portfolio Apps filter, and the 1200×630 share image. Published November 17, 2026: GitHub main commit `92d3d06` follows the verified production-source baseline `61b936b`. All 52 new static files were verified on the VPS; 59 existing Admin files were preserved. Rollback: `/opt/bloom-backups/delight-rebrand-20261117-185112`. Live Home and portfolio checks confirm the name, notice and original supplied logo. Account and ticket endpoints retain their anonymous 401 guards; the changelog endpoint returns 200.

## November 10, 2026 — Subtle account stack motion and flush profile photo

- Removed the padding around the trigger photo; its square crop now fills the inner height and meets the top, bottom and left border.
- Added one reversible Motion timeline for the menu and its identity/dashboard/session groups. Open takes 280ms, close 220ms; movement is limited to 4–10px within a panel that shifts 6px and scales 1.5%.
- Closing immediately disables menu interaction, restores focus where needed and waits for the exit before hiding. Interrupted animations retain their current frame; reduced motion and page restoration settle cleanly. Excluded the account menu from the shared panel animator.
- Limit `pageshow` resets to persisted history restoration, preventing a late initial event from closing a newly opened menu. Once a destination is selected, prevent reopening the outgoing menu before the navigation snapshot. Both cases have regression coverage.
- Account navigation completes the menu exit before using the existing page-transition handoff. Authentication, owner gating, real profile images, button hover and page-transition source files remain unchanged.
- Verification: all 75 tests and production build pass, including interrupted close/reopen, stale callbacks, reduced motion, page restoration and navigation after exit. Desktop and 320px browser checks confirm a 38px square photo with only the existing 1px border around it, menu bounds, keyboard dismissal and Dashboard arrival. The local in-app browser logged a native ViewTransition opt-in warning during navigation; transition source hashes and their regression checks remain unchanged.
- Final build deployed with rollback `/opt/bloom-backups/editorial-20261110-234109` (initial rollout also preserved at `/opt/bloom-backups/editorial-20261110-233753`). All 70 packaged files and 15 live entrypoints match, with unchanged browser Admin and intact private API guards. Live Home loads the updated assets. Authenticated visual checks used the isolated sample account, including opening the menu after navigation completed.

## November 10, 2026 — Grouped account menu and square profile photo

- Implemented the selected Grouped stack preview with separate dashboard and account-action groups, dotted dividers, roomier rows and restrained hover/focus feedback.
- The trigger uses the account's real profile image with square corners and its display name. Cached account previews use the same shape; initials are only the existing fallback for an account without an image.
- Kept owner permission checks, real destinations, switch/sign-out handlers and menu keyboard behavior. Updated Lucide enhancement for the nested action buttons. The local owner fixture can supply a sample image through `BLOOM_FIXTURE_AVATAR`.
- Page transitions, button fills and lower-page interactions are unchanged.
- Verification: all 72 tests and the production build pass. Browser review confirms the supplied image renders square, both nested session-action icons remain Lucide, keyboard End/Escape work, owner/member menus keep the correct destinations, and 390px/320px layouts stay within the viewport. Authenticated checks used the isolated local fixture; its flower image is sample data only.
- Published with rollback `/opt/bloom-backups/editorial-20261110-233011`. All 70 packaged files and 15 live entrypoints verify, including unchanged browser Admin; account/content endpoints and private API guards remain intact. Live Home loads the new shared stylesheet. Transition and pixel-fill source hashes are unchanged.

## November 10, 2026 — Selected Home interactions

- Combined the selected Expanding stack and Sliding partition in the lower Home sections. Moved the capability introduction beside its list and aligned the project section with the same column rule. Kept factual content, real destinations and the full existing hero unchanged.
- Added first-to-last letter pressure with per-letter ease-out and restrained destination ink. Fixed glyph widths prevent layout shifts; the capability list keeps constant height during row changes. Mobile stacks the introductions above the controls.
- Preserved native project navigation, keyboard focus, touch activation and reduced-motion behavior. Guarded rapid reversals, stationary-pointer row crossings, font changes and BFCache restoration. Page-transition and pixel button source files remain byte-identical.
- All 72 tests and the website production build pass. Reviewed desktop, 390px and 320px layouts, keyboard selection, constant list height and native project navigation. Reduced motion, stationary-pointer crossings and stale completions are covered by regression tests. Existing browser Admin matches its deployed bundle and is included unchanged.
- Deployed with rollback `/opt/bloom-backups/editorial-20261110-230559`. All 70 packaged files and 15 live entrypoints verify; account/content endpoints and private API guards remain intact. Live Home confirms expanded content, the moving divider and no horizontal overflow. Saved a screenshot of the deployed result. Browser review used Chromium; the protected Firefox-compatible transitions remain unchanged.

## November 10, 2026 — Frame notifications, connected navigation and jump brackets

- Implemented the user's selected ideas 1, 3 and 6. Notifications open from and retract into the bottom frame; Dashboard and Owner selection traces into the heading rule; version/legal/features jumps briefly bracket the destination heading.
- Preserved existing messages, live-region semantics, immediate tab changes, focus, native links, filtering, clipboard fallback and ticket/account behavior. Repeated interactions cancel old motion, and stale completions cannot hide newer feedback. Reduced motion uses immediate or stationary feedback.
- Kept header artwork, page geometry and pixel button fills unchanged. Both protected page-transition asset hashes remain identical.
- Verification: all 67 tests and production build pass. Local browser review covers real profile-save feedback, long error wrapping at 390px, Dashboard/Owner navigation, Changelog mobile jumps and legal desktop jumps. Motion inspector checks verify real intermediate clip/path/bracket frames. The temporary review pages are excluded by the final clean build.
- Published with rollback `/opt/bloom-backups/editorial-20261110-213438`. All 68 deployed files and 15 live entrypoints verify; account/content endpoints and private API guards remain intact. Live Changelog confirms destination focus/brackets and the copy notification. Browser inspection used Chromium; reduced motion and interrupted interaction paths are covered by regression tests. Existing Firefox-compatible page transitions are unchanged.

## November 10, 2026 — Coarse pixel edge on action fills

- Kept the same expanding/retracting circular wave, entry point, S curve and 500/380ms timings. Replaced the smooth disk edge with 8px cells and a narrow, deterministic noisy band; normal Download buttons have about 28 columns of pixels.
- Cells switch cleanly and stay filled behind the wave. The end state remains fully black with white text/icons, no gaps and no pale border. Reversals preserve the grid and current progress.
- One Motion value animation advances coverage per active control; no individual cell animations or idle render loop. DOM presentation cells preserve existing page snapshots, forms, hit targets and accessible names.
- Verification: all 59 tests and build pass. Controlled browser playback shows 63/174 cells at 225ms and full 174/174 coverage at completion; exit clears every cell. Desktop/mobile checks pass. Excluded decorative cells from UI icon scans, and removed the local-only inspector before publishing. Transition asset hashes remain unchanged. Deployed with rollback `/opt/bloom-backups/editorial-20261110-211214`; all 68 files and 15 live entrypoints verify, with API guards intact. Live Home confirms 8px cells, complete coverage and the original download destination.

## November 10, 2026 — Continuous fill and exact black/white inversion

- Reproduced the instant switch in Chromium: at 200ms, matrix(0) → scale(1) keyframes already painted the full end state. Normalize current transforms to matching scale() keyframes so browsers interpolate continuously, including reversals.
- Use a smooth S curve and exact white/black base colors. Clip the completed button composition once to remove the pale antialiased border seam; retain a keyboard-only inset focus outline.
- Browser frame inspection now shows scale .252116 at 200ms, .887614 at 350ms and 1 at 500ms. CSS inspection confirms #ffffff faces and #000000 foreground under the white difference layer; the full-fill screenshot has a black face and no pale seam. The screenshot service resizes/compresses captures, so exact output pixel colors are not used as a pass criterion. Added a computed-matrix regression check.
- Verification: all 59 tests and build pass. The local frame-inspection harness is removed by the final build and excluded from deployment. Deployed with rollback `/opt/bloom-backups/editorial-20261110-202250`; all 68 files and 15 live entrypoints match, with API authorization guards intact.

## November 10, 2026 — Cursor-origin primary-action fill

- Added a smooth, mouse-entry-origin circular inversion for pale Download, Send, Save, approval and related ticket actions. The existing labels, icons, divider and hatch invert together inside each cut-corner silhouette.
- Used the existing Motion mini dependency with reversible 500ms entrance/380ms exit easing. Keyboard focus uses the center; reduced motion is immediate; touch, disabled controls, provider logos and destructive actions retain appropriate behavior.
- Preserved original controls, destinations, form hooks, dimensions and page transitions. Added regression coverage for native downloads/submission, dynamic send buttons, interrupted motion, disabled states, keyboard access and touch/reduced motion.
- Verification: all 58 tests and build pass. Browser review covers the inverted Download action with visible keyboard focus, successful isolated Dashboard reply submission and reset, and mobile Home without overflow. Transition script/style hashes are unchanged. Deployed with rollback `/opt/bloom-backups/editorial-20261110-201227`; all 68 files and 15 live entrypoints verify, with API authorization guards intact. Live Home confirms the new fill and original installer destination.

## November 10, 2026 — Official Discord and GitHub marks

- Replaced Community's hand-drawn Discord approximation with Discord's official white symbol. Replaced Team's inline GitHub approximation and the older shared GitHub mark with the current official white Invertocat.
- All four GitHub placements—Community, Team, sign-in and Dashboard connections—now reuse the exact same locally bundled asset. Versioned its URL to refresh browser caches and retained native proportions at existing icon sizes.
- Recorded official download sources and exact asset hashes in `DESIGN.md`. Audited browser Admin; it has text references but no Discord/GitHub logos. Kept page layouts, artwork, transitions, links and authentication behavior unchanged.
- Verification: all 54 tests and build pass. Reviewed desktop/mobile Community and all four GitHub placements, including isolated authenticated Dashboard connections. Official SVG bytes match the build; protected transition files are unchanged. Deployed with rollback `/opt/bloom-backups/editorial-20261110-172514`; all 68 files and 15 live entrypoints verify, with API authorization guards intact. Live Community confirms both official marks load correctly.

## November 10, 2026 — Red ticket attention mark

- Replaced the rabbit illustration in signed-out and empty ticket states with a locally bundled red warning triangle/exclamation mark, using Lucide geometry with subtle static hatching and registration lines.
- Kept text, spacing, sign-in return route, submission controls and ticket behavior intact. The illustration is decorative and hidden from assistive technology.
- Replaced the obsolete bunny-markup test with checks for the signed-out heading and working sign-in return destination.
- Verification: 54 tests and build pass. Desktop review covers guest and authenticated empty states; the empty-state action still opens the ticket form. Mobile review passes at 390px. Deployed with rollback `/opt/bloom-backups/editorial-20261110-171440`; all 67 files and 15 live entrypoints verify, and API authorization checks pass.

## November 10, 2026 — Softer mixed-pattern flower outlines

- Dimmed Home's flower outlines and added mirrored gradients that fade them more strongly toward the central reading area. Kept their crop/placement, grid and construction marks unchanged.
- Added solid, dotted, dashed, dot-dash and long-short dash contour sections through static SVG masks derived from the original flower's alpha channel. The visible artwork remains the unchanged original image with its existing edge filter.
- Kept all text/layout, other headers, page accents and transition files unchanged. No new runtime code, animation or external asset was introduced.
- Verification: 54 tests and the build pass. Desktop/mobile review and a paused compatibility crossfade show the patterned contours correctly. Byte comparisons confirm all protected files and Home markup outside the artwork unchanged; the only stylesheet change is the requested mobile flower opacity. Deployed with rollback `/opt/bloom-backups/editorial-20261110-165827`; 66 files and all 15 live entrypoints verify, with API authorization guards intact.

## November 10, 2026 — Home artwork from the Bloom flower

- Replaced the rejected generic waves with enlarged, cropped petal details from the unchanged original Bloom flower asset. A static SVG alpha-edge filter exposes the actual contours in restrained blue, with fine construction marks and a quiet grid.
- Kept the central flower, all text/layout/actions, other headers, colors and page transitions unchanged. New styles are scoped to Home. The decorative layer is inert and accessibility-hidden; no animation, JavaScript, generated image or redrawn logo was added.
- Verification: all 54 tests and the website build pass. Desktop/mobile review and a paused compatibility crossfade confirm the petal contours remain visible in the outgoing snapshot. Byte comparisons confirm unchanged transition files, other page markup, all non-Home artwork styles, original flower and Home markup outside the decorative wrapper. Deployed with rollback `/opt/bloom-backups/editorial-20261110-165115`; all 66 files and 15 live entrypoints verify, with API authorization guards intact. Admin's existing bundle is unchanged.

## November 10, 2026 — Individual header artwork and page accents

- Replaced the repeated hero decoration with seven fixed inline-SVG illustrations: cut-corner Home frames, Changelog records, perforated Tickets, Team construction arcs, Community branching paths, Privacy enclosures and Terms folios. Preserved all header text/layout, real branding, controls and page behavior.
- Added stable per-route accent colors before page styling/hydration. Home remains blue; Changelog is green, Tickets amber, Team violet, Community rose, Privacy teal and Terms olive. The Changelog progress rail follows its accent.
- Carry the outgoing accent through the handoff and prime paint; tween only the existing opaque surround's background color concurrently with the 850ms crossfade. Preserve white artwork nodes, stage, clipping, scale geometry and all phase timings. Mirror browser-only script/CSS in Admin.
- Verification: 54 website tests pass, including stable palette normalization, first-stage source color, unchanged artwork/surface through tint, synchronized fade completion, native color variables and cleanup. Website build and Admin type checking/build pass. Desktop review covers all seven headers; the compatibility midpoint retains opacity 1 on the surround and the same white artwork while blending rose to violet.
- Mobile review covers Home, Changelog and Tickets at 390px with no horizontal overflow. Repeated compatibility navigation covers Team, Changelog, Tickets, Dashboard and Home, preserving source/target colors and stable white artwork through completion. Actual Firefox was not directly exercised. Wide-screen Home review revealed masked font ink overflowing the short outer label's line box; clip each sticky rail to its reserved band in both bundles without changing visible lettering.
- The user approved the other headers but rejected Home's angular frames. Replaced only Home's drawing with finer contour ribbons in opposite corners and a quieter grid. Preserve the approved blue accent, text layout, other page artwork and transition implementation.
- Final verification: 54 tests and both builds pass. Reviewed the revised Home at 1920px and 390px; wide-screen font overflow is resolved. Deployed both bundles with rollback `/opt/bloom-backups/editorial-20261110-164412`; all 66 packaged files verified and all 15 live entrypoints match. API authentication guards remain intact.

## November 10, 2026 — Heavier, fuller edge lettering

- Increased page-name weight to DM Sans's maximum 1000, broadened the letterforms by 1.35×, and raised the vertical fit from 76% to 94% of viewport height. Wider margin bands and a 280px font ceiling let the words fill more space while fitting inside available gutters.
- Retained the 7% ink, inward fade, opposing reading directions, responsive visibility and existing page transitions. Website and browser Admin use matching local styles.
- Verification: 51 tests, website build and Admin type checking/build pass. Browser checks at 1500px, 1920px and 2560px show bounded labels with no horizontal overflow; 1366px retains hidden labels.
- Deployed both bundles with rollback `/opt/bloom-backups/editorial-20261110-160828`. All 66 files and 15 live entrypoints match the build; API guards pass. Live Changelog screenshot confirms weight 1000 and fuller margins. Transition JavaScript and CSS hashes are unchanged.

## November 10, 2026 — Softer inward label fade

- Reduced outer page-name ink from 9% to 7% opacity and reversed the mirrored masks so letters fade toward the middle/content frame. Stronger intermediate stops reach full transparency before the inner edge.
- Matched the website and browser Admin, including Light theme. Label sizing, placement, responsive limits and page transitions remain unchanged.
- Verification: 51 tests, website build and Admin type checking/build pass. Reviewed the inward fade locally and on the live Community page. Both static bundles deployed with rollback `/opt/bloom-backups/editorial-20261110-160237`; 66 files verified, all 15 live entrypoints match, and API authorization checks pass.

## November 10, 2026 — Oversized outer page names

- Added page-specific words to both outer margins on all website page families: upward on the left, downward on the right, in very dim bold DM Sans with mirrored horizontal fades.
- Preserve the content frame and use bounded responsive type/margins. Labels disappear below 1500px or on short viewports, stay centered while scrolling with CSS sticky positioning, and participate in the existing document transition without changing any transition assets.
- Browser Admin uses the same local presentation fitted to its wider workspace, with OLED/Light colors and no native-runtime markup. Decorative labels remain inert, inaccessible to assistive technology and absent from print.
- Verification: 51 website tests, website build and Admin type checking/build pass. Browser review covered 390px, 1366px, 1500px, 1920px and 2560px widths with no horizontal overflow, long-page scrolling, both Admin themes, and the existing compatibility crossfade with both old/new edge labels inside their respective scaled documents. Transition JavaScript and CSS hashes are unchanged.
- Deployed both static bundles with rollback `/opt/bloom-backups/editorial-20261110-155805`; all 66 packaged files and 15 live entrypoints match, and API authorization checks pass. Live Community-to-Changelog navigation displays the appropriate labels. Saved a 1920×1080 live screenshot.

## November 10, 2026 — Keep transition artwork painted

- The user confirmed the page crossfade is now flawless but the surrounding white text and symbols still flicker. Replaced the compatibility surround's separately decoded SVG background images with synchronously populated inline SVG in its existing stage.
- Isolate the vectors in a shadow root so destination stylesheets cannot resize, stroke or otherwise restyle them. Retain the outgoing patch reveal and use complete, unmasked incoming vectors from the first paint; keep the same nodes through priming, crossfade and scale-up.
- Preserve seeded phrases and positions, blue background, shadow, full-page geometry, 850/255/850/850ms phases and native transition CSS. Mirror the browser-only script in Admin; native application behavior is unchanged.
- Regression checks cover all four labels before stage exposure, identical text/symbol geometry across documents, no image resource or replay on arrival, and stable artwork nodes through the middle/last phases.
- Verification: all 51 website tests, website build and Admin type checking/build pass. Forced compatibility-path browser review covered repeated Home/Community navigation, Dashboard-to-Home, and a 390×844 mobile midpoint. Recorded samples kept all four labels and both symbol paths identical through arrival, priming, crossfade and scale-up; arrival had no artwork animations or image resources. Native Firefox was not directly exercised. The native transition stylesheet hash is unchanged.
- Deployed both static bundles with rollback `/opt/bloom-backups/editorial-20261110-153842`; 66 files verified. All 15 live entrypoints match the builds and API authorization checks pass. Live browser navigation loaded the new `page-transition-fallback-558ffff52224.js` asset.

## November 10, 2026 — Stabilize the compatibility handoff

- The user reported intermittent flashes where the document switches and crossfading starts. Combined the old-page picture and blue surround into a single top-layer stage, populated before it is shown, with fixed child stacking order and the existing viewport clip.
- Added destination priming: render the scaled incoming page behind the fully opaque outgoing picture for a completed paint before changing opacity. Fade the outer picture wrapper, keeping the iframe's opacity and transform constant. Start picture font/image readiness checks after the stage is displayed.
- Preserve the 850/255/850/850ms sequence, .92 scale, scale easing, backdrop artwork, shadow, native transition CSS and application workflows. Cleanup removes the whole stage on completion, cancellation and BFCache recovery.
- Added first-paint completeness and priming-cancellation coverage; existing checks cover script-free snapshots, delayed navigation, reduced motion, backgrounding and cancellation.
- Verification: all 51 website tests, website build and Admin type checking/build pass. Desktop and mobile compatibility-path review checked the opaque surround, populated first frame, destination priming, midpoint blend and cleanup. Repeated Home/Community navigation and Dashboard entry/exit completed; internal Dashboard tabs created no transition layers. Browser review used Chromium with the compatibility path forced; native Firefox was not exercised in this pass.
- Deployed both static bundles with rollback `/opt/bloom-backups/editorial-20261110-140440`. All 15 live entrypoints match the build and API authorization guards pass. The new compatibility asset is `page-transition-fallback-5c8e17006975.js`; the native transition stylesheet remains byte-for-byte unchanged.

## November 10, 2026 — Restore the approved crossfade

- Reverted the unshipped blue-curtain experiment at the user's request. Restored website and browser Admin transition JavaScript byte-for-byte from the last deployed bundle and restored the original transition stylesheet, with matching SHA-256 hashes.
- Retained the Firefox compatibility fixes, full viewport and sidebar geometry, blue surround, shadow, .92 scale, symmetric scale easing and 850/255/850/850ms phases. Restored the existing crossfade regression checks. The curtain was never deployed.
- Verification: all 50 website tests, website build and Admin type checking/build pass. All 15 live HTML entrypoints, their stylesheets and both transition scripts match the restored builds; API authorization guards pass. No production redeployment was needed because the approved crossfade remained live.

## November 10, 2026 — Earlier changelog scroll feedback

- Moved the reading trigger from 36% of viewport height capped at 260px to the viewport midpoint (50%, uncapped). The solid line and numbered markers fill sooner on desktop and mobile.
- Preserved the site design and full-page transition assets. Updated the existing progress check to exercise a marker crossing the viewport midpoint.

## November 9, 2026 — Website usability and changelog reading rail

- Added release search, version jumping, copyable stable links, visible loading/error/empty states and Retry. The numbered rail follows the viewport reading position, fills reached markers and automatically reflects the public release count. Filters preserve release ordinals and publication updates preserve the reading anchor.
- Ticket rows and submission success now open the exact conversation. Dashboard hashes stay inside the dashboard without triggering page transitions. Guarded late conversation responses and kept the last reading position during polling.
- Added account/conversation-scoped local drafts for public ticket creation, dashboard creation and user/owner replies. Drafts expire after seven days and clear on successful send or sign-out. Owner polling reuses its composer so typing and focus survive incoming messages.
- Added the actual verified Windows installer with version/date metadata and validated public release refresh. Added per-page canonical/share metadata, an original-logo social card, a public sitemap and private-page noindex directives.
- The approved page-transition JavaScript and CSS are unchanged.
- Verification: 50 website tests, all 3 retained demo-model tests, 3 backend authorization/publication tests, isolated media access checks, website build and Admin type checking/build pass. Browser review covered desktop/mobile rail filling, search/jump/link behavior, zero releases, service failure/Retry, exact conversation links, form and reply recovery, account isolation, successful local submissions and owner composer preservation. The verified installer returns HTTP 200 with the expected 18,902,161-byte asset; the original-logo share card is 1200×630. All ticket submissions were in the isolated local fixture.
- Deployed website and browser Admin together with rollback `/opt/bloom-backups/editorial-20261110-025354`; all 15 live HTML entrypoints match the build and API authorization guards pass. Live browser review confirmed 10 published releases numbered 1–10, working search/jump controls, the verified installer metadata and the unchanged transition asset `page-transition-fallback-ddc8a460bca7.js`.

## November 9, 2026 — Protect the blue edge at crossfade start

- The reported remaining flash covers the bottom blue margin with gray as the fade starts. The arrival picture was opened above the blue surround in the browser's top layer.
- Open the picture first and surround last in the same task, keeping the blue margins above the picture throughout arrival and crossfade. Clip the picture's outer surface to the exact .92 viewport window as well as cropping the iframe's scrollbar gutter.
- Preserve the 850/255/850/850ms phases, shadow, seeded art, native transition path and application workflows. Add desktop/mobile regression coverage for first-paint layer order, the bottom clip boundary and an opaque surround during the fade.
- All 42 website tests, website build and Admin type checking/build pass. Compatibility review at 1280×720 and 390×844 confirmed fixed picture boundaries, full-viewport opaque blue margins, unchanged Dashboard tabs and cleanup after navigation. An extended local arrival hold was used only for the screenshot. Firefox itself was unavailable; browser checks used the forced compatibility path in Chromium.
- Deployed both static bundles with rollback `/opt/bloom-backups/editorial-20261110-022450`.

## November 9, 2026 — Ready first frame, patch reveal and faster phases

- Replaced asynchronous `srcdoc` picture navigation with synchronous construction inside the same inert, script-disabled frame. Wait for visible image decoding, fonts and a completed paint before crossfading. This targets the single flash identified at the start of the fade.
- Shortened all four phases by 15% to 850/255/850/850ms and changed the scale from .94 to .92. Kept the symmetric scale easing, full viewport geometry and separate crossfade phase.
- Added a one-pass, staggered rectangular reveal to the backdrop artwork. Incoming compatibility pages use the completed static version so the reveal cannot restart at the handoff. Added a subtle page shadow; increased backdrop type to 12px desktop/10px mobile.
- Randomized placements on all four edges as well as phrase selections. Symbols occupy the available space outside each phrase's bounds.
- Added a regression for the populated first picture and paint barrier; retained cancellation, security, reduced-motion, native handoff and Dashboard behavior coverage.
- All 41 website tests and both builds/type checking pass. Desktop/mobile review confirmed the wider surround, larger text, shadow and nonoverlapping symbols. Compatibility arrival measurements show the styled picture at its final width on the very first observation. Native samples verify .92 scaling, the shorter hold and complementary crossfade opacity; Dashboard tabs stay unchanged.
- Deployed both static bundles with rollback `/opt/bloom-backups/editorial-20261110-021515`. All 15 live entrypoints match the reviewed build and account/ticket API guards remain intact.

## November 9, 2026 — Steady hold and a changing blue surround

- Kept the completed scale animation in place through the 300ms hold and loading handoff instead of cancelling its compositor frame. Completed animations are tracked separately so background/resume cannot restart them.
- Inlined the loaded stylesheet rules into the inert outgoing picture, rebased resource URLs and waited for picture fonts before crossfade to avoid an unstyled handoff.
- Replaced the exposed gray surround with Bloom blue and white margin notes, arrows and bracket details. New seeded selections and placement vary between navigations; the same composition persists across each handoff. This user-requested hidden decorative layer supersedes the prior no-copy restriction only for this transition surface.
- Kept the 1000/300/1000/1000ms sequence, full viewport geometry, reduced-motion opt-out and normal Dashboard tab behavior. Added hold continuity, seed handoff and native backdrop lifecycle coverage. All 40 website tests and both website/Admin builds pass.
- Reviewed the composition on desktop and mobile. Compatibility-path frame samples held the exact .94 transform throughout the 300ms interval. A local extended-hold fixture was used only to capture the backdrop screenshot; production timing is unchanged.
- Native browser samples confirmed the same .94 hold, complementary opacity during crossfade, blue SVG artwork through all phases and clean removal afterward. Dashboard tabs stayed within the document and Dashboard exit completed without leftover layers. Deployed both static bundles with rollback `/opt/bloom-backups/editorial-20261110-015303`; all 15 live entrypoints match the build and API authorization checks pass.

## November 9, 2026 — Keep the outer rails inside every transition phase

- Replaced narrow-body scaling with full-document-root scaling and a viewport background that includes both outside margins. The old-page picture now occupies an independent manual top layer, so it cannot inherit the destination's transform or clip.
- Preserved the original snapshot viewport width, cropped the scrollbar gutter once, and matched both scale origins. A stable gutter prevents sideways frame shifts. The viewport clip uses absolute corners so loading changelog content cannot extend the animation beyond its bounds.
- Retained the requested 1000/300/1000/1000ms phases and cleanup behavior. Added viewport, top-layer, gutter and complete-arrival regression checks; all 38 website tests, website build and Admin type checking/build pass.
- Local compatibility-path review measured matching frame positions across outgoing, crossfade and incoming phases on desktop and mobile, including Dashboard entry/exit, unaffected Dashboard tabs and a scrolled Home exit. Browser review used the forced compatibility path in Chromium; native Firefox was not available in this environment.
- Deployed website and browser Admin together; all 15 live entrypoints match the reviewed build. Rollback: `/opt/bloom-backups/editorial-20261110-013403`. Account and ticket API authorization checks remain intact.

## November 9, 2026 — Stabilize and lighten Firefox transitions

- Removed the outgoing and destination duplicate frames. The live documents now scale inside a fixed viewport clip; only one inert old-page picture is needed during the crossfade. Preserved offscreen image lazy loading.
- Removed the 1.5-second navigation and 6-second animation watchdogs that could discard a slow handoff or cancel mid-animation. Added abortable navigation state, guarded animation completion, background pause/resume, explicit cancellation and BFCache cleanup; restored the hamburger navigation latch after cancellation.
- Content-hashed the early transition script in both bundles so cached old scripts cannot be paired with new styles. Kept the requested 1s/0.3s/1s/1s phases, white hover text, and native Dashboard tabs.
- Added regression coverage for delayed navigation, late animation completion after cancellation and background/resume behavior. Website tests (37) and both builds/type checking pass.
- Local browser review forced the compatibility path, including a deliberately delayed destination, repeated navigation, Dashboard controls and mobile long-page exit. Each arrival completed with no remaining frame or transform/clip styles. Deployed both bundles with rollback `/opt/bloom-backups/editorial-20261110-012214`.

## November 9, 2026 — Firefox transition compatibility

- Firefox lacks the cross-document transition feature used by the original implementation. Added an automatic compatibility path with the same separate scale/hold/crossfade/scale phases while preserving real document navigation.
- Transitional frames are script-free, sandboxed, inert, hidden from assistive technology and removed when motion completes. The short-lived handoff is consumed on arrival; stale handoffs, blocked storage and reduced motion recover to ordinary navigation.
- Added tests for capability selection, native link behavior, snapshot cleanup, disabled scripting, sensitive field removal and stale handoff recovery. Verified the fallback with native transitions disabled, including Dashboard entry and normal form/tab behavior afterward.

## November 9, 2026 — White navigation and four-phase page transitions

- Changed the rolling hover text and navigation focus accents to white.
- The user rejected simultaneous scaling and crossfading during local review. Replaced that unshipped draft with the requested four phases: 1000ms scale down, 300ms hold, 1000ms true crossfade while both pages remain at .94 scale, then 1000ms scale up. Both scales use the same symmetric S-curve, over #080808. Native cross-document transitions preserve routes, document loading, history and scroll restoration; initial loads and same-page anchors remain unchanged. Reduced motion opts out; unsupported browsers navigate normally.
- Menu links finish the close animation before navigating, with a bounded interruption fallback. Modified clicks, downloads, external URLs and reduced motion retain native navigation. Added sequencing and link-behavior regression coverage.
- Verified the four phases with browser snapshots at 500/1150/1800/2800ms on desktop and mobile. Confirmed authenticated Dashboard entry uses the same sequence, and switching its internal tabs does not start another document transition. Website tests (30), website build and Admin type checking/build passed. Deployed both bundles with rollback `/opt/bloom-backups/editorial-20261110-003518`; all 15 live entrypoints match the reviewed build.

## November 9, 2026 — Menu overlays decorative rules

- Kept the menu's solid dark background and explicitly layered it above the header's dashed separator. Isolated the header stacking context so the menu also covers page textures beneath it.
- Preserved menu geometry, text roll and disclosure transitions.

## November 9, 2026 — Responsive hamburger navigation

- Hid the five stacked links in a compact hamburger disclosure at every viewport, keeping their text-only cube roll inside and account access beside the toggle.
- Added a 280ms opening/220ms closing transition and a two-line close mark. Reduced motion snaps to the final state. Closed links are hidden/inert; Escape returns focus, keyboard opening reaches the first link, and outside interaction dismisses the menu.
- Added regression coverage for disclosure accessibility and rapid close/reopen races. The static link stack remains available if JavaScript does not initialize.

## November 9, 2026 — Text-only cube roll

- Removed the visible face backgrounds and border from the navigation roll. Preserved the two-face text rotation, 420ms timing, hover isolation and exact corner-stack geometry.
- Replaced the rectangular keyboard focus outline with a text underline; reduced motion also keeps a transparent text-only treatment.

## November 9, 2026 — Slower, isolated navigation box roll

- Preserved the exact corner-stack geometry and account placement. Changed the 220ms sliding labels into a 420ms eased two-face box rotation, as requested.
- Removed the current-page animation fallback. Only the hovered or keyboard-focused link turns; moving between links cancels and resets the previous effect, while leaving the stack eases back to rest. Current-page styling remains independent.
- Retained native anchors, touch behavior, reduced motion and cancellation/inline-style cleanup. Regression tests verify that the selected page stays still.


## November 9, 2026 — Corner navigation text roll and account placement

- The user clarified that the links must remain stacked in the corner and explicitly requested the hover text roll. Removed the unshipped horizontal drawer experiment, including its panels, descriptions and arrow compartments.
- Kept compact fixed anchor targets and used Motion mini for a brief clipped label roll on hover or keyboard focus. Preserved native navigation, accessible names, current-page state, touch behavior, rapid-interaction cancellation and reduced motion. Completed animation frames are cleared so CSS stays authoritative.
- Moved the labeled Account control away from the Home breadcrumb: beside the corner stack on desktop and beneath it on mobile. Retained real account actions and improved arrow/Home/End menu navigation and Escape/outside-focus dismissal.

- Verified desktop/mobile placement and keyboard interaction. All 26 website tests and production build passed. Deployed and verified all 15 live entrypoints; rollback: `/opt/bloom-backups/editorial-20261109-235259`.

## November 9, 2026 — Complete the missed inner-page presentation

- The user correctly identified that Changelog, Tickets, Dashboard and other interiors still inherited the old design beneath the new portfolio shell. Delivery checks confirmed the same current stylesheet was served on those routes; this was incomplete component styling, not evidence of a stale CDN build.
- Rebuilt changelog reading geometry with a narrow version/date column, open categorized notes, quiet filters and metadata. Preserved published content, sanitizer, filter hooks and streaming reconciliation.
- Replaced public ticket cards with ruled inbox, submission, signed-out and empty states. Fixed signed-out/success width plus margins causing overflow, and matched working actions to the reference's cut-corner controls.
- Replaced dashboard card stacks and active pills with a plain contents rail and open sections. Updated user/owner queues, count strip, actual message children, status selectors and reply composer. Fixed secondary-button contrast and inherited important styles; added the missing accessible name to the owner reply field.
- Completed real selector coverage for Sign in, Social/Admin approval, connected confirmation, Team, Community and Legal. Kept legal text unchanged and corrected long document alignment beside section numbers. Replaced full-width colored notifications with compact neutral notifications.
- Verified desktop and narrow mobile layouts, account views, changelog filters, progressive local ticket creation, replies and owner status changes, empty/error states and legal anchor navigation. All fixture mutations stayed local. Website tests (22), demo model checks (3), support authorization checks (2), website build and Admin type checking/build passed.
- Deployed both static bundles with rollback at `/opt/bloom-backups/editorial-20261109-201726`. All 15 live entrypoints match the reviewed build; live Changelog and signed-out Tickets render the corrected interiors, with the protected ticket APIs still requiring authentication. Authenticated workflow verification used local fixtures, without production test records.

## November 9, 2026 — Portfolio source replaces editorial direction

- The user supplied their own portfolio screenshots and requested a near-exact visual match. The sibling `subscribetoparks.com` source now governs the composition instead of the earlier oversized Bloom masthead and general Awwwards references.
- Adopt DM Sans, the portfolio's `#0c0c0c` dark canvas, 1180px framed page, vertical corner navigation, thin technical rules, static margin grids/dots/hatching, and cut-corner controls. This explicitly supersedes the Instrument Sans, literal OLED-black, open-navigation, and no-static-pattern requirements from the preceding iteration.
- Keep fonts bundled locally. Static CSS textures and masks are approved presentation; the portfolio's pixel/page entrances and moving hover arrows are excluded. Preserve reduced motion and the existing purposeful menu, panel, ticket-step, and notification transitions.
- Preserve Bloom's original flower and Home screenshot, factual content, real destinations, and all account/ticket/publishing/approval behavior. The five interactive homepage previews remain removed, with no sample labels, Reset controls, or try-it instructions.
- Apply the portfolio vocabulary across the website while retaining usable account, support, legal, and editing layouts. The existing native application and backend contracts are not replaced by this visual change.
- Updated the visual regression assertions for local DM Sans and the specifically allowed static presentation patterns; retained authentication, ticket, navigation, reduced-motion, and no-preview coverage.
- Verified desktop/mobile public layouts, account-menu dismissal, progressive ticket steps, and both browser Admin appearances. Website tests (22), retained demo model checks (3), support authorization checks (2), website build, and Admin type checking/build passed.
- Deployed website and browser Admin together. All 15 public entrypoints match the built HTML; protected ticket routes return 401 without an account. Static rollback copy: `/opt/bloom-backups/editorial-20261109-200504`. No production test tickets or publications were created.

## November 9, 2026 — Editorial reskin

- Applied the user-approved Instrument Sans editorial direction to public pages, account/connection screens, user and owner tickets, legal pages, and the separately bundled browser Admin.
- After the user's Awwwards references and explicit request for a distinct Bloom identity, expanded the product name into an oversized masthead paired with the original flower. Kept open navigation, black backgrounds, a single primary download action, and the original Home screenshot; did not reproduce nu{alt}'s cream/cobalt grid or segmented navigation.
- Reworked the capability section around two primary workflows and three smaller supporting capabilities, followed by a pale blue development/support directory. Public editorial headings use greater scale while account and editing tools retain compact task-focused layouts.
- Removed all five interactive homepage previews after the user's explicit rejection, including sample-data labels, Reset controls and try-it instructions. Replaced them with factual product information and removed the demo prerequisite from normal development/build scripts.
- Added locally bundled Lucide and Motion mini for purposeful UI state transitions; removed the looping Scroll animation. Reduced motion and interrupted-transition handling are covered by tests.
- Preserved API contracts, authentication, ticket operations, publishing, legal text and native app behavior. Browser Admin retains both OLED and Light themes and its functional cape tools.
- Replaced obsolete pixel/path tests with structure and interaction assertions. Local fixture checks cover profile saving, ticket creation/replies/status updates, error/empty states, and publishing/cape workflows.

### Production ticket routing repair

- Live verification found the existing support module and ticket database were not connected to the running backend's request routing. Restored the existing support handler for `/v1/tickets*`, `/v1/owner/tickets*`, and `/v1/account/capabilities`, preserving the account and other service handlers. No new ticket schema was introduced.
- Added `scripts/integrate-support.mjs` to reproduce the integration in the existing backend and include its support directory in the Docker image. Repeating the helper against its expected layout leaves the server and Dockerfile unchanged after the first integration.
- Hardened the helper's preflight so missing account initialization, unsupported/missing Dockerfiles, duplicate registrations, and partial or incorrectly ordered integration fail before any target file changes. Synthetic local checks verify rejection without writes and repeat-run idempotence.
- Protected production endpoints now return HTTP 401 to anonymous requests. Authenticated creation, replies, and owner status changes were exercised with isolated local fixture data; no production test tickets were created. An authenticated production ticket round trip was not claimed.
- Deployed image: `bloom-minecraft-api:support-restored-20261109`. Backend rollback backup: `/opt/bloom-backups/support-routing-20261109-194415`; previous container retained stopped as `bloom-minecraft-api-before-support-20261109`.
- Static website backup preceding the reskin: `/opt/bloom-backups/editorial-20261109-194103`.


## October 2026 — Version 1.1.6 release notes

- Added the October 8, 2026 Version 1.1.6 entry as the current release and moved Version 1.1.5 into the normal timeline state.
- Expanded the initial partial entry into the complete user-facing release: Social and encryption verification, friend-only instance sharing and access management, Global File Sync, managed caching, Microsoft onboarding, the Modrinth detail and dependency workflow, compact navigation, interface refinements, and the major reliability fixes.
- Kept the website and Discord announcement aligned across New Features, Performance Improvements, Interface & Animation Improvements, and Fixes without exposing internal infrastructure or overstating security guarantees.

## October 2026 — compact neutral ticket conversations

- Replaced blue outgoing-message fills with the same neutral near-black surface used throughout the conversation, while preserving left/right alignment to distinguish participants.
- Changed message bubbles from a broad fixed column to content-sized bubbles with a restrained maximum width; author and timestamp metadata still have enough room to remain readable.
- Moved the user-thread back control to the right side of the subject bar and enlarged it into a centered rounded square with a stronger chevron.
- Replaced text-only reply actions with compact rounded-square paper-plane controls, matched the default reply field height to the control, and styled all ticket selects with a consistent Bloom chevron and surface treatment.

## October 2026 — minimal provider sign-in

- Removed the oversized account-capabilities panel, duplicate Bloom branding, eyebrow, and explanatory provider copy from the sign-in page.
- Recentered sign-in as one focused column with only the page title, two substantial provider actions, a short legal sentence, and the existing Home link.
- Replaced the boxed `G` and `GH` abbreviations with the real multicolor Google mark and monochrome GitHub mark on both sign-in and dashboard connection rows.
- Increased provider label and logo size while keeping the button padding slightly wider horizontally than vertically; there is no decorative icon tile inside either action.

## October 2026 — public privacy and terms pages

- Added complete standalone Privacy Policy and Terms of Service pages at the production OAuth URLs instead of leaving consent-screen links pointed at missing routes.
- The Privacy Policy documents the account fields Bloom receives, Google profile/email use, encrypted OAuth tokens, secure session metadata, local launcher data, server-backed submissions, service providers, retention, deletion, and user controls.
- The Terms distinguish the MIT software license from Bloom-hosted accounts and services, and cover account responsibility, acceptable use, third-party providers, user-submitted content, active-development availability, account deletion, and warranty limits.
- Added durable legal links to the homepage and sign-in consent copy. The legal layout uses a compact sticky contents index and long-form reading column without gradients, blur, decorative filler, or copied reference styling.

## October 2026 — Bloom account sign-in and dashboard

- Replaced the disabled Sign in placeholder across every website page with a real account entry point backed by the Bloom API.
- Added focused Google and GitHub sign-in using one asymmetrical solid-surface composition, retaining OLED black, restrained blue, Fredoka, fixed controls, and no gradients, glow, blur, or filler copy.
- Added a signed-in header control that uses the real provider avatar and opens Dashboard, Switch account, and Sign out without changing the navigation layout.
- Added a responsive account dashboard with distinct Overview, Profile, Connections, and Security areas. Every visible control performs a real backend action: update name, explicitly connect or disconnect providers, revoke other sessions, switch accounts, sign out, or delete the account.
- Used the approved structured-dashboard principles—separate global and local navigation, shared alignment edges, flat information rows, and one clear action per task—without copying the supplied Resend layout or inventing unrelated product metrics.
- Provider controls fail closed when production credentials are absent. The website states that configuration is incomplete instead of simulating a successful login.

## October 2026 — full Bloom support center

- Adopted the supplied Riot Support reference as a quality benchmark while keeping Bloom's dark visual system and real product destinations.
- Added a working client-side search that filters actual support tools and topic routes; it is not a decorative input.
- Added a current-release panel, compact quick destinations, a substantial three-column Support Tools workspace, and topic-based help for technical problems, releases, instances, content, Locker, and account questions.
- Kept tickets, account management, penalties, and other unavailable systems out of the page. Bloom must not imitate functional support infrastructure that its backend does not yet provide.
- Linked the real public Bloom API health endpoint for live service checks instead of displaying a hard-coded online status.

## October 2026 — routed support workspace

- Replaced the generic three-card Support page with three substantial rounded routes for reproducible bugs, community questions, and release files.
- Added a real bug-report preparation flow covering the current version, exact reproduction steps, Bloom's Logs area, expected behavior, and useful screenshots.
- Added a prominent credential-safety note so public GitHub and Discord reports do not include Microsoft tokens, passwords, signing information, or other secrets.
- Every visible support action points to an existing destination: the Bloom issue tracker, verified Discord invite, release archive, or local Changelog page.

## October 2026 — open release-detail rows

- Replaced the rejected internal branch and category container with the approved open three-column composition: bare category symbol, category name, and change text.
- Removed enclosing change surfaces, decorative node boxes, internal rails, and bullet markers. Release details now rely on alignment and whitespace while the main version timeline provides chronology.
- Widened the changelog working column for readable desktop rows and preserved a compact two-column mobile translation.

## October 2026 — connected Bloom branch for release details

- Removed the generic three-card category treatment and its boxed decorative icons after review showed it had no meaningful structure.
- Rebuilt each release as one rounded surface with a dotted internal branch connecting New, Improved, and Fixed through aligned nodes and short dotted connectors.
- The connected rail now communicates that every category belongs to one release; category color is restrained to the node and heading rather than separate tinted cards.

## October 2026 — independent change-category cards

- Replaced the reference-like single changelog slab and horizontal dividers with separate rounded New, Improved, and Fixed cards.
- Gave each category its own restrained solid surface, border tone, rounded symbol, and list markers while keeping all release text fully visible.
- Preserved rounded Bloom geometry and deliberately avoided reusing the flat underline treatment from the filter controls.

## October 2026 — Discord patch-note archive

- Replaced the partial release history with the seven real patch-note sets currently present in Bloom's Discord: 1.0.8, 1.0.9, 1.1.0, 1.1.1, 1.1.2, 1.1.4, and 1.1.5.
- Kept 1.1.3 out of the visible timeline because it was not included in the supplied Discord history; the website must not invent missing release notes.
- Normalized the Discord sections into the existing New, Improved, and Fixed filters while preserving the actual substance of each announcement.

## October 2026 — release-link icon treatment

- Replaced the thin text-glyph arrow beside View release with a bold round-capped northeast SVG arrow.
- Styled each release link as a compact rounded action with a solid dark surface and restrained border so it reads as intentional without competing with the main download button.

## October 2026 — Bloom-specific changelog controls

- Replaced the rounded segmented filter copied too closely from the reference with a flat Bloom toolbar: a left-side context label, independently spaced filter labels, and a restrained blue selection line.
- Removed the visible filter-status sentence below the controls while preserving it for screen-reader announcements.

## October 2026 — display-heading spacing

- Loosened the overly tight tracking on the main Bloom Client title, page titles, editorial feature headings, and other large headings across the website.
- Kept the adjustment restrained so Fredoka remains compact and recognizable without neighboring letters appearing to touch.

## October 2026 — structured release timeline

- Rebuilt Changelog as a focused reading page using the approved professional reference principles: a constrained column, a chronological spine, compact version metadata, and solid change surfaces.
- Added working All changes, New, Improved, and Fixed filters with pressed-state and live status feedback; release content is never hidden behind hover or decorative animation.
- Added the real v1.1.5 and v1.1.4 release dates, direct GitHub release links, and a quiet archive path for older builds.
- Kept Bloom's own blue accent, Fredoka typography, OLED page surface, header, spacing, and content categories rather than copying the reference's exact colors or dimensions.

## October 2026 — larger navigation and account action

- Increased primary navigation text, icon size, spacing, and header height after the initial header read too small.
- Replaced Get Bloom with a clearly styled Sign in action on every page. Because website OAuth is not implemented yet, the control is intentionally disabled instead of opening an unrelated route or pretending to authenticate.

## October 2026 — shared navigation icons and Fredoka

- Added consistent line icons to The client, Changelog, Support, Team, and Community across all standalone pages.
- Replaced the generic system display typography with a locally bundled Fredoka family. The website does not depend on Google Fonts or another runtime font service.

## October 2026 — standalone site pages

- Replaced the Releases and Source code header tabs with Changelog, Support, Team, and Community. Source and release destinations remain available in page content, footers, and download actions.
- Created real standalone pages for all four destinations instead of extending the Home one-pager.
- Team identifies Parks as the sole owner and transparently describes AI-assisted implementation and review. Community uses the verified Discord invite and does not guess an unverified Twitter/X handle.

## October 2026 — visual product stories

- The compact information rows were rejected as too documentation-like. Rebuilt the lower page into large editorial sections with substantial product copy and genuine client screenshots.
- Modrinth installation, instance separation, and Global File Sync now receive dedicated alternating sections. AutoTune, Locker, and pack sharing remain visible in one restrained supporting strip.
- Added an explicit rule against gradients, radial effects, blur, glow, glass surfaces, and invented UI. All section backgrounds remain solid black with simple borders.

## October 2026 — complete one-page product information

- The screenshot-only landing page was rejected because it did not explain the client. The approved navigation and compact hero remain unchanged.
- Added a factual one-page product section led by built-in Modrinth browsing and compatible installs, followed by instances, AutoTune, Global File Sync, Locker, modpack sharing, and Microsoft account handling.
- Used simple divided rows instead of fabricated launcher mockups, popularity claims, filler slogans, or a copied Modrinth content feed.

## October 2026 — screenshot-first hero

- The oversized `Bloom Client / for Minecraft.` split hero was rejected after the navigation was approved.
- Replaced it with a compact centered product name and one action row, then moved the real client screenshot closer so the application becomes the main visual.
- Removed the explanatory side paragraph and the competing two-column composition. Keep this hero factual and restrained.

## October 2026 — spacious icon navigation

- User requested a Modrinth-inspired top bar. Supersedes the earlier flower-only branding rule: original flower plus plain Bloom Client wordmark, central icon-and-text links, and a right-aligned unboxed download link.
- Removed the header divider and boxed download styling. Kept the OLED background and hero unchanged; no copied pattern, fake profile, or inactive dropdowns.
- Small screens wrap navigation into a second row rather than hiding destinations or squeezing the brand.

## October 2026 — Dawn-inspired proportion correction

- The previous centered giant title, ghost flower, connected borders, numbered panels, and repeated download section were rejected.
- Rebuilt the page around a left-aligned two-line product heading and a smaller adjacent download area. Use Bloom blue and original copy; do not copy Dawn's ranking claim, orange identity, promotional widgets, or navigation.
- The real screenshot now follows the introduction in normal document flow. Removed the fake three-dot window bar and fixed-height absolute placement that caused overlap.
- Kept one concise description, release notes, real GitHub destinations, a flower-only header, and a minimal footer. Check desktop and narrow widths before handoff.

## October 2026 — clean restart

- Created a completely new website folder instead of modifying the older Bloom website or converting the abandoned Delight Productions concept.
- The approved reference qualities are professional hierarchy, large product imagery, direct navigation, strong download placement, and controlled empty space. Reference-site Minecraft slogans, rankings, mini captions, feed cards, community clutter, and decorative game imagery are explicitly rejected.
- The global header uses the existing flower by itself. The hero contains only Bloom Client and real actions. The application visual is the real Home screenshot, not an HTML reconstruction or generated mockup.
- OLED black and Bloom blue remain the only visual direction. Hover changes color without movement, and the page contains no custom cursor, particles, parallax, looping animation, glow-heavy controls, or filler sections.
- Sign in is intentionally absent until the website-backed Google/GitHub account flow works end to end.
- Visual review caught the first hero frame touching the download row at a standard desktop viewport. The hero now preserves clear space between actions and the real client screenshot, and the feature heading uses a factual list instead of the rejected slogan-like wording.

## October 2026 — settings-style account dashboard

- Rebuilt Dashboard around the Bloom Client Settings model: a readable vertical account sidebar, one focused view at a time, restrained rounded setting surfaces, and the normal website navigation above it.
- Replaced the generic overview marketing cards with live account, provider, saved-account, and security summaries. Existing Google/GitHub linking, multi-account switching, session revocation, profile updates, sign-out, and account deletion remain real end-to-end actions.
- Added a shared full-width bottom notification bar for account flows. Informational work is blue, completed or saved work is green, and failures are red; messages use centered white text, enter from below, remain visible for about three seconds, and leave with an eased downward transition.
- Dashboard navigation labels must remain readable on small screens. Do not collapse the account tabs into unlabeled icon-only controls.

## October 2026 — account dashboard rail

- Replaced the rejected floating dashboard sidebar card with a restrained Resend-inspired account rail while keeping Bloom's own destinations and account controls.
- The rail now uses a compact account switcher at the top, unboxed icon-and-label navigation, one thin right divider, and switch-account/sign-out actions pinned to the bottom.
- Removed the duplicate Dashboard title block and blue active-navigation box. Active sections use weight and text contrast instead of a large filled pill.

## October 2026 — dashboard rail and content correction

- Made every sidebar navigation and account-action row use the full rail width with consistent left alignment; the rail no longer narrows at ordinary laptop widths.
- Turned the account name and chevron into a real dropdown with Profile and Manage accounts destinations instead of leaving a nonfunctional affordance.
- Centered each dashboard view title and removed the eyebrow and explanatory subtitle above the content.
- Changed dashboard content surfaces from charcoal fills to black interiors with outlines only.
- Replaced the persistent blue connected-account warning with a small white information control that opens a neutral outlined explanation on demand.

## October 2026 — dashboard rail alignment fix

- Explicitly override the website navigation's centered track alignment inside the dashboard rail. Sidebar tabs must stretch to the rail width and keep their icon and label anchored to the left, matching Switch account and Sign out.
- Reduced the desktop rail from 260 pixels to 220 pixels and added a full-width divider below the website header so the rail edge no longer ends without a horizontal boundary.

## October 2026 — account menu trigger and overlay

- Removed the solid rounded container behind the top-right account avatar. The larger chevron now sits close to the avatar, points right while closed, and rotates down while the menu is open.
- The account menu is the sole approved exception to the site's no-blur rule: it uses a translucent black surface with restrained background blur so overlapping page content remains legible. Do not extend this glass treatment to ordinary cards, navigation, or page sections.

## October 2026 — avatar-only account menu

- Removed the account identity control from the dashboard sidebar; account access remains in the shared website header.
- Removed the header avatar chevron entirely. The avatar alone opens the menu and retains its accessible account-menu label and expanded state.
- Replaced the blurred outlined overlay with a compact content-sized dark charcoal menu, no outer border, rounded corners, and a small upward pointer aimed at the avatar.

## October 2026 — account menu proportion correction

- Increased the shared header account avatar to 46 pixels and enlarged the menu pointer to match its visual weight.
- Centered the pointer from the avatar's actual midpoint while accounting for the menu's right offset; do not position it by eye from the menu edge.
- Darkened the menu surface from charcoal to near-black `#090a0b` while preserving enough separation from the OLED page background.

## October 2026 — factual homepage hero

- Removed the blue period after Bloom Client and added one concise factual line in a conventional bold interface font: manage instances, install content, tune performance, and launch from one place.
- Reduced the Windows download action, removed its trailing arrow, and replaced View releases with a gray Source action that opens the Bloom Client repository. Release links remain available elsewhere on the site.
- Added a small Scroll cue linked to the product-information section. Its arrow uses the only approved looping motion in the homepage hero and stops under reduced-motion preferences.
## 2026-10-06 — Real account support tickets

- Added a private ticket inbox, ticket creation form, and two-way support conversation view to the existing account dashboard.
- Added a server-authorized owner dashboard with queue filters, ticket status controls, and owner replies; the owner link is returned only for an immutable server-side staff account ID.
- Replaced public bug-report links on Support with the authenticated private ticket flow while keeping release, Discord, and service-status destinations.
- Ticket states use restrained blue, amber, and neutral markers inside the established OLED-black dashboard system. No gradients, glow, blur, or decorative card stacking were introduced.

## 2026-10-06 — Tickets replace the public support center

- Replaced Support in the primary navigation with Tickets and a purpose-built ticket-stub icon across the website.
- Added a real account-aware Tickets page: signed-out access guidance, live ticket history, an original Bloom rabbit empty state, and a progressive category, issue, and details submission flow backed by the existing private ticket API.
- Kept ticket conversations in the account dashboard and redirected the former Support URL to Tickets so old links do not break.
- Used Bloom-specific issue choices and an original mascot rather than copying Riot's artwork, labels, wallpaper, or page composition.

## 2026-10-06 — Final Team, Community, account hydration, and favicon pass

- Rebuilt Team around one substantial owner surface, a factual responsibility sequence, and a separate AI-transparency note. Parks remains the only named owner and release authority.
- Rebuilt Community around the two verified public destinations—Discord and GitHub—plus direct Changelog, release, and Tickets routes. Removed the empty social-account placeholder.
- Added a minimal local account preview containing only the display name and avatar URL. Signed-in pages render that preview immediately while the real secure session is checked, preventing the Sign in button from flashing between pages.
- Replaced the rough website PNG favicon with the real icon packaged by the Bloom Client desktop application.

## 2026-10-06 — Explicit Bloom Client Social approval

- Native Social sign-in now always stops on a focused website approval page instead of silently authorizing an existing browser session.
- The approval page shows every Bloom account saved in the browser, allows an explicit account switch, and displays the selected account's real provider avatar, name, and email before approval.
- The approved account's name and avatar travel through the one-time native authorization code and become the client Social identity; the launcher does not ask users to recreate provider profile information.
- The approval page completes the loopback callback in the background rather than navigating the complete browser tab to localhost. Successful handoff leaves a clear return-to-client state; a stale or restarted client listener produces an actionable retry message instead of the browser's connection-refused page.
### Native Social approval transport

- **Reported:** Account approval could remain indefinitely on “Finishing in Bloom Client” because a public HTTPS page attempted a CORS fetch to a random HTTP loopback port.
- **Fix:** Current clients receive approval by polling Bloom's HTTPS backend with their high-entropy state and PKCE challenge. The website completes immediately after recording approval. Older clients retain a top-level loopback redirect, which is browser-compatible and avoids private-network fetch restrictions. Cancellation now reaches the same pending native attempt.
- **Regression checks:** Current-client approve/cancel, legacy loopback approve/cancel, stale browser tab, expired approval, wrong state/challenge, repeated approval, browser refresh, client closed before approval, and account switching before approval.

### Dedicated Social connection confirmation

- **Reported:** A successful approval only replaced the small status line at the bottom of the account-selection form, leaving the completed flow visually mixed with controls that were no longer usable.
- **Fix:** Current clients now navigate to a standalone connected screen after the server records approval. It contains one clear confirmation and tells the user to return to Bloom Client; the account list, permissions, approval controls, and query parameters are no longer left visible. Legacy clients retain their required top-level loopback redirect.
- **Regression checks:** Current-client approval reaches `/connect/connected/`, browser Back cannot approve twice, refresh keeps the confirmation screen, and legacy approval still redirects to loopback.

## October 20, 2026 — live changelog publishing

- Replaced embedded release-note HTML with the published content API while preserving all eight original entries and the existing timeline/category design.
- Open changelog pages reconcile published revisions through server-sent events without reloading, preserving selected filters and the reading position. Reconnect, focus, and polling repair missed events.
- Added owner-authorized desktop connection approval and the separately built Bloom Admin editor at `/admin/`. Markdown preview/public rendering share one sanitizer and renderer.
- Drafts, immutable revision history, publication pointers, private uploads, and audit records live in backend storage. Publishing changes content without creating a client release.
- Local two-browser tests and a live unchanged-content publication verified delivery. This records implemented behavior, not visual approval of the new admin design.


## 2026-10-23 — Focused interactive homepage snippets

- Parks rejected replacing the hero with a full embedded desktop and clarified: “little snippets of stuff as you scroll... keep the top the same.” Restored the original header, hero summary/actions, Scroll cue, and Home screenshot.
- The supplied Modrinth screenshot is a layout reference for editorial copy beside a compact UI excerpt, not approval to copy its colors or product UI.
- Lower sections now host focused real Bloom components for content, instances, cosmetics, sync, and screenshots. Their controls use isolated sample data; the desktop sidebar and window chrome are excluded.
- Previews load near the viewport, honor reduced motion, and have independent Reset controls. These implementation details have not yet received visual approval.

- Deployed the homepage and additive preview assets to bloomclient.org. Backup: `/opt/bloom-backups/homepage-snippets-20261023-160320`. Live desktop/mobile browser checks covered the five workflows, Reset, account-storage isolation, and blocked external networking. Admin, changelog, dashboard, and hero-image hashes remained unchanged.
November 22, 2026 — Added the Productions catalog and project picker. Moved the client presentation into the project hierarchy and added Studio overview, workflow, and platform downloads using actual editor screenshots.

- Productions catalog reference: two side-by-side project panels with centered branding and smooth image-only hover feedback. Stack the panels on phones.

Studio presentation correction: replaced the track capture with a layer-mode Earthrise edit, made Workspace, Motion, Color and Downloads directly accessible, and exposed the shared account dashboard from the Productions catalog.

2026-11-27 — The local rail menu now anchors Status, Switch account and Link website account to aligned flyouts. Unique sibling keys prevent duplicated rows after switching. Native player settings normalize Minecraft UUIDs. The launcher issues single-use eight-digit codes valid for five minutes, with authenticated and rate-limited redemption. The dedicated /link-player/ page supports typing, grouped paste, leading zeros and reduced motion, and is reachable from Connections and the rail. Four isolated browser account switches, flyout alignment, web sign-in gate and simulated successful submission passed. Social tests cover actual API redemption using test identities. Live OAuth and public rollout remain pending.

2026-11-27 — Parks's local Connections screenshot shows Microsoft connected and a Minecraft player linked. Gave linked-player rows two columns so the username has space and Unlink stays compact.

2026-11-27 — Local preview centers connection flows with Delight artwork and cut-corner actions. Minecraft link entry uses neutral dark gray slots (#1e1e1e). Website build, 86 tests and desktop/mobile route and simulated response checks passed.

2026-11-27 — Parks requested a full-width Link player action with a smaller Connections text link underneath. Verified the button matches the slot width at desktop and phone sizes in the local preview.

2026-11-27 — Parks revised Link player to half the code-slot row width, centered above Connections. Verified desktop and mobile measurements in local preview.

2026-11-27 — Confirmed player linking now offers a white Back to launcher button using the registered delight://launcher scheme and a Back to dashboard text link. The launcher checks authenticated player link status when the panel opens or regains focus, and every four seconds while a code is displayed. Backend and isolated browser checks cover pending-to-linked. Windows delegates the URI to the installed app.

2026-11-27 — Confirmed production rejected explicit Microsoft linking as untrusted twice. Enabled Microsoft as a trusted provider for authenticated linking while retaining disabled implicit merging. Dashboard handles callback errors and confirms persisted connections. Regressed with a personal Microsoft fixture without email verification and a rejected second owner. All 87 website tests passed. Deployed and verified the production module and dashboard bundle. Parks must retry Microsoft Connect.

2026-11-29 — Use Delight Launcher throughout public website copy. Deployed the naming update, removed the superseded rebrand notice, refreshed the share image, and updated historical changelog presentation while retaining the stored releases. Preserved existing URLs and unrelated live edits. Verified eight public routes and all 17 rendered releases. Website build and 87 tests passed. Production backup: /opt/delight-launcher-brand-pwtdkd2m.

## December 6, 2026 · Website link previews

Shared cosmetics show the published cape face. Partner profiles use their banner crop, avatar, name and bio over a bottom fade. The public site and private workspace entry points use individual rounded share cards. The launcher uses its original home screenshot. Open Graph and Twitter metadata are available in the first HTTP response.

December 7, 2026 · Partner profiles and Studio show the favicon for each social destination. Common platform marks ship with the website. Icon buttons preserve the original destination, hover label and accessible name.

December 7, 2026 · Partner Studio’s Website preview now renders the draft with the public partner page renderer, responsive styles and fonts. The published layout is the visual reference. GitHub uses its official transparent mark.

## Partner applications — December 8, 2026

Creator, Sponsor and SMP applications include conditional questions and owner-only review. Creator and SMP applicants provide a Discord username.
