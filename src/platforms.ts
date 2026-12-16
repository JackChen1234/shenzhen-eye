import * as THREE from 'three'
import {
  B1F_Y,
  B2F_TO_B3F_EAST,
  B2F_TO_B3F_WEST,
  B2F_Y,
  B3F_PLAT,
  B3F_Y,
  LINE10_PSD_Z,
  LINE2_PSD_X,
  TRACK_10_Z,
  TRACK_2_X,
} from './geometry'
import { createContactAO, createMetroBench, createRecyclingBin, type SharedPropMats } from './props'
import {
  createDiamondTrussCeilingTexture,
  createFloorDecalTexture,
  createKeepClearDecalTexture,
  createLineEntranceTotemTexture,
  createPSDHeaderTexture,
  createPlatformBoardTexture,
} from './textures'

export interface PlatformMats {
  floor: THREE.Material
  wall: THREE.Material
  darkMetal: THREE.Material
  glass: THREE.Material
  tactile: THREE.Material
  props: SharedPropMats
}

/**
 * Builds a backlit vertical Line Entrance Totem Pillar (每条地铁线入口详情立柱)
 * with line color accent strip, route directions, level info, and first/last train hours.
 */
function createEntranceTotem(
  line: '14' | '11' | '2' | '10',
  weathered: boolean,
  darkMetal: THREE.Material
): THREE.Group {
  const g = new THREE.Group()
  g.add(createContactAO(1.1, 0.7))

  const tex = createLineEntranceTotemTexture(line, weathered)
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: weathered ? 0x050705 : 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: weathered ? 0.06 : 0.55,
    roughness: 0.22,
  })

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.35, 0.22), [
    darkMetal,
    darkMetal,
    darkMetal,
    darkMetal,
    faceMat,
    faceMat,
  ])
  body.position.y = 1.175
  body.castShadow = true
  g.add(body)

  return g
}

/**
 * Builds a glowing colored Line Entrance Portal Arch framing a staircase or transfer corridor.
 */
function createPortalArch(width: number, height: number, colorHex: number, weathered: boolean, darkMetal: THREE.Material): THREE.Group {
  const g = new THREE.Group()
  const accentMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x3f443d : colorHex,
    emissive: weathered ? 0x000000 : colorHex,
    emissiveIntensity: weathered ? 0 : 0.65,
    roughness: 0.3,
  })
  // Left & right slim portal posts
  for (const sx of [-width / 2, width / 2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, height, 0.22), darkMetal)
    post.position.set(sx, height / 2, 0)
    g.add(post)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - 0.2, 0.24), accentMat)
    stripe.position.set(sx, height / 2, 0)
    g.add(stripe)
  }
  // Overhead colored header beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, 0.28, 0.28), darkMetal)
  beam.position.set(0, height, 0)
  g.add(beam)
  const beamLed = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.3), accentMat)
  beamLed.position.set(0, height - 0.12, 0)
  g.add(beamLed)

  return g
}

/**
 * Builds the real Gangxia North multi-line platforms & 4-line entrance details:
 * 1. Entrance totems & colored portal arches for Lines 2/8, 10, 11, 14
 * 2. B1F East Wing Line 2/8 Platform (pale-yellow/orange theme + PSDs + rails + tunnel)
 * 3. B2F -> B3F Transfer Staircases (Pink Line 10 transfer nodes)
 * 4. B3F Deep Perpendicular Line 10 Platform (East-West axis + pink PSDs + rails + tunnel)
 */
export function buildMultiLinePlatforms(era: '2026' | '2126', m: PlatformMats): THREE.Group {
  const is2126 = era === '2126'
  const group = new THREE.Group()

  const railMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c4a3a : 0x9aa4b0,
    roughness: is2126 ? 0.85 : 0.28,
    metalness: 0.85,
  })
  const tunnelMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x161916 : 0x1a2028,
    roughness: 0.9,
    side: THREE.BackSide,
  })
  const trackBedMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x262924 : 0x2b3036,
    roughness: 0.92,
  })

  // =========================================================================
  // 1. ALL 4 METRO LINES' ENTRANCE DETAILS (Portal Arches + Timetable Totems)
  // =========================================================================
  // Line 14 Entrance (B1F West Stairwell top -> B2F)
  const arch14 = createPortalArch(5.3, 3.2, 0xf2c94c, is2126, m.darkMetal)
  arch14.position.set(-10.0, B1F_Y, -11.7)
  group.add(arch14)
  const totem14 = createEntranceTotem('14', is2126, m.darkMetal)
  totem14.position.set(-13.4, B1F_Y, -11.7)
  group.add(totem14)

  // Line 11 Entrance (B1F East Stairwell top -> B2F)
  const arch11 = createPortalArch(5.3, 3.2, 0x8f2d6c, is2126, m.darkMetal)
  arch11.position.set(10.0, B1F_Y, 11.7)
  group.add(arch11)
  const totem11 = createEntranceTotem('11', is2126, m.darkMetal)
  totem11.position.set(13.4, B1F_Y, 11.7)
  group.add(totem11)

  // Line 2/8 Entrance (B1F East Wing threshold -> Line 2/8 Platform)
  const totem2 = createEntranceTotem('2', is2126, m.darkMetal)
  totem2.position.set(24.5, B1F_Y, -7.2)
  totem2.rotation.y = -Math.PI / 2
  group.add(totem2)

  // Line 10 Entrance Totem on B1F (guiding to B2F -> B3F) + Pink Portal Arches on B2F North
  const totem10B1 = createEntranceTotem('10', is2126, m.darkMetal)
  totem10B1.position.set(7.6, B1F_Y, -15.2)
  group.add(totem10B1)

  // =========================================================================
  // 2. B1F EAST WING: LINE 2/8 PLATFORM (Pale-Yellow/Orange Theme + PSDs)
  // =========================================================================
  const line2Len = 19.2
  const line2H = 4.6

  // Pale-yellow theme wall trim (real Gangxia North Line 2 color scheme)
  const paleYellowMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c5b48 : 0xf6ecc8,
    roughness: is2126 ? 0.85 : 0.32,
  })
  for (const sz of [-9.2, 9.2]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.14), paleYellowMat)
    trim.position.set(43.5, 2.1, sz)
    group.add(trim)
  }

  // Line 2/8 Platform Screen Doors (glass wall + orange PSD route-map fascia) at X = LINE2_PSD_X
  const psd2Glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, line2H, line2Len), m.glass)
  psd2Glass.position.set(LINE2_PSD_X, B1F_Y + line2H / 2, 0)
  group.add(psd2Glass)

  const psd2Tex = createPSDHeaderTexture('2', is2126)
  const psd2Mat = new THREE.MeshStandardMaterial({
    map: psd2Tex,
    emissive: is2126 ? 0x050605 : 0xffffff,
    emissiveMap: psd2Tex,
    emissiveIntensity: is2126 ? 0.05 : 0.45,
    roughness: 0.25,
  })
  const psd2Header = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, line2Len), [
    psd2Mat,
    psd2Mat,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
  ])
  psd2Header.position.set(LINE2_PSD_X, B1F_Y + 2.65, 0)
  group.add(psd2Header)

  // Orange LED accent bar along top of Line 2/8 PSDs
  const line2Top = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.3, line2Len),
    new THREE.MeshStandardMaterial({
      color: is2126 ? 0x3b3d38 : 0xd96b27,
      emissive: is2126 ? 0x000000 : 0xd96b27,
      emissiveIntensity: is2126 ? 0 : 0.65,
    })
  )
  line2Top.position.set(LINE2_PSD_X, B1F_Y + line2H - 0.15, 0)
  group.add(line2Top)

  // Vertical mullions & yellow tactile edge strip on Line 2/8 platform
  for (let z = -8; z <= 8; z += 3.2) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, line2H, 0.1), m.darkMetal)
    mullion.position.set(LINE2_PSD_X, B1F_Y + line2H / 2, z)
    group.add(mullion)
  }
  const line2Safety = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, line2Len - 1), m.tactile)
  line2Safety.position.set(LINE2_PSD_X - 0.48, B1F_Y + 0.008, 0)
  group.add(line2Safety)

  // Hanging Line 2/8 LED Arrival Board
  const board2Tex = createPlatformBoardTexture('2', is2126)
  const board2Mat = new THREE.MeshStandardMaterial({
    map: board2Tex,
    emissive: is2126 ? 0x0a0d0b : 0xffffff,
    emissiveMap: board2Tex,
    emissiveIntensity: is2126 ? 0.08 : 0.78,
  })
  const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 3.6), [
    board2Mat,
    board2Mat,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
  ])
  board2.position.set(LINE2_PSD_X - 2.6, B1F_Y + 4.1, 0)
  group.add(board2)

  // Line 2/8 Track Bed, Rails & Tunnel Box behind X = LINE2_PSD_X
  const track2Bed = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 190), trackBedMat)
  track2Bed.position.set(TRACK_2_X, B1F_Y - 0.72, 0)
  group.add(track2Bed)
  for (const off of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 190), railMat)
    rail.position.set(TRACK_2_X + off, B1F_Y - 0.42, 0)
    group.add(rail)
  }
  const tunnel2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 5.4, 190), tunnelMat)
  tunnel2.position.set(TRACK_2_X + 0.2, B1F_Y + 2.2, 0)
  group.add(tunnel2)

  // =========================================================================
  // 3. B2F -> B3F LINE 10 TRANSFER STAIRCASES (Pink Accent Transfer Nodes)
  // =========================================================================
  const pinkMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x4a3840 : 0xe95d88,
    emissive: is2126 ? 0x000000 : 0xe95d88,
    emissiveIntensity: is2126 ? 0 : 0.65,
  })
  const stairStoneMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c6057 : 0xd6d1c7,
    roughness: is2126 ? 0.88 : 0.35,
  })

  for (const bay of [B2F_TO_B3F_WEST, B2F_TO_B3F_EAST]) {
    const cx = (bay.xMin + bay.xMax) / 2
    const w = bay.xMax - bay.xMin
    const dz = bay.zBot - bay.zTop // negative (going North)
    const dy = B3F_Y - B2F_Y // -5.2
    const horizLen = Math.abs(dz)
    const slopeLen = Math.hypot(horizLen, dy)
    const pitch = Math.atan2(dy, horizLen)

    // Pink Line 10 Entrance Portal Arch at B2F top of stairs
    const arch10 = createPortalArch(w + 0.2, 3.1, 0xe95d88, is2126, m.darkMetal)
    arch10.position.set(cx, B2F_Y, bay.zTop + 0.2)
    group.add(arch10)

    // Pink Floor Decal on B2F guiding players down to B3F Line 10
    const dTex = createFloorDecalTexture('10', '↓ B3F 10号线站台', 'LINE 10 · FUTIAN CHECKPOINT', is2126)
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.82),
      new THREE.MeshStandardMaterial({ map: dTex, transparent: true, depthWrite: false })
    )
    decal.rotation.x = -Math.PI / 2
    decal.rotation.z = Math.PI / 2
    decal.position.set(cx, B2F_Y + 0.012, bay.zTop + 2.2)
    group.add(decal)

    // 26 granite steps descending from B2F to B3F
    const stepCount = 26
    const stepDepth = horizLen / stepCount
    const stepRise = Math.abs(dy) / stepCount
    const steps = new THREE.InstancedMesh(
      new THREE.BoxGeometry(w - 0.2, stepRise + 0.08, stepDepth + 0.05),
      stairStoneMat,
      stepCount
    )
    const dummy = new THREE.Object3D()
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.5) / stepCount
      dummy.position.set(cx, B2F_Y + dy * t - stepRise * 0.5, bay.zTop + dz * t)
      dummy.updateMatrix()
      steps.setMatrixAt(i, dummy.matrix)
    }
    steps.instanceMatrix.needsUpdate = true
    group.add(steps)

    // Glass guardrails + pink LED handrail accents along the descent
    const slopeGroup = new THREE.Group()
    slopeGroup.position.set(cx, (B2F_Y + B3F_Y) / 2, (bay.zTop + bay.zBot) / 2)
    slopeGroup.rotation.x = pitch
    for (const sx of [-w / 2 + 0.06, w / 2 - 0.06]) {
      const gPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, slopeLen), m.glass)
      gPanel.position.set(sx, 0.52, 0)
      slopeGroup.add(gPanel)

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, slopeLen), m.darkMetal)
      rail.position.set(sx, 1.04, 0)
      slopeGroup.add(rail)

      if (!is2126) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, slopeLen), pinkMat)
        led.position.set(sx * 0.9, 0.2, 0)
        slopeGroup.add(led)
      }
    }
    group.add(slopeGroup)
  }

  // =========================================================================
  // 4. B3F DEEP PERPENDICULAR LINE 10 PLATFORM (East-West Axis, Y = -10.4m)
  // =========================================================================
  const b3W = B3F_PLAT.xMax - B3F_PLAT.xMin
  const b3D = B3F_PLAT.zMax - B3F_PLAT.zMin
  const b3MidZ = (B3F_PLAT.zMin + B3F_PLAT.zMax) / 2
  const b3H = 4.8

  // B3F Granite Platform Floor & Ceiling
  const b3Floor = new THREE.Mesh(new THREE.BoxGeometry(b3W + 2, 0.45, b3D + 1.2), m.floor)
  b3Floor.position.set(0, B3F_Y - 0.225, b3MidZ)
  b3Floor.receiveShadow = true
  group.add(b3Floor)

  const b3CeilTex = createDiamondTrussCeilingTexture(is2126)
  b3CeilTex.repeat.set(9, 2.5)
  const b3CeilMat = new THREE.MeshStandardMaterial({
    map: b3CeilTex,
    emissive: is2126 ? new THREE.Color(0x000000) : new THREE.Color(0xffffff),
    emissiveMap: b3CeilTex,
    emissiveIntensity: is2126 ? 0 : 0.24,
    roughness: 0.45,
    metalness: 0.15,
  })
  const b3Ceil = new THREE.Mesh(new THREE.BoxGeometry(b3W + 2, 0.35, b3D + 1.2), b3CeilMat)
  b3Ceil.position.set(0, B3F_Y + b3H, b3MidZ)
  group.add(b3Ceil)

  // Glossy white cylindrical platform columns with floating circular halo collars (matches plat_l14.jpg & plat_l10.jpg)
  const platColMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x6e7066 : 0xf2f5f9,
    roughness: is2126 ? 0.85 : 0.18,
    metalness: 0.1,
  })
  const platHaloMat = new THREE.MeshBasicMaterial({ color: is2126 ? 0x454c44 : 0xf6f9ff })
  for (const cx of [-12, 12]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, b3H - 0.2, 28), platColMat)
    shaft.position.set(cx, B3F_Y + (b3H - 0.2) / 2, b3MidZ + 1.1)
    group.add(shaft)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.12, 32), platColMat)
    collar.position.set(cx, B3F_Y + b3H - 0.25, b3MidZ + 1.1)
    group.add(collar)
    if (!is2126) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.24, 32), platHaloMat)
      ring.rotation.x = Math.PI / 2
      ring.position.set(cx, B3F_Y + b3H - 0.32, b3MidZ + 1.1)
      group.add(ring)
    }
  }

  // Back wall (South side of B3F platform) & East/West end walls
  const b3SouthWall = new THREE.Mesh(new THREE.BoxGeometry(b3W + 2, b3H, 0.4), m.wall)
  b3SouthWall.position.set(0, B3F_Y + b3H / 2, B3F_PLAT.zMax + 0.2)
  group.add(b3SouthWall)

  for (const ex of [B3F_PLAT.xMin - 0.2, B3F_PLAT.xMax + 0.2]) {
    const ew = new THREE.Mesh(new THREE.BoxGeometry(0.4, b3H, b3D + 1.2), m.wall)
    ew.position.set(ex, B3F_Y + b3H / 2, b3MidZ)
    group.add(ew)
  }

  // Line 10 Pink Platform Screen Doors along North edge (Z = LINE10_PSD_Z)
  const psd10Glass = new THREE.Mesh(new THREE.BoxGeometry(b3W, b3H - 0.2, 0.08), m.glass)
  psd10Glass.position.set(0, B3F_Y + (b3H - 0.2) / 2, LINE10_PSD_Z)
  group.add(psd10Glass)

  const psd10Tex = createPSDHeaderTexture('10', is2126)
  const psd10Mat = new THREE.MeshStandardMaterial({
    map: psd10Tex,
    emissive: is2126 ? 0x050605 : 0xffffff,
    emissiveMap: psd10Tex,
    emissiveIntensity: is2126 ? 0.05 : 0.48,
    roughness: 0.25,
  })
  const psd10Header = new THREE.Mesh(new THREE.BoxGeometry(b3W, 0.56, 0.18), [
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
    psd10Mat,
    psd10Mat,
  ])
  psd10Header.position.set(0, B3F_Y + 2.65, LINE10_PSD_Z)
  group.add(psd10Header)

  const line10Top = new THREE.Mesh(new THREE.BoxGeometry(b3W, 0.28, 0.22), pinkMat)
  line10Top.position.set(0, B3F_Y + b3H - 0.35, LINE10_PSD_Z)
  group.add(line10Top)

  // Yellow tactile safety line & authentic "下车通道 请勿站人 Keep Clear!" floor decals along Line 10 & Line 2/8 PSDs
  const line10Safety = new THREE.Mesh(new THREE.BoxGeometry(b3W - 1, 0.016, 0.28), m.tactile)
  line10Safety.position.set(0, B3F_Y + 0.008, LINE10_PSD_Z + 0.48)
  group.add(line10Safety)

  const keepClearTex = createKeepClearDecalTexture(is2126)
  const keepClearMat = new THREE.MeshStandardMaterial({
    map: keepClearTex,
    transparent: true,
    depthWrite: false,
    roughness: 0.4,
  })
  for (const dx of [-13.5, -7.5, -1.5, 4.5, 10.5]) {
    const kc = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.65), keepClearMat)
    kc.rotation.x = -Math.PI / 2
    kc.position.set(dx, B3F_Y + 0.014, LINE10_PSD_Z + 1.05)
    group.add(kc)
  }
  for (const dz of [-6.4, -2.0, 2.4, 6.8]) {
    const kc2 = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.65), keepClearMat)
    kc2.rotation.x = -Math.PI / 2
    kc2.rotation.z = Math.PI / 2
    kc2.position.set(LINE2_PSD_X - 1.05, B1F_Y + 0.014, dz)
    group.add(kc2)
  }

  // Line 10 Hanging LED Arrival Boards, Benches, Recycling Bins & Timetable Totem on B3F
  const board10Tex = createPlatformBoardTexture('10', is2126)
  const board10Mat = new THREE.MeshStandardMaterial({
    map: board10Tex,
    emissive: is2126 ? 0x0a0d0b : 0xffffff,
    emissiveMap: board10Tex,
    emissiveIntensity: is2126 ? 0.08 : 0.8,
  })
  for (const bx of [-6, 6]) {
    const b10 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.92, 0.16), [
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      board10Mat,
      board10Mat,
    ])
    b10.position.set(bx, B3F_Y + 3.85, b3MidZ)
    group.add(b10)

    const bench = createMetroBench(m.props)
    bench.position.set(bx, B3F_Y, B3F_PLAT.zMax - 1.3)
    group.add(bench)
  }

  const bin10 = createRecyclingBin(m.props)
  bin10.position.set(0, B3F_Y, B3F_PLAT.zMax - 0.8)
  bin10.rotation.y = Math.PI
  group.add(bin10)

  const totem10B3 = createEntranceTotem('10', is2126, m.darkMetal)
  totem10B3.position.set(0, B3F_Y, b3MidZ + 1.6)
  group.add(totem10B3)

  // B3F Line 10 Track Bed, Rails & Perpendicular Tunnel Tube (along X axis)
  const track10Bed = new THREE.Mesh(new THREE.BoxGeometry(220, 0.5, 5.6), trackBedMat)
  track10Bed.position.set(0, B3F_Y - 0.72, TRACK_10_Z)
  group.add(track10Bed)
  for (const off of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(220, 0.14, 0.08), railMat)
    rail.position.set(0, B3F_Y - 0.42, TRACK_10_Z + off)
    group.add(rail)
  }
  const tunnel10 = new THREE.Mesh(new THREE.BoxGeometry(220, 5.4, 5.8), tunnelMat)
  tunnel10.position.set(0, B3F_Y + 2.2, TRACK_10_Z - 0.2)
  group.add(tunnel10)

  // B3F Lighting
  for (const lx of [-14, 0, 14]) {
    const pt = new THREE.PointLight(is2126 ? 0x628068 : 0xffedf4, is2126 ? 12 : 28, 26, 1.5)
    pt.position.set(lx, B3F_Y + 4.1, b3MidZ)
    group.add(pt)
  }

  return group
}
