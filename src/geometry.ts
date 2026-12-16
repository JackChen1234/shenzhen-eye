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

// Ramp / Staircase + Escalator bays connecting B1F (Y=0) to B2F (Y=-5.2)
// Each bay is 5.2m wide: half granite walking staircase, half stainless-steel escalator
export const RAMP_WIDTH = 5.2
export const WEST_RAMP = { xMin: -12.6, xMax: -7.4, zTop: -11.5, zBot: 5.5 }
export const EAST_RAMP = { xMin: 7.4, xMax: 12.6, zTop: 11.5, zBot: -5.5 }

// B2F viewing galleries flanking the glass tunnel
export const B2F_WEST_PLAT = { xMin: -13.2, xMax: -5.85, zMin: -24, zMax: 24 }
export const B2F_EAST_PLAT = { xMin: 5.85, xMax: 13.2, zMin: -24, zMax: 24 }

// Starting spawn point on B1F south viewing edge looking toward the 9m skylight, stairs & B2F tunnel
export const SPAWN = {
  x: 0,
  y: B1F_Y,
  z: 16.5,
  yaw: 0, // Looking toward -Z (north, across lightwell & dome)
  pitch: 0.24, // Balanced framing: Fermat spiral dome + skylight above, lightwell & stairs below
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
  // Check West Staircase + Escalator Bay
  if (x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot) {
    const t = clamp((z - WEST_RAMP.zTop) / (WEST_RAMP.zBot - WEST_RAMP.zTop), 0, 1)
    const y = B1F_Y + (B2F_Y - B1F_Y) * t
    if (Math.abs(currentY - y) < 2.8) {
      return { y, zone: 'ramp', inWater2126: t > 0.88 }
    }
  }

  // Check East Staircase + Escalator Bay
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

function insideB1FBoundary(x: number, z: number): boolean {
  // Central circular atrium
  if (Math.hypot(x, z) <= ATRIUM_RADIUS - 1.1) return true
  // West Wing (City Hub West & Line 11/14 West Concourse)
  if (x <= 0 && x >= -52.5 && Math.abs(z) <= 8.8) return true
  // East Wing (City Hub East & Line 2/10 Transfer)
  if (x >= 0 && x <= 52.5 && Math.abs(z) <= 8.8) return true
  // North Wing (North Concourse & Exits 13-16)
  if (z <= 0 && z >= -44.5 && Math.abs(x) <= 7.8) return true
  // South Wing (South Corridor toward Gangxia Station)
  if (z >= 0 && z <= 44.5 && Math.abs(x) <= 7.8) return true
  return false
}

/**
 * Resolves horizontal player movement against architectural boundaries:
 * - B1F central atrium + 4 extending concourse wings + open stairwells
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

  const prevSample = sampleFloor(px, pz, currentY)

  if (prevSample.zone === 'b2f' || (prevSample.zone === 'ramp' && currentY < -2.6)) {
    const onWestRamp =
      x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot
    const onEastRamp =
      x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop

    if (!onWestRamp && !onEastRamp) {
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
    const onWestRamp =
      x >= WEST_RAMP.xMin && x <= WEST_RAMP.xMax && z >= WEST_RAMP.zTop && z <= WEST_RAMP.zBot
    const onEastRamp =
      x >= EAST_RAMP.xMin && x <= EAST_RAMP.xMax && z >= EAST_RAMP.zBot && z <= EAST_RAMP.zTop

    if (prevSample.zone === 'ramp') {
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
      // Prevent walking sideways into the open stairwell cutouts from B1F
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

    // Keep inside B1F atrium + 4 extending concourse wings (slide along walls)
    if (!insideB1FBoundary(x, z)) {
      if (insideB1FBoundary(x, pz)) {
        z = pz
      } else if (insideB1FBoundary(px, z)) {
        x = px
      } else {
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
