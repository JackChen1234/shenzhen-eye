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
  createBillboardTexture,
  createDiamondTrussCeilingTexture,
  createDirectionalSignTexture,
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

let cachedColNameTex2026: THREE.CanvasTexture | null = null
let cachedColNameTex2126: THREE.CanvasTexture | null = null
let cachedExitBadgeTex: THREE.CanvasTexture | null = null

function getColumnNameTexture(weathered: boolean): THREE.CanvasTexture {
  if (weathered && cachedColNameTex2126) return cachedColNameTex2126
  if (!weathered && cachedColNameTex2026) return cachedColNameTex2026
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 192
  const ctx = c.getContext('2d')!
  ctx.fillStyle = weathered ? '#6e7066' : '#f2f5f9'
  ctx.fillRect(0, 0, 512, 192)
  // Dark horizontal enamel seam line near top
  ctx.fillStyle = weathered ? '#383b35' : '#2c343e'
  ctx.fillRect(0, 12, 512, 4)
  ctx.textAlign = 'center'
  ctx.fillStyle = weathered ? '#2f322c' : '#14181f'
  ctx.font = '800 72px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('岗厦北', 256, 108)
  ctx.font = '600 32px "Inter", sans-serif'
  ctx.fillStyle = weathered ? '#3b3e38' : '#2a323c'
  ctx.fillText('Gangxia North', 256, 152)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  if (weathered) cachedColNameTex2126 = tex
  else cachedColNameTex2026 = tex
  return tex
}

function getExitBadgeTexture(): THREE.CanvasTexture {
  if (cachedExitBadgeTex) return cachedExitBadgeTex
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0e7c42'
  ctx.fillRect(0, 0, 256, 128)
  ctx.strokeStyle = '#d8ffe8'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 240, 112)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.font = '800 48px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('出口 →', 128, 80)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  cachedExitBadgeTex = tex
  return tex
}

/**
 * Glossy white cylindrical Gangxia North platform column matching Wikimedia plat_l14.jpg:
 * dark recessed plinth, horizontal enamel seams, "岗厦北 / Gangxia North" typography,
 * floor-level glowing green exit sign, and floating circular white halo uplight collar.
 */
export function createGangxiaPlatformColumn(height: number, weathered: boolean): THREE.Group {
  const g = new THREE.Group()
  const colMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x6e7066 : 0xf2f5f9,
    roughness: weathered ? 0.85 : 0.16,
    metalness: 0.08,
  })
  const darkMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x242824 : 0x1e242c,
    roughness: 0.6,
    metalness: 0.3,
  })
  const haloMat = new THREE.MeshBasicMaterial({ color: weathered ? 0x454c44 : 0xf6f9ff })

  const r = 0.68
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, height - 0.15, 32), colMat)
  shaft.position.y = (height - 0.15) / 2
  shaft.castShadow = true
  shaft.receiveShadow = true
  g.add(shaft)

  // Dark plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.04, 0.18, 32), darkMat)
  plinth.position.y = 0.09
  g.add(plinth)

  // Horizontal panel seam rings
  for (const sy of [1.45, 3.15]) {
    if (sy < height - 0.6) {
      const seam = new THREE.Mesh(new THREE.TorusGeometry(r + 0.006, 0.012, 6, 32), darkMat)
      seam.rotation.x = Math.PI / 2
      seam.position.y = sy
      g.add(seam)
    }
  }

  // "岗厦北 / Gangxia North" curved signage band on opposite sides of the column
  const nameMat = new THREE.MeshStandardMaterial({
    map: getColumnNameTexture(weathered),
    roughness: weathered ? 0.85 : 0.2,
    metalness: 0.05,
  })
  for (const rotY of [0, Math.PI]) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.68, 20, 1, true, -0.7, 1.4),
      nameMat
    )
    band.position.y = Math.min(2.45, height * 0.56)
    band.rotation.y = rotY
    g.add(band)
  }

  // Floor-level glowing green exit indicator box
  const exitTex = getExitBadgeTexture()
  const exitMat = new THREE.MeshStandardMaterial({
    map: exitTex,
    emissive: weathered ? 0x050a05 : 0x22cc66,
    emissiveMap: exitTex,
    emissiveIntensity: weathered ? 0.08 : 0.65,
    roughness: 0.25,
  })
  for (const side of [-1, 1]) {
    const ex = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), exitMat)
    ex.position.set(0, 0.52, side * (r + 0.015))
    if (side < 0) ex.rotation.y = Math.PI
    g.add(ex)
  }

  // Floating circular white ceiling halo collar + warm-white uplight ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.14, 36), colMat)
  collar.position.y = height - 0.18
  g.add(collar)
  if (!weathered) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r + 0.02, 1.22, 36), haloMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = height - 0.26
    g.add(ring)
  }

  g.add(createContactAO(2.2, 2.2))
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

  // Line 2/8 Entrance Portal Arch + Timetable Totem
  const arch2 = createPortalArch(11.6, 3.6, 0xd96b27, is2126, m.darkMetal)
  arch2.position.set(37.2, B1F_Y, 0)
  arch2.rotation.y = Math.PI / 2
  group.add(arch2)

  // Glossy white Gangxia North halo columns with "岗厦北" signage on Line 2/8 platform
  for (const cz of [-5.2, 5.2]) {
    const col2 = createGangxiaPlatformColumn(4.95, is2126)
    col2.position.set(42.2, B1F_Y, cz)
    group.add(col2)
  }

  // Benches & recycling bin on Line 2/8 platform
  for (const bz of [-2.8, 2.8]) {
    const bench2 = createMetroBench(m.props)
    bench2.position.set(41.2, B1F_Y, bz)
    bench2.rotation.y = Math.PI / 2
    group.add(bench2)
  }
  const bin2 = createRecyclingBin(m.props)
  bin2.position.set(41.2, B1F_Y, 0)
  bin2.rotation.y = Math.PI / 2
  group.add(bin2)

  // Glowing orange PSD door-open indicator lamps above Line 2/8 doors (matches real Shenzhen Metro PSDs)
  if (!is2126) {
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xff7a26 })
    for (const lz of [-6.4, -2.0, 2.4, 6.8]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.36), lampMat)
      lamp.position.set(LINE2_PSD_X - 0.1, B1F_Y + 2.34, lz)
      group.add(lamp)
    }
  }

  // Hanging Shenzhen Metro directional wayfinding sign on Line 2/8 platform
  const dir2Tex = createDirectionalSignTexture('↑ 换乘 10/11/14号线 · 深圳之眼', 'TRANSFER LINES 10/11/14 · EXIT', ['10', '11', '14'], is2126)
  const dir2Mat = new THREE.MeshStandardMaterial({
    map: dir2Tex,
    emissive: is2126 ? 0x060806 : 0xffffff,
    emissiveMap: dir2Tex,
    emissiveIntensity: is2126 ? 0.08 : 0.72,
    roughness: 0.24,
  })
  const dir2Sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 3.8), [
    dir2Mat,
    dir2Mat,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
    m.darkMetal,
  ])
  dir2Sign.position.set(40.2, B1F_Y + 4.05, 0)
  group.add(dir2Sign)

  // Anime lightbox billboards on Line 2/8 North & South pale-yellow walls
  for (const [bz, rotY, title, sub, art] of [
    [-9.05, 0, '2/8号线 · 盐田海滨直达', 'LINE 2/8 · TO YANTIAN & XIAOMEISHA', 'poster_metro.webp'],
    [9.05, Math.PI, '岗厦北 · 城市客厅艺术季', 'GANGXIA NORTH ART SEASON', 'poster_pingan.webp'],
  ] as [number, number, string, string, string][]) {
    const bbTex = createBillboardTexture(title, sub, '#4a2511', '#9c4a1a', is2126, art)
    const bbMat = new THREE.MeshStandardMaterial({
      map: bbTex,
      emissive: is2126 ? 0x050605 : 0xffffff,
      emissiveMap: bbTex,
      emissiveIntensity: is2126 ? 0.06 : 0.56,
      roughness: 0.2,
    })
    const bb = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 0.14), [
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      bbMat,
      bbMat,
    ])
    bb.position.set(43.2, B1F_Y + 2.15, bz)
    bb.rotation.y = rotY
    group.add(bb)
  }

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

    // Overhead hanging Line 10 transfer directional sign
    const s10Tex = createDirectionalSignTexture('↓ B3F 10号线站台 · 往福田口岸 / 双拥街', 'LINE 10 · FUTIAN CHECKPOINT / SHUANGYONG ST', ['10'], is2126)
    const s10Mat = new THREE.MeshStandardMaterial({
      map: s10Tex,
      emissive: is2126 ? 0x060806 : 0xffffff,
      emissiveMap: s10Tex,
      emissiveIntensity: is2126 ? 0.08 : 0.72,
      roughness: 0.24,
    })
    const s10Sign = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.76, 0.14), [
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      s10Mat,
      s10Mat,
    ])
    s10Sign.position.set(cx, B2F_Y + 3.65, bay.zTop + 0.5)
    group.add(s10Sign)

    // 26 granite steps with yellow anti-slip safety nosings descending from B2F to B3F
    const stepCount = 26
    const stepDepth = horizLen / stepCount
    const stepRise = Math.abs(dy) / stepCount
    const stairW = w * 0.56
    const stairX = cx - w * 0.22
    const escX = cx + w * 0.28
    const nosingMat = new THREE.MeshStandardMaterial({
      color: is2126 ? 0x625a34 : 0xe8b923,
      roughness: 0.45,
      metalness: 0.2,
    })
    const steps = new THREE.InstancedMesh(
      new THREE.BoxGeometry(stairW - 0.14, stepRise + 0.08, stepDepth + 0.05),
      stairStoneMat,
      stepCount
    )
    const nosings = new THREE.InstancedMesh(
      new THREE.BoxGeometry(stairW - 0.18, 0.024, 0.055),
      nosingMat,
      stepCount
    )
    const dummy = new THREE.Object3D()
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.5) / stepCount
      const sy = B2F_Y + dy * t - stepRise * 0.5
      const sz = bay.zTop + dz * t
      dummy.position.set(stairX, sy, sz)
      dummy.updateMatrix()
      steps.setMatrixAt(i, dummy.matrix)

      dummy.position.set(stairX, sy + stepRise * 0.5 + 0.045, sz + stepDepth * 0.42)
      dummy.updateMatrix()
      nosings.setMatrixAt(i, dummy.matrix)
    }
    steps.instanceMatrix.needsUpdate = true
    nosings.instanceMatrix.needsUpdate = true
    group.add(steps)
    group.add(nosings)

    // Side-by-side stainless-steel Escalator channel + structural soffit & glass balustrades
    const steelMat = new THREE.MeshStandardMaterial({
      color: is2126 ? 0x4c524a : 0xcbd2da,
      roughness: is2126 ? 0.78 : 0.24,
      metalness: 0.82,
    })
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.7 })
    const slopeGroup = new THREE.Group()
    slopeGroup.position.set(cx, (B2F_Y + B3F_Y) / 2, (bay.zTop + bay.zBot) / 2)
    slopeGroup.rotation.x = pitch

    // Concrete/aluminum soffit under stairs
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.22, slopeLen + 0.3), m.wall)
    soffit.position.set(-w * 0.22, -0.22, 0)
    slopeGroup.add(soffit)

    // Escalator truss + ribbed metallic treads + black moving rubber handrails
    const escTruss = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, slopeLen + 0.2), steelMat)
    escTruss.position.set(escX - cx, -0.18, 0)
    slopeGroup.add(escTruss)
    const escBelt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, slopeLen), m.darkMetal)
    escBelt.position.set(escX - cx, 0.05, 0)
    slopeGroup.add(escBelt)
    for (const exOff of [-0.54, 0.54]) {
      const eGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, slopeLen), m.glass)
      eGlass.position.set(escX - cx + exOff, 0.5, 0)
      slopeGroup.add(eGlass)
      const eBelt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, slopeLen + 0.1), rubberMat)
      eBelt.position.set(escX - cx + exOff, 0.98, 0)
      slopeGroup.add(eBelt)
    }

    // Outer glass guardrails + pink LED handrail accents along the descent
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

  // B3F Ceiling with exact cutouts for West & East B2F->B3F stairwells so stairs descend cleanly into B3F!
  const b3CeilShape = new THREE.Shape()
  const cx0 = B3F_PLAT.xMin - 1
  const cx1 = B3F_PLAT.xMax + 1
  const cz0 = B3F_PLAT.zMin - 0.6
  const cz1 = B3F_PLAT.zMax + 0.6
  b3CeilShape.moveTo(cx0, -cz1)
  b3CeilShape.lineTo(cx1, -cz1)
  b3CeilShape.lineTo(cx1, -cz0)
  b3CeilShape.lineTo(cx0, -cz0)
  b3CeilShape.closePath()
  for (const bay of [B2F_TO_B3F_WEST, B2F_TO_B3F_EAST]) {
    const hole = new THREE.Path()
    hole.moveTo(bay.xMin, -(B3F_PLAT.zMax + 0.55))
    hole.lineTo(bay.xMax, -(B3F_PLAT.zMax + 0.55))
    hole.lineTo(bay.xMax, -bay.zBot)
    hole.lineTo(bay.xMin, -bay.zBot)
    hole.closePath()
    b3CeilShape.holes.push(hole)
  }
  const b3CeilGeo = new THREE.ExtrudeGeometry(b3CeilShape, { depth: 0.35, bevelEnabled: false })
  b3CeilGeo.rotateX(-Math.PI / 2)
  const b3Uv = b3CeilGeo.attributes.uv
  for (let i = 0; i < b3Uv.count; i++) {
    b3Uv.setXY(i, b3Uv.getX(i) * 0.28, b3Uv.getY(i) * 0.28)
  }
  const b3CeilTex = createDiamondTrussCeilingTexture(is2126)
  const b3CeilMat = new THREE.MeshStandardMaterial({
    map: b3CeilTex,
    emissive: is2126 ? new THREE.Color(0x000000) : new THREE.Color(0xffffff),
    emissiveMap: b3CeilTex,
    emissiveIntensity: is2126 ? 0 : 0.24,
    roughness: 0.45,
    metalness: 0.15,
  })
  const b3Ceil = new THREE.Mesh(b3CeilGeo, b3CeilMat)
  b3Ceil.position.y = B3F_Y + b3H - 0.15
  group.add(b3Ceil)

  // Glossy white cylindrical Gangxia North platform columns with "岗厦北" signage & halo collars
  // (placed cleanly clear of West [-12.5,-8.5] & East [8.5,12.5] B2F->B3F stairwell landings)
  for (const cx of [-15.5, 0, 15.5]) {
    const col10 = createGangxiaPlatformColumn(b3H - 0.15, is2126)
    col10.position.set(cx, B3F_Y, b3MidZ + 1.2)
    group.add(col10)
  }

  // Back wall (South side of B3F platform) split into 3 segments leaving wide open portals for B2F->B3F stairs!
  const southWallSegs: [number, number][] = [
    [B3F_PLAT.xMin - 1, B2F_TO_B3F_WEST.xMin],
    [B2F_TO_B3F_WEST.xMax, B2F_TO_B3F_EAST.xMin],
    [B2F_TO_B3F_EAST.xMax, B3F_PLAT.xMax + 1],
  ]
  for (const [sx0, sx1] of southWallSegs) {
    const segW = sx1 - sx0
    const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, b3H, 0.4), m.wall)
    seg.position.set((sx0 + sx1) / 2, B3F_Y + b3H / 2, B3F_PLAT.zMax + 0.2)
    group.add(seg)
  }

  // Illuminated anime lightbox billboards on B3F Line 10 South back wall segments (clear of stairwell portals)
  for (const [bx, title, sub, art] of [
    [-17.2, '10号线 · 华为坂田科创走廊', 'LINE 10 · TO SHUANGYONG ST & HUAWEI', 'poster_metro.webp'],
    [0, '福田口岸 · 深港跨境直达', 'FUTIAN CHECKPOINT · 2 STOPS SOUTH', 'poster_pingan.webp'],
    [17.2, '深圳之眼 · 一息夏日茶饮', 'CITY HUB · ARTISAN ICED TEA', 'poster_tea.webp'],
  ] as [number, string, string, string][]) {
    const bbTex = createBillboardTexture(title, sub, '#3d102a', '#8c2258', is2126, art)
    const bbMat = new THREE.MeshStandardMaterial({
      map: bbTex,
      emissive: is2126 ? 0x050605 : 0xffffff,
      emissiveMap: bbTex,
      emissiveIntensity: is2126 ? 0.06 : 0.56,
      roughness: 0.2,
    })
    const bb = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.14), [
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      bbMat,
      bbMat,
    ])
    bb.position.set(bx, B3F_Y + 2.25, B3F_PLAT.zMax - 0.06)
    bb.rotation.y = Math.PI
    group.add(bb)
  }

  // Hanging Shenzhen Metro directional wayfinding signs on B3F Line 10 platform
  const dir10Tex = createDirectionalSignTexture('↑ 换乘 11/14号线 · 2/8号线 · 出口', 'TRANSFER LINES 11/14 & 2/8 · EXIT', ['11', '14', '2'], is2126)
  const dir10Mat = new THREE.MeshStandardMaterial({
    map: dir10Tex,
    emissive: is2126 ? 0x060806 : 0xffffff,
    emissiveMap: dir10Tex,
    emissiveIntensity: is2126 ? 0.08 : 0.72,
    roughness: 0.24,
  })
  for (const sx of [-11, 11]) {
    const sign10 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.82, 0.14), [
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      m.darkMetal,
      dir10Mat,
      dir10Mat,
    ])
    sign10.position.set(sx, B3F_Y + 3.9, b3MidZ - 0.4)
    group.add(sign10)
  }

  // Glowing orange PSD door-open indicator lamps along Line 10 PSDs (matches plat_l10.jpg)
  if (!is2126) {
    const lampMat10 = new THREE.MeshBasicMaterial({ color: 0xff7a26 })
    for (const lx of [-13.5, -7.5, -1.5, 4.5, 10.5]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.1), lampMat10)
      lamp.position.set(lx, B3F_Y + 2.34, LINE10_PSD_Z + 0.1)
      group.add(lamp)
    }
  }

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
