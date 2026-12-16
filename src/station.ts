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
  TRACK_11_X,
  TRACK_14_X,
  TUNNEL_HALF_W,
  WEST_RAMP,
} from './geometry'
import {
  createPlatformBoardTexture,
  createStationSignTexture,
  createSteelTexture,
  createTerrazzoTextures,
} from './textures'

/**
 * Builds the Gangxia North Station architectural structure:
 * - B1F circular concourse with central lightwell cutout & frameless glass balustrades
 * - West & East architectural escalator/ramp galleries connecting B1F to B2F
 * - B2F Glass Tunnel (signature transparent enclosure for Line 14 & Line 11)
 * - Track beds, rails, deep tunnel portals, Shenzhen Metro signage, LED boards & lighting
 */
export function buildStation(era: '2026' | '2126'): THREE.Group {
  const is2126 = era === '2126'
  const group = new THREE.Group()

  const terrazzo = createTerrazzoTextures(is2126)
  const floorMat = new THREE.MeshStandardMaterial({
    map: terrazzo.map,
    roughnessMap: terrazzo.roughnessMap,
    roughness: is2126 ? 0.85 : 0.34,
    metalness: 0.08,
  })

  const steelTex = createSteelTexture(is2126)
  const wallMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: is2126 ? 0x6f736a : 0xe4e8ec,
    roughness: is2126 ? 0.82 : 0.38,
    metalness: 0.25,
  })

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: is2126 ? 0x2c302c : 0x262f3a,
    roughness: is2126 ? 0.8 : 0.35,
    metalness: 0.65,
  })

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: is2126 ? 0x7c968c : 0xcce8f8,
    roughness: is2126 ? 0.42 : 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: is2126 ? 0.36 : 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  // =========================================================================
  // 1. B1F CIRCULAR CONCOURSE WITH CENTRAL LIGHTWELL CUTOUT
  // =========================================================================
  const concourseShape = new THREE.Shape()
  concourseShape.absarc(0, 0, ATRIUM_RADIUS + 2, 0, Math.PI * 2, false)

  // Cutout for the central B2F Glass Tunnel lightwell (in shape space: x -> X, y -> -Z)
  const hole = new THREE.Path()
  hole.moveTo(-LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  hole.lineTo(LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  hole.lineTo(LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  hole.lineTo(-LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  hole.closePath()
  concourseShape.holes.push(hole)

  const b1fGeo = new THREE.ExtrudeGeometry(concourseShape, {
    depth: 0.45,
    bevelEnabled: false,
    curveSegments: 48,
  })
  b1fGeo.rotateX(-Math.PI / 2)
  // Scale UV so terrazzo tiles look natural (~1.5m slabs)
  const uv = b1fGeo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.028, uv.getY(i) * 0.028)
  }
  const b1fFloor = new THREE.Mesh(b1fGeo, floorMat)
  b1fFloor.position.y = B1F_Y - 0.45
  b1fFloor.receiveShadow = true
  group.add(b1fFloor)

  // Outer Atrium Cylindrical Perimeter Wall + Luminous Cove Band
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(ATRIUM_RADIUS + 0.5, ATRIUM_RADIUS + 0.5, DOME_BASE_Y + 0.6, 48, 1, true),
    new THREE.MeshStandardMaterial({
      map: steelTex,
      color: is2126 ? 0x585e56 : 0xdbe0e6,
      roughness: is2126 ? 0.85 : 0.42,
      metalness: 0.18,
      side: THREE.BackSide,
    })
  )
  outerWall.position.y = (DOME_BASE_Y + 0.6) / 2
  group.add(outerWall)

  // Perimeter glowing architectural cove strip (2026)
  if (!is2126) {
    const coveStrip = new THREE.Mesh(
      new THREE.TorusGeometry(ATRIUM_RADIUS + 0.1, 0.09, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xfff0d4 })
    )
    coveStrip.rotation.x = Math.PI / 2
    coveStrip.position.y = DOME_BASE_Y - 0.25
    group.add(coveStrip)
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

  // =========================================================================
  // 2. SHENZHEN METRO WAYFINDING SIGNAGE & B1F ARCHITECTURAL FURNITURE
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
    group.add(bench)
  }

  // =========================================================================
  // 3. ARCHITECTURAL RAMPS / ESCALATOR GALLERIES (B1F <-> B2F)
  // =========================================================================
  const buildRamp = (xMin: number, xMax: number, zTop: number, zBot: number) => {
    const cx = (xMin + xMax) / 2
    const dz = zBot - zTop
    const dy = B2F_Y - B1F_Y
    const horizLen = Math.abs(dz)
    const slopeLen = Math.hypot(horizLen, dy)
    const pitch = Math.atan2(dy, horizLen)
    const dirZ = Math.sign(dz)

    const rampGroup = new THREE.Group()
    rampGroup.position.set(cx, (B1F_Y + B2F_Y) / 2, (zTop + zBot) / 2)
    // Rotate so local +Z points down-slope along dirZ
    rampGroup.rotation.x = dirZ > 0 ? -pitch : pitch

    const deck = new THREE.Mesh(new THREE.BoxGeometry(RAMP_WIDTH, 0.35, slopeLen + 0.6), floorMat)
    deck.position.y = -0.175
    rampGroup.add(deck)

    // Glass side walls & glowing handrail strips
    for (const sx of [-RAMP_WIDTH / 2 + 0.05, RAMP_WIDTH / 2 - 0.05]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, slopeLen), glassMat)
      sideGlass.position.set(sx, 0.575, 0)
      rampGroup.add(sideGlass)

      const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, slopeLen), darkMetalMat)
      handrail.position.set(sx, 1.15, 0)
      rampGroup.add(handrail)

      if (!is2126) {
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.04, slopeLen),
          new THREE.MeshBasicMaterial({ color: 0xffdf9e })
        )
        led.position.set(sx * 0.92, 0.14, 0)
        rampGroup.add(led)
      }
    }

    group.add(rampGroup)
  }

  buildRamp(WEST_RAMP.xMin, WEST_RAMP.xMax, WEST_RAMP.zTop, WEST_RAMP.zBot)
  buildRamp(EAST_RAMP.xMin, EAST_RAMP.xMax, EAST_RAMP.zTop, EAST_RAMP.zBot)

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
    group.add(platFloor)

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

  // Signature B2F Glass Tunnel Enclosure (X = ±TUNNEL_HALF_W, extending along Z)
  const tunnelLen = 52
  const tunnelH = 4.65
  for (const side of [-1, 1]) {
    const gx = side * TUNNEL_HALF_W
    const isLine14 = side < 0
    const lineColor = isLine14 ? 0xf2c94c : 0x8f2d6c

    // Floor-to-ceiling structural glass wall
    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, tunnelH, tunnelLen), glassMat)
    glassWall.position.set(gx, B2F_Y + tunnelH / 2, 0)
    group.add(glassWall)

    // Glowing Line 14 (Yellow) / Line 11 (Burgundy) LED header fascia along the glass tunnel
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

  // Overhead arched glass-tunnel ribs spanning across the tracks inside the lightwell
  for (let z = -12; z <= 12; z += 4) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(TUNNEL_HALF_W * 2 + 0.4, 0.24, 0.24), wallMat)
    rib.position.set(0, B2F_Y + tunnelH + 0.05, z)
    group.add(rib)
    if (!is2126) {
      const ledBar = new THREE.Mesh(
        new THREE.BoxGeometry(TUNNEL_HALF_W * 1.9, 0.06, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xfff2da })
      )
      ledBar.position.set(0, B2F_Y + tunnelH - 0.09, z)
      group.add(ledBar)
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
    is2126 ? 0x8eb89e : 0xcbe3ff,
    is2126 ? 0x2f3b2c : 0x5c554c,
    is2126 ? 0.95 : 1.15
  )
  group.add(hemi)

  // Main Sunlight streaming through the 9m skylight
  const sun = new THREE.DirectionalLight(is2126 ? 0xd9e8b5 : 0xffe4bd, is2126 ? 2.1 : 2.6)
  sun.position.set(14, 34, -18)
  group.add(sun)

  // Warm atrium bounce fill beneath the Fermat spiral dome
  const atriumLight = new THREE.PointLight(is2126 ? 0x9ec494 : 0xfff0d6, is2126 ? 45 : 75, 45, 1.5)
  atriumLight.position.set(0, 11.5, 0)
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
