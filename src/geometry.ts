// Shared architectural dimensions, walkable heightmap, and collision boundaries
// for Shenzhen Gangxia North Station ("Shenzhen Eye").
// Units are in meters. Y = 0 is the B1F main concourse floor; Y = -5.2 is B2F.

export const B1F_Y = 0
export const B2F_Y = -5.2
export const ATRIUM_RADIUS = 25.5
export const SKYLIGHT_RADIUS = 4.5 // 9m diameter central skylight ("深圳之眼")
export const DOME_BASE_Y = 6.0
export const DOME_TOP_Y = 16.5

// Near-noon sun (best light window 11:00–14:00): steep enough that the 9m oculus
// projects a bright ellipse onto the B1F floor edge and down into the B2F glass tunnel.
export const SUN_POS = { x: 6, y: 44, z: -8 }

// B2F Glass Tunnel & Track geometry (runs along Z axis)
export const TUNNEL_HALF_W = 5.4 // Glass walls sit at X = ±5.4m
export const TRACK_14_X = -2.75 // West track: Line 14 (Yellow)
export const TRACK_11_X = 2.75 // East track: Line 11 (Burgundy)
export const LIGHTWELL_HALF_X = 7.2
export const LIGHTWELL_HALF_Z = 12.5

// Ramp / Escalator zones connecting B1F (Y=0) to B2F (Y=-5.2)
// West ramp: X in [-11.8, -8.6], Z goes from -12.5 (Y=0) down to +4.5 (Y=-5.2)
// East ramp: X in [8.6, 11.8], Z goes from +12.5 (Y=0) down to -4.5 (Y=-5.2)
export const RAMP_WIDTH = 3.2
export const WEST_RAMP = { xMin: -11.6, xMax: -8.4, zTop: -12.5, zBot: 4.5 }
export const EAST_RAMP = { xMin: 8.4, xMax: 11.6, zTop: 12.5, zBot: -4.5 }

// B2F viewing galleries flanking the glass tunnel
export const B2F_WEST_PLAT = { xMin: -12.2, xMax: -5.85, zMin: -24, zMax: 24 }
export const B2F_EAST_PLAT = { xMin: 5.85, xMax: 12.2, zMin: -24, zMax: 24 }

// Starting spawn point on B1F south viewing edge looking toward the 9m skylight & B2F tunnel
export const SPAWN = {
  x: 0,
  y: B1F_Y,
  z: 16.5,
  yaw: 0, // Looking toward -Z (north, across lightwell & dome)
  pitch: 0.28, // Hero upward framing of the white Fermat-spiral vortex & 9m oculus
}

export interface FloorSample {
  y: number
  zone: 'b1f' | 'ramp' | 'b2f'
  inWater2126: boolean
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

/**
 * Returns the floor height and zone at (x, z), disambiguated by the player's
 * current vertical level `currentY` so B1F and B2F can overlap cleanly.
 */
export function sampleFloor(x: number, z: number, currentY: number): FloorSample {
  // Check West Ramp
  if (x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot) {
    const t = clamp((z - WEST_RAMP.zTop) / (WEST_RAMP.zBot - WEST_RAMP.zTop), 0, 1)
    const y = B1F_Y + (B2F_Y - B1F_Y) * t
    if (Math.abs(currentY - y) < 2.8) {
      return { y, zone: 'ramp', inWater2126: t > 0.88 }
    }
  }

  // Check East Ramp
  if (x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop) {
    const t = clamp((EAST_RAMP.zTop - z) / (EAST_RAMP.zTop - EAST_RAMP.zBot), 0, 1)
    const y = B1F_Y + (B2F_Y - B1F_Y) * t
    if (Math.abs(currentY - y) < 2.8) {
      return { y, zone: 'ramp', inWater2126: t > 0.88 }
    }
  }

  // If currently on B2F level
  if (currentY < -2.6) {
    return {
      y: B2F_Y,
      zone: 'b2f',
      inWater2126: true,
    }
  }

  // B1F concourse: shallow rainwater pool in 2126 around the central skylight rim
  const r = Math.hypot(x, z)
  return {
    y: B1F_Y,
    zone: 'b1f',
    inWater2126: r < 14.5,
  }
}

/**
 * Resolves horizontal player movement against architectural boundaries:
 * - B1F circular concourse perimeter, lightwell glass balustrades, ramp guardrails
 * - B2F glass tunnel walls and outer platform walls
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

  // Determine whether player is on a ramp, B2F, or B1F
  const prevSample = sampleFloor(px, pz, currentY)

  if (prevSample.zone === 'b2f' || (prevSample.zone === 'ramp' && currentY < -2.6)) {
    // Check if climbing onto West Ramp from B2F
    const onWestRamp =
      x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot
    const onEastRamp =
      x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop

    if (!onWestRamp && !onEastRamp) {
      // Constrain to either West or East B2F viewing platform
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
    }
  } else {
    // On B1F or upper half of ramp
    const onWestRamp =
      x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot
    const onEastRamp =
      x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop

    if (prevSample.zone === 'ramp') {
      // Keep inside ramp side walls unless exiting at the top
      if (px < 0) {
        if (z > WEST_RAMP.zTop + 0.2) {
          x = clamp(x, WEST_RAMP.xMin + 0.35, WEST_RAMP.xMax - 0.35)
        }
      } else {
        if (z < EAST_RAMP.zTop - 0.2) {
          x = clamp(x, EAST_RAMP.xMin + 0.35, EAST_RAMP.xMax - 0.35)
        }
      }
    } else {
      // Prevent walking sideways into the sunken ramp wells from B1F
      if (onWestRamp && pz > WEST_RAMP.zTop + 0.6) {
        x = px < -10 ? WEST_RAMP.xMin - 0.3 : WEST_RAMP.xMax + 0.3
      }
      if (onEastRamp && pz < EAST_RAMP.zTop - 0.6) {
        x = px > 10 ? EAST_RAMP.xMax + 0.3 : EAST_RAMP.xMin - 0.3
      }
    }

    // Keep outside the central B1F lightwell cutout (X in [-7.2, 7.2], Z in [-12.5, 12.5])
    const pad = 0.55
    const lwX = LIGHTWELL_HALF_X + pad
    const lwZ = LIGHTWELL_HALF_Z + pad
    if (Math.abs(x) < lwX && Math.abs(z) < lwZ) {
      const dx = lwX - Math.abs(x)
      const dz = lwZ - Math.abs(z)
      if (dx < dz) {
        x = x < 0 ? -lwX : lwX
      } else {
        z = z < 0 ? -lwZ : lwZ
      }
    }

    // Keep inside B1F circular concourse perimeter (with 4 short transfer alcoves)
    const r = Math.hypot(x, z)
    const maxR = ATRIUM_RADIUS - 1.2
    if (r > maxR) {
      const scale = maxR / r
      x *= scale
      z *= scale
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
