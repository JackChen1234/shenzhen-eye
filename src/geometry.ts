// Shared architectural dimensions, walkable heightmap, and collision boundaries
// for Shenzhen Gangxia North Station ("Shenzhen Eye") — 4-Line Super Hub:
// - B1F (Y = 0): Central Fermat Spiral Atrium, West City Hub, East Line 2/8 Platform, N/S Corridors
// - B2F (Y = -5.2): Line 14 (West Track) & Line 11 (East Track) Glass Tunnel Platforms
// - B3F (Y = -10.4): Line 10 Perpendicular (East-West) Deep Platform, linked from B2F via transfer stairs

export const B1F_Y = 0
export const B2F_Y = -5.2
export const B3F_Y = -10.4
export const ATRIUM_RADIUS = 25.5
export const SKYLIGHT_RADIUS = 4.5 // 9m diameter central skylight ("深圳之眼")
export const DOME_BASE_Y = 6.0
export const DOME_TOP_Y = 16.5

// 16:30 Shenzhen golden-hour sun: slants dramatically through the 9m oculus,
// casting long warm golden light ellipses across the granite floor and B2F glass vault.
export const SUN_POS = { x: 18, y: 28, z: -15 }

// B2F Glass Tunnel & Track geometry (runs along Z axis: Line 14 & Line 11)
export const TUNNEL_HALF_W = 5.4 // Glass walls sit at X = ±5.4m
export const TRACK_14_X = -2.75 // West track: Line 14 (Yellow)
export const TRACK_11_X = 2.75 // East track: Line 11 (Burgundy)
export const LIGHTWELL_HALF_X = 7.2
export const LIGHTWELL_HALF_Z = 12.5

// B1F East Wing Line 2/8 Track (runs along Z axis behind East Wing PSDs at X = 48.8m)
export const LINE2_PSD_X = 48.8
export const TRACK_2_X = 51.4

// B3F Line 10 Platform & Track (runs perpendicular along X axis at Z = -22m)
export const B3F_PLAT = { xMin: -22, xMax: 22, zMin: -25.8, zMax: -17.6 }
export const LINE10_PSD_Z = -25.8
export const TRACK_10_Z = -28.4

// B1F <-> B2F Staircase + Escalator bays (5.2m wide: granite stairs + parallel escalator)
export const RAMP_WIDTH = 5.2
export const WEST_RAMP = { xMin: -12.6, xMax: -7.4, zTop: -11.5, zBot: 5.5 }
export const EAST_RAMP = { xMin: 7.4, xMax: 12.6, zTop: 11.5, zBot: -5.5 }

// B2F viewing galleries flanking the glass tunnel
export const B2F_WEST_PLAT = { xMin: -13.2, xMax: -5.85, zMin: -24, zMax: 24 }
export const B2F_EAST_PLAT = { xMin: 5.85, xMax: 13.2, zMin: -24, zMax: 24 }

// B2F <-> B3F Line 10 Transfer Staircase + Escalator nodes (descending North from Z = -8.5 to -21.5)
export const B2F_TO_B3F_WEST = { xMin: -12.5, xMax: -8.5, zTop: -8.5, zBot: -21.5 }
export const B2F_TO_B3F_EAST = { xMin: 8.5, xMax: 12.5, zTop: -8.5, zBot: -21.5 }

// Starting spawn point on B1F south viewing edge looking toward the 9m skylight, stairs & B2F tunnel
export const SPAWN = {
  x: 0,
  y: B1F_Y,
  z: 16.5,
  yaw: 0,
  pitch: 0.24,
}

export type StationZone = 'b1f' | 'b1f-line2' | 'b1f-west' | 'ramp' | 'b2f' | 'ramp-b3f' | 'b3f'

export interface FloorSample {
  y: number
  zone: StationZone
  inWater2126: boolean
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

/**
 * Returns the floor height and zone at (x, z), disambiguated by the player's
 * current vertical level `currentY` so B1F, B2F, and B3F can overlap cleanly.
 */
export function sampleFloor(x: number, z: number, currentY: number): FloorSample {
  // 1. Check B2F <-> B3F Line 10 transfer stairs (when on B2F or B3F)
  if (currentY < -2.6) {
    for (const r of [B2F_TO_B3F_WEST, B2F_TO_B3F_EAST]) {
      if (x >= r.xMin && x <= r.xMax && z <= r.zTop && z >= r.zBot) {
        const t = clamp((r.zTop - z) / (r.zTop - r.zBot), 0, 1)
        const y = B2F_Y + (B3F_Y - B2F_Y) * t
        if (Math.abs(currentY - y) < 2.8) {
          return { y, zone: 'ramp-b3f', inWater2126: t > 0.85 }
        }
      }
    }
  }

  // 2. If currently on B3F level (Line 10)
  if (currentY < -7.8) {
    return { y: B3F_Y, zone: 'b3f', inWater2126: true }
  }

  // 3. Check B1F <-> B2F West & East Staircase + Escalator Bays
  if (x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot) {
    const t = clamp((z - WEST_RAMP.zTop) / (WEST_RAMP.zBot - WEST_RAMP.zTop), 0, 1)
    const y = B1F_Y + (B2F_Y - B1F_Y) * t
    if (Math.abs(currentY - y) < 2.8) {
      return { y, zone: 'ramp', inWater2126: t > 0.88 }
    }
  }

  if (x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop) {
    const t = clamp((EAST_RAMP.zTop - z) / (EAST_RAMP.zTop - EAST_RAMP.zBot), 0, 1)
    const y = B1F_Y + (B2F_Y - B1F_Y) * t
    if (Math.abs(currentY - y) < 2.8) {
      return { y, zone: 'ramp', inWater2126: t > 0.88 }
    }
  }

  // 4. If currently on B2F level (Line 14 / Line 11)
  if (currentY < -2.6) {
    return { y: B2F_Y, zone: 'b2f', inWater2126: true }
  }

  // 5. B1F concourse & wings
  const r = Math.hypot(x, z)
  const zone: StationZone = x > 26 ? 'b1f-line2' : x < -26 ? 'b1f-west' : 'b1f'
  return {
    y: B1F_Y,
    zone,
    inWater2126: r < 14.5,
  }
}

function insideB1FBoundary(x: number, z: number): boolean {
  if (Math.hypot(x, z) <= ATRIUM_RADIUS - 1.1) return true
  // West Wing (City Hub West)
  if (x <= 0 && x >= -52.5 && Math.abs(z) <= 8.8) return true
  // East Wing (Line 2/8 Platform & Transfer Concourse — stops cleanly in front of Line 2 PSDs at X = 48.8)
  if (x >= 0 && x <= LINE2_PSD_X - 0.65 && Math.abs(z) <= 8.8) return true
  // North Wing
  if (z <= 0 && z >= -44.5 && Math.abs(x) <= 7.8) return true
  // South Wing
  if (z >= 0 && z <= 44.5 && Math.abs(x) <= 7.8) return true
  return false
}

/**
 * Resolves horizontal player movement across B1F (Atrium + 4 wings + Line 2/8),
 * B2F (Line 14 & Line 11 Glass Tunnel), and B3F (Line 10 Deep Platform).
 */
export function resolveMovement(
  nx: number,
  nz: number,
  px: number,
  pz: number,
  currentY: number
): { x: number; z: number; floor: FloorSample } {
  let x = nx
  let z = nz

  const prevSample = sampleFloor(px, pz, currentY)

  // --- B3F LEVEL (LINE 10) ---
  if (prevSample.zone === 'b3f' || (prevSample.zone === 'ramp-b3f' && currentY < -7.8)) {
    const onW3 =
      x >= B2F_TO_B3F_WEST.xMin && x <= B2F_TO_B3F_WEST.xMax && z <= B2F_TO_B3F_WEST.zTop && z >= B2F_TO_B3F_WEST.zBot
    const onE3 =
      x >= B2F_TO_B3F_EAST.xMin && x <= B2F_TO_B3F_EAST.xMax && z <= B2F_TO_B3F_EAST.zTop && z >= B2F_TO_B3F_EAST.zBot

    if (!onW3 && !onE3) {
      x = clamp(x, B3F_PLAT.xMin + 0.5, B3F_PLAT.xMax - 0.5)
      z = clamp(z, B3F_PLAT.zMin + 0.55, B3F_PLAT.zMax - 0.5)
    } else if (onW3) {
      x = clamp(x, B2F_TO_B3F_WEST.xMin + 0.35, B2F_TO_B3F_WEST.xMax - 0.35)
    } else {
      x = clamp(x, B2F_TO_B3F_EAST.xMin + 0.35, B2F_TO_B3F_EAST.xMax - 0.35)
    }
  }
  // --- B2F LEVEL (LINES 14 & 11) ---
  else if (
    prevSample.zone === 'b2f' ||
    (prevSample.zone === 'ramp' && currentY < -2.6) ||
    (prevSample.zone === 'ramp-b3f' && currentY >= -7.8)
  ) {
    const onWestRamp =
      x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot
    const onEastRamp =
      x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop
    const onW3 =
      x >= B2F_TO_B3F_WEST.xMin && x <= B2F_TO_B3F_WEST.xMax && z <= B2F_TO_B3F_WEST.zTop && z >= B2F_TO_B3F_WEST.zBot
    const onE3 =
      x >= B2F_TO_B3F_EAST.xMin && x <= B2F_TO_B3F_EAST.xMax && z <= B2F_TO_B3F_EAST.zTop && z >= B2F_TO_B3F_EAST.zBot

    if (!onWestRamp && !onEastRamp && !onW3 && !onE3) {
      if (px < 0) {
        x = clamp(x, B2F_WEST_PLAT.xMin + 0.45, B2F_WEST_PLAT.xMax - 0.15)
        z = clamp(z, B2F_WEST_PLAT.zMin + 0.5, B2F_WEST_PLAT.zMax - 0.5)
      } else {
        x = clamp(x, B2F_EAST_PLAT.xMin + 0.15, B2F_EAST_PLAT.xMax - 0.45)
        z = clamp(z, B2F_EAST_PLAT.zMin + 0.5, B2F_EAST_PLAT.zMax - 0.5)
      }
    } else if (onWestRamp) {
      x = clamp(x, WEST_RAMP.xMin + 0.35, WEST_RAMP.xMax - 0.35)
    } else if (onEastRamp) {
      x = clamp(x, EAST_RAMP.xMin + 0.35, EAST_RAMP.xMax - 0.35)
    } else if (onW3) {
      x = clamp(x, B2F_TO_B3F_WEST.xMin + 0.35, B2F_TO_B3F_WEST.xMax - 0.35)
    } else if (onE3) {
      x = clamp(x, B2F_TO_B3F_EAST.xMin + 0.35, B2F_TO_B3F_EAST.xMax - 0.35)
    }
  }
  // --- B1F LEVEL (ATRIUM + 4 WINGS + LINE 2/8) ---
  else {
    const onWestRamp =
      x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot
    const onEastRamp =
      x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop

    if (prevSample.zone === 'ramp') {
      if (px < 0) {
        if (z > WEST_RAMP.zTop + 0.2) x = clamp(x, WEST_RAMP.xMin + 0.35, WEST_RAMP.xMax - 0.35)
      } else {
        if (z < EAST_RAMP.zTop - 0.2) x = clamp(x, EAST_RAMP.xMin + 0.35, EAST_RAMP.xMax - 0.35)
      }
    } else {
      if (onWestRamp && pz > WEST_RAMP.zTop + 0.6) {
        x = px < -10 ? WEST_RAMP.xMin - 0.3 : WEST_RAMP.xMax + 0.3
      }
      if (onEastRamp && pz < EAST_RAMP.zTop - 0.6) {
        x = px > 10 ? EAST_RAMP.xMax + 0.3 : EAST_RAMP.xMin - 0.3
      }
    }

    // Keep outside the central B1F lightwell cutout
    const pad = 0.55
    const lwX = LIGHTWELL_HALF_X + pad
    const lwZ = LIGHTWELL_HALF_Z + pad
    if (Math.abs(x) < lwX && Math.abs(z) < lwZ) {
      const dx = lwX - Math.abs(x)
      const dz = lwZ - Math.abs(z)
      if (dx < dz) x = x < 0 ? -lwX : lwX
      else z = z < 0 ? -lwZ : lwZ
    }

    if (!insideB1FBoundary(x, z)) {
      if (insideB1FBoundary(x, pz)) z = pz
      else if (insideB1FBoundary(px, z)) x = px
      else {
        x = px
        z = pz
      }
    }
  }

  const floor = sampleFloor(x, z, currentY)
  return { x, z, floor }
}

/**
 * Deterministic PRNG (Mulberry32) so 2026 & 2126 foliage/details are reproducible.
 */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
