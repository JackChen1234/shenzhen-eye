import * as THREE from 'three'
import {
  ATRIUM_RADIUS,
  B1F_Y,
  B2F_EAST_PLAT,
  B2F_TO_B3F_EAST,
  B2F_TO_B3F_WEST,
  B2F_WEST_PLAT,
  B2F_Y,
  DOME_BASE_Y,
  EAST_RAMP,
  LIGHTWELL_HALF_X,
  LIGHTWELL_HALF_Z,
  RAMP_WIDTH,
  SUN_POS,
  TRACK_11_X,
  TRACK_14_X,
  TUNNEL_HALF_W,
  WEST_RAMP,
} from './geometry'
import { buildMultiLinePlatforms, createGangxiaPlatformColumn } from './platforms'
import {
  createElevatorShaft,
  createFareGateRow,
  createFireHydrantCabinet,
  createMetroBench,
  createRecyclingBin,
  createSecurityCheckpoint,
  createTicketMachineBank,
  createVendingMachine,
  type SharedPropMats,
} from './props'
import {
  createBillboardTexture,
  createDiamondTrussCeilingTexture,
  createDirectionalSignTexture,
  createFloorDecalTexture,
  createKeepClearDecalTexture,
  createMetroMapTexture,
  createPSDHeaderTexture,
  createPlatformBoardTexture,
  createRealGranitePBR,
  createServiceSignTexture,
  createShopSignTexture,
  createStationSignTexture,
  createTactileTextures,
  createTerrazzoTextures,
  createWallTileTextures,
  loadArtTexture,
  loadRealTexture,
} from './textures'

export interface StationBuildResult {
  group: THREE.Group
  update: (elapsed: number) => void
}

/**
 * Builds the Gangxia North Station architectural structure:
 * - B1F circular concourse with central lightwell cutout & frameless glass balustrades
 * - West & East stepped escalator galleries connecting B1F to B2F (animated in 2026)
 * - B2F Glass Tunnel & Platform Screen Doors (Line 14 & Line 11)
 * - Track beds, rails, signals, deep tunnel portals, Shenzhen Metro signage, LED boards & lighting
 */
export function buildStation(era: '2026' | '2126'): StationBuildResult {
  const is2126 = era === '2126'
  const group = new THREE.Group()
  const animators: ((elapsed: number) => void)[] = []

  const floorTex = is2126 ? createTerrazzoTextures(true) : createRealGranitePBR(26)
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(is2126 ? 0.38 : 0.42, is2126 ? 0.38 : 0.42),
    roughness: is2126 ? 0.85 : 0.22,
    metalness: is2126 ? 0.05 : 0.16,
    envMapIntensity: is2126 ? 0.45 : 1.15,
  })

  const wallTiles = createWallTileTextures(is2126)
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTiles.map,
    normalMap: wallTiles.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: is2126 ? 0x6f736a : 0xf2f4f6,
    roughness: is2126 ? 0.82 : 0.24,
    metalness: 0.14,
  })

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x2c302c : 0x242c36,
    roughness: is2126 ? 0.8 : 0.3,
    metalness: 0.68,
  })

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: is2126 ? 0x7c968c : 0xd6eefc,
    roughness: is2126 ? 0.42 : 0.05,
    metalness: 0.08,
    envMapIntensity: is2126 ? 0.5 : 1.5,
    transparent: true,
    opacity: is2126 ? 0.36 : 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  // =========================================================================
  // 1. B1F CIRCULAR CONCOURSE + OPEN STAIRWELLS + 4 EXTENDING WINGS
  // =========================================================================
  const concourseShape = new THREE.Shape()
  concourseShape.absarc(0, 0, ATRIUM_RADIUS + 2, 0, Math.PI * 2, false)

  // Cutout for the central B2F Glass Tunnel lightwell (in shape space: sy = -Z)
  const hole = new THREE.Path()
  hole.moveTo(-LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  hole.lineTo(LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  hole.lineTo(LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  hole.lineTo(-LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  hole.closePath()
  concourseShape.holes.push(hole)

  // Open stairwell/escalator cutouts so stairs down to B2F are clearly visible from B1F
  const westStairHole = new THREE.Path()
  westStairHole.moveTo(WEST_RAMP.xMin, -WEST_RAMP.zBot)
  westStairHole.lineTo(WEST_RAMP.xMax, -WEST_RAMP.zBot)
  westStairHole.lineTo(WEST_RAMP.xMax, -WEST_RAMP.zTop)
  westStairHole.lineTo(WEST_RAMP.xMin, -WEST_RAMP.zTop)
  westStairHole.closePath()
  concourseShape.holes.push(westStairHole)

  const eastStairHole = new THREE.Path()
  eastStairHole.moveTo(EAST_RAMP.xMin, -EAST_RAMP.zTop)
  eastStairHole.lineTo(EAST_RAMP.xMax, -EAST_RAMP.zTop)
  eastStairHole.lineTo(EAST_RAMP.xMax, -EAST_RAMP.zBot)
  eastStairHole.lineTo(EAST_RAMP.xMin, -EAST_RAMP.zBot)
  eastStairHole.closePath()
  concourseShape.holes.push(eastStairHole)

  const b1fGeo = new THREE.ExtrudeGeometry(concourseShape, {
    depth: 0.45,
    bevelEnabled: false,
    curveSegments: 64,
  })
  b1fGeo.rotateX(-Math.PI / 2)
  // Scale UV so granite tiles look natural (~1.5m slabs)
  const uv = b1fGeo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.028, uv.getY(i) * 0.028)
  }
  const b1fFloor = new THREE.Mesh(b1fGeo, floorMat)
  b1fFloor.position.y = B1F_Y - 0.45
  b1fFloor.receiveShadow = true
  group.add(b1fFloor)

  // Outer Atrium Quadrant Perimeter Walls (leaving 4 wide openings for N/S/E/W concourse wings)
  const outerWallMat = new THREE.MeshStandardMaterial({
    map: wallTiles.map,
    normalMap: wallTiles.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: is2126 ? 0x585e56 : 0xe8ecf0,
    roughness: is2126 ? 0.85 : 0.28,
    metalness: 0.14,
    side: THREE.BackSide,
  })
  const quadArcs: [number, number][] = [
    [0.42, 0.78], // SE quadrant
    [Math.PI / 2 + 0.38, 0.78], // SW quadrant
    [Math.PI + 0.42, 0.78], // NW quadrant
    [Math.PI * 1.5 + 0.38, 0.78], // NE quadrant
  ]
  for (const [thetaStart, thetaLen] of quadArcs) {
    const arcWall = new THREE.Mesh(
      new THREE.CylinderGeometry(ATRIUM_RADIUS + 0.6, ATRIUM_RADIUS + 0.6, DOME_BASE_Y + 0.6, 20, 1, true, thetaStart, thetaLen),
      outerWallMat
    )
    arcWall.position.y = (DOME_BASE_Y + 0.6) / 2
    arcWall.receiveShadow = true
    group.add(arcWall)
  }

  // Real Gangxia North Mezzanine Street-Crossing Gallery Ring (at Y = 3.35m)
  const mezzRadius = ATRIUM_RADIUS - 0.55
  const mezzFascia = new THREE.Mesh(
    new THREE.CylinderGeometry(mezzRadius, mezzRadius, 0.42, 64, 1, true),
    wallMat
  )
  mezzFascia.position.y = 3.35
  group.add(mezzFascia)

  const mezzGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(mezzRadius - 0.04, mezzRadius - 0.04, 1.05, 64, 1, true),
    glassMat
  )
  mezzGlass.position.y = 4.08
  group.add(mezzGlass)

  const mezzRail = new THREE.Mesh(new THREE.TorusGeometry(mezzRadius - 0.04, 0.045, 8, 96), darkMetalMat)
  mezzRail.rotation.x = Math.PI / 2
  mezzRail.position.y = 4.62
  group.add(mezzRail)

  // Perimeter glowing architectural cove strips (2026)
  if (!is2126) {
    const coveStrip = new THREE.Mesh(
      new THREE.TorusGeometry(ATRIUM_RADIUS + 0.15, 0.07, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xffe8c2 })
    )
    coveStrip.rotation.x = Math.PI / 2
    coveStrip.position.y = DOME_BASE_Y - 0.22
    group.add(coveStrip)

    const mezzLed = new THREE.Mesh(
      new THREE.TorusGeometry(mezzRadius + 0.05, 0.045, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xffe8c2 })
    )
    mezzLed.rotation.x = Math.PI / 2
    mezzLed.position.y = 3.12
    group.add(mezzLed)
  }

  const propMats: SharedPropMats = {
    steel: new THREE.MeshStandardMaterial({
      color: is2126 ? 0x5b5f57 : 0xc6cfd8,
      roughness: is2126 ? 0.85 : 0.25,
      metalness: is2126 ? 0.35 : 0.78,
    }),
    darkMetal: darkMetalMat,
    glass: glassMat,
    weathered: is2126,
  }

  // =========================================================================
  // 1B. EXTENDING CONCOURSE WINGS (Full Interior Scenes for W/E/N/S)
  // =========================================================================
  const wingCeilTex = createDiamondTrussCeilingTexture(is2126)
  wingCeilTex.repeat.set(6, 4)
  const wingCeilMat = new THREE.MeshStandardMaterial({
    map: wingCeilTex,
    emissive: is2126 ? new THREE.Color(0x000000) : new THREE.Color(0xffffff),
    emissiveMap: wingCeilTex,
    emissiveIntensity: is2126 ? 0 : 0.22,
    roughness: 0.48,
    metalness: 0.15,
  })
  const shopGlowMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x1a1e1a : 0xfff3dc,
    emissive: is2126 ? 0x050705 : 0xffe4b5,
    emissiveIntensity: is2126 ? 0.06 : 0.42,
    roughness: 0.2,
  })

  const buildWing = (
    axis: 'x' | 'z',
    dir: 1 | -1,
    startDist: number,
    endDist: number,
    halfWidth: number,
    title: string,
    sub: string,
    hasSecondarySkylight = false
  ) => {
    const len = endDist - startDist
    const mid = dir * (startDist + len / 2)
    const wing = new THREE.Group()

    // Wing granite floor
    const wFloor = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? len : halfWidth * 2, 0.45, axis === 'z' ? len : halfWidth * 2),
      floorMat
    )
    wFloor.position.set(axis === 'x' ? mid : 0, B1F_Y - 0.225, axis === 'z' ? mid : 0)
    wFloor.receiveShadow = true
    wing.add(wFloor)

    // Wing ceiling slab (height 5.8m)
    const wCeil = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? len : halfWidth * 2, 0.3, axis === 'z' ? len : halfWidth * 2),
      wingCeilMat
    )
    wCeil.position.set(axis === 'x' ? mid : 0, 5.95, axis === 'z' ? mid : 0)
    wing.add(wCeil)

    // Secondary circular skylight oculus in East Wing (like Gangxia North's 26 secondary lightwells)
    if (hasSecondarySkylight && !is2126) {
      const skX = dir * 39
      const skRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.16, 10, 48), wallMat)
      skRing.rotation.x = Math.PI / 2
      skRing.position.set(skX, 5.75, 0)
      wing.add(skRing)

      const skDisc = new THREE.Mesh(
        new THREE.CircleGeometry(2.7, 36),
        new THREE.MeshBasicMaterial({ color: 0xdff2ff })
      )
      skDisc.rotation.x = Math.PI / 2
      skDisc.position.set(skX, 5.78, 0)
      wing.add(skDisc)

      const skLight = new THREE.SpotLight(0xfff5e4, 45, 22, 0.65, 0.4, 1.2)
      skLight.position.set(skX, 5.6, 0)
      skLight.target.position.set(skX, 0, 0)
      wing.add(skLight)
      wing.add(skLight.target)
    }

    // Continuous architectural ceiling louver baffles + linear LED strips
    for (let d = startDist + 2; d < endDist; d += 2.2) {
      const baffle = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? 0.12 : halfWidth * 1.9, 0.36, axis === 'z' ? 0.12 : halfWidth * 1.9),
        wallMat
      )
      baffle.position.set(axis === 'x' ? dir * d : 0, 5.62, axis === 'z' ? dir * d : 0)
      wing.add(baffle)
    }
    if (!is2126) {
      for (const offset of [-halfWidth * 0.45, halfWidth * 0.45]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(axis === 'x' ? len - 1 : 0.14, 0.06, axis === 'z' ? len - 1 : 0.14),
          new THREE.MeshBasicMaterial({ color: 0xfff0d4 })
        )
        strip.position.set(axis === 'x' ? mid : offset, 5.78, axis === 'z' ? mid : offset)
        wing.add(strip)
      }
    }

    // Side walls
    for (const s of [-1, 1]) {
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? len : 0.4, 5.8, axis === 'z' ? len : 0.4),
        wallMat
      )
      sideWall.position.set(
        axis === 'x' ? mid : s * (halfWidth + 0.2),
        2.9,
        axis === 'z' ? mid : s * (halfWidth + 0.2)
      )
      wing.add(sideWall)
    }

    // End wall + backlit directional portal sign (skip solid end wall on East Wing where Line 2/8 PSDs open)
    if (!(axis === 'x' && dir === 1)) {
      const endWall = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? 0.5 : halfWidth * 2 + 0.8, 5.8, axis === 'z' ? 0.5 : halfWidth * 2 + 0.8),
        wallMat
      )
      endWall.position.set(axis === 'x' ? dir * (endDist + 0.25) : 0, 2.9, axis === 'z' ? dir * (endDist + 0.25) : 0)
      wing.add(endWall)

      const portalTex = createServiceSignTexture(title, sub, is2126)
      const portalSign = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 1.8),
        new THREE.MeshStandardMaterial({
          map: portalTex,
          emissive: is2126 ? 0x0a0d0a : 0xffffff,
          emissiveMap: portalTex,
          emissiveIntensity: is2126 ? 0.08 : 0.72,
        })
      )
      portalSign.position.set(
        axis === 'x' ? dir * (endDist - 0.1) : 0,
        3.8,
        axis === 'z' ? dir * (endDist - 0.1) : 0
      )
      if (axis === 'x') portalSign.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2
      else if (dir > 0) portalSign.rotation.y = Math.PI
      wing.add(portalSign)
    }

    // Warm wing illumination
    const wingLight = new THREE.PointLight(is2126 ? 0x7ea084 : 0xfff0d8, is2126 ? 10 : 22, 32, 1.4)
    wingLight.position.set(axis === 'x' ? dir * (startDist + len * 0.55) : 0, 4.4, axis === 'z' ? dir * (startDist + len * 0.55) : 0)
    wing.add(wingLight)

    group.add(wing)
  }

  buildWing('x', -1, 24.5, 54, 9.4, '深圳之眼西区 · 商业街', 'CITY HUB WEST · EXITS 2-6 · LINES 11/14', false)
  buildWing('x', 1, 24.5, 54, 9.4, '2号线 / 10号线换乘 · 东区', 'LINES 2/8 & 10 TRANSFER · EXITS 13-19', true)
  buildWing('z', -1, 24.5, 46, 8.4, '北大厅 · 13-16号出入口', 'NORTH CONCOURSE · SHENNAN BLVD', false)
  buildWing('z', 1, 24.5, 46, 8.4, '南连廊 · 通往岗厦站', 'SOUTH CORRIDOR · EXITS 8-11 · LINE 1', false)

  // --- WEST WING INTERIOR: City Hub AI-Painted Anime Shopfronts + Cafe Seating ---
  const shopTeaTex = loadArtTexture('shop_tea.webp')
  const shopConvTex = loadArtTexture('shop_conv.webp')
  const makeShopFacadeMat = (tex: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: is2126 ? 0x050705 : 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: is2126 ? 0.06 : 0.42,
      roughness: 0.18,
    })
  const shopTeaMat = makeShopFacadeMat(shopTeaTex)
  const shopConvMat = makeShopFacadeMat(shopConvTex)

  const westShops: { x: number; z: number; name: string; sub: string; bg: string; accent: string; kind: 'tea' | 'conv' }[] = [
    { x: -34, z: -9.3, name: '奈雪的茶 NAYUKI', sub: 'TEA & BAKERY · CITY HUB', bg: '#1b3b2b', accent: '#90be6d', kind: 'tea' },
    { x: -44, z: -9.3, name: '7-ELEVEn 便利店', sub: '24H CONVENIENCE STORE', bg: '#1d2d44', accent: '#f77f00', kind: 'conv' },
    { x: -34, z: 9.3, name: 'STARBUCKS COFFEE', sub: 'RESERVE · GANGXIA NORTH', bg: '#153224', accent: '#52b788', kind: 'tea' },
    { x: -44, z: 9.3, name: '深圳通 · 咖啡便利', sub: 'SHENZHEN TRANSIT CAFE', bg: '#14213d', accent: '#fca311', kind: 'conv' },
  ]
  for (const s of westShops) {
    const faceSign = s.z < 0 ? 1 : -1
    const facadeMat = s.kind === 'tea' ? shopTeaMat : shopConvMat
    const windowBox = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.14), [
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      facadeMat,
      facadeMat,
    ])
    windowBox.position.set(s.x, 1.6, s.z)
    group.add(windowBox)

    const sTex = createShopSignTexture(s.name, s.sub, s.bg, s.accent, is2126)
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.1),
      new THREE.MeshStandardMaterial({
        map: sTex,
        emissive: is2126 ? 0x060806 : 0xffffff,
        emissiveMap: sTex,
        emissiveIntensity: is2126 ? 0.06 : 0.65,
      })
    )
    signBoard.position.set(s.x, 3.85, s.z + faceSign * 0.12)
    if (faceSign < 0) signBoard.rotation.y = Math.PI
    group.add(signBoard)

    // Cafe table & stools outside shopfront
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), propMats.steel)
    tbl.position.set(s.x, 0.74, s.z + faceSign * 1.8)
    group.add(tbl)
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 0.72, 12), propMats.darkMetal)
    ped.position.set(s.x, 0.36, s.z + faceSign * 1.8)
    group.add(ped)
  }

  // --- EAST WING INTERIOR: Line 2/10 Transfer Kiosks & Retail ---
  const eastKiosk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 2.2), propMats.steel)
  eastKiosk.position.set(44, 1.2, -5.8)
  eastKiosk.castShadow = true
  group.add(eastKiosk)
  const eastSignTex = createShopSignTexture('2/10号线换乘问询', 'TRANSFER INFO · EXITS 13-19', '#162432', '#f2c94c', is2126)
  const eastSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.9),
    new THREE.MeshStandardMaterial({
      map: eastSignTex,
      emissive: is2126 ? 0x050605 : 0xffffff,
      emissiveMap: eastSignTex,
      emissiveIntensity: is2126 ? 0.06 : 0.6,
    })
  )
  eastSign.position.set(44, 2.85, -4.65)
  group.add(eastSign)

  // --- NORTH WING INTERIOR: Giant Shenzhen Metro Network Map + Glass Accessible Elevator ---
  const mapTex = createMetroMapTexture(is2126)
  const mapBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 3.1, 6.2),
    [
      propMats.darkMetal,
      new THREE.MeshStandardMaterial({
        map: mapTex,
        emissive: is2126 ? 0x050605 : 0xffffff,
        emissiveMap: mapTex,
        emissiveIntensity: is2126 ? 0.05 : 0.42,
      }),
      propMats.darkMetal,
      propMats.darkMetal,
      propMats.darkMetal,
      propMats.darkMetal,
    ]
  )
  mapBoard.position.set(8.2, 2.1, -34)
  group.add(mapBoard)

  const elevator = createElevatorShaft(5.8, propMats)
  elevator.position.set(-5.8, 0, -35)
  group.add(elevator)

  // --- SOUTH WING INTERIOR: City Cultural Lightboxes & Seating ---
  for (const sz of [31, 38]) {
    const sBench = createMetroBench(propMats)
    sBench.position.set(0, 0, sz)
    sBench.rotation.y = Math.PI / 2
    group.add(sBench)
  }

  // --- REALISTIC WING-FLAP FARE GATES & SECURITY CHECKPOINTS (West & East Thresholds) ---
  for (const side of [-1, 1]) {
    const gates = createFareGateRow(7, 1.32, propMats)
    gates.position.set(side * 25.5, 0, 0)
    group.add(gates)

    const sec = createSecurityCheckpoint(propMats)
    sec.position.set(side * 29.2, 0, side > 0 ? 3.2 : -3.2)
    if (side < 0) sec.rotation.y = Math.PI
    group.add(sec)
  }

  // --- ILLUMINATED ANIME-ART ADVERTISING BILLBOARDS (AI新海诚风地铁灯箱广告牌) ---
  const addBillboard = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    headline: string,
    subline: string,
    c1: string,
    c2: string,
    artFile: string
  ) => {
    const tex = createBillboardTexture(headline, subline, c1, c2, is2126, artFile)
    const adMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: is2126 ? 0x060806 : 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: is2126 ? 0.06 : 0.56,
      roughness: 0.18,
    })
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, 0.14), [
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      adMat,
      adMat,
    ])
    frame.position.set(x, y, z)
    frame.rotation.y = rotY
    group.add(frame)
  }

  // North & South wing wall anime billboards
  addBillboard(-8.15, 2.2, -31, Math.PI / 2, '2026 深圳设计周', 'SHENZHEN DESIGN WEEK · FUTIAN', '#142850', '#27496d', 'poster_pingan.webp')
  addBillboard(-8.15, 2.2, -39, Math.PI / 2, '大湾区 · 轨道上的都市', 'GREATER BAY AREA METRO', '#1b4332', '#2d6a4f', 'poster_metro.webp')
  addBillboard(8.15, 2.2, 31, -Math.PI / 2, '一息 · 深圳夏日冰茶', 'CITY HUB ARTISAN TEA', '#3c096c', '#7b2cbf', 'poster_tea.webp')
  addBillboard(-8.15, 2.2, 31, Math.PI / 2, '平安金融中心 · 云端观景', 'PING AN FINANCE CENTRE 116F', '#003049', '#0077b6', 'poster_pingan.webp')
  addBillboard(8.15, 2.2, 38, -Math.PI / 2, '14号线 · 疾驰都市绿廊', 'LINE 14 AUTOMATED EXPRESS', '#142850', '#27496d', 'poster_metro.webp')
  addBillboard(-8.15, 2.2, 38, Math.PI / 2, '深圳之眼 · 城市客厅', 'EYE OF SHENZHEN · CITY HUB', '#1b4332', '#2d6a4f', 'poster_tea.webp')

  // East wing wall anime billboards
  addBillboard(35, 2.2, 9.15, Math.PI, '14号线 GoA4 全自动运行', '55 MIN TO SHATIAN · WIRELESS CHARGING', '#9e2a2b', '#e09f3e', 'poster_metro.webp')
  addBillboard(44, 2.2, 9.15, Math.PI, '平安金融中心 · 福田日落', 'FUTIAN CBD GOLDEN HOUR', '#4a154b', '#8c2d6b', 'poster_pingan.webp')

  // B2F platform outer wall anime billboards
  addBillboard(-12.9, B2F_Y + 2.1, -8, Math.PI / 2, '深圳地铁 · 岗厦北枢纽', 'GANGXIA NORTH SUPER HUB', '#0f4c5c', '#1b7f79', 'poster_pingan.webp')
  addBillboard(-12.9, B2F_Y + 2.1, 8, Math.PI / 2, '夏日青柠冰茶 · 西区商业街', 'CITY HUB WEST · EXITS 2-6', '#3d348b', '#7678ed', 'poster_tea.webp')
  addBillboard(12.9, B2F_Y + 2.1, -8, -Math.PI / 2, '14号线 · 穿行深圳蓝天', 'LINE 14 · 120 KM/H EXPRESS', '#6a040f', '#d00000', 'poster_metro.webp')
  addBillboard(12.9, B2F_Y + 2.1, 8, -Math.PI / 2, '市民中心 · 福田天际线', 'CIVIC CENTER · 1 STOP LINE 2', '#184e77', '#1e6091', 'poster_pingan.webp')

  // --- SUSPENDED DIRECTIONAL WAYFINDING SIGNS (地铁导向指示牌) ---
  const addDirSign = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    title: string,
    sub: string,
    badges: string[]
  ) => {
    const tex = createDirectionalSignTexture(title, sub, badges, is2126)
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: is2126 ? 0x060806 : 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: is2126 ? 0.08 : 0.72,
      roughness: 0.25,
    })
    const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.96, 0.16), [
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      mat,
      mat,
    ])
    box.position.set(x, y, z)
    box.rotation.y = rotY
    group.add(box)

    for (const rx of [-1.8, 1.8]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.8, 6), darkMetalMat)
      rod.position.set(x + Math.cos(rotY) * rx, y + 1.35, z - Math.sin(rotY) * rx)
      group.add(rod)
    }
  }

  // Wing entrance wayfinding signs
  addDirSign(-22.5, 4.3, 0, Math.PI / 2, '← 西区商业街 · 2-6号出口', 'CITY HUB WEST · EXITS 2-6', ['11', '14'])
  addDirSign(22.5, 4.3, 0, -Math.PI / 2, '2号线 / 10号线换乘 · 东区 →', 'LINES 2/8 & 10 · EXITS 13-19', ['2', '10'])
  addDirSign(0, 4.3, -23.5, 0, '↑ 北大厅 · 13-16号出口 / 直梯', 'NORTH CONCOURSE · ELEVATOR · WC', ['2', '10', '11', '14'])
  addDirSign(0, 4.3, 23.5, Math.PI, '↓ 南连廊 · 通往岗厦站 (1号线)', 'SOUTH CORRIDOR · EXITS 8-11', ['1', '10'])

  // Stairwell / Escalator descent signs (B1F -> B2F)
  addDirSign(-10.0, 3.4, -12.2, 0, '↓ B2F 站台 · 14号线 往沙田', 'PLATFORM B2F · LINE 14', ['14'])
  addDirSign(10.0, 3.4, 12.2, Math.PI, '↓ B2F 站台 · 11号线 往机场北', 'PLATFORM B2F · LINE 11', ['11'])

  // Lightwell Glass Balustrades around the central cutout (X = ±LIGHTWELL_HALF_X, Z = ±LIGHTWELL_HALF_Z)
  const balH = 1.18
  const addBalustrade = (x1: number, z1: number, x2: number, z2: number, yBase = B1F_Y) => {
    const dx = x2 - x1
    const dz = z2 - z1
    const len = Math.hypot(dx, dz)
    const mx = (x1 + x2) / 2
    const mz = (z1 + z2) / 2
    const rotY = Math.atan2(dx, dz)

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, balH, len), glassMat)
    panel.position.set(mx, yBase + balH / 2, mz)
    panel.rotation.y = rotY
    group.add(panel)

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, len), darkMetalMat)
    rail.position.set(mx, yBase + balH, mz)
    rail.rotation.y = rotY
    group.add(rail)

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, len), darkMetalMat)
    base.position.set(mx, yBase + 0.06, mz)
    base.rotation.y = rotY
    group.add(base)
  }

  // North & South edges of central lightwell
  addBalustrade(-LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z, LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  addBalustrade(-LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z, LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  // West & East edges of central lightwell
  addBalustrade(-LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z, -LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  addBalustrade(LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z, LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)

  // Yellow tactile blind paving strips (盲道) with raised rib normalMap & scuff wear
  const tactileTex = createTactileTextures(is2126)
  const tactileMat = new THREE.MeshStandardMaterial({
    map: tactileTex.map,
    normalMap: tactileTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: is2126 ? 0.88 : 0.48,
    metalness: 0.04,
  })
  const borderMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x383c36 : 0x3a4048,
    roughness: is2126 ? 0.85 : 0.25,
    metalness: 0.12,
  })
  for (const sz of [-LIGHTWELL_HALF_Z - 0.55, LIGHTWELL_HALF_Z + 0.55]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(LIGHTWELL_HALF_X * 2 + 1.4, 0.016, 0.38), tactileMat)
    strip.position.set(0, B1F_Y + 0.008, sz)
    strip.receiveShadow = true
    group.add(strip)

    const border = new THREE.Mesh(new THREE.BoxGeometry(LIGHTWELL_HALF_X * 2 + 0.6, 0.01, 0.3), borderMat)
    border.position.set(0, B1F_Y + 0.005, sz * 0.97)
    group.add(border)
  }

  // Shenzhen Metro Floor Wayfinding Transfer Decals (地面彩色换乘地贴)
  const addFloorDecal = (
    x: number,
    z: number,
    rotY: number,
    line: '14' | '11' | '2' | '10',
    label: string,
    sub: string
  ) => {
    const tex = createFloorDecalTexture(line, label, sub, is2126)
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.88),
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        roughness: is2126 ? 0.88 : 0.32,
        depthWrite: false,
      })
    )
    decal.rotation.x = -Math.PI / 2
    decal.rotation.z = rotY
    decal.position.set(x, B1F_Y + 0.012, z)
    decal.receiveShadow = true
    group.add(decal)
  }

  addFloorDecal(-4.2, 14.5, Math.PI, '14', '14号线 往沙田', 'LINE 14 TO SHATIAN')
  addFloorDecal(4.2, 14.5, 0, '11', '11号线 机场快线', 'LINE 11 AIRPORT EXP')
  addFloorDecal(-14.5, -13.2, -Math.PI / 2, '14', 'B2F 14号线站台', 'PLATFORM B2F')
  addFloorDecal(14.5, 13.2, Math.PI / 2, '11', 'B2F 11号线站台', 'PLATFORM B2F')
  addFloorDecal(18.5, 0, 0, '2', '2/10号线换乘', 'LINES 2 & 10 TRANSFER')

  // Shenzhen Metro Dual-Stream Classification Trash Bins (双色分类垃圾桶) & Fire Hydrant Cabinets
  for (const [bx, bz, ry] of [
    [-19.2, 6.2, Math.PI / 2],
    [19.2, 6.2, -Math.PI / 2],
    [-19.2, -6.2, Math.PI / 2],
    [19.2, -6.2, -Math.PI / 2],
    [-11.8, B2F_Y, Math.PI / 2],
    [11.8, B2F_Y, -Math.PI / 2],
  ] as [number, number, number][]) {
    const bin = createRecyclingBin(propMats)
    if (bz === B2F_Y) {
      bin.position.set(bx, B2F_Y, 0)
    } else {
      bin.position.set(bx, B1F_Y, bz)
    }
    bin.rotation.y = ry
    group.add(bin)
  }

  // Recessed Fire Hydrant Cabinets (消防栓箱) along concourse walls
  for (const [fx, fz, ry] of [
    [-8.1, -28, Math.PI / 2],
    [8.1, 28, -Math.PI / 2],
    [32, -9.2, 0],
    [-32, -9.2, 0],
  ] as [number, number, number][]) {
    const cab = createFireHydrantCabinet(propMats)
    cab.position.set(fx, B1F_Y, fz)
    cab.rotation.y = ry
    group.add(cab)
  }

  // =========================================================================
  // 2. SHENZHEN METRO WAYFINDING SIGNAGE, SERVICE PAVILION & TICKET MACHINES
  // =========================================================================
  const signTex = createStationSignTexture(is2126)
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: is2126 ? 0x111512 : 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: is2126 ? 0.12 : 0.72,
    roughness: 0.3,
  })
  const signBoxGeo = new THREE.BoxGeometry(6.4, 1.55, 0.22)

  // Suspended overhead station signs framing the North and South concourse approaches
  for (const zPos of [-LIGHTWELL_HALF_Z - 3.2, LIGHTWELL_HALF_Z + 6.2]) {
    const signMesh = new THREE.Mesh(signBoxGeo, [
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      signMat,
      signMat,
    ])
    signMesh.position.set(0, 4.75, zPos)
    group.add(signMesh)

    // Suspension rods
    for (const rx of [-2.4, 2.4]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 8), darkMetalMat)
      rod.position.set(rx, 7.3, zPos)
      group.add(rod)
    }
  }

  // Circular Shenzhen Metro Customer Service Pavilion (客服中心) on North Concourse
  const svcX = 0
  const svcZ = -19.2
  const svcDesk = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.4, 1.05, 32),
    new THREE.MeshStandardMaterial({
      color: is2126 ? 0x4f524a : 0xf4f5f6,
      roughness: is2126 ? 0.85 : 0.25,
    })
  )
  svcDesk.position.set(svcX, 0.525, svcZ)
  svcDesk.castShadow = true
  svcDesk.receiveShadow = true
  group.add(svcDesk)

  const svcCanopy = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.65, 0.38, 32),
    darkMetalMat
  )
  svcCanopy.position.set(svcX, 2.95, svcZ)
  svcCanopy.castShadow = true
  group.add(svcCanopy)

  const svcTex = createServiceSignTexture('客服中心', 'CUSTOMER SERVICE · CITY HUB', is2126)
  const svcBanner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.67, 2.67, 0.34, 32, 1, true),
    new THREE.MeshStandardMaterial({
      map: svcTex,
      emissive: is2126 ? 0x0a0d0a : 0xffffff,
      emissiveMap: svcTex,
      emissiveIntensity: is2126 ? 0.08 : 0.65,
      side: THREE.DoubleSide,
    })
  )
  svcBanner.position.set(svcX, 2.95, svcZ)
  group.add(svcBanner)

  for (const angle of [0.8, 2.34, 3.94, 5.48]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.9, 10), darkMetalMat)
    post.position.set(svcX + Math.cos(angle) * 2.1, 1.95, svcZ + Math.sin(angle) * 2.1)
    group.add(post)
  }

  // Detailed Self-Service Ticket Machine Banks (自动售票机) & Drink Vending Cabinets (自动售卖柜)
  for (const side of [-1, 1]) {
    const tvmBank = createTicketMachineBank(4, propMats)
    tvmBank.position.set(side * 22.8, 0, -5.8)
    if (side < 0) tvmBank.rotation.y = Math.PI
    group.add(tvmBank)

    const vend = createVendingMachine(propMats)
    vend.position.set(side * 22.8, 0, 6.2)
    if (side < 0) vend.rotation.y = Math.PI
    group.add(vend)

    // Recessed architectural circular ceiling downlights along the outer perimeter
    if (!is2126) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.12
        const lx = Math.cos(a) * (ATRIUM_RADIUS - 2.6)
        const lz = Math.sin(a) * (ATRIUM_RADIUS - 2.6)
        const fixture = new THREE.Mesh(
          new THREE.CircleGeometry(0.32, 16),
          new THREE.MeshBasicMaterial({ color: 0xfff6e5 })
        )
        fixture.rotation.x = Math.PI / 2
        fixture.position.set(lx, 5.45, lz)
        group.add(fixture)
      }
    }
  }

  // Sculpted slatted-wood & brushed-steel metro benches around the concourse
  for (const [bx, bz, ry] of [
    [-16.5, 8.5, 0.5],
    [16.5, 8.5, -0.5],
    [-16.5, -8.5, -0.5],
    [16.5, -8.5, 0.5],
  ] as [number, number, number][]) {
    const bench = createMetroBench(propMats)
    bench.position.set(bx, 0, bz)
    bench.rotation.y = ry
    group.add(bench)
  }

  // =========================================================================
  // 3. VISIBLE OPEN-AIR STAIRCASES + PARALLEL ESCALATORS (B1F <-> B2F)
  // =========================================================================
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5b5f57 : 0xb8c2cc,
    roughness: is2126 ? 0.85 : 0.28,
    metalness: is2126 ? 0.35 : 0.78,
  })
  const stepMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x353832 : 0x454c54,
    roughness: 0.65,
    metalness: 0.45,
  })
  const stairStoneMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c6057 : 0xd6d1c7,
    roughness: is2126 ? 0.88 : 0.35,
    metalness: 0.06,
  })

  const buildStairAndEscalatorBay = (
    xMin: number,
    xMax: number,
    zTop: number,
    zBot: number,
    isWest: boolean
  ) => {
    const cx = (xMin + xMax) / 2
    const dz = zBot - zTop
    const dy = B2F_Y - B1F_Y
    const horizLen = Math.abs(dz)
    const slopeLen = Math.hypot(horizLen, dy)
    const pitch = Math.atan2(dy, horizLen)
    const dirZ = Math.sign(dz)

    // B1F glass balustrades framing the open stairwell (outer side & bottom end; top end stays open for entry!)
    const outerX = isWest ? xMin : xMax
    addBalustrade(outerX, zTop, outerX, zBot)
    addBalustrade(xMin, zBot, xMax, zBot)

    // Left half = Granite Walking Staircase (closer to central lightwell so clearly visible!)
    // Right half = Parallel Stainless-Steel Escalator
    const stairX = isWest ? cx + 1.32 : cx - 1.32
    const escX = isWest ? cx - 1.25 : cx + 1.25
    const stairW = 2.35
    const escW = 2.2

    // 1) Real Stepped Granite Walking Staircase (28 horizontal steps + anti-slip nosing + handrails)
    const stepCount = 28
    const stepDepth = horizLen / stepCount
    const stepRise = Math.abs(dy) / stepCount
    const stepGeo = new THREE.BoxGeometry(stairW, stepRise + 0.08, stepDepth + 0.05)
    const nosingGeo = new THREE.BoxGeometry(stairW - 0.04, 0.025, 0.06)
    const stepsMesh = new THREE.InstancedMesh(stepGeo, stairStoneMat, stepCount)
    const nosingMesh = new THREE.InstancedMesh(nosingGeo, tactileMat, stepCount)
    const dummy = new THREE.Object3D()

    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.5) / stepCount
      const sy = B1F_Y + dy * t - stepRise * 0.5
      const sz = zTop + dz * t
      dummy.position.set(stairX, sy, sz)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      stepsMesh.setMatrixAt(i, dummy.matrix)

      dummy.position.set(stairX, sy + stepRise * 0.5 + 0.045, sz + dirZ * (stepDepth * 0.42))
      dummy.updateMatrix()
      nosingMesh.setMatrixAt(i, dummy.matrix)
    }
    stepsMesh.instanceMatrix.needsUpdate = true
    stepsMesh.castShadow = true
    stepsMesh.receiveShadow = true
    nosingMesh.instanceMatrix.needsUpdate = true
    group.add(stepsMesh)
    group.add(nosingMesh)

    // Staircase underside soffit & side stringers
    const stairSlopeGroup = new THREE.Group()
    stairSlopeGroup.position.set(stairX, (B1F_Y + B2F_Y) / 2, (zTop + zBot) / 2)
    stairSlopeGroup.rotation.x = dirZ > 0 ? -pitch : pitch
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.24, slopeLen + 0.4), wallMat)
    soffit.position.y = -0.22
    stairSlopeGroup.add(soffit)

    // Staircase glass guardrails + brushed steel handrails
    for (const sx of [-stairW / 2 + 0.04, stairW / 2 - 0.04]) {
      const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.98, slopeLen), glassMat)
      sGlass.position.set(sx, 0.52, 0)
      stairSlopeGroup.add(sGlass)
      const sRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, slopeLen), brushedSteelMat)
      sRail.position.set(sx, 1.02, 0)
      stairSlopeGroup.add(sRail)
    }
    group.add(stairSlopeGroup)

    // 2) Parallel Stainless-Steel Escalator
    const escGroup = new THREE.Group()
    escGroup.position.set(escX, (B1F_Y + B2F_Y) / 2, (zTop + zBot) / 2)
    escGroup.rotation.x = dirZ > 0 ? -pitch : pitch

    const deck = new THREE.Mesh(new THREE.BoxGeometry(escW, 0.35, slopeLen + 0.6), brushedSteelMat)
    deck.position.y = -0.175
    escGroup.add(deck)

    const treadCount = 34
    const treadGeo = new THREE.BoxGeometry(escW - 0.34, 0.08, 0.42)
    const treads = new THREE.InstancedMesh(treadGeo, stepMat, treadCount)
    const runLen = slopeLen - 0.6
    const setTreadMatrices = (offset: number) => {
      for (let i = 0; i < treadCount; i++) {
        const u = ((i / treadCount) + offset) % 1
        const zLocal = (u - 0.5) * runLen
        dummy.position.set(0, 0.02, zLocal)
        dummy.rotation.set(dirZ > 0 ? pitch : -pitch, 0, 0)
        dummy.updateMatrix()
        treads.setMatrixAt(i, dummy.matrix)
      }
      treads.instanceMatrix.needsUpdate = true
    }
    setTreadMatrices(0)
    if (!is2126) {
      // Smooth continuous escalator glide (West goes down, East goes up)
      const speed = isWest ? 0.045 : -0.045
      animators.push((elapsed) => {
        const off = ((elapsed * speed) % 1 + 1) % 1
        setTreadMatrices(off)
      })
    }
    escGroup.add(treads)

    for (const sx of [-escW / 2 + 0.05, escW / 2 - 0.05]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, slopeLen), brushedSteelMat)
      skirt.position.set(sx, 0.14, 0)
      escGroup.add(skirt)

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, slopeLen), glassMat)
      sideGlass.position.set(sx, 0.66, 0)
      escGroup.add(sideGlass)

      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, slopeLen), darkMetalMat)
      handrail.position.set(sx, 1.16, 0)
      escGroup.add(handrail)

      if (!is2126) {
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.035, slopeLen),
          new THREE.MeshBasicMaterial({ color: 0xffe4ad })
        )
        led.position.set(sx * 0.88, 0.22, 0)
        escGroup.add(led)
      }
    }
    group.add(escGroup)
  }

  buildStairAndEscalatorBay(WEST_RAMP.xMin, WEST_RAMP.xMax, WEST_RAMP.zTop, WEST_RAMP.zBot, true)
  buildStairAndEscalatorBay(EAST_RAMP.xMin, EAST_RAMP.xMax, EAST_RAMP.zTop, EAST_RAMP.zBot, false)

  // =========================================================================
  // 4. B2F VIEWING GALLERIES & SIGNATURE GLASS TUNNEL (LINE 14 & LINE 11)
  // =========================================================================
  // West & East B2F pedestrian concourse floors (with exact cutouts for B2F->B3F Line 10 stairwells!)
  const platW = B2F_WEST_PLAT.xMax - B2F_WEST_PLAT.xMin + 1.2
  const platL = B2F_WEST_PLAT.zMax - B2F_WEST_PLAT.zMin + 2
  for (const side of [-1, 1]) {
    const plat = side < 0 ? B2F_WEST_PLAT : B2F_EAST_PLAT
    const b3Bay = side < 0 ? B2F_TO_B3F_WEST : B2F_TO_B3F_EAST
    const b1Ramp = side < 0 ? WEST_RAMP : EAST_RAMP
    const px = (plat.xMin + plat.xMax) / 2
    const x0 = px - platW / 2
    const x1 = px + platW / 2
    const z0 = -platL / 2
    const z1 = platL / 2

    // B2F floor slab with exact rectangular cutout for B2F -> B3F stairs & escalator (shape sy = -Z)
    const b2FloorShape = new THREE.Shape()
    b2FloorShape.moveTo(x0, -z1)
    b2FloorShape.lineTo(x1, -z1)
    b2FloorShape.lineTo(x1, -z0)
    b2FloorShape.lineTo(x0, -z0)
    b2FloorShape.closePath()
    const b3Hole = new THREE.Path()
    b3Hole.moveTo(b3Bay.xMin, -b3Bay.zTop)
    b3Hole.lineTo(b3Bay.xMax, -b3Bay.zTop)
    b3Hole.lineTo(b3Bay.xMax, -b3Bay.zBot)
    b3Hole.lineTo(b3Bay.xMin, -b3Bay.zBot)
    b3Hole.closePath()
    b2FloorShape.holes.push(b3Hole)

    const platFloorGeo = new THREE.ExtrudeGeometry(b2FloorShape, { depth: 0.4, bevelEnabled: false })
    platFloorGeo.rotateX(-Math.PI / 2)
    const fUv = platFloorGeo.attributes.uv
    for (let i = 0; i < fUv.count; i++) {
      fUv.setXY(i, fUv.getX(i) * 0.028, fUv.getY(i) * 0.028)
    }
    const platFloor = new THREE.Mesh(platFloorGeo, floorMat)
    platFloor.position.y = B2F_Y - 0.4
    platFloor.receiveShadow = true
    group.add(platFloor)

    // B2F glass safety balustrades framing the open B2F -> B3F stairwell (W, E, and N edges; S edge stays open for entry!)
    addBalustrade(b3Bay.xMin, b3Bay.zTop, b3Bay.xMin, b3Bay.zBot, B2F_Y)
    addBalustrade(b3Bay.xMax, b3Bay.zTop, b3Bay.xMax, b3Bay.zBot, B2F_Y)
    addBalustrade(b3Bay.xMin, b3Bay.zBot, b3Bay.xMax, b3Bay.zBot, B2F_Y)

    // Yellow platform-edge safety tactile strip along the glass tunnel
    const edgeSafety = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, platL - 2), tactileMat)
    edgeSafety.position.set(side * (TUNNEL_HALF_W + 0.42), B2F_Y + 0.008, 0)
    group.add(edgeSafety)

    // Outer B2F concourse wall
    const outerX = side < 0 ? B2F_WEST_PLAT.xMin - 0.2 : B2F_EAST_PLAT.xMax + 0.2
    const b2fWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.4, platL), wallMat)
    b2fWall.position.set(outerX, B2F_Y + 2.7, 0)
    group.add(b2fWall)

    // End walls at Z = ±25m
    for (const ez of [-25, 25]) {
      const endWall = new THREE.Mesh(new THREE.BoxGeometry(platW + 1, 5.4, 0.5), wallMat)
      endWall.position.set(px, B2F_Y + 2.7, ez)
      group.add(endWall)
    }

    // Platform LED arrival board hanging over the viewing gallery
    const line: '14' | '11' = side < 0 ? '14' : '11'
    const boardTex = createPlatformBoardTexture(line, is2126)
    const boardMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      emissive: is2126 ? 0x0a0d0b : 0xffffff,
      emissiveMap: boardTex,
      emissiveIntensity: is2126 ? 0.1 : 0.78,
      roughness: 0.25,
    })
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 0.16), [
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      boardMat,
      boardMat,
    ])
    board.position.set(px, B2F_Y + 3.85, side < 0 ? 5.5 : -5.5)
    group.add(board)

    // Unified Gangxia North diamond-truss over pitch-black plenum ceiling under B1F slab overhang
    // WITH exact cutout for the B1F <-> B2F stairwell/escalator opening!
    const b2CeilShape = new THREE.Shape()
    b2CeilShape.moveTo(x0, -z1)
    b2CeilShape.lineTo(x1, -z1)
    b2CeilShape.lineTo(x1, -z0)
    b2CeilShape.lineTo(x0, -z0)
    b2CeilShape.closePath()
    const rZMin = Math.min(b1Ramp.zTop, b1Ramp.zBot)
    const rZMax = Math.max(b1Ramp.zTop, b1Ramp.zBot)
    const b1Hole = new THREE.Path()
    b1Hole.moveTo(b1Ramp.xMin, -rZMax)
    b1Hole.lineTo(b1Ramp.xMax, -rZMax)
    b1Hole.lineTo(b1Ramp.xMax, -rZMin)
    b1Hole.lineTo(b1Ramp.xMin, -rZMin)
    b1Hole.closePath()
    b2CeilShape.holes.push(b1Hole)

    const b2CeilGeo = new THREE.ShapeGeometry(b2CeilShape)
    // Rotate +PI/2 around X so front face points downward (-Y) and shape sy -> +Z (wait: rotateX(+PI/2) maps (x, sy, 0) -> (x, 0, sy), so negate Y in shape or use DoubleSide with -PI/2!)
    b2CeilGeo.rotateX(-Math.PI / 2)
    const cUv = b2CeilGeo.attributes.uv
    for (let i = 0; i < cUv.count; i++) {
      cUv.setXY(i, cUv.getX(i) * 0.28, cUv.getY(i) * 0.28)
    }
    const b2CeilTex = createDiamondTrussCeilingTexture(is2126)
    const b2CeilMat = new THREE.MeshStandardMaterial({
      map: b2CeilTex,
      emissive: is2126 ? new THREE.Color(0x000000) : new THREE.Color(0xffffff),
      emissiveMap: b2CeilTex,
      emissiveIntensity: is2126 ? 0 : 0.24,
      roughness: 0.45,
      metalness: 0.15,
      side: THREE.DoubleSide,
    })
    const b2Ceil = new THREE.Mesh(b2CeilGeo, b2CeilMat)
    b2Ceil.position.y = B1F_Y - 0.46
    group.add(b2Ceil)

    // Glossy white Gangxia North station-name columns with floating halo collars (placed cleanly away from both stairwells!)
    const colH = B1F_Y - 0.46 - B2F_Y
    for (const cz of [14.5, 21.0]) {
      const col = createGangxiaPlatformColumn(colH, is2126)
      col.position.set(side * 10.6, B2F_Y, cz)
      group.add(col)
    }

    // Glowing orange PSD door-open indicator lamps along B2F Line 14 & Line 11 doors
    if (!is2126) {
      const b2LampMat = new THREE.MeshBasicMaterial({ color: 0xff7a26 })
      for (const lz of [-12, -6, 0, 6, 12]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.36), b2LampMat)
        lamp.position.set(side * (TUNNEL_HALF_W + 0.08), B2F_Y + 2.34, lz)
        group.add(lamp)
      }
    }

    // Hanging Shenzhen Metro wayfinding sign on B2F platform (guiding to B1F & B3F Line 10)
    addDirSign(
      px,
      B2F_Y + 3.85,
      side < 0 ? -7.2 : 13.5,
      side < 0 ? 0 : Math.PI,
      side < 0 ? '↑ 10号线换乘(B3F) · 出站 / 2号线' : '↑ 10号线换乘(B3F) · 深圳之眼大厅',
      'TRANSFER LINE 10 (B3F) · CONCOURSE & EXIT',
      ['10', '2', line === '14' ? '11' : '14']
    )
  }

  // Signature B2F Glass Tunnel Enclosure + Platform Screen Door (PSD) Route Headers
  const tunnelLen = 52
  const tunnelH = 4.65
  for (const side of [-1, 1]) {
    const gx = side * TUNNEL_HALF_W
    const isLine14 = side < 0
    const line: '14' | '11' = isLine14 ? '14' : '11'
    const lineColor = isLine14 ? 0xf2c94c : 0x8f2d6c

    // Floor-to-ceiling structural glass wall
    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, tunnelH, tunnelLen), glassMat)
    glassWall.position.set(gx, B2F_Y + tunnelH / 2, 0)
    group.add(glassWall)

    // Backlit PSD Route-Map Header Fascia above Platform Screen Doors
    const psdTex = createPSDHeaderTexture(line, is2126)
    const psdMat = new THREE.MeshStandardMaterial({
      map: psdTex,
      emissive: is2126 ? 0x050605 : 0xffffff,
      emissiveMap: psdTex,
      emissiveIntensity: is2126 ? 0.05 : 0.42,
      roughness: 0.25,
    })
    const psdHeader = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, tunnelLen), [
      psdMat,
      psdMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
    ])
    psdHeader.position.set(gx, B2F_Y + 2.65, 0)
    group.add(psdHeader)

    // Glowing Line 14 (Yellow) / Line 11 (Burgundy) LED header fascia along the top of the glass tunnel
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.34, tunnelLen),
      new THREE.MeshStandardMaterial({
        color: is2126 ? 0x3b3d38 : lineColor,
        emissive: is2126 ? 0x000000 : lineColor,
        emissiveIntensity: is2126 ? 0 : 0.65,
        roughness: 0.3,
      })
    )
    header.position.set(gx, B2F_Y + tunnelH - 0.15, 0)
    group.add(header)

    // Vertical structural aluminum mullions every 4 meters
    for (let z = -24; z <= 24; z += 4) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, tunnelH, 0.12), darkMetalMat)
      mullion.position.set(gx, B2F_Y + tunnelH / 2, z)
      group.add(mullion)
    }
  }

  // Central transparent glass divider between Track 14 and Track 11
  const centerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, tunnelLen), glassMat)
  centerGlass.position.set(0, B2F_Y + 1.8, 0)
  group.add(centerGlass)

  // Arched glazed barrel vault over the platforms (seen from B1F through the lightwell)
  const vaultRise = 1.9
  const vaultGeo = new THREE.CylinderGeometry(TUNNEL_HALF_W, TUNNEL_HALF_W, tunnelLen, 40, 1, true, -Math.PI / 2, Math.PI)
  vaultGeo.rotateX(-Math.PI / 2)
  vaultGeo.scale(1, vaultRise / TUNNEL_HALF_W, 1)
  const vault = new THREE.Mesh(vaultGeo, glassMat)
  vault.position.set(0, B2F_Y + tunnelH, 0)
  group.add(vault)

  const archMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x55574f : 0xf2f3f4,
    roughness: is2126 ? 0.8 : 0.3,
    metalness: 0.4,
  })
  for (let z = -24; z <= 24; z += 2) {
    if (is2126 && Math.abs(Math.sin(z * 12.9898) * 43758.5453) % 1 < 0.2) continue
    const arch = new THREE.Mesh(new THREE.TorusGeometry(TUNNEL_HALF_W, 0.07, 6, 40, Math.PI), archMat)
    arch.scale.set(1, vaultRise / TUNNEL_HALF_W, 1)
    arch.position.set(0, B2F_Y + tunnelH, z)
    arch.castShadow = true
    group.add(arch)
  }
  // Longitudinal purlins along the vault
  for (const ang of [0.35, 0.8, 1.25, Math.PI / 2, Math.PI - 1.25, Math.PI - 0.8, Math.PI - 0.35]) {
    const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, tunnelLen), archMat)
    purlin.position.set(
      Math.cos(ang) * TUNNEL_HALF_W,
      B2F_Y + tunnelH + Math.sin(ang) * vaultRise,
      0
    )
    group.add(purlin)
  }
  if (!is2126) {
    // Linear LED strips tucked under the crown
    for (const sx of [-1.6, 1.6]) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.04, tunnelLen),
        new THREE.MeshBasicMaterial({ color: 0xfff6e8 })
      )
      led.position.set(sx, B2F_Y + tunnelH + vaultRise * 0.92 - 0.08, 0)
      group.add(led)
    }
  }

  // =========================================================================
  // 5. TRACK BED, RAILS & DEEP SUBWAY TUNNEL PORTALS (Z = ±120m)
  // =========================================================================
  const trackBed = new THREE.Mesh(
    new THREE.BoxGeometry(TUNNEL_HALF_W * 2 + 0.2, 0.5, 240),
    new THREE.MeshStandardMaterial({
      color: is2126 ? 0x262924 : 0x2b3036,
      roughness: 0.92,
    })
  )
  trackBed.position.set(0, B2F_Y - 0.72, 0)
  group.add(trackBed)

  // Steel rails for Line 14 (West) and Line 11 (East)
  const railMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c4a3a : 0x9aa4b0,
    roughness: is2126 ? 0.85 : 0.28,
    metalness: 0.85,
  })
  const railGeo = new THREE.BoxGeometry(0.08, 0.14, 240)
  for (const trackX of [TRACK_14_X, TRACK_11_X]) {
    for (const offset of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(railGeo, railMat)
      rail.position.set(trackX + offset, B2F_Y - 0.42, 0)
      group.add(rail)
    }
  }

  // Dark concrete tunnel tubes extending North (Z < -24) and South (Z > +24)
  const tunnelTubeMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x161916 : 0x1b2129,
    roughness: 0.9,
    side: THREE.BackSide,
  })
  for (const dir of [-1, 1]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(TUNNEL_HALF_W * 2 + 0.6, 5.2, 95), tunnelTubeMat)
    tube.position.set(0, B2F_Y + 2.1, dir * (24 + 47.5))
    group.add(tube)

    // Tunnel guide lights fading into the distance (2026)
    if (!is2126) {
      for (let d = 30; d <= 90; d += 12) {
        for (const sx of [-TUNNEL_HALF_W + 0.2, TUNNEL_HALF_W - 0.2]) {
          const lightStrip = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.14, 1.8),
            new THREE.MeshBasicMaterial({ color: 0xffd796 })
          )
          lightStrip.position.set(sx, B2F_Y + 3.4, dir * d)
          group.add(lightStrip)
        }
      }
    }
    // Trackside railway signal heads (红绿信号灯) at tunnel portals
    if (!is2126) {
      for (const tx of [TRACK_14_X - 1.35, TRACK_11_X + 1.35]) {
        const sigPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), darkMetalMat)
        sigPost.position.set(tx, B2F_Y + 0.7, dir * 23.2)
        group.add(sigPost)
        const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.18), darkMetalMat)
        sigBox.position.set(tx, B2F_Y + 1.85, dir * 23.2)
        group.add(sigBox)
        const greenLamp = new THREE.Mesh(
          new THREE.CircleGeometry(0.065, 12),
          new THREE.MeshBasicMaterial({ color: 0x38ff8c, side: THREE.DoubleSide })
        )
        greenLamp.position.set(tx, B2F_Y + 1.98, dir * 23.09)
        group.add(greenLamp)
      }
    }
  }

  // =========================================================================
  // 6. 16:30 GOLDEN-HOUR ANIME LIGHTING (Warm Golden Sun vs Cool Azure Fill)
  // =========================================================================
  const hemi = new THREE.HemisphereLight(
    is2126 ? 0x8eb89e : 0xa6d2ff, // Cool Makoto-Shinkai sky tint in shadows
    is2126 ? 0x2f3b2c : 0x52647e,
    is2126 ? 0.7 : 0.52
  )
  group.add(hemi)

  // 16:30 slanted warm golden sunlight streaming through the 9m oculus
  const sun = new THREE.DirectionalLight(is2126 ? 0xe2efc0 : 0xffd28e, is2126 ? 2.8 : 3.1)
  sun.position.set(SUN_POS.x, SUN_POS.y, SUN_POS.z)
  sun.target.position.set(0, 0, 0)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -34
  sun.shadow.camera.right = 34
  sun.shadow.camera.top = 34
  sun.shadow.camera.bottom = -34
  sun.shadow.camera.near = 5
  sun.shadow.camera.far = 95
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  group.add(sun)
  group.add(sun.target)

  // Warm sunset bounce from the floor back up into the Fermat-spiral dome
  const atriumLight = new THREE.PointLight(is2126 ? 0x9ec494 : 0xffe4bc, is2126 ? 30 : 22, 48, 1.4)
  atriumLight.position.set(0, 7.2, 0)
  group.add(atriumLight)

  // B2F Glass Tunnel architectural illumination
  for (const z of [-10, 0, 10]) {
    const b2Light = new THREE.PointLight(
      is2126 ? 0x628068 : 0xeef5ff,
      is2126 ? 12 : 28,
      22,
      1.6
    )
    b2Light.position.set(0, B2F_Y + 3.8, z)
    group.add(b2Light)
  }

  // =========================================================================
  // 5b. REAL WIKIMEDIA GANGXIA NORTH ARCHITECTURAL LANDMARKS (CC BY-SA / CC0)
  // =========================================================================
  // 1) Iconic "费马螺旋织构'天眼'" Champagne-Gold Engraved Relief Art Wall (North B1F Concourse)
  const fermatAlbedo = loadRealTexture('artwall_fermat.webp', { isColor: true })
  const fermatNormal = loadRealTexture('artwall_fermat_normal.webp', { isColor: false })
  const fermatWallMat = new THREE.MeshStandardMaterial({
    map: fermatAlbedo,
    normalMap: fermatNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: is2126 ? 0x868c7c : 0xffffff,
    roughness: is2126 ? 0.78 : 0.32,
    metalness: is2126 ? 0.25 : 0.58,
    envMapIntensity: 1.25,
  })
  const fermatGroup = new THREE.Group()
  const fermatFrame = new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.8, 0.14), darkMetalMat)
  fermatGroup.add(fermatFrame)
  const fermatMural = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 5.4), fermatWallMat)
  fermatMural.position.z = 0.08
  fermatGroup.add(fermatMural)
  if (!is2126) {
    const fermatWash = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.06, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xfff0d4 })
    )
    fermatWash.position.set(0, 2.86, 0.16)
    fermatGroup.add(fermatWash)
  }
  fermatGroup.position.set(0, B1F_Y + 3.15, -35.6)
  group.add(fermatGroup)

  // 2) Real Line 2 "桃花源" Peach Blossom Art Wall + Shenzhen Metro Stainless Guardrails (East Wing)
  const peachAlbedo = loadRealTexture('artwall_peach.webp', { isColor: true })
  const peachMat = new THREE.MeshStandardMaterial({
    map: peachAlbedo,
    color: is2126 ? 0x7a8074 : 0xffffff,
    roughness: is2126 ? 0.85 : 0.26,
    metalness: 0.08,
  })
  const peachGroup = new THREE.Group()
  const peachFrame = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.6, 0.12), darkMetalMat)
  peachGroup.add(peachFrame)
  const peachFace = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 3.35), peachMat)
  peachFace.position.z = 0.07
  peachGroup.add(peachFace)
  // Stainless steel crowd-control guardrail matching Wikimedia photo
  const chromeMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c625a : 0xdce2e8,
    roughness: is2126 ? 0.72 : 0.18,
    metalness: 0.88,
  })
  for (let gx = -3.8; gx <= 3.81; gx += 1.9) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.02, 10), chromeMat)
    post.position.set(gx, -1.55, 0.78)
    peachGroup.add(post)
  }
  const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 7.8, 10), chromeMat)
  railTop.rotation.z = Math.PI / 2
  railTop.position.set(0, -1.06, 0.78)
  peachGroup.add(railTop)
  const railMid = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 7.8, 10), chromeMat)
  railMid.rotation.z = Math.PI / 2
  railMid.position.set(0, -1.52, 0.78)
  peachGroup.add(railMid)
  peachGroup.position.set(27.6, B1F_Y + 2.05, -6.72)
  group.add(peachGroup)

  // 3) Real CC0 Gangxia North Street Map & Station Floor Plan Backlit Guide Kiosks (North & South Atrium)
  const streetMapTex = loadRealTexture('streetmap.webp', { isColor: true })
  const streetMapMat = new THREE.MeshStandardMaterial({
    map: streetMapTex,
    emissive: is2126 ? new THREE.Color(0x000000) : new THREE.Color(0xffffff),
    emissiveMap: streetMapTex,
    emissiveIntensity: is2126 ? 0 : 0.34,
    roughness: 0.22,
    metalness: 0.04,
  })
  for (const [kx, kz, ry] of [
    [-8.6, -15.8, Math.PI * 0.12],
    [8.6, 15.8, Math.PI + Math.PI * 0.12],
  ] as [number, number, number][]) {
    const kiosk = new THREE.Group()
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 0.28), darkMetalMat)
    base.position.y = 0.325
    kiosk.add(base)
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.82, 0.14), darkMetalMat)
    board.position.y = 1.56
    kiosk.add(board)
    for (const side of [-1, 1]) {
      const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(3.32, 1.66), streetMapMat)
      mapFace.position.set(0, 1.56, side * 0.076)
      if (side < 0) mapFace.rotation.y = Math.PI
      kiosk.add(mapFace)
    }
    kiosk.position.set(kx, B1F_Y, kz)
    kiosk.rotation.y = ry
    group.add(kiosk)
  }

  // 4) Style-matched architectural extension vistas for South & West City Hub corridors
  const makeVistaPortal = (
    file: string,
    w: number,
    h: number,
    pos: [number, number, number],
    rotY: number
  ) => {
    const tex = loadRealTexture(file, { isColor: true })
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: is2126 ? new THREE.Color(0x101812) : new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: is2126 ? 0.12 : 0.52,
      color: is2126 ? 0x6c786c : 0xffffff,
      roughness: 0.2,
    })
    const g = new THREE.Group()
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, h + 0.24, 0.16), darkMetalMat)
    g.add(frame)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    face.position.z = 0.09
    g.add(face)
    g.position.set(pos[0], pos[1], pos[2])
    g.rotation.y = rotY
    group.add(g)
  }
  // Far South Wing -> Shenzhen Eye Shopping Center South Corridor (City Hub)
  makeVistaPortal('ext_south_cityhub.webp', 12.6, 5.2, [0, B1F_Y + 2.65, 35.6], Math.PI)
  // Far West Wing -> West City Hub Sunken Garden Plaza
  makeVistaPortal('ext_west_cityhub.webp', 12.6, 5.2, [-35.6, B1F_Y + 2.65, 0], Math.PI / 2)

  // 5) Authentic Shenzhen Metro yellow "下车通道 请勿站人 Keep Clear!" floor decals on B2F Line 14 & Line 11 platforms
  const b2KeepClearTex = createKeepClearDecalTexture(is2126)
  const b2KeepClearMat = new THREE.MeshStandardMaterial({
    map: b2KeepClearTex,
    transparent: true,
    depthWrite: false,
    roughness: 0.4,
  })
  for (const dz of [-12, -6, 0, 6, 12]) {
    // West platform (Line 14)
    const kcW = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.65), b2KeepClearMat)
    kcW.rotation.x = -Math.PI / 2
    kcW.rotation.z = Math.PI / 2
    kcW.position.set(-TUNNEL_HALF_W - 0.95, B2F_Y + 0.014, dz)
    group.add(kcW)

    // East platform (Line 11)
    const kcE = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.65), b2KeepClearMat)
    kcE.rotation.x = -Math.PI / 2
    kcE.rotation.z = -Math.PI / 2
    kcE.position.set(TUNNEL_HALF_W + 0.95, B2F_Y + 0.014, dz)
    group.add(kcE)
  }

  // Mount Line 2/8 East Platform, B2F->B3F Transfer Stairs, B3F Line 10 Platform & 4 Line Entrances
  group.add(
    buildMultiLinePlatforms(era, {
      floor: floorMat,
      wall: wallMat,
      darkMetal: darkMetalMat,
      glass: glassMat,
      tactile: tactileMat,
      props: propMats,
    })
  )

  return {
    group,
    update(elapsed: number) {
      for (const fn of animators) fn(elapsed)
    },
  }
}
