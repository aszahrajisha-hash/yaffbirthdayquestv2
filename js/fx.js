// =====================================================================
//  RENDER PIPELINE: HDR lighting, physical sky, fog, post-processing
// =====================================================================
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const QUALITY = (() => {
  const touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const q = new URLSearchParams(location.search).get('q');
  if (q === 'low' || q === 'high' || q === 'mid') return q;
  return touch ? 'low' : 'mid';
})();

// look per world: sun direction, colours, fog, exposure, bloom
export const LOOKS = {
  home:  { env: 'sunset',  envI: 0.9, sunEl: 16, sunAz: 205, sun: '#ffd2a0', sunI: 3.4, hemiSky: '#ffe2c4', hemiGround: '#5a6a3a', hemiI: 0.35, fog: '#e8d2b8', fogD: 0.0075, exposure: 0.95, bloom: 0.42, sky: { turbidity: 6, rayleigh: 2.2, mie: 0.006, mieG: 0.86 } },
  wild:  { env: 'sunrise', envI: 0.85, sunEl: 24, sunAz: 150, sun: '#fff0d8', sunI: 3.0, hemiSky: '#e6f4ff', hemiGround: '#3f5a32', hemiI: 0.35, fog: '#d6e6dc', fogD: 0.019, exposure: 1.0, bloom: 0.38, sky: { turbidity: 4, rayleigh: 1.4, mie: 0.005, mieG: 0.8 } },
  robot: { env: 'night',   envI: 0.6, sunEl: 40, sunAz: 120, sun: '#8fa8ff', sunI: 0.5, hemiSky: '#55628a', hemiGround: '#151a26', hemiI: 0.45, fog: '#1b2238', fogD: 0.016, exposure: 1.05, bloom: 0.85, night: true },
  robotLit: { env: 'night', envI: 0.9, sunEl: 40, sunAz: 120, sun: '#b8c8ff', sunI: 0.9, hemiSky: '#8090c0', hemiGround: '#20283a', hemiI: 0.6, fog: '#2a3456', fogD: 0.012, exposure: 1.0, bloom: 0.6, night: true },
  room:  { env: 'sunset',  envI: 0.55, sunEl: 50, sunAz: 200, sun: '#fff0dc', sunI: 1.2, hemiSky: '#fff0dc', hemiGround: '#6a5040', hemiI: 0.5, fog: null, exposure: 1.0, bloom: 0.3 },
};

export function createPipeline(renderer, scene, camera) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envs = {};
  const sky = new Sky(); sky.scale.setScalar(600); sky.frustumCulled = false;
  // night sky dome with stars
  const nightSky = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#05070f'); g.addColorStop(0.45, '#0d1430'); g.addColorStop(0.62, '#2a2350'); g.addColorStop(1, '#1a1830'); x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 1600; i++) { const yy = Math.random() ** 1.6 * 560; x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; const s = Math.random() < 0.05 ? 2 : 1; x.fillRect(Math.random() * 2048, yy, s, s); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
  })();

  const hdr = new RGBELoader();
  function loadEnv(name, url) { return new Promise(res => hdr.load(url, t => { t.mapping = THREE.EquirectangularReflectionMapping; envs[name] = pmrem.fromEquirectangular(t).texture; t.dispose(); res(); }, undefined, () => res())); }

  // post-processing
  const size = new THREE.Vector2(); renderer.getSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: QUALITY === 'high' ? 4 : QUALITY === 'mid' ? 2 : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  let gtao = null;
  if (QUALITY === 'high') {
    gtao = new GTAOPass(scene, camera, size.x, size.y);
    gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 0.85;
    gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12, distanceFallOff: 1.0 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(gtao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.4, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // cinematic grade: warm highlights, teal shadows, vignette, subtle grain
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.32 }, uWarm: { value: 1 }, uSat: { value: 1.1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uWarm, uSat; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.299,0.587,0.114));
        c = mix(vec3(l), c, uSat);
        vec3 shadow = vec3(0.92, 0.98, 1.06), high = vec3(1.05, 1.0, 0.92);
        c *= mix(shadow, high, smoothstep(0.1, 0.8, l)) * vec3(1.0) + (uWarm - 1.0) * 0.0;
        c = (c - 0.5) * 1.06 + 0.5;
        vec2 q = vUv - 0.5; c *= 1.0 - uVig * dot(q, q) * 2.2;
        c += (h(vUv * 800.0 + uTime) - 0.5) * 0.018;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`
  });
  composer.addPass(grade);

  const P = {
    composer, bloom, gtao, grade, sky, pmrem, envs, nightSky,
    async init(base, v) { await Promise.all([loadEnv('sunset', base + 'sunset.hdr' + v), loadEnv('sunrise', base + 'sunrise.hdr' + v), loadEnv('night', base + 'night.hdr' + v)]); },
    setSize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); if (gtao) gtao.setSize(w * pr, h * pr); },
    apply(lookName, sun, hemi) {
      const L = LOOKS[lookName] || LOOKS.home; P.look = L;
      scene.environment = envs[L.env] || null; scene.environmentIntensity = L.envI;
      const phi = THREE.MathUtils.degToRad(90 - L.sunEl), theta = THREE.MathUtils.degToRad(L.sunAz);
      P.sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
      sun.color.set(L.sun); sun.intensity = L.sunI; hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemiI;
      renderer.toneMappingExposure = L.exposure; bloom.strength = L.bloom;
      if (L.fog) scene.fog = new THREE.FogExp2(L.fog, L.fogD); else scene.fog = null;
      if (lookName === 'room') { scene.background = new THREE.Color('#1a1410'); if (sky.parent) sky.parent.remove(sky); }
      else if (L.night) { scene.background = nightSky; scene.backgroundIntensity = lookName === 'robotLit' ? 1.0 : 0.8; if (sky.parent) sky.parent.remove(sky); }
      else {
        scene.background = null; if (!sky.parent) scene.add(sky);
        const u = sky.material.uniforms; u.turbidity.value = L.sky.turbidity; u.rayleigh.value = L.sky.rayleigh; u.mieCoefficient.value = L.sky.mie; u.mieDirectionalG.value = L.sky.mieG; u.sunPosition.value.copy(P.sunDir);
      }
      grade.uniforms.uVig.value = L.night ? 0.42 : 0.32;
    },
    render(t) { grade.uniforms.uTime.value = t % 10; composer.render(); }
  };
  return P;
}
