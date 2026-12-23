# Changelog

## 0.12.0 · 2026-12-23

- Companion: new `mode`. `"dither"`, the default, sets the whole 3D volume in the system dot: body, screen, face and shadow. A status recolours the dots one by one, and a finished answer sends the signature colours up the body. `"material"` keeps the lit bodies (glass, chrome, ceramic…). Click the companion to switch; setting `material` still shows that material.
- Showcase: the assistant lives in Atlas Copilot only, on its home and in its chats. The side panel assistant, its button in the top bar and the companion that popped up in a corner are gone from the other screens; "Ask Copilot" now opens the Atlas home.

## 0.11.1 · 2026-12-23

- No shadow on what rests on the page: cards, alerts, tables, blocks, charts, fields and choices keep only their 1px border.
- Softer shadows on what floats (menus, popovers, toasts, tooltips, dialogs, sheets, drawers): wider and lighter, 5 to 8 % instead of 10 %. The active tab keeps a faint one.
- The `shadow-*` tokens keep their names; every step of the scale is lighter. Focus rings do not change.
- Showcase sidebar: the current page is marked by a grey fill instead of a white one with a shadow.

## 0.11.0 · 2026-12-23

The showcase becomes three connected products instead of a set of separate screens.

- Page transitions: the next page is uncovered by a dither front that follows the move, down or up along the sidebar, in from the right one level deeper. On the index, the card grows into its screen. "Reduce motion" and the calm setting change the page at once.
- One shell for all the screens: the sidebar, the assistant and its conversation stay in place from page to page. Workspace menu, notifications, search with ⌘K, and a menu on phones.
- New screens: Squad, Reports, Capacity plan, Sprint retro, Cash flow, Copilot home, Conversation, Agents, Library, and saved invoice views.
- Finished screens: the board has a list, a timeline, drag and drop and a panel per task; Inbox, Planning, Invoices, Settings, Onboarding, Live and the overviews now answer to every control. What you create in one screen shows up in the others until you reload.
- Menus: group labels are in sentence case, like the rest of the system.

## 0.10.0 · 2026-12-23

- New component **Reveal Group**: a button group of icons where one title is open at a time. Point at an icon and its title opens while the other one closes, through the same pixel edge; the highlight stretches from one to the other like a drop. The bar keeps one width, so nothing slides away from the pointer.
- Button Group docs and landing page: the action bar is now a Reveal Group.

## 0.9.3 · 2026-12-23

- Showcase Sign in: the green leaves fill the screen, and the sign-in card floats in the middle in frost. The quote is gone, so no text sits on the picture.
- On frost, error text uses its own ink and keeps 4.5:1 over any colour (`pnpm qa:frost` checks it).
- Photos and Materials rules: a sign-in screen is the one place where a picture may fill the screen, behind a single frosted card.

## 0.9.2 · 2026-12-23

- Announcement Bar: a compact rounded pill on a neutral surface, centred and as wide as its message, instead of a full-width block of colour. Only the icon takes the colour of the variant. The `variant`, `icon`, `action` and `dismissible` props do not change.

## 0.9.1 · 2026-12-23

More organic curves, and a single layer of dither.

- Dither under curves: dots scattered like grain instead of a woven matrix, so a density fades without bands or steps. The solid part closes one dot at a time.
- Carryover: the events make one surface with one texture instead of stacked ones. Soft rise, round peak, loose edge. `carried` follows the same curve: the half-life still holds, the fall starts slower.
- Sparkline and Stat Card: a smooth line with only its own dither. The grey texture behind it is gone (`dither` is deprecated), and the `gradient` corner is skipped when there is a sparkline.
- Stacked Area and Combo: smooth lines.

## 0.9.0 · 2026-12-22

- New block **Lens Gate**: the opening of a sign-in screen. A glass lens rests on a dither horizon; pull it up (or press it, or Enter) and it magnifies what it passes over, the wordmark thins out to dots, then the lens turns solid and grows into the card. Let go too early and it falls back. Nothing renders at rest or once open; "Reduce motion" and browsers without WebGL2 get the card directly.
- Showcase: new screen Lens sign in, the Sign in card behind a Lens Gate.

## 0.8.0 · 2026-12-22

One scale of density for curves, links and gestures: solid is all there, dots are what remains.

- New chart **Carryover**: what each event leaves behind. It lands solid and dissolves as it fades; drag the events to see what is left at the marker.
- New component **Lift Action**: lift the handle out of its pool until the neck snaps, let go to confirm. Works by holding, with the keyboard and with a screen reader.
- New block **Flow Map**: movable cards joined by dither links. Density is the traffic; a blocked link dissolves half way.
- New `lib/density-plot` (`DensityPlot`) and `ChartRail` in the chart kit (draggable, keyboard-operable handles).
- Forecast Line: the density of the confidence band is the confidence, instead of an even texture. No longer needs Recharts.
- Response Curve: the density under the curve is what one more unit still brings, instead of a saturation block. The current point can be dragged (`onCurrentChange`). No longer needs Recharts.
- Sparkline (and Stat Card): dither under the line, denser towards now, instead of a gradient.
- Agent Step: a dither thread joins the steps.
- HTML charts: axis values sit on their gridline (they were drawn about 15px too high).
- Showcase: Release planner, Pay suppliers, Connections.

## 0.7.2 · 2026-12-22

The accent and the chart colours come from the images of the system: periwinkle, orange, lilac, mint, teal.

- Accent (`brand`): periwinkle, `#3a6bcf` in light mode and `#7da7f2` in dark mode, instead of violet. It is no longer the same colour as `informative`.
- Charts: `chart-1` is the accent, `chart-2` mint, `chart-3` lilac, `chart-4` orange, `chart-5` teal. Dark mode takes the tones of the images; light mode takes deeper ones. The five stay apart for red- and green-blind readers.
- Images keep their look: `GrainImage` and `DitherImage` read their own inks, `--image-*`.
- The success signature runs through the five chart colours.
- **Update the theme with the components** (`npx shadcn add @dither/theme`): both need the new `--image-*` variables.

## 0.7.1 · 2026-12-22

- Showcase, Sign in: the picture is made from a photo, like the others.

## 0.7.0 · 2026-12-22

Nature and dither: photos join the system, made abstract, with a light grain (docs: foundations/photos).

- `GrainImage`: an abstract image made from a photo. Its shapes melt, its colours are replaced by one of six palettes mixed from the tokens, the 1px dots give the grain and set the shape in dither. One edge can dissolve into the page, and the image can develop out of its dots. `renderGrainImage` exports a still.
- Showcase, Files, and the image examples of the docs: every image is made this way.
- Materials: an image made from a photo is the fourth material. It stays in image frames, the one place where dither is a texture.
- Photo credits on `/license`. The photos are not in the registry.

## 0.4.1 · 2026-12-22

- The accent (`brand`) goes from indigo to violet: `#7c3aed` in light mode, `#a78bfa` in dark mode. Checked Checkbox, Radio Group and Switch, the brand Badge and Alert, the drop zone and the AI glow follow. Chart colours don't change.
- **Update the theme** (`npx shadcn add @dither/theme`): components need no change.

## 0.4.0 · 2026-12-22

Frost, and the rules of materials put back in order: solid rests, frost floats, dither tells a state (docs: foundations/materials).

- **Update the theme with the components** (`npx shadcn add @dither/theme`), then import `styles/dither/frost.css` last. Without it, menus and popovers have no background.
- Popover, Dropdown Menu, Select, Combobox, Date Picker and Toast are frosted: what is behind shows through, blurred.
- Dialog, Sheet and Drawer: the panel stays solid, the page behind is frosted much more (32px instead of 2px, none on Drawer before) and keeps its colours.
- Button and Button Group `variant="frost"`, for actions on an image, the veil or a frosted panel.
- `<DialogContent variant="bare">`: an image viewer without a panel, straight on a deeper veil. In the showcase, Files opens its images in it.
- Text on frost keeps 4.5:1 over any colour. Everything turns solid under the system's "Reduce transparency".
- Proximity hover: translucent buttons (frost, destructive) swell in their own colour and opacity; they fell back to grey.
- New check: `pnpm qa:frost`.

## 0.3.4 · 2026-12-22

Closing fixes on Popover, Dropdown Menu, Select, Dialog, Sheet, Drawer and Tooltip.

- No more flash at the end of a closing: the whole panel showed again for a frame or two just before it left the page.
- Reopened while it closes, a panel grows back from where it stands (it stayed open but invisible). Closed while it opens, it turns around the same way (two animations fought over it).
- A panel closes back into its trigger, with its pixels, as designed (the link to the trigger was lost on close, so it shrank from its contour).
- Dropdown Menu and Select: pressing the trigger while the panel closes reopens it (the press was lost).
- Select: the page answers as soon as the panel starts closing (clicks were ignored until it had gone).
- A closing panel no longer takes clicks: a double click on a menu item chooses once.
- Drawer: its slide follows slow motion, like the erosion.
- New check: `pnpm qa:overlays`.
- Proximity hover: a button's pixels no longer show over what covers it. With a Dialog, Sheet, Drawer or menu open, they stayed sharp on top of the blurred page. They now sit at the button's own level, stop when something covers it or the pointer is on a panel above, and leave with a closing panel.
- New check: `pnpm qa:hover` (overlays, landing and every showcase screen).

## 0.3.3 · 2026-12-21

- Proximity hover: inside the shape the strength drops to 0.3 (`--pixel-hover-inside`), so on a small button only the edge nearest the pointer breaks, not the whole contour.
- Proximity hover on Toggle, Chip and the showcase index cards (any element opts in with `data-pixel-hover`; the listener now starts from `MomentPrefsInit` too).
- Action Button: the hover also runs while Paying and Paid, inside its own canvas engine (same tokens; the canvas wakes on pointer moves and sleeps once the hover settles).
- Pixel size token `--pixel-cell` (1 or 2 px; `<html data-pixel="2">`), read by the shape engine (merge, erosion, hover, gather). Showcase top bar: "Pixel 1px / 2px" next to "Slow".
- Sheet closes by erosion into its trigger only (no slide-out cutting it short).
- Accordion: an item open by default no longer plays its entrance on page load; opening one now always plays it (Radix renders the content only while open: a ref callback replaces the effect that never re-ran).
- Large panels (over ~280k px²) erode on a 2px step: a quarter of the per-frame mask work.

## 0.3.2 · 2026-12-21

- Primary is flat: no white gradient overlay, no inner shadows, on Button, Button Group, Action Button and the Chat Composer send button. Hover and pressed use `primary-strong`.
- Light `--primary` one step darker: #272727 → #131313 (`primary-strong` #131313 → #0b0b0b). Dark mode unchanged.

## 0.3.1 · 2026-12-20

- Proximity hover (`lib/pixel-hover.ts`): as the pointer approaches a button, the edge nearest to it breaks into dithered pixels and swells toward it, before contact. The rest stays crisp. Same engine as the pixel merge: the element's real shape as an SDF (border-radius included), Bayer 4×4, 1px cells, noise reseeded every 70 ms; a 1px mask on the element and a few cells outside it, nothing in a square box.
- One `pointermove` listener for the page (touch ignored), running only while an element is near. Any element opts in with `data-pixel-hover`. Off while disabled or busy, and under reduced motion.
- Tokens in motion.css: `--pixel-hover-reach` 56px, `--pixel-hover-radius` 24px, `--pixel-hover-bulge` 5px.
- Button (every variant but link and ghost) and both Action Button pills at rest. Replaces the band of dots that ate the surface on hover.

## 0.3.0 · 2026-12-20

One shape engine for every pixel animation (`lib/pixel-shape.ts`): a shape is a signed distance field (rounded rect from the real border-radius, circle, smooth min), pixels only exist inside it, 1px cells, one Bayer 4×4, one timing vocabulary (spring, easeInOut, easeIn), net and antialiased at rest.

- Action Button, pixel merge: the label pill and the round button share one liquid field. The round leans in, a liquid bridge grows (smooth min k up to 34px), the pill reaches out on a spring, the round drains into it, ~70 stray pixels cross; grain only at the junction; success colour swept in through the Bayer front, right to left; `resetKey` plays it backwards.
- `lib/shape-erode.ts` (`erodeElement`): an element appears or disappears through its real shape, never its box. An offset grows on its SDF from the contour inward, or from the press point; only the front is dithered; a few stray pixels leave from the real edge in the element's colours; mask removed at the end (no residue).
- Disintegrate (Files, Settings API keys, File Drop) erodes from the trash button through the card's rounded shape; undo grows it back from the inside.
- Overlays (Select, Dropdown Menu and sub-menus, Popover, Dialog, Sheet, Drawer, Tooltip) grow out of their trigger's mouth through their rounded shape and shrink back into it; the burst pixels land only inside the shape. Toasts and Accordion content use the same engine. The uniform CSS dither masks (`pixel-in` / `pixel-out`) are gone from components.
- `gatherDots` lands only inside the target's real shape (`toElement`), on the 1px grid, with the system spring.
- Showcase top bar: "Slow ×4" plays every pixel animation four times slower (`<html data-slowmo>`, CSS `--pixel-slow`).

## 0.2.10 · 2026-12-18

- Voice glow (after Jakub Antalik's voice input): `lib/voice-glow.tsx` (`VoiceGlow state="off" | "listening" | "working"`), a band of fine dots in the five chart colours along the bottom of a surface. It grows out of the mic, rises and shimmers with the voice (`level`, simulated otherwise), lifts and sprays a fountain of dots under the pointer, and settles into a travelling wave while working. Chat Composer: the mic toggles `listening` (controlled with `onListeningChange`, Escape stops, placeholder "Listening…"), `voiceLevel`, and the wave while `busy`. Docs example "Voice".
- Everything in pixels: Drawer bursts out of its trigger like the other overlays, Accordion content and toasts resolve through the dither masks (`pixel-in` / `pixel-out`).

## 0.2.9 · 2026-12-18

- Pixel burst: Select, Dropdown Menu, Popover, Dialog and Sheet are born from their trigger as a fan of fine pixels and resolve through the dither masks (`pixel-in`); on close they dissolve (`pixel-out`) and the pixels fly back into the trigger. New lib `pixel-burst` (`pixelBurst`, `usePixelBurst`). Tooltip resolves without a burst.
- `SelectItem` takes `tone`: colour of the burst when that item is chosen (greys by default). Docs example "Pixel burst and tone".

## 0.2.8 · 2026-12-18

- Button hover: a small liquid morph, and a band of fine dots (1px on a 2px grid) that eats the surface and rebuilds it behind, from the side the pointer came in. Replaces the coloured light under the cursor. Every variant but link, asChild included.
- Action Button (new): a label and its icon as two pills. Pressed, the icon's pill breaks into fine dots that fly into the label's pill and the two become one; spinner, then the success lands (positive, check). Optional `sweep` turns the page behind the liquid wave. `resetKey` splits it back.
- Liquid moments: the dots are finer (1px on a 2px grid) and take the wave's own colours at full strength, so they read on a light page; the toast's ring is a thin single ink, quieter.
- `gatherDots` takes `colors`, `cell` and `dot`.
- Fine dots everywhere (Pierre): every dither dot is now 1px on a 2px grid (was 2px on 4px): organic canvases and the GPU path, CSS dither utilities and masks, SVG patterns in charts, abstract images, moments, the 3D scenes. Tiles keep their geometry and are drawn at half size, so nothing gets heavier to render in the DOM.

## 0.2.7 · 2026-12-18

- Liquid moments (new showcase screen): the liquid-glass Sweep and Toast, vendored as they are (MIT) in `lib/liquid-glass`, with the Dither pixel on top. Pay: the page is drawn towards the button, a wave of colour opens from under it and the next page is behind it, while a layer of 2px dots on the 4px grid rides the wave in its colours (`pixelSweep`). Notify: a glass toast lands at the top right, the page leans in and ripples, and a ring of dither dots runs out of the toast (`pixelRipple`).

## 0.2.6 · 2026-12-01

- Abstract images use only the five chart colours, combined differently in each preset: Ember (chart-4 with chart-3 and a chart-1 edge), Lagoon (chart-5, chart-1, chart-2), Dusk (chart-2, chart-3, a chart-4 horizon), Aurora (chart-1 and chart-5 curtains, a chart-3 crest), Prism (all five in order), Nebula (chart-3 and chart-2 clouds, a chart-1 star), Tide (chart-1 against chart-4), Flare (a chart-4 sun, chart-3 halo, chart-5 ground). No more brand, positive or destructive in the images. Colours are now flat and saturated: each cell takes the nearest token colour at full strength (no greyed blends), dots are a lighter (dark ground) or deeper (light ground) shade of it, and where two colours meet the edge is dithered with the Bayer matrix. The ground is a flat chart colour too (Ember, Aurora, Tide, Flare on chart-2; Dusk, Prism, Nebula on chart-5; Lagoon on chart-3), dithered against the fields, never a neutral.

## 0.2.5 · 2026-12-01

- Landing: "Dither in 3D" section with two cards. A real three.js scene renders at one pixel per 4px cell and is dithered into grey 2px dots with the Bayer threshold (border-strong to foreground by brightness, following the theme): the Dither mark extruded and lit from three sides, and a rotating Earth (Natural Earth land mask, public domain) with a day / night terminator, an aurora edge and a thin atmosphere. The pointer tilts the scene; paused off-screen; one still frame under reduced motion.

## 0.2.4 · 2026-12-01

- Abstract images (`DitherImage`): no more plain black or white ground. The ground is the theme's neutral tinted with the composition's colours, the cells between the dots carry a soft wash of the image, and light grounds keep the colours clean (no muddy overlaps). New default `ground="auto"` follows the theme; the gallery has a Theme option.

## 0.2.3 · 2026-12-01

- Public preview: without the access code, the docs show the core primitives (Button, Input, Textarea, Select, Tabs, Checkbox, Radio Group, Switch, Toggle, Badge, Kbd, Avatar, Separator, Tooltip, Alert), the principles, tokens, installation and changelog; locked pages are hidden from the sidebar and from search, and a sidebar card says what the code opens.
- The registry serves those primitives, their dependencies and the theme without a code; blocks, charts, AI, moments and the dither stay behind it (`401`).
- Showcase: Team overview is open; the other screens are shown frozen (preview and lock) and open with the code.

## 0.2.2 · 2026-11-30

Animation review.
- Fixed: on Retina screens the delete dust appeared about 40px up-left of the deleted item (canvas offset applied in device pixels). The dust now blows off to the right and sinks instead of rising, and the row closes while it is still flying.
- Close timing is now 150ms ease-out (was 100ms ease-in): a close reacts at once instead of lagging, then lurching away.
- Toasts enter and leave with CSS transitions (interruptible when they come in bursts); swipe-out follows the finger.
- Shorter everyday moments: the sweep defaults to 650ms and the develop to 900ms; milestones (payment, sign in, receipt) keep the long versions.
- Progress bar animates `translate` instead of `width`; the companion glides with `translate` + `scale` in 350ms (no WebGL resize per frame) and answers a click with a hop, not a full spin. A quick series of deletes no longer makes it hop on every row.
- Shorter error shake (280ms); smaller lift on the File Drop icon.

## 0.2.1 · 2026-11-28

- Moments redesigned: the signature is now a soft aurora in the chart colours riding a curved front, with an organic 2px dither edge, a smooth start and landing and a fade-out (toasts, buttons, develop).
- Gather: at 100 % the progress dots fly in arcs and settle on the target before it develops (File Drop, Data import).
- Disintegrate drifts like dust in a light wind; toasts enter with a light blur and zoom.
- Showcase sorted by type (Dashboards, Workflows, AI, Account & settings) with four new screens: Files, Data import, Sign in, Upgrade.

## 0.2.0 · 2026-11-27

### Moments
- Moments bus (`lib/moments`): success, upload, delete, undo, error, with sound (off by default), haptics and motion intensity preferences.
- Success signature (`MomentSweep`), content that develops (`DitherDevelop`), delete that disintegrates and reassembles on undo (`Disintegrate`), streaming text that resolves from dots (`DitherText`).
- The companion reacts to moments; `CompanionPresence` shows it in a corner while they happen.

### New components
- Toast (success sweep, undo countdown in dither), Progress (bar and density), Slider, Accordion, Field, Input OTP, Combobox, Calendar, Date Picker, Data Table, File Drop.

### Foundations
- Principles and Quality pages; guidelines on core components.
- One dot size (2px on a 4px grid) across every dither; dark chart colours use the light hues.
- GPU renderer for the organic dither (one WebGL2 context per page, CPU fallback).
- Density preference (comfortable or compact controls).
- Contrast fixes: `muted-foreground` and `positive` darkened in light mode.

### Access
- Dither is free but not open source: Dither License and an access code for the docs, registry and MCP server.

## 0.1.0

- Tokens, dither texture, core controls, surfaces and overlays, product blocks, AI blocks, signature charts, showcase, marketing site, MCP server, AI companion, abstract images.
