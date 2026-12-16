import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { createErosionNoiseTexture } from './textures'

/**
 * Subtle Anime Edge-Ink Outline + Makoto-Shinkai Color Grading ShaderPass:
 * - Sobel luminance/chroma edge detection adds ultra-fine cool-indigo architectural ink lines
 *   along structural ribs, stairs, gates, and trains without muddying smooth gradients.
 * - Film color grading lifts shadows subtly toward cool cerulean-indigo, warms highlights
 *   toward golden peach, and applies crisp vibrance for realistic-anime film aesthetics.
 */
const AnimeStyleShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uOutlineStrength: { value: 0.24 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uOutlineStrength;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    void main() {
      vec2 px = 1.0 / max(uResolution, vec2(1.0));
      vec4 center = texture2D(tDiffuse, vUv);
      vec3 col = center.rgb;

      // 3x3 Sobel edge detection for crisp architectural anime ink lines
      float tl = luma(texture2D(tDiffuse, vUv + px * vec2(-1.0,  1.0)).rgb);
      float tc = luma(texture2D(tDiffuse, vUv + px * vec2( 0.0,  1.0)).rgb);
      float tr = luma(texture2D(tDiffuse, vUv + px * vec2( 1.0,  1.0)).rgb);
      float ml = luma(texture2D(tDiffuse, vUv + px * vec2(-1.0,  0.0)).rgb);
      float mr = luma(texture2D(tDiffuse, vUv + px * vec2( 1.0,  0.0)).rgb);
      float bl = luma(texture2D(tDiffuse, vUv + px * vec2(-1.0, -1.0)).rgb);
      float bc = luma(texture2D(tDiffuse, vUv + px * vec2( 0.0, -1.0)).rgb);
      float br = luma(texture2D(tDiffuse, vUv + px * vec2( 1.0, -1.0)).rgb);

      float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
      float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
      float edge = smoothstep(0.16, 0.48, length(vec2(gx, gy)));

      // Delicate cool-indigo ink line on architectural edges
      vec3 inkColor = vec3(0.08, 0.12, 0.22);
      col = mix(col, inkColor, edge * uOutlineStrength);

      // Makoto-Shinkai color grading: cool cerulean shadows + warm golden-peach highlights
      float y = luma(col);
      vec3 coolShadow = vec3(0.94, 0.98, 1.08);
      vec3 warmHighlight = vec3(1.05, 1.00, 0.93);
      col *= mix(coolShadow, warmHighlight, smoothstep(0.15, 0.82, y));

      // Gentle vibrance boost (+14% on less-saturated tones, protecting skin/highlights)
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      col = mix(vec3(y), col, 1.0 + 0.16 * (1.0 - sat));

      gl_FragColor = vec4(max(col, vec3(0.0)), center.a);
    }
  `,
}

/**
 * Dual-world Post-Processing & Time-Front Erosion Compositor (2026 <-> 2126).
 * - Settled eras (age = 0 or 1): MSAA HDR EffectComposer -> UnrealBloomPass -> AnimeStylePass -> OutputPass.
 * - During century transition (0 < age < 1): dual offscreen render targets + GLSL time-front erosion shader.
 */
export class TimeWarpCompositor {
  private rt2026: THREE.WebGLRenderTarget
  private rt2126: THREE.WebGLRenderTarget
  private quadScene: THREE.Scene
  private quadCamera: THREE.OrthographicCamera
  private material: THREE.ShaderMaterial

  private composer?: EffectComposer
  private renderPass?: RenderPass
  private bloomPass?: UnrealBloomPass
  private animePass?: ShaderPass

  constructor(width: number, height: number, renderer: THREE.WebGLRenderer, initialScene: THREE.Scene, camera: THREE.Camera) {
    const opts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    }
    this.rt2026 = new THREE.WebGLRenderTarget(width, height, opts)
    this.rt2126 = new THREE.WebGLRenderTarget(width, height, opts)

    const msaaRT = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 4,
    })
    this.composer = new EffectComposer(renderer, msaaRT)
    this.composer.setPixelRatio(1)
    this.composer.setSize(width, height)

    this.renderPass = new RenderPass(initialScene, camera)
    this.composer.addPass(this.renderPass)

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.16, 0.35, 1.15)
    this.composer.addPass(this.bloomPass)

    this.animePass = new ShaderPass(AnimeStyleShader)
    this.animePass.uniforms.uResolution.value.set(width, height)
    this.composer.addPass(this.animePass)

    this.composer.addPass(new OutputPass())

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
          c.r = mix(c.r, aRaw.r, glow * 0.42 * (1.0 - f));
          c.b = mix(c.b, bRaw.b, glow * 0.42 * f);

          c += vec3(1.0, 0.72, 0.30) * (glow * 0.38 + rim * 0.54) * (0.24 + edge * 0.78);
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
    this.composer?.setSize(width, height)
    this.bloomPass?.resolution.set(width, height)
    this.animePass?.uniforms.uResolution.value.set(width, height)
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene2026: THREE.Scene,
    scene2126: THREE.Scene,
    camera: THREE.Camera,
    age: number,
    elapsed: number
  ) {
    if (age <= 0.0005 && this.composer && this.renderPass) {
      this.renderPass.scene = scene2026
      this.renderPass.camera = camera
      this.composer.render()
      return
    }
    if (age >= 0.9995 && this.composer && this.renderPass) {
      this.renderPass.scene = scene2126
      this.renderPass.camera = camera
      this.composer.render()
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
