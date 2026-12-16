# Winter Forge

**ENABLE WEB XR IN CHROME FLAGS:** `chrome://flags/#webxr-incubations`

[Print AR Markers](https://ayebear.com/scavenger-hunt-2026/cards.pdf)

[Play Game On Phone](https://ayebear.com/scavenger-hunt-2026)

[Rule Simulator](https://ayebear.com/scavenger-hunt-2026/design.html)

## Run on a phone

The AR hunt uses Chrome's experimental WebXR image tracking on an ARCore phone. Install or update Google Play Services for AR. On each phone, enable **WebXR Incubations** in `chrome://flags`, then relaunch Chrome. Use the current marker sheet and matching deployed reference images together.

Use Node 22.12+ with npm and OpenSSL. Run these commands from the project root.

```sh
npm ci
npm run dev
```

On the same trusted network, open the HTTPS **Network** URL printed by Vite in Android Chrome. The server listens on all interfaces. Vite generates a self-signed development certificate inside the ignored `.cert/` directory. Chrome may show a certificate warning. Verify that the address belongs to your own dev machine. If your phone requires a trusted certificate, use a trusted HTTPS host for the static build. The app requests immersive AR as soon as the card images load. If Chrome requires a gesture, tap the camera icon. Grant AR access when prompted. Chrome and ARCore handle the camera. The app receives poses and optional lighting estimates.

If the phone times out, check that the host firewall allows TCP on the Vite port (usually 5173) from the phone’s current LAN address. A firewall rule limited to one address may need updating after a DHCP change.

Mount AR 0 upright on the front of the gift box. The chest extends into the box, with its lock facing you. The other objects float above their cards. Look straight at a card for a top view, or tilt it to see the sides. Clues appear on the treasure chest. The × exits AR and the circular arrow opens a restart prompt inside AR. Restart restores the starting objects immediately and keeps the camera running. Separate any touching cards before making the next move. Hunt progress saves locally in this browser.

### Tune the visuals

Edit [consts.js](src/consts.js) and reload the game. `OBJECT_SCALES` and `OBJECT_OFFSETS` adjust each model. Offsets use marker widths along right, top and outward axes. `UPRIGHT` lists the models that stand on the printed face. `GHOST_ALPHA` controls transferred models and `FLAME_GRAVITY` controls how far the flame tips toward vertical. `OBJECT_HEIGHT` sets the resting height in marker widths (0.75 is about 76 mm). `HOVER_AMPLITUDE` and `CONTACT_LIFT` control the motion above it. `MAGIC_PLATFORM_ALPHA` sets the opacity of the seal on the card from 0 to 1. `CLUE_REVEAL_MS` controls how long the later inscriptions take to appear. The chest stays fixed at its offset, with its center 0.27 marker widths behind the printed face. Each burn removes one layer of foliage until the stone is exposed.

Read location clues directly on the chest. Tap **?** at the bottom left to show or hide move hints below the chest. The discovery order is stone, garden leaf, wood, polished metal, coal dust, gold dust, molten gold and treasure. Burn back to the stone after growing the garden. Strike it with the pickaxe, then burn the wood in the furnace. Water restores the stone shell on bare wood.

Cyan rings indicate contact. Red rings and a short knock mean nothing changed. Separate the objects before trying again. Two left-pointing triangles mark a reversal. To audition the effects, open **Feedback** in [design.html](https://ayebear.com/scavenger-hunt-2026/design.html).

### Check performance on the phone

Append `?stats` to the HTTPS URL. The readout counts WebXR animation callbacks per second. The app keeps the default session rate and requests 70% framebuffer resolution per axis to reduce sustained GPU load. The device controls the actual rate and how frequently it updates image poses.

The live camera should be visible before the first card is recognized. For a quick physical test, print page 1, cut out AR 0 and AR 1 and bring the cards together three times, separating after each burn. The bare chest should reveal the bathroom clue. Move the lighter while holding the box still, then cover it briefly to check reacquisition. Use Reset to clear the test.

## Prepare the hunt

Print [the nine markers](https://ayebear.com/scavenger-hunt-2026/cards.pdf) single-sided at **actual size (100%)** on three US Letter sheets. Disable fit-to-page. Measure the outside of a black square before cutting. It should be **4 inches (101.6 mm)** across. Reprint older sets and deploy the matching build together.

On pages 1 and 2, trim ¼ inch from each side and 1½ inches from the top and bottom. Split the remaining 8-inch square down the middle in both directions. Cut through the middle of each shared black outline. Use the full sheet for page 3.

**Page 3** — Cut horizontally in half first. Trim 3 inches from the left of the bottom half to get a 5½-inch square QR cover. Cut the key mold from the top half along its black edges. Center the cover over the mold for ¾ inch of overlap on each side. Use flat, matte stock or mount on stiff cardboard. Keep tape and fingers off the pattern.

Read left to right, then top to bottom. Page 1 has the chest, lighter, fountain and furnace. Page 2 has the pickaxe, coal, gold and crucible. Page 3 has the key mold and QR cover. Put the chest on the front of the box and the lighter inside. Follow the [hiding locations](scavenger_hunt_2026.md) for the rest. Use the QR square as an opaque removable cover to hide the mold until the final clue.

See the [marker comparison and phone test](markers.md) for the sizing and pattern choices.

Use even light without glare. For first recognition, hold each card still and close enough to fill at least a quarter of the camera view. Bring the virtual objects into contact. Aim the lighter’s flame or tip the fountain so the stream hits the target. Each contact fires once. Pull the objects apart until their cyan rims and rings disappear before touching them together again. A faint blue silhouette marks a transferred item. Touch it to the host to retrieve it. When tracking drops, the object stays interactive at its last position until it starts folding away, after two seconds or immediately if another card takes its place. Show the card again to unfold it. Test the box and a loose card together at the intended angle and distance before hiding the set.

## Build and verify

- Pushes to `main` run the tests and deploy `dist/` to [GitHub Pages](https://ayebear.com/scavenger-hunt-2026/). Keep the Pages source set to **GitHub Actions** and the custom domain blank so the project inherits `ayebear.com`. To reproduce the deployment build locally, run `npm run build -- --base=/scavenger-hunt-2026/`.
- `npm run cards` regenerates the card PDF with its QR cover and the nine matching PNGs in `public/targets/`. Keep them together. `TRACKER_INCHES` in `src/consts.js` supplies the image width to both the PDF generator and WebXR. Regenerate the PDF after changing it.
- `npm test` checks reachable states, reversals, hint progression and contact timing.
- `npm run test:browser` builds the site and checks the printed markers, the QR code, embedded reference pixels, simulated XR poses, automatic and tap-to-start entry, save and reset. Requires Chromium and Poppler's `pdfinfo`, `pdftoppm` and `pdfimages`. Set `CHROMIUM` if the browser is elsewhere than `/usr/bin/chromium`.
- `FULL_HUNT=1 npm run test:browser` also plays the 39-move route through a simulated WebXR session. Set `SNAPSHOTS=1` for phone-sized screenshots in `/tmp/forge-*.png`. A physical device is needed to test native recognition, latency and motion.
- Open the [state simulator](https://ayebear.com/scavenger-hunt-2026/design.html) directly to explore the puzzle without a camera.

## Implementation

Three.js renders the virtual objects in an immersive AR session with a DOM overlay. The game supplies nine reference images and their physical width when requesting the session. Each XR frame reports image poses in a common local reference space. The scene uses image widths internally, then scales to meters. Cannon animates sparks. Mesh intersections, flame volumes and swept water paths are in `collision.js`. Tune spell duration with `INTERACTION_MS` in `consts.js`.

The renderer reuses foliage layers across burns and watering, batches rigid geometry, animates moving parts independently and uses instanced particles. A final pass on virtual content softens edges and adds grain. It uses WebXR lighting estimates when available. Browser vibration depends on device support.

See [Google's Augmented Images guidance](https://developers.google.com/ar/develop/augmented-images) for target selection and the `arcoreimg` scoring tool. All nine illustrated reference PNGs scored 100/100 individually and built successfully into a combined database. Test the printed set in the actual room before hiding it.
