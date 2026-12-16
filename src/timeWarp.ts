import * as THREE from 'three'
import { createErosionNoiseTexture } from './textures'

/**
 * Dual-world Time-Front Erosion Compositor (2026 <-> 2126).
 * Inspired by norio/tokyo-platform's createTimeFrontTSL:
 * - When settled at 2026 (age === 0) or 2126 (age === 1), renders directly to screen for full FPS.
 * - During the century transition (0 < age < 1), renders both eras to offscreen render targets
 *   and sweeps an organically eroding, luminous golden-cyan temporal wavefront across the viewport.
 */
export class TimeWarpCompositor {
  private rt2026: THREE.WebGLRenderTarget
  private rt2126: THREE.WebGLRenderTarget
  private quadScene: THREE.Scene
  private quadCamera: THREE.OrthographicCamera
  private material: THREE.ShaderMaterial

  constructor(width: number, height: number) {
    const opts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    }
    this.rt2026 = new THREE.WebGLRenderTarget(width, height, opts)
    this.rt2126 = new THREE.WebGLRenderTarget(width, height, opts)

    const erosionTex = createErosionNoiseTexture()

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uPresent: { value: this.rt2026.texture },
        uFuture: { value: this.rt2126.texture },
        uErosion: { value: erosionTex },
        uAge: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uPresent;
        uniform sampler2D uFuture;
        uniform sampler2D uErosion;
        uniform float uAge;
        uniform float uTime;
        varying vec2 vUv;

        void main() {
          vec2 st = vUv;
          vec2 q = st - 0.5;
          vec2 u = q * vec2(1.78, 1.0);

          // Wavefront originates near the upper-center skylight and sweeps outward & downward
          float radial = length(u - vec2(0.0, 0.18));
          float local = texture2D(uErosion, u * 0.58 + vec2(uTime * 0.04, uTime * 0.015)).r;
          float edge = texture2D(uErosion, u * 2.6 - vec2(uTime * 0.02, uTime * 0.09)).r;

          float travel = mix(-0.30, 1.38, uAge);
          float span = radial * 0.68 + (1.0 - st.y) * 0.24 + (local - 0.5) * 0.24 + (edge - 0.5) * 0.09 + 0.04;
          float x = travel - span;

          float f = smoothstep(-0.14, 0.14, x);
          float glow = exp(-abs(x) * 15.0);
          float rim = exp(-abs(x) * 62.0);

          // Temporal refraction shift along the advancing front
          vec2 shift = (vec2(0.5) - st) * (glow * 0.038 + rim * 0.016) * (local + 0.8);
          vec3 beforeCol = texture2D(uPresent, clamp(st + shift, 0.001, 0.999)).rgb;
          vec3 afterCol = texture2D(uFuture, clamp(st - shift, 0.001, 0.999)).rgb;
          vec3 aRaw = texture2D(uPresent, st).rgb;
          vec3 bRaw = texture2D(uFuture, st).rgb;

          vec3 c = mix(beforeCol, afterCol, f);
          // Chromatic temporal fringe
          c.r = mix(c.r, aRaw.r, glow * 0.42 * (1.0 - f));
          c.b = mix(c.b, bRaw.b, glow * 0.42 * f);

          // Luminous golden-amber rim on the century boundary
          c += vec3(1.0, 0.72, 0.30) * (glow * 0.38 + rim * 0.54) * (0.24 + edge * 0.78);
          // Subtle atmospheric veil mid-transition
          c += vec3(0.04, 0.08, 0.09) * sin(uAge * 3.14159265) * (local + 0.6);

          gl_FragColor = vec4(c, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    })

    this.quadScene = new THREE.Scene()
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material)
    this.quadScene.add(quad)
  }

  resize(width: number, height: number) {
    this.rt2026.setSize(width, height)
    this.rt2126.setSize(width, height)
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene2026: THREE.Scene,
    scene2126: THREE.Scene,
    camera: THREE.Camera,
    age: number,
    elapsed: number
  ) {
    if (age <= 0.0005) {
      renderer.setRenderTarget(null)
      renderer.render(scene2026, camera)
      return
    }
    if (age >= 0.9995) {
      renderer.setRenderTarget(null)
      renderer.render(scene2126, camera)
      return
    }

    // Transitioning: render both worlds to offscreen buffers, then composite
    renderer.setRenderTarget(this.rt2026)
    renderer.render(scene2026, camera)

    renderer.setRenderTarget(this.rt2126)
    renderer.render(scene2126, camera)

    this.material.uniforms.uAge.value = age
    this.material.uniforms.uTime.value = elapsed

    renderer.setRenderTarget(null)
    renderer.render(this.quadScene, this.quadCamera)
  }
}
