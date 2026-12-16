import * as THREE from 'three'
import {
  ATRIUM_RADIUS,
  B1F_Y,
  B2F_EAST_PLAT,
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
import {
  createPSDHeaderTexture,
  createPlatformBoardTexture,
  createServiceSignTexture,
  createStationSignTexture,
  createSteelTexture,
  createTerrazzoTextures,
} from './textures'

/**
 * Builds the Gangxia North Station architectural structure:
 * - B1F circular concourse with central lightwell cutout & frameless glass balustrades
 * - West & East stepped escalator galleries connecting B1F to B2F
 * - B2F Glass Tunnel & Platform Screen Doors (Line 14 & Line 11)
 * - Track beds, rails, deep tunnel portals, Shenzhen Metro signage, LED boards & lighting
 */
export function buildStation(era: '2026' | '2126'): THREE.Group {
  const is2126 = era === '2126'
  const group = new THREE.Group()

  const terrazzo = createTerrazzoTextures(is2126)
  const floorMat = new THREE.MeshStandardMaterial({
    map: terrazzo.map,
    roughnessMap: terrazzo.roughnessMap,
    normalMap: terrazzo.normalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: is2126 ? 0.85 : 0.16,
    metalness: is2126 ? 0.05 : 0.14,
    envMapIntensity: is2126 ? 0.45 : 0.95,
  })

  const steelTex = createSteelTexture(is2126)
  const wallMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: is2126 ? 0x6f736a : 0xf2f4f6,
    roughness: is2126 ? 0.82 : 0.32,
    metalness: 0.18,
  })

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x2c302c : 0x242c36,
    roughness: is2126 ? 0.8 : 0.3,
    metalness: 0.68,
  })

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: is2126 ? 0x7c968c : 0xd6eefc,
    roughness: is2126 ? 0.42 : 0.06,
    metalness: 0.04,
    transparent: true,
    opacity: is2126 ? 0.36 : 0.24,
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
    map: steelTex,
    color: is2126 ? 0x585e56 : 0xe3e7ec,
    roughness: is2126 ? 0.85 : 0.4,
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

  // =========================================================================
  // 1B. EXTENDING CONCOURSE WINGS (City Hub West/East, North Exits, South Corridor)
  // =========================================================================
  const wingCeilMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x52564e : 0xd6dbe0,
    roughness: 0.55,
    metalness: 0.15,
  })
  const shopGlowMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x1a1e1a : 0xfff3dc,
    emissive: is2126 ? 0x050705 : 0xffe4b5,
    emissiveIntensity: is2126 ? 0.06 : 0.55,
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
    hasShops: boolean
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

    // Side walls & illuminated City Hub commercial shopfronts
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

      if (hasShops) {
        for (let d = startDist + 4; d < endDist - 4; d += 7.5) {
          const shop = new THREE.Mesh(
            new THREE.BoxGeometry(axis === 'x' ? 5.2 : 0.12, 3.2, axis === 'z' ? 5.2 : 0.12),
            shopGlowMat
          )
          shop.position.set(
            axis === 'x' ? dir * d : s * (halfWidth - 0.04),
            1.65,
            axis === 'z' ? dir * d : s * (halfWidth - 0.04)
          )
          wing.add(shop)
        }
      }
    }

    // End wall + backlit directional portal sign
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
      3.5,
      axis === 'z' ? dir * (endDist - 0.1) : 0
    )
    if (axis === 'x') portalSign.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2
    else if (dir > 0) portalSign.rotation.y = Math.PI
    wing.add(portalSign)

    // Warm wing illumination
    const wingLight = new THREE.PointLight(is2126 ? 0x7ea084 : 0xfff0d8, is2126 ? 10 : 24, 28, 1.5)
    wingLight.position.set(axis === 'x' ? dir * (startDist + len * 0.55) : 0, 4.4, axis === 'z' ? dir * (startDist + len * 0.55) : 0)
    wing.add(wingLight)

    group.add(wing)
  }

  buildWing('x', -1, 24.5, 54, 9.4, '深圳之眼西区 · 商业街', 'CITY HUB WEST · EXITS 2-6 · LINES 11/14', true)
  buildWing('x', 1, 24.5, 54, 9.4, '2号线 / 10号线换乘 · 东区', 'LINES 2/8 & 10 TRANSFER · EXITS 13-19', true)
  buildWing('z', -1, 24.5, 46, 8.4, '北大厅 · 13-16号出入口', 'NORTH CONCOURSE · SHENNAN BLVD', false)
  buildWing('z', 1, 24.5, 46, 8.4, '南连廊 · 通往岗厦站', 'SOUTH CORRIDOR · EXITS 8-11 · LINE 1', false)

  // Fare gate arrays (自动检票闸机) positioned at the West & East concourse wing entrances
  const gateBodyMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x454942 : 0xd0d6dc,
    roughness: is2126 ? 0.85 : 0.28,
    metalness: 0.65,
  })
  const gateTopMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x1c201c : 0x161c24,
    roughness: 0.25,
    metalness: 0.3,
  })
  for (const side of [-1, 1]) {
    const gx = side * 26.5
    for (let i = -3; i <= 3; i++) {
      const gz = i * 1.18
      const gate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.96, 0.24), gateBodyMat)
      gate.position.set(gx, 0.48, gz)
      gate.castShadow = true
      gate.receiveShadow = true
      group.add(gate)

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.25), gateTopMat)
      cap.position.set(gx, 0.98, gz)
      group.add(cap)

      if (!is2126) {
        const indicator = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.04, 0.14),
          new THREE.MeshBasicMaterial({ color: 0x4ef09c })
        )
        indicator.position.set(gx - side * 0.52, 1.01, gz)
        group.add(indicator)
      }
    }
  }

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

  // Yellow tactile blind paving strips (盲道) & dark granite inlay border around lightwell
  const tactileMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x6b6036 : 0xe5b82e,
    roughness: is2126 ? 0.88 : 0.45,
  })
  const borderMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x383c36 : 0x3a4048,
    roughness: is2126 ? 0.85 : 0.25,
    metalness: 0.12,
  })
  for (const sz of [-LIGHTWELL_HALF_Z - 0.55, LIGHTWELL_HALF_Z + 0.55]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(LIGHTWELL_HALF_X * 2 + 1.4, 0.015, 0.35), tactileMat)
    strip.position.set(0, B1F_Y + 0.008, sz)
    strip.receiveShadow = true
    group.add(strip)

    const border = new THREE.Mesh(new THREE.BoxGeometry(LIGHTWELL_HALF_X * 2 + 0.6, 0.01, 0.3), borderMat)
    border.position.set(0, B1F_Y + 0.005, sz * 0.97)
    group.add(border)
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

  // Self-service Ticket Vending Machines (自动售票机) & City Hub Portal Frames
  const tvmScreenMat = new THREE.MeshBasicMaterial({
    color: is2126 ? 0x161a16 : 0x5bc0f8,
  })
  for (const side of [-1, 1]) {
    // Bank of 4 ticket machines near the fare gates
    for (let k = 0; k < 4; k++) {
      const tx = side * 22.8
      const tz = -2.2 + k * 1.35
      const tvm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 0.95), darkMetalMat)
      tvm.position.set(tx, 0.925, tz)
      tvm.castShadow = true
      group.add(tvm)

      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.45), tvmScreenMat)
      scr.position.set(tx - side * 0.38, 1.32, tz)
      scr.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2
      group.add(scr)
    }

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

  // Sculptural curved concourse benches
  const benchMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x5c584e : 0xc9b89c,
    roughness: is2126 ? 0.9 : 0.45,
  })
  for (const [bx, bz, ry] of [
    [-16.5, 8.5, 0.5],
    [16.5, 8.5, -0.5],
    [-16.5, -8.5, -0.5],
    [16.5, -8.5, 0.5],
  ] as [number, number, number][]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 0.85), benchMat)
    bench.position.set(bx, 0.24, bz)
    bench.rotation.y = ry
    bench.castShadow = true
    bench.receiveShadow = true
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
    for (let i = 0; i < treadCount; i++) {
      const zLocal = (i / (treadCount - 1) - 0.5) * (slopeLen - 0.6)
      dummy.position.set(0, 0.02, zLocal)
      dummy.rotation.set(dirZ > 0 ? pitch : -pitch, 0, 0)
      dummy.updateMatrix()
      treads.setMatrixAt(i, dummy.matrix)
    }
    treads.instanceMatrix.needsUpdate = true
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
  // West & East B2F pedestrian concourse floors
  const platW = B2F_WEST_PLAT.xMax - B2F_WEST_PLAT.xMin + 1.2
  const platL = B2F_WEST_PLAT.zMax - B2F_WEST_PLAT.zMin + 2
  for (const side of [-1, 1]) {
    const px = side < 0 ? (B2F_WEST_PLAT.xMin + B2F_WEST_PLAT.xMax) / 2 : (B2F_EAST_PLAT.xMin + B2F_EAST_PLAT.xMax) / 2
    const platFloor = new THREE.Mesh(new THREE.BoxGeometry(platW, 0.4, platL), floorMat)
    platFloor.position.set(px, B2F_Y - 0.2, 0)
    platFloor.receiveShadow = true
    group.add(platFloor)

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
  }

  // =========================================================================
  // 6. SCENE LIGHTING (Tailored for 2026 Bright Modern vs 2126 Moody Subtropical)
  // =========================================================================
  const hemi = new THREE.HemisphereLight(
    is2126 ? 0x8eb89e : 0xeef3ff,
    is2126 ? 0x2f3b2c : 0x7c766c,
    is2126 ? 0.7 : 0.42
  )
  group.add(hemi)

  // Midday sun: the opaque ceiling shadows everything except the 9m oculus,
  // which projects the iconic bright ellipse of daylight onto the floor below.
  const sun = new THREE.DirectionalLight(is2126 ? 0xe2efc0 : 0xfff0d8, is2126 ? 2.8 : 2.6)
  sun.position.set(SUN_POS.x, SUN_POS.y, SUN_POS.z)
  sun.target.position.set(0, 0, 0)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -32
  sun.shadow.camera.right = 32
  sun.shadow.camera.top = 32
  sun.shadow.camera.bottom = -32
  sun.shadow.camera.near = 5
  sun.shadow.camera.far = 90
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  group.add(sun)
  group.add(sun.target)

  // Soft bounce from the white ceiling down into the concourse
  const atriumLight = new THREE.PointLight(is2126 ? 0x9ec494 : 0xfff2de, is2126 ? 30 : 20, 48, 1.4)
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

  return group
}
