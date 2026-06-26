// Shared world constants for the Darkfiz castle.
export const ROOM = 18;        // interior size of a room cell (units)
export const WALL_H = 7;       // wall height
export const WALL_T = 0.6;     // wall thickness
export const DOOR_W = 4.6;     // doorway width
export const DOOR_H = 5.0;     // doorway height
export const EYE = 1.85;       // camera eye height
export const PLAYER_R = 0.85;  // player collision radius

// Monochrome palette — the world drained of colour.
export const COL = {
  ink: 0x05060a,       // background ink
  bone: 0xe9eef7,      // primary wireframe white
  ash: 0x7d8aa0,       // dim wireframe
  blood: 0xff3b57,     // enemies / danger
  gold: 0xffd86b,      // treasure / keys
  oracle: 0x6bf0ff,    // oracle glow
  nft: 0xb98bff,       // nft frames
};

// Map grid direction helpers. North is -Z (up on the minimap).
export const DIRS = {
  N: { dx: 0, dr: -1 },
  S: { dx: 0, dr: 1 },
  E: { dx: 1, dr: 0 },
  W: { dx: -1, dr: 0 },
};
