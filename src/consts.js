// Distances use the width of the printed tracking image.
export const TRACKER_INCHES = 4
// Each model uses OBJECT_SCALE × its multiplier below, in marker order.
export const OBJECT_SCALE = 1
export const OBJECT_SCALES = {
  chest: 2,
  lighter: 0.75,
  fountain: 1,
  furnace: 1,
  pickaxe: 1,
  coal: 1,
  gold: 1,
  crucible: 1,
  mold: 1
}

export const OBJECT_OPACITY = 0.9     // Virtual layer from 0 (invisible) to 1 (opaque)
export const OBJECT_HEIGHT = 0.25       // Resting height above the marker
export const HOVER_AMPLITUDE = 0.022   // Up and down travel on either side
export const CONTACT_LIFT = 0.09       // Extra height during an interaction

export const INITIAL_OBJECT_ANGLE_DEG = 0 // 0 lies flat on the marker, 90 stands upright

// Base opacity from 0 (invisible) to 1 (opaque). The seal pulses around it.
export const MAGIC_PLATFORM_ALPHA = 0.50

// Duration of the writing animation for later clues. Wood is always engraved.
export const CLUE_REVEAL_MS = 1800

// Marker axes in image widths, independent of model scale and rotation.
// +X right, +Y toward the top edge, +Z away from the printed face.
export const OBJECT_OFFSETS = {
  chest:    [0, 0, -1],
  lighter:  [0, 0.3, 0],
  fountain: [0, 0, 0],
  furnace:  [0, 0, 0],
  pickaxe:  [0, 0.4, 0],
  coal:     [0, 0, 0],
  gold:     [0, 0, 0],
  crucible: [0, 0, 0],
  mold:     [0, 0, 0]
}
export const UPRIGHT = ['fountain', 'furnace', 'crucible']
export const GHOST_ALPHA = 0.08
export const FLAME_GRAVITY = 0.25 // 0 follows wick, 1 points straight up
export const FLAME_SCALE = 1.5   // Relative to original world size
export const INTERACTION_MS = 1150
