import * as THREE from 'three'
import { ATRIUM_RADIUS, DOME_BASE_Y, DOME_TOP_Y, SKYLIGHT_RADIUS, seededRandom } from './geometry'
import { createSkyTexture, createSteelTexture } from './textures'

/**
 * Computes the height of the Gangxia North Fermat Spiral dome surface at radius `r`.
 * Rises gracefully from DOME_BASE_Y at the outer atrium ring (R = 25.5m)
 * up to DOME_TOP_Y at the 9m circular skylight oculus (R = 4.5m).
 */
export function domeHeightAt(r: number): number {
  const t = Math.max(0, Math.min(1, (r - SKYLIGHT_RADIUS) / (ATRIUM_RADIUS - SKYLIGHT_RADIUS)))
  // Smooth architectural double-curved profile (steep near outer ring, flat-crowned near oculus)
  const arch = Math.cos(t * Math.PI * 0.5)
  return DOME_BASE_Y + (DOME_TOP_Y - DOME_BASE_Y) * Math.pow(arch, 0.72)
}

export interface DomeBuildResult {
  group: THREE.Group
  update: (elapsed: number) => void
}

/**
 * Builds the iconic Fermat Spiral steel-and-glass dome ("深圳之眼") and 9m central skylight.
 * Uses twin opposing families of Fermat-like spiral ribs (r = c * sqrt(theta)) so the
 * diamond lattice converges organically around the 9-meter circular oculus.
 */
export function buildFermatDome(era: '2026' | '2126'): DomeBuildResult {
  const is2126 = era === '2126'
  const group = new THREE.Group()
  const rand = seededRandom(is2126 ? 42126 : 42026)

  const steelTex = createSteelTexture(is2126)
  const ribMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: is2126 ? 0x8a877d : 0xf4f6f8,
    roughness: is2126 ? 0.76 : 0.28,
    metalness: is2126 ? 0.42 : 0.35,
  })

  const ringMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: is2126 ? 0x6f6c64 : 0xe4e8ec,
    roughness: is2126 ? 0.82 : 0.32,
    metalness: is2126 ? 0.45 : 0.45,
  })

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: is2126 ? 0x8ea39a : 0xdbf0ff,
    roughness: is2126 ? 0.48 : 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: is2126 ? 0.28 : 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  // 1. Sky dome visible above the 9m skylight & through the glass canopy
  const skyGeo = new THREE.SphereGeometry(95, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)
  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyTexture(era),
    side: THREE.BackSide,
    depthWrite: false,
  })
  const skyMesh = new THREE.Mesh(skyGeo, skyMat)
  skyMesh.position.y = 4
  group.add(skyMesh)

  // 2. Twin Fermat Spiral Steel Ribs (18 clockwise + 18 counter-clockwise = 36 main ribs)
  // Fermat spiral relation: r^2 grows linearly with angle => theta(r) = sweep * ((r^2 - r0^2)/(r1^2 - r0^2))
  const armCount = 18
  const spiralSweep = Math.PI * 0.68 // Sweeping twist from 9m skylight to outer perimeter
  const r0 = SKYLIGHT_RADIUS
  const r1 = ATRIUM_RADIUS + 0.8
  const r0Sq = r0 * r0
  const r1Sq = r1 * r1

  for (const dir of [-1, 1]) {
    for (let i = 0; i < armCount; i++) {
      const baseAngle = (i / armCount) * Math.PI * 2
      const pts: THREE.Vector3[] = []
      const steps = 22
      for (let s = 0; s <= steps; s++) {
        const u = s / steps
        // Uniform in r, Fermat quadratic angle progression
        const r = r0 + (r1 - r0) * u
        const fermatT = (r * r - r0Sq) / (r1Sq - r0Sq)
        const angle = baseAngle + dir * spiralSweep * Math.pow(fermatT, 0.78)
        const y = domeHeightAt(r)
        pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.16, 7, false)
      const rib = new THREE.Mesh(tubeGeo, ribMat)
      group.add(rib)
    }
  }

  // 3. Concentric Structural Ring Purlins
  const ringRadii = [SKYLIGHT_RADIUS, 7.6, 11.4, 15.6, 20.2, ATRIUM_RADIUS + 0.4]
  for (let idx = 0; idx < ringRadii.length; idx++) {
    const r = ringRadii[idx]
    const y = domeHeightAt(r)
    const tubeR = idx === 0 ? 0.36 : idx === ringRadii.length - 1 ? 0.48 : 0.13
    const torus = new THREE.Mesh(new THREE.TorusGeometry(r, tubeR, 10, 64), ringMat)
    torus.rotation.x = Math.PI / 2
    torus.position.y = y
    group.add(torus)
  }

  // 4. Sculptural 9-meter Skylight Oculus Frame & Halo LED Ring
  const oculusCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(SKYLIGHT_RADIUS + 0.15, SKYLIGHT_RADIUS + 0.35, 0.85, 48, 1, true),
    ringMat
  )
  oculusCollar.position.y = DOME_TOP_Y + 0.25
  group.add(oculusCollar)

  // Glowing warm architectural halo LED inside the 9m skylight ring (bright in 2026, dim/broken in 2126)
  const haloMat = new THREE.MeshBasicMaterial({
    color: is2126 ? 0x6b7d65 : 0xfff4dd,
    transparent: is2126,
    opacity: is2126 ? 0.25 : 1.0,
  })
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(SKYLIGHT_RADIUS - 0.12, 0.08, 8, 64), haloMat)
  haloRing.rotation.x = Math.PI / 2
  haloRing.position.y = DOME_TOP_Y - 0.12
  group.add(haloRing)

  // 5. Translucent Glass Canopy Shell (ring segments between ribs; some panes missing in 2126)
  const radialBands = 5
  const angularSegs = 36
  for (let b = 0; b < radialBands; b++) {
    const ra = ringRadii[b]
    const rb = ringRadii[b + 1]
    const ya = domeHeightAt(ra) + 0.16
    const yb = domeHeightAt(rb) + 0.16
    const dTheta = (Math.PI * 2) / angularSegs

    for (let a = 0; a < angularSegs; a++) {
      // In 2126, ~35% of skylight glass panes have shattered away to let rain & sun pour in
      if (is2126 && rand() < 0.35) continue
      const th0 = a * dTheta
      const th1 = (a + 1) * dTheta
      const pos = new Float32Array([
        Math.cos(th0) * ra, ya, Math.sin(th0) * ra,
        Math.cos(th1) * ra, ya, Math.sin(th1) * ra,
        Math.cos(th1) * rb, yb, Math.sin(th1) * rb,
        Math.cos(th0) * rb, yb, Math.sin(th0) * rb,
      ])
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setIndex([0, 1, 2, 0, 2, 3])
      geo.computeVertexNormals()
      const pane = new THREE.Mesh(geo, glassMat)
      group.add(pane)
    }
  }

  // 6. 8 Sculptural Y-shaped Megacolumns around the outer atrium ring (column-free center!)
  const colCount = 8
  const colRadius = ATRIUM_RADIUS - 1.4
  const colTopY = domeHeightAt(colRadius)
  for (let i = 0; i < colCount; i++) {
    const angle = ((i + 0.5) / colCount) * Math.PI * 2
    const cx = Math.cos(angle) * colRadius
    const cz = Math.sin(angle) * colRadius

    // Lower flared trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 4.2, 16), ringMat)
    trunk.position.set(cx, 2.1, cz)
    group.add(trunk)

    // Two Y-branches reaching up to the dome perimeter ring
    for (const side of [-1, 1]) {
      const branchAngle = angle + side * 0.13
      const bx = Math.cos(branchAngle) * (colRadius + 0.5)
      const bz = Math.sin(branchAngle) * (colRadius + 0.5)
      const start = new THREE.Vector3(cx, 3.8, cz)
      const end = new THREE.Vector3(bx, colTopY, bz)
      const mid = start.clone().lerp(end, 0.5)
      const len = start.distanceTo(end)
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, len, 12), ribMat)
      branch.position.copy(mid)
      branch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize())
      group.add(branch)
    }
  }

  // 7. Volumetric Sunbeam Shaft pouring down through the 9-meter Skylight
  const beamGeo = new THREE.CylinderGeometry(SKYLIGHT_RADIUS * 0.92, SKYLIGHT_RADIUS * 2.15, 22.5, 32, 1, true)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(is2126 ? 0xc8e4a8 : 0xffe4b8) },
      uIntensity: { value: is2126 ? 0.12 : 0.085 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.35);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float rays = 0.75 + 0.25 * sin(vUv.x * 37.699 + uTime * 0.25) * cos(vUv.x * 18.849 - uTime * 0.18);
        float alpha = fresnel * verticalFade * rays * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  })
  const beamMesh = new THREE.Mesh(beamGeo, beamMat)
  beamMesh.position.set(1.2, 5.6, -1.6)
  beamMesh.rotation.z = -0.14
  beamMesh.rotation.x = 0.1
  group.add(beamMesh)

  return {
    group,
    update(elapsed: number) {
      beamMat.uniforms.uTime.value = elapsed
    },
  }
}
