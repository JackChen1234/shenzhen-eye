import * as THREE from 'three'
import {
  createContactAOTexture,
  createTVMScreenTexture,
  createTrashBinLabelTexture,
} from './textures'

export interface SharedPropMats {
  steel: THREE.Material
  darkMetal: THREE.Material
  glass: THREE.Material
  weathered: boolean
}

let cachedAOMat: THREE.MeshBasicMaterial | null = null
export function createContactAO(width: number, depth: number): THREE.Mesh {
  if (!cachedAOMat) {
    cachedAOMat = new THREE.MeshBasicMaterial({
      map: createContactAOTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), cachedAOMat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.005
  return mesh
}

/**
 * Realistic Shenzhen Metro wing-flap fare gate array (自动检票闸机).
 */
export function createFareGateRow(
  count: number,
  spacing: number,
  mats: SharedPropMats
): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats

  const bodyMat = mats.steel
  const topMat = mats.darkMetal
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: weathered ? 0x523638 : 0xe63946,
    roughness: 0.15,
    transparent: true,
    opacity: weathered ? 0.45 : 0.72,
    side: THREE.DoubleSide,
  })
  const arrowMat = new THREE.MeshBasicMaterial({
    color: weathered ? 0x3b4a3e : 0x38e58d,
  })
  const qrPadMat = new THREE.MeshBasicMaterial({
    color: weathered ? 0x202622 : 0x4cc9f0,
  })

  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * spacing
    const unit = new THREE.Group()
    unit.position.z = z

    // Main brushed stainless-steel pedestal
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.96, 0.22), bodyMat)
    body.position.y = 0.48
    body.castShadow = true
    body.receiveShadow = true
    unit.add(body)

    // Rounded/chamfered dark acrylic top deck
    const topDeck = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.24), topMat)
    topDeck.position.y = 0.99
    unit.add(topDeck)

    // End-cap vertical status bezel + green directional arrow
    for (const dir of [-1, 1]) {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.2), topMat)
      bezel.position.set(dir * 0.75, 0.5, 0)
      unit.add(bezel)

      if (!weathered) {
        const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.12), arrowMat)
        arrow.position.set(dir * 0.77, 0.76, 0)
        unit.add(arrow)

        // NFC / QR code reader pad on top deck
        const qr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.14), qrPadMat)
        qr.position.set(dir * 0.45, 1.025, 0)
        unit.add(qr)
      }
    }

    // Translucent red acrylic wing-flap barrier between adjacent gates
    if (i < count - 1) {
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.76, spacing * 0.36), wingMat)
      wingL.position.set(0, 0.54, spacing * 0.28)
      unit.add(wingL)

      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.76, spacing * 0.36), wingMat)
      wingR.position.set(0, 0.54, spacing * 0.72)
      unit.add(wingR)
    }

    group.add(unit)
  }

  return group
}

/**
 * Authentic Shenzhen Metro Security Checkpoint:
 * - X-ray baggage scanner with roller conveyors, lead-rubber strip curtains & monitor desk
 * - Walk-through metal detector arch (安检门)
 * - Queue stanchion posts & belt barriers
 */
export function createSecurityCheckpoint(mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats

  const bodyMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x52564e : 0xdbe0e6,
    roughness: weathered ? 0.85 : 0.32,
    metalness: 0.45,
  })
  const beltMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x202220 : 0x1a1e24,
    roughness: 0.85,
  })
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0x16191d,
    roughness: 0.7,
    side: THREE.DoubleSide,
  })
  const warnMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x6b6036 : 0xf2c94c,
    roughness: 0.4,
  })

  // 1) X-ray Baggage Scanner
  const xray = new THREE.Group()
  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.32, 1.15), bodyMat)
  housing.position.y = 0.66
  housing.castShadow = true
  housing.receiveShadow = true
  xray.add(housing)

  // Yellow safety trim band
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 1.18), warnMat)
  trim.position.y = 1.24
  xray.add(trim)

  // Entry & exit stainless-steel roller conveyor beds
  const conveyor = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.14, 0.84), mats.steel)
  conveyor.position.y = 0.62
  conveyor.castShadow = true
  xray.add(conveyor)

  const belt = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.03, 0.74), beltMat)
  belt.position.y = 0.7
  xray.add(belt)

  // Tunnel opening & hanging black lead-rubber strip curtains
  for (const dir of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.78), mats.darkMetal)
    leg.position.set(dir * 1.48, 0.28, 0)
    xray.add(leg)

    for (let s = -3; s <= 3; s++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.56, 0.09), curtainMat)
      strip.position.set(dir * 0.78, 1.0, s * 0.1)
      xray.add(strip)
    }
  }

  // Operator monitor console
  const monitorStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 8), mats.darkMetal)
  monitorStand.position.set(0.2, 1.52, -0.35)
  xray.add(monitorStand)

  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.06), mats.darkMetal)
  monitor.position.set(0.2, 1.75, -0.35)
  monitor.rotation.x = -0.18
  xray.add(monitor)

  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.3),
    new THREE.MeshBasicMaterial({ color: weathered ? 0x101410 : 0x2ec4b6 })
  )
  scr.position.set(0.2, 1.75, -0.315)
  scr.rotation.x = -0.18
  xray.add(scr)

  group.add(xray)

  // 2) Walk-through Metal Detector Arch (安检门) beside the X-ray scanner
  const arch = new THREE.Group()
  arch.position.set(0, 0, 1.55)
  for (const sz of [-0.46, 0.46]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.22, 0.14), bodyMat)
    pillar.position.set(0, 1.11, sz)
    pillar.castShadow = true
    arch.add(pillar)
  }
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 1.06), bodyMat)
  archTop.position.set(0, 2.24, 0)
  arch.add(archTop)

  if (!weathered) {
    const statusLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.06, 0.38),
      new THREE.MeshBasicMaterial({ color: 0x38e58d })
    )
    statusLed.position.set(0, 2.26, 0)
    arch.add(statusLed)
  }
  group.add(arch)

  // 3) Queue Stanchions (伸缩隔离带)
  for (const [sx, sz] of [
    [-1.4, 2.4],
    [1.4, 2.4],
  ]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16), mats.darkMetal)
    base.position.set(sx, 0.02, sz)
    group.add(base)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 12), mats.steel)
    post.position.set(sx, 0.48, sz)
    group.add(post)
  }
  const beltRibbon = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.06, 0.02),
    new THREE.MeshStandardMaterial({ color: weathered ? 0x3b3528 : 0xd62828, roughness: 0.6 })
  )
  beltRibbon.position.set(0, 0.88, 2.4)
  group.add(beltRibbon)

  return group
}

/**
 * Detailed Shenzhen Metro Self-Service Ticket Vending Machine (TVM) bank.
 */
export function createTicketMachineBank(count: number, mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats
  const scrTex = createTVMScreenTexture(weathered)
  const scrMat = new THREE.MeshStandardMaterial({
    map: scrTex,
    emissive: weathered ? 0x050806 : 0xffffff,
    emissiveMap: scrTex,
    emissiveIntensity: weathered ? 0.05 : 0.72,
    roughness: 0.2,
  })
  const headerMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x2c302c : 0x162434,
    emissive: weathered ? 0x000000 : 0x1e4e79,
    emissiveIntensity: 0.4,
  })

  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * 1.15
    const tvm = new THREE.Group()
    tvm.position.z = z

    // Main cabinet
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.95, 0.98), mats.darkMetal)
    cab.position.y = 0.975
    cab.castShadow = true
    cab.receiveShadow = true
    tvm.add(cab)

    // Brushed stainless-steel front bezel
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.48, 0.86), mats.steel)
    bezel.position.set(-0.37, 1.12, 0)
    tvm.add(bezel)

    // Illuminated top header bar
    const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.96), headerMat)
    hdr.position.set(-0.36, 1.84, 0)
    tvm.add(hdr)

    // Touchscreen display
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.48), scrMat)
    screen.position.set(-0.405, 1.32, 0.04)
    screen.rotation.y = -Math.PI / 2
    tvm.add(screen)

    // Ticket/coin pickup recess
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.36), mats.darkMetal)
    slot.position.set(-0.39, 0.72, 0)
    tvm.add(slot)

    group.add(tvm)
  }

  return group
}

/**
 * Real 3D recessed Drink & Snack Vending Cabinet (自动售卖柜) inspired by tokyo-platform:
 * - Recessed interior lit cabinet with 4 metallic shelves
 * - 24 actual 3D cylindrical drink cans/bottles in vibrant colors behind a clear glass door
 * - Side payment pad, lower pickup chute, and soft contact AO shadow
 */
export function createVendingMachine(mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats

  group.add(createContactAO(1.35, 1.55))

  // Outer shell: back, top, bottom, and right payment column (leaving front-left cavity open for 3D shelves!)
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.02, 1.16), mats.darkMetal)
  back.position.set(0.21, 1.01, 0)
  back.castShadow = true
  back.receiveShadow = true
  group.add(back)

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 1.16), mats.darkMetal)
  topCap.position.set(0, 1.95, 0)
  group.add(topCap)

  const botBase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 1.16), mats.darkMetal)
  botBase.position.set(0, 0.28, 0)
  group.add(botBase)

  const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.02, 0.28), mats.darkMetal)
  rightCol.position.set(0, 1.01, 0.44)
  group.add(rightCol)

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.02, 0.08), mats.darkMetal)
  leftWall.position.set(0, 1.01, -0.54)
  group.add(leftWall)

  // Glowing interior white back wall inside display cavity
  const interiorLight = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 1.32),
    new THREE.MeshBasicMaterial({ color: weathered ? 0x262b26 : 0xf4f9ff })
  )
  interiorLight.position.set(-0.025, 1.24, -0.11)
  interiorLight.rotation.y = -Math.PI / 2
  group.add(interiorLight)

  // 4 shelves + 24 actual 3D cylindrical drink cans/bottles
  const canGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.14, 10)
  const canMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: weathered ? 0.8 : 0.22,
    metalness: 0.35,
  })
  const cans = new THREE.InstancedMesh(canGeo, canMat, 24)
  const palette = weathered
    ? [0x50544c, 0x454a44, 0x5c584a, 0x404846]
    : [0xe63946, 0x2a9d8f, 0xf4a261, 0x0096c7, 0xe9c46a, 0x70c1b3, 0x52b788, 0x264653]

  const dummy = new THREE.Object3D()
  let idx = 0
  for (let row = 0; row < 4; row++) {
    const sy = 0.72 + row * 0.31
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.82), mats.steel)
    shelf.position.set(-0.22, sy, -0.11)
    group.add(shelf)

    for (let col = 0; col < 6; col++) {
      dummy.position.set(-0.24, sy + 0.085, -0.44 + col * 0.132)
      dummy.updateMatrix()
      cans.setMatrixAt(idx, dummy.matrix)
      cans.setColorAt(idx, new THREE.Color(palette[(row * 5 + col) % palette.length]))
      idx++
    }
  }
  cans.instanceMatrix.needsUpdate = true
  if (cans.instanceColor) cans.instanceColor.needsUpdate = true
  group.add(cans)

  // Clear reflective front glass pane
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.34), mats.glass)
  frontGlass.position.set(-0.435, 1.24, -0.11)
  frontGlass.rotation.y = -Math.PI / 2
  group.add(frontGlass)

  // Right-side payment keypad + QR screen + lower pickup flap
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.18), mats.steel)
  pad.position.set(-0.44, 1.22, 0.44)
  group.add(pad)

  if (!weathered) {
    const qr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x5bc0f8 })
    )
    qr.position.set(-0.468, 1.34, 0.44)
    qr.rotation.y = -Math.PI / 2
    group.add(qr)
  }

  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.72), mats.steel)
  chute.position.set(-0.43, 0.3, -0.11)
  group.add(chute)

  return group
}

/**
 * Authentic Shenzhen Metro Dual-Stream Classification Trash Bin (分类垃圾桶: 可回收物 / 其他垃圾).
 */
export function createRecyclingBin(mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats

  group.add(createContactAO(1.15, 0.72))

  // Recessed dark plinth base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.42), mats.darkMetal)
  plinth.position.y = 0.04
  group.add(plinth)

  // Brushed stainless-steel twin body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.78, 0.46), mats.steel)
  body.position.y = 0.47
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  // Sloped stainless-steel top hood with dual disposal openings
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.14, 0.48), mats.darkMetal)
  hood.position.y = 0.92
  group.add(hood)

  // Left: Blue Recyclable (circular bottle hole); Right: Grey Other Waste (rect slot)
  const recTex = createTrashBinLabelTexture(true, weathered)
  const othTex = createTrashBinLabelTexture(false, weathered)
  const recFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.68),
    new THREE.MeshStandardMaterial({ map: recTex, roughness: 0.35 })
  )
  recFace.position.set(-0.225, 0.48, 0.233)
  group.add(recFace)

  const othFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.68),
    new THREE.MeshStandardMaterial({ map: othTex, roughness: 0.35 })
  )
  othFace.position.set(0.225, 0.48, 0.233)
  group.add(othFace)

  // Blue & grey top disposal trim rings
  const blueRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: weathered ? 0x354856 : 0x1d6fb8, roughness: 0.3 })
  )
  blueRim.position.set(-0.225, 0.99, 0.02)
  group.add(blueRim)

  const greyRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.03, 0.14),
    new THREE.MeshStandardMaterial({ color: weathered ? 0x3a3e3c : 0x5c646e, roughness: 0.35 })
  )
  greyRim.position.set(0.225, 0.99, 0.02)
  group.add(greyRim)

  return group
}

/**
 * Recessed Shenzhen Metro Fire Hydrant / Extinguisher Cabinet (消防栓箱).
 */
export function createFireHydrantCabinet(mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats
  const redMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x5c2e2c : 0xc62828,
    roughness: weathered ? 0.85 : 0.35,
  })
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.65, 0.22), mats.steel)
  box.position.y = 0.95
  group.add(box)

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.52, 0.04), redMat)
  door.position.set(0, 0.95, 0.11)
  group.add(door)

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.02), mats.glass)
  win.position.set(0, 1.28, 0.135)
  group.add(win)

  return group
}

/**
 * Modern slatted-wood & brushed-aluminum Gangxia North concourse bench (休息座椅) with Contact AO.
 */
export function createMetroBench(mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const { weathered } = mats

  group.add(createContactAO(3.6, 1.25))

  const woodMat = new THREE.MeshStandardMaterial({
    color: weathered ? 0x565045 : 0xc49a6c,
    roughness: weathered ? 0.92 : 0.48,
  })

  // Sculpted brushed-aluminum pedestal legs
  for (const lx of [-1.25, 0, 1.25]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.68), mats.steel)
    leg.position.set(lx, 0.21, 0)
    leg.castShadow = true
    group.add(leg)
  }

  // 4 contoured timber seat slats
  for (let s = 0; s < 4; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.14), woodMat)
    slat.position.set(0, 0.45, -0.24 + s * 0.16)
    slat.castShadow = true
    slat.receiveShadow = true
    group.add(slat)
  }

  // Brushed-steel armrests (4 dividers)
  for (const ax of [-1.52, -0.5, 0.5, 1.52]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.62), mats.steel)
    arm.position.set(ax, 0.56, 0)
    group.add(arm)
  }

  return group
}

/**
 * Glass & stainless-steel accessible elevator shaft (无障碍直梯).
 */
export function createElevatorShaft(height: number, mats: SharedPropMats): THREE.Group {
  const group = new THREE.Group()
  const w = 2.6
  const d = 2.6

  const glassBox = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), mats.glass)
  glassBox.position.y = height / 2
  group.add(glassBox)

  // 4 corner stainless-steel structural columns
  for (const sx of [-w / 2, w / 2]) {
    for (const sz of [-d / 2, d / 2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, height, 0.14), mats.steel)
      col.position.set(sx, height / 2, sz)
      group.add(col)
    }
  }

  // Top header & brushed steel elevator door frame
  const header = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.35, d + 0.16), mats.darkMetal)
  header.position.y = height - 0.175
  group.add(header)

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.25, 0.12), mats.steel)
  doorFrame.position.set(0, 1.125, d / 2)
  group.add(doorFrame)

  return group
}
