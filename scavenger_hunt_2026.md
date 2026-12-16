I'm developing a browser-based, marker-tracked augmented reality (AR) game.

## Technical requirements

- Static website using HTML, CSS, and JavaScript. No backend or native app.
- Mobile-first, targeting Google Pixel and Android Chrome. Should also work on Samsung Galaxy phones.
- Printed physical markers represent unique virtual 3D objects.
- Simultaneous tracking of multiple markers, including their 3D positions and rotations.
- Real-time rendering of animated, interactive 3D objects anchored to markers.
- A shared coordinate system allowing virtual objects to interact with each other.
- Physical manipulation of markers acts as the primary gameplay input.
- Physics simulation supporting marker-controlled kinematic bodies interacting with simulated dynamic bodies.
- Support for collisions, proximity detection, rotation, alignment, and object combinations.
- Tracking stabilization, smoothing, and graceful handling of temporary marker occlusion.
- Optional touch interaction, sound effects, particles, and vibration.
- Persistent game state using localStorage.

## Potential technology stack

- **AR.js / MindAR:** Multi-marker tracking.
- **Three.js:** 3D rendering and animation.
- **Rapier:** Real-time 3D physics via WebAssembly.
- **GLTF/GLB:** Animated 3D assets.

The goal is a general-purpose tangible AR game framework where physical markers act as manipulable objects within a shared virtual physics world.

The game design is still undecided. Keep the architecture generic, modular, and independent of specific gameplay mechanics, themes, assets, or puzzles. Prioritize simplicity, tracking reliability, and mobile performance. Evaluate the available libraries before committing to a technology stack.

## Eric's notes

AR scavenger hunt game for christmas for entire family (Dad (Mark), Mom (Teresa), Brother (Mark Jr.), Victoria (Mark Jr.'s fiancee)).

inside of the main gift box, is a QR to the link to the production site, for the fullscreen camera web app. UNDERNEATH the QR, peeling the tape, will reveal a final AR marker at the very end. Beating the game will result in the final clue of present room being revealed. Also in the box will be the first marker tool, the magic lens. Taped to the outside of the box will be another AR marker, which will be the treasure chest in-game. Using the lens to look at the treasure chest will reveal the first location clue for the next AR marker to be found.

tracking system: since the markers have to be mostly visible to the camera, our degrees of freedom are limited to roughly 45 degrees all around, and all over on top. Harder to get lower on the lower sides, and impossible to be able to view underneath objects completely.

Physically printed things and locations:
- 1 QR code pointing to link to web app
- 9 AR markers, each is a magical tool, 3D interactive & animated
  - AR 0: Treasure chest
    - Location: attached to front of gift box (so treasure chest maps to the gift box IRL)
  - AR 1: Lighter
    - Location: card inside of gift box
  - AR 2: Water fountain
    - Location: Middle floor bathroom
  - AR 3: Furnace
    - Location: Wood stove
  - AR 4: Pickaxe
    - Location: Garage tool bench
  - AR 5: Coal rock
    - Location: Mark's room closet
  - AR 6: Gold nugget
    - Location: Eric's room closet
  - AR 7: Crucible
    - Location: Kitchen bowls cabinet
  - AR 8: Key mold
    - Location: UNDERNEATH taped QR code inside of gift box (mindblowing)
- Print each marker once on US Letter in a 2 × 2 grid. The grayscale icons identify the tools. The QR cover is in the lower right of page 3, below the mold. See the [cutting instructions](README.md#prepare-the-hunt).

Possible locations
- basement gym area
- basement TV area
- basement bathroom
- middle floor computer room
- middle floor family room (TV cabinets, christmas tree, behind couches, etc.) - try to hide AR 7 here so its where they all meet once having all of the markers. and then have to go back to present room.
- middle floor kitchen
- middle floor sun room, lots of good hiding places here
- upstairs present room (final spot)
- upstairs mark's room
- upstairs eric's room


Inside of the virtual treasure chest, is some virtual treasure. Viewing it with the lens reveals a final clue: The presents are upstairs in the present room!


obvious things:
- graceful occlusion handling. there's so many good ways of doing this.
- lenient physics/snapping/etc. no duplicate object glitches. ghosts of the original object on markers that already attached the object to the thing or whatever.
- consistent game state, like if all objects occlude then you bring them back, it would be the same state where it left off. localStorage so if page refreshes it still works. a tiny restart button icon in the corner, would ask confirmation to restart fresh.
- reversible interactions. moving the same ghost object marker near the thing it combined with would uncombine it back to itself/previous state. it would apply to everything even if it doesn't make sense. for example, lighting coal would make it glow red, lighting coal again would turn it back to normal, with the animation playing back in reverse magically, like the fire energy returning back into the lighter.


key forge idea. the whole goal of the game is to get a key, to open the chest, but maybe it requires all previous objects found in order to forge the key!

- treasure chest
  - initially covered with shrubbery, lighting them on fire would remove them revealing the chest. the exposed stone shell would have a clue written on it directly, showing the location for the next AR marker.
  - starts in 3 shrubbery state (water +1, fire -1, visuals for each state, animations and sounds for each transition)
  - 6 shrubbery is a full garden growing from it, moss, flowers, etc. - clue on the largest leaf that grows from it
  - 0 shrubbery reveals the stone shell. Break it with the pickaxe to reveal wood. Water restores stone over wood.
  - furnace, putting the treasure chest inside of the furnace, lighting it on fire, burns away the wood, revealing a metal chest (dirty and blackened). remember, everything is reversible, so if you repeat the same action here, the fire would magically reverse, restoring the original wood chest.
  - using the chest marker IRL, you can pull the chest out of the furnace
  - then rinse the dirty chest at the fountain, making it shiny silvery metal again, revealing another clue.
  - the furnace would become dirty after each use in the fire like that too.
  - a shiny forged key inserted into a shiny metal chest would open it
- lighter
  - fire icon for paper
  - infinite lighter
- water fountain
  - water icon for paper
  - could reverse some effects of lighter - like, each state transition is clearly defined, to be either directionally controlled by water & fire, or its a special interaction, in which case it would be normally reversible like other mechanics are, by interacting twice (a toggle state mechanic).
- furnace
- pickaxe
- coal rock (AR 5)
  - strike with the pickaxe to make coal powder. On the polished chest it forms black textured letters.
  - touch the coal ghost to the chest to recover the powder before loading it into the furnace.
- gold nugget (AR 6)
  - strike with the pickaxe to make gold powder. On the polished chest it forms textured gold letters.
  - touch the gold ghost to the chest to recover the powder before loading it into the crucible.
  - after smelting, the gold ghost cannot retrieve a transformed key directly.
- crucible (AR 7)
  - load gold powder, put into furnace, load coal powder for fuel and light the furnace.
  - take crucible out of furnace (using crucible AR marker ghost)
  - pour liquid gold on the polished chest for shiny gold lettering. Return the crucible ghost to the chest to reclaim the molten gold.
  - pour crucible with liquid gold onto shiny clean key mold
- key mold (AR 8)

todo/misc notes:
- make a complete game design table on each object, their icons, markers, mechanics, state transitions
- could make a COMPLETE finite state graph of every single object state possible. I suppose each marker would have its own separate finite state graph though. it is possible that they connect and overlap but we'd need to track the associations for the in-game state. it should be done in the simplest way possible to represent this, meaning we'd have the simplest possible source of truth as the master game state. that way there's no bugs, and we can clearly define all possible interactions, mechanics, required animations, states, etc. all from the start of the game design, instead of fixing bugs later as they are found. basically, all bugs and edge cases would be found just by defining these things correctly.
- fire + water vs undoable fire. ALSO other interactables that only have 1 interaction combo, would need to be reversible, since there's not always an associated way to reverse things.
- more on reversible vs 2 way stuff: chains of states are possible, like adding water to the treasure chest would grow more shrubbery, and fire would take more lighter interactions to burn away each layer of shrubbery. which would mean game design wise, the starting state could be 3 layers of shrubbery for example. and then new ideas form like having 6 layers of shrubbery (max) would grow some magical flower that contains another clue or something like that. so then the game becomes about navigating the entire state graph and all of its secret leaf nodes that are hard to navigate to.
- building the entire state graph in a complex way early on is a good way to make it a good game easily. without it being overwhelming to design. note that EVERY NODE must interact with every other possible object and its states. it would just have some special "wimpy" animation for each interaction that doesn't do anything special, but more of an easter egg and makes it more fun to explore the entire state graph. examples: water on things makes them wet for a few seconds then it dries off. fire does a flash of fire on things, but then cools off. pickaxe vs treasure chest, can't open it, but does some damage and then the damage auto heals magically reversing the pieces that fall off and restores them back.
- crucible could hold water. lighting it on fire just steams the water out.
- we need consistent terminology defined for everything externally and internally. with a full consistent overlap so external terms are a subset, internal terms are the superset. like the term "AR Marker", we should have some name for it, magical object or something cool?
- when markers occlude, the object should magically fold back up into a flat thing and shrink to 0 pixels magically, this should have sound effects. no rumble.
- when markers show up, the object should magically unfold from the marker, this should have sound effects. no rumble.
- can have a bit of timing leeway to avoid interrupting the fold/unfold, by assuming the marker is in its last position for some adjustable threshold const, say 2 seconds for now
- all objects should have some kind of subtle idle animation.
- animation tiers:
  - idle tier: very subtle animation, like leaves moving, shiny, magic shimmer. visuals, no idle audio.
  - invalid interaction tier: normal animation, something happens but nothing really happens and animates back to original state when done. some visual and some audio feedback, but no rumble feedback.
  - valid interaction tier: super amazing animation, satisfying, lots happening, clearly shows visual and audio feedback and rumble feedback for what happened.
- every single state transition should have dedicated sound effects, visual animations, and haptic rumbles.
- camera quality shader on all virtual things, so they blend in with the real physical world a bit better than cartoony 3D objects would normally. would be a nice aesthetic for this. can be a cheap shader runtime cost, nothing too heavy since its for mobile browsers.
- page rendering should be the full page for the camera and there should be a full-screen toggle in the top left corner. do an optimal (minimal) crop while preserving aspect ratio of camera, such that it fills the entire page, maybe the AR libraries have an idiomatic way to set this up correctly. restart button in top right corner.

additional notes to answer questions:
- I was typing stuff, then codex deleted everything I had typed.
- remove calcite, so its just gold and coal.
- forging the key is simple. you do the whole melting of the gold powder in the furnace, take out the crucible, pour it into the mold, cool off the mold with water, then hit it with the pickaxe, then you have a dirty key (controllable from the original rocks AR marker), rinse it off with water, to get a shiny key, which can open the shiny chest.
- correction: key mold is ceramic, so whenever hit with a pickaxe it breaks and becomes a crumbled key mold if empty. if you forged a key, and cooled it off, then that's how you get the key, which means the AR marker for the key mold is actually the key. which means the AR marker IRL would be a cardboard card like everything else so its easily movable. the only special one is the treasure chest which happens to be a large box instead of a small square card.
- if you don't cool the gold in the key mold, then breaking the mold results in molten gold + crumbled pieces state.
- big idea for consistency: ALL clues revealed using the treasure chest mechanic - they all show up on the treasure chest in their own unique ways! leaf clue, wood clue, shiny metal clue, striking with the pickaxe reveals engraved wood, sprinkling powdered ore on it, assembles the power to form a clue, dripping liquid gold onto the chest also writes the clue in gold, the key mold itself wouldn't need a clue because its the last object. so then forming the key and opening the chest reveals the present room clue (which is also again part of the chest). so every clue is revealed in some way using the chest mechanic!!!

steps for agent:

PHASE 1:
plan expansion. do this FIRST, define all possible state graph interactions in a clear way, make a dedicated design.html that shows all of it in a simple way using icons and stuff. hovering the nodes should show more details.

PHASE 2
- build the entire game and all required components. git commit partial progress and steps (no remote, don't push yet).
- generate the 9 illustrated AR markers and a QR code on the last sheet pointing to https://ayebear.com/scavenger-hunt-2026
  - this link will be deployed later after its all finished. make use of local git commits as much as you need to for now, but no need to push anything yet.
- need a simple npm run dev, that hosts a LAN server so I can test all of it from my phone. bind to 0.0.0.0 so it works on LAN. not sure if we need an `npm run build` or whatever, that makes a dist folder with the index.html that is hosted for prod, that is fine if that is necessary and makes it easier to bundle.
- test the game interactions, verify its fun, good, works correctly.

## Additional notes from agent

### Phase 1 design notebook

Open [design.html](design.html) directly in a browser. Keep its sibling JavaScript and CSS files in the same directory. No server, installation or camera access is needed.

The nine-marker list takes precedence over the early sketches. The lighter starts the hunt. Coal rock and gold nugget each have their own marker. The crucible is AR 7. The ceramic mold under the taped QR code is AR 8 and carries the key after extraction.

- **Simulator** starts with the chest and lighter. Select a pair, preview the action and perform it once. A new selection represents separating the markers. Each marker has exactly one contact target, including when it becomes a ghost. Select AR 8 to move the released key. The guided solution button performs the suggested step. Any hidden marker can be collected early.
- **Sandbox** has all nine markers. Each mode saves its puzzle and journal independently in localStorage when available. Undo and redo are session controls. “Reverse with markers” uses the physical game rules.
- **State graphs** show the changing properties of the objects. Hover, focus or tap a node for incoming and outgoing actions. Static tools appear in the field guide and interaction matrix. A graph edge may require other properties shown in its example.
- **Interactions** covers all 36 distinct marker pairs. Filter both sides to explore state-dependent outcomes.
- **Checks** enumerates reachable puzzle states, checks the forward and reverse routes and lets you load any state in Sandbox. Discovery history, animation and visibility do not change physical reachability.
- **Feedback** documents the planned visuals, sounds and vibration timings. The development server also enables sound previews.

### Clues and proposed additions

| Clue surface | Text |
| --- | --- |
| Stone shell | Middle floor bathroom |
| Largest garden leaf | Garage tool bench |
| Wood under the stone shell | Wood stove |
| Polished metal | Mark's room closet |
| Black textured coal letters | Eric's room closet |
| Textured gold powder letters | Kitchen bowls cabinet |
| Shiny molten gold letters | Under the first QR code |
| Treasure inside the open chest | The presents are upstairs in the present room! |

All eight clues appear on the chest. The journal remembers previous discoveries. Powder and liquid lettering reserve the material until the original marker touches the chest again. Use AR 5 for coal, AR 6 for gold powder and AR 7 for molten gold. Rinsing, overwriting and other contacts cannot bypass retrieval. The mold has no separate clue.

- A **marker** controls an object. A **ghost** occupies the original marker while the object is elsewhere. A ghost can retrieve an attached object. A transformed material must first be restored to a recoverable form.
- The furnace holds one chest or crucible and a separate coal load. Bare wood needs only the furnace and lighter because the polished metal reveals the coal location. Soot is washable and never prevents firing. Heating a loaded chest or smelting takes priority over toggling coal. Reverse smelting restores the coal, including its former glow.
- Water in a retrieved crucible can grow vegetation, clean the chest, furnace, mold or key, cool a casting or quench loose coal. Pouring consumes the water. A water-filled pot cleans a sooty furnace before it can be loaded.
- The mold starts dirty. Repeating a rinse on the clean empty mold before casting reverses cleaning. Striking the empty mold creates shards. Breaking a hot casting leaves liquid gold among the shards. Strike either again to repair the mold. Breaking a cooled casting produces the dirty key on AR 8. Strike the key and shards again to reverse extraction. Reheat the cooled casting with the lighter, then touch the hot mold with an empty crucible to reverse pouring. Insert the retrieved molten crucible into the furnace and use the lighter to reverse smelting.
- Direct rinse actions on the chest and key leave them shiny. Reverse the furnace or extraction transformation and repeat it to recover the dirty state. An inserted key must be retrieved before reversing extraction.
- The rules in `src/rules.js` supply the simulator, matrix and state diagrams. Each physical state stores chest finish and inscription, furnace contents and soot, gold phase, coal location and heat, crucible water, mold cleanliness and ceramic integrity. A material inscription temporarily transfers ownership to the chest while preserving the material phase for retrieval. The state-space checks run in `graph.js` on page load.
