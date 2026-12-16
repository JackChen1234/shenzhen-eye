import * as THREE from 'three'
import {
  ATRIUM_RADIUS,
  B1F_Y,
  B2F_Y,
  DOME_TOP_Y,
  LIGHTWELL_HALF_X,
  LIGHTWELL_HALF_Z,
  SKYLIGHT_RADIUS,
  seededRandom,
} from './geometry'

export interface OvergrowthResult {
  group: THREE.Group
  update: (elapsed: number) => void
}

/**
 * Builds the 2126 subtropical reclamation layer inside Gangxia North:
 * - Hanging banyan aerial roots & vines cascading from the 9m skylight ring
 * - Custom GLSL shallow rainwater reflecting pool with animated ripples
 * - Instanced ferns, moss cushions, wild saplings, and drifting sunlit pollen motes
 */
export function buildOvergrowth(): OvergrowthResult {
  const group = new THREE.Group()
  const rand = seededRandom(212609)

  // 1. Banyan Aerial Roots & Vines draping down from the 9m Skylight Oculus
  const rootMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f31,
    roughness: 0.92,
  })
  const vineMat = new THREE.MeshStandardMaterial({
    color: 0x2f5e32,
    roughness: 0.78,
  })

  for (let i = 0; i < 34; i++) {
    const angle = rand() * Math.PI * 2
    const rStart = SKYLIGHT_RADIUS + (rand() - 0.3) * 1.4
    const dropLen = 5.5 + rand() * 14.5
    const isRoot = rand() < 0.42
    const pts: THREE.Vector3[] = []
    const segs = 10
    for (let s = 0; s <= segs; s++) {
      const t = s / segs
      const swayX = Math.sin(t * 4.5 + i) * 0.45 * t
      const swayZ = Math.cos(t * 3.8 + i * 1.7) * 0.45 * t
      pts.push(
        new THREE.Vector3(
          Math.cos(angle) * rStart + swayX,
          DOME_TOP_Y + 0.1 - dropLen * t,
          Math.sin(angle) * rStart + swayZ
        )
      )
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const radius = isRoot ? 0.045 + rand() * 0.055 : 0.025 + rand() * 0.025
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, radius, 5, false),
      isRoot ? rootMat : vineMat
    )
    group.add(mesh)
  }

  // 2. Instanced Subtropical Foliage Clusters (draping skylight rim + B1F cracks + B2F ledges)
  const leafGeo = new THREE.DodecahedronGeometry(0.42, 0)
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7338,
    roughness: 0.75,
    flatShading: true,
  })

  const matrices: THREE.Matrix4[] = []
  const colors: THREE.Color[] = []
  const dummy = new THREE.Object3D()
  const palette = [0x2d5e2e, 0x3f7836, 0x568c40, 0x729c49, 0x264b2a]

  const pushCluster = (x: number, y: number, z: number, scale: number) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3)
    dummy.scale.set(
      scale * (0.7 + rand() * 0.7),
      scale * (0.45 + rand() * 0.5),
      scale * (0.7 + rand() * 0.7)
    )
    dummy.updateMatrix()
    matrices.push(dummy.matrix.clone())
    colors.push(new THREE.Color(palette[Math.floor(rand() * palette.length)]))
  }

  // Skylight rim foliage garland
  for (let i = 0; i < 120; i++) {
    const a = rand() * Math.PI * 2
    const r = SKYLIGHT_RADIUS + (rand() - 0.35) * 2.2
    pushCluster(Math.cos(a) * r, DOME_TOP_Y - 0.2 - rand() * 3.8, Math.sin(a) * r, 0.8 + rand() * 1.1)
  }

  // B1F concourse ferns & moss around the lightwell balustrades and columns
  for (let i = 0; i < 190; i++) {
    const a = rand() * Math.PI * 2
    const r = 9.5 + rand() * (ATRIUM_RADIUS - 11.2)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    if (Math.abs(x) < LIGHTWELL_HALF_X + 0.6 && Math.abs(z) < LIGHTWELL_HALF_Z + 0.6) continue
    pushCluster(x, B1F_Y + 0.12 + rand() * 0.35, z, 0.55 + rand() * 1.25)
  }

  // B2F glass tunnel moss ledges
  for (let i = 0; i < 75; i++) {
    const side = rand() > 0.5 ? 1 : -1
    const x = side * (6.1 + rand() * 5.2)
    const z = (rand() - 0.5) * 42
    pushCluster(x, B2F_Y + 0.1 + rand() * 0.3, z, 0.45 + rand() * 0.95)
  }

  const foliageInst = new THREE.InstancedMesh(leafGeo, leafMat, matrices.length)
  for (let i = 0; i < matrices.length; i++) {
    foliageInst.setMatrixAt(i, matrices[i])
    foliageInst.setColorAt(i, colors[i])
  }
  foliageInst.instanceMatrix.needsUpdate = true
  if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true
  group.add(foliageInst)

  // 3. Custom GLSL Shallow Rainwater Reflecting Pool (on B1F around skylight & B2F floor)
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz;
        // Gentle concentric raindrop ripples under the open 9m skylight
        float r1 = sin(length(p - vec2(1.5, -1.0)) * 7.5 - uTime * 3.1) * exp(-length(p - vec2(1.5, -1.0)) * 0.22);
        float r2 = sin(length(p - vec2(-3.2, 2.8)) * 8.5 - uTime * 2.6 + 2.0) * exp(-length(p - vec2(-3.2, 2.8)) * 0.24);
        float r3 = sin(p.x * 2.1 + uTime * 0.9) * cos(p.y * 2.3 - uTime * 0.7) * 0.25;
        float ripple = (r1 + r2) * 0.5 + r3;

        // Subtle sky-green & sunlit specular reflection
        vec3 baseCol = vec3(0.16, 0.27, 0.24);
        vec3 skyRefl = vec3(0.64, 0.80, 0.72);
        float fres = clamp(0.35 + 0.35 * ripple, 0.0, 1.0);
        vec3 col = mix(baseCol, skyRefl, fres * 0.55);
        col += vec3(0.95, 0.92, 0.72) * smoothstep(0.55, 0.92, ripple) * 0.32;

        // Soft circular fade for B1F pool edge
        float edgeFade = 1.0 - smoothstep(10.5, 16.0, length(p));
        float alpha = mix(0.42, 0.58, fres) * max(edgeFade, step(vWorldPos.y, -2.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  })

  // B1F rainwater sheet (ring around the lightwell)
  const b1WaterShape = new THREE.Shape()
  b1WaterShape.absarc(0, 0, 16.5, 0, Math.PI * 2, false)
  const b1Hole = new THREE.Path()
  b1Hole.moveTo(-LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  b1Hole.lineTo(LIGHTWELL_HALF_X, -LIGHTWELL_HALF_Z)
  b1Hole.lineTo(LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  b1Hole.lineTo(-LIGHTWELL_HALF_X, LIGHTWELL_HALF_Z)
  b1Hole.closePath()
  b1WaterShape.holes.push(b1Hole)

  const b1WaterGeo = new THREE.ShapeGeometry(b1WaterShape, 40)
  b1WaterGeo.rotateX(-Math.PI / 2)
  const b1Water = new THREE.Mesh(b1WaterGeo, waterMat)
  b1Water.position.y = B1F_Y + 0.025
  group.add(b1Water)

  // B2F shallow rainwater mirror across the viewing platforms & track bed
  const b2Water = new THREE.Mesh(new THREE.PlaneGeometry(25, 48), waterMat)
  b2Water.rotation.x = -Math.PI / 2
  b2Water.position.y = B2F_Y + 0.03
  group.add(b2Water)

  // 4. Floating Golden Sunlit Dust Motes / Subtropical Spores
  const moteCount = 320
  const motePos = new Float32Array(moteCount * 3)
  const motePhase = new Float32Array(moteCount)
  for (let i = 0; i < moteCount; i++) {
    const a = rand() * Math.PI * 2
    const r = rand() * 19
    motePos[i * 3] = Math.cos(a) * r
    motePos[i * 3 + 1] = B2F_Y + 0.5 + rand() * 19
    motePos[i * 3 + 2] = Math.sin(a) * r
    motePhase[i] = rand() * Math.PI * 2
  }
  const moteGeo = new THREE.BufferGeometry()
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(motePhase, 1))
  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.45 + aPhase) * 0.45;
        p.x += cos(uTime * 0.3 + aPhase * 1.3) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 / -mv.z, 1.5, 6.0);
        vAlpha = 0.35 + 0.4 * sin(uTime * 1.1 + aPhase);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(0.92, 0.96, 0.68, soft * vAlpha);
      }
    `,
  })
  const motes = new THREE.Points(moteGeo, moteMat)
  group.add(motes)

  return {
    group,
    update(elapsed: number) {
      waterMat.uniforms.uTime.value = elapsed
      moteMat.uniforms.uTime.value = elapsed
    },
  }
}
