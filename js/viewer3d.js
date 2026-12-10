/* ==========================================================================
   Haedeulmadang — Unified Cycles-Grade Architectural 3D Engine (v7)
   - ZERO mouse-parallax drift (rock-solid architectural camera!)
   - ZERO satellite Z-fighting: crisp 16:9 edge-to-edge satellite plane sits
     above macro roofs & simply dissolves cleanly away to reveal 3D city below
   - Clean wetland cutout: hides ALL master_roof plants/shrubs inside wetland
     basin footprint during hero_wetland build-up -> ZERO white plant poking!
   - Slow (4x slower) fly-in wetland build-up + water rising from basin floor
   - One-shot solar sweep (09:00 -> 17:00) synced with middle-left clock HUD
   ========================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const MODEL_PATHS = {
  master:       './assets/models/master_roof.glb',
  macro:        './assets/models/site_context_macro.glb',
  hero_paving:  './assets/models/hero_paving_deck_section.glb',
  hero_drain:   './assets/models/hero_drain_section.glb',
  hero_sedum:   './assets/models/hero_sedum_unit.glb',
  hero_wetland: './assets/models/hero_wetland_build.glb'
};

const SATELLITE_TEX_URL = './assets/maps/yeonje_satellite.png';

const HERO_MOUNT = {
  hero_paving:  { pos: [7.2, 0.28, -10.5],  rotY: 0.25,  activeScale: 1.72, liftY: 4.5,  explodeDist: 0.34 },
  hero_drain:   { pos: [-5.4, 0.22, -7.0],  rotY: 0.40,  activeScale: 2.05, liftY: 4.4,  explodeDist: 0.21 },
  hero_sedum:   { pos: [19.3, 0.14, -2.5],  rotY: -0.30, activeScale: 2.60, liftY: 4.2,  explodeDist: 0.105 },
  hero_wetland: { pos: [8.4, 0.06, 7.95],   rotY: 0.0,   activeScale: 1.22, liftY: 0.30, explodeDist: 0.42 }
};

const MACRO_ANCHOR_POS  = new THREE.Vector3(25.57176, 18.5, -32.42268);
const MACRO_ANCHOR_QUAT = new THREE.Quaternion(0, 0.34202015, 0, 0.93969268);

const TALL_TREE_PREFIXES = [
  'species_01', 'species_02', 'species_03', 'species_04', 'species_05',
  'species_06', 'species_07', 'species_08', 'species_09', 'species_10'
];

export class CinemaViewer3D {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.onProgress = opts.onProgress || (() => {});
    this.onFrame = opts.onFrame || (() => {});
    this.onSunHour = opts.onSunHour || (() => {});
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Renderer — Blender 4/5 AgX Tone Mapping + Crisp 4096px Shadows
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 0.89;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xCECECC, 1);

    // 2. Scene — Neutral Architectural Studio Backdrop
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xCECECC);
    this.scene.fog = null;

    // 3. Studio Sky PMREM Environment
    this.scene.environment = this._buildStudioEnvironment();
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = 0.34;
    }

    // 4. Cycles-Grade Daylight Rig
    this.hemiLight = new THREE.HemisphereLight(0xD5E6FA, 0x5E584E, 0.36);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xFFF5E2, 3.05);
    this.keyLight.position.set(58, 86, 40);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(4096, 4096);
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 420;
    this.keyLight.shadow.bias = -0.00016;
    this.keyLight.shadow.normalBias = 0.020;
    this.keyLight.shadow.radius = 1.65;
    this._setShadowExtent(65);
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(0xBED8F5, 0.34);
    this.fillLight.position.set(-70, 46, -55);
    this.scene.add(this.fillLight);

    // 5. Telephoto Architectural Camera + Dynamic Optical Shift (ZERO mouse parallax!)
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(26, aspect, 0.15, 3600);
    this.camPos = new THREE.Vector3(-48, 830, 18);
    this.camTarget = new THREE.Vector3(-40, -18, 8);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.viewShift = { x: 0, y: 0, goalX: 0, goalY: 0 };

    // Emergency Free Orbit ([O])
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enabled = false;
    this.freeOrbit = false;

    // 6. Unified World Groups
    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);

    this.macroAlignedFrame = new THREE.Group();
    const invQ = MACRO_ANCHOR_QUAT.clone().invert();
    this.macroAlignedFrame.quaternion.copy(invQ);
    this.macroAlignedFrame.position.copy(MACRO_ANCHOR_POS).negate().applyQuaternion(invQ);
    this.macroAlignedFrame.position.y -= 0.18;
    this.worldRoot.add(this.macroAlignedFrame);

    // Satellite sits cleanly at y=74m (ABOVE 69m tallest roof -> ZERO Z-fighting EVER!)
    this.satelliteMesh = this._buildSatellitePlane();
    this.macroAlignedFrame.add(this.satelliteMesh);

    this.macroBuildingsGroup = new THREE.Group();
    this.macroAlignedFrame.add(this.macroBuildingsGroup);

    this.masterGroup = new THREE.Group();
    this.worldRoot.add(this.masterGroup);

    this.heroGroups = {};
    for (const k of Object.keys(HERO_MOUNT)) {
      const g = new THREE.Group();
      const cfg = HERO_MOUNT[k];
      g.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      g.rotation.y = cfg.rotY;
      g.scale.setScalar(0.001);
      g.visible = false;
      this.worldRoot.add(g);
      this.heroGroups[k] = g;
    }

    this.loader = new GLTFLoader();
    this.models = {};
    this.loadingPromises = {};
    this.clayMeshes = [];
    this.wetlandMeshes = [];
    this.wetlandTimeline = null;
    this.loadedCount = 0;
    this.totalModels = Object.keys(MODEL_PATHS).length;

    this.state = {
      satAlpha: 1.0,
      goalSatAlpha: 1.0,
      macroAlpha: 1.0,
      goalMacroAlpha: 1.0,
      showMaster: true,
      hideForPlan: false,
      fadeTallTrees: false,
      sunSweep: false,
      sunPhase: 0.0,
      sunDone: false,
      highlightPrefixes: null,
      liftPrefixes: [],
      activeHero: null,
      heroProgress: { hero_paving: 0, hero_drain: 0, hero_sedum: 0, hero_wetland: 0 },
      explode: 0,
      goalExplode: 0,
      wetlandAnimating: false,
      xray: false,
      waterFlow: false,
      siteDiff: false,
      overlay: null
    };

    this.waterGroup = null;
    this.waterUniforms = { uTime: { value: 0 } };
    this.flightTween = null;
    this.clock = new THREE.Clock();

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
    this._startLoop();
  }

  _buildSatellitePlane() {
    const texLoader = new THREE.TextureLoader();
    const tex = texLoader.load(SATELLITE_TEX_URL);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    // 760 x 612 (exact 1574:1268 image aspect) scaled by 0.911 at y=74m -> pixel-locked, depthTest=false so ZERO Z-fighting!
    const geo = new THREE.PlaneGeometry(760 * 0.911, 612 * 0.911);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      depthTest: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 74.0, 0);
    mesh.renderOrder = 50;
    return mesh;
  }

  _buildStudioEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();

    const skyGeo = new THREE.SphereGeometry(50, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 ground = vec3(0.36, 0.34, 0.31);
          vec3 horizon = vec3(0.84, 0.85, 0.86);
          vec3 zenith = vec3(0.52, 0.70, 0.92);
          vec3 col = h < 0.5 ? mix(ground, horizon, smoothstep(0.0, 0.5, h))
                             : mix(horizon, zenith, smoothstep(0.5, 1.0, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    envScene.add(new THREE.Mesh(skyGeo, skyMat));

    const sunCard = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.15, 1.8), side: THREE.DoubleSide })
    );
    sunCard.position.set(24, 26, 16);
    sunCard.lookAt(0, 0, 0);
    envScene.add(sunCard);

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  _setShadowExtent(halfSize) {
    const sc = this.keyLight.shadow.camera;
    sc.left = -halfSize;
    sc.right = halfSize;
    sc.top = halfSize;
    sc.bottom = -halfSize;
    sc.updateProjectionMatrix();
  }

  async preloadEssential() {
    await Promise.all([this.ensureModel('master'), this.ensureModel('macro')]);
    ['hero_paving', 'hero_drain', 'hero_sedum', 'hero_wetland'].forEach(k => this.ensureModel(k));
  }

  ensureModel(key) {
    if (this.models[key]) return Promise.resolve(this.models[key]);
    if (this.loadingPromises[key]) return this.loadingPromises[key];
    const url = MODEL_PATHS[key];
    if (!url) return Promise.resolve(null);

    this.loadingPromises[key] = new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          this._mountModel(key, root);
          this.models[key] = root;
          this.loadedCount++;
          this.onProgress(this.loadedCount / this.totalModels, key);
          resolve(root);
        },
        undefined,
        (err) => {
          console.error(`[CinemaViewer3D] Failed to load ${key}:`, err);
          reject(err);
        }
      );
    });
    return this.loadingPromises[key];
  }

  _patchCyclesShader(mat, uniformObj) {
    if (!mat || !(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)) return;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uClayMix = uniformObj;
      shader.vertexShader =
        `varying float vWorldNormalY;\n` +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vWorldNormalY = normalize(mat3(modelMatrix) * objectNormal).y;`
        );
      shader.fragmentShader =
        `uniform float uClayMix;\nvarying float vWorldNormalY;\n` +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
             vec3 richCol = mix(vec3(luma), diffuseColor.rgb, 1.12);
             float cavity = mix(0.84, 1.02, smoothstep(-0.35, 0.65, vWorldNormalY));
             richCol *= cavity;
             diffuseColor.rgb = mix(richCol, vec3(0.93, 0.925, 0.91), uClayMix);`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             roughnessFactor = mix(roughnessFactor, 0.92, uClayMix);`
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `#include <metalnessmap_fragment>
             metalnessFactor = mix(metalnessFactor, 0.0, uClayMix);`
          );
    };
    mat.customProgramCacheKey = () => 'cycles-agx-clay-v3';
    mat.needsUpdate = true;
  }

  _mountModel(key, root) {
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    root.updateMatrixWorld(true);

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      const nm = obj.name || '';

      if (key === 'macro' && nm.startsWith('ctx_5f_garden_')) {
        obj.visible = false;
        return;
      }

      // Compute exact world-space bounding box center (used to cleanly clear wetland interior during build-up!)
      if (obj.geometry) {
        obj.geometry.computeBoundingBox();
        const c = new THREE.Vector3();
        obj.geometry.boundingBox.getCenter(c);
        c.applyMatrix4(obj.matrixWorld);
        obj.userData.worldCenter = c;
      }

      if (obj.material) {
        obj.material = obj.material.clone();
        const mat = obj.material;
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap'].forEach((prop) => {
          if (mat[prop]) {
            mat[prop].anisotropy = maxAniso;
            mat[prop].minFilter = THREE.LinearMipmapLinearFilter;
            mat[prop].magFilter = THREE.LinearFilter;
            mat[prop].needsUpdate = true;
          }
        });
        const uClayMix = { value: key === 'macro' ? 0.88 : 0.0 };
        this._patchCyclesShader(mat, uClayMix);

        obj.userData.uClayMix = uClayMix;
        obj.userData.goalClay = uClayMix.value;
        obj.userData.origOpacity = mat.opacity !== undefined ? mat.opacity : 1.0;
        obj.userData.origTransparent = !!mat.transparent;
        obj.userData.baseY = obj.position.y;
        obj.userData.baseScaleY = obj.scale.y;
        obj.userData.goalY = obj.position.y;
        obj.userData.modelKey = key;
        obj.userData.layerIdx = this._computeLayerIndex(key, nm);
        obj.userData.isWaterMesh = nm.toLowerCase().includes('l8a_water');
        this.clayMeshes.push(obj);
        if (key === 'hero_wetland') {
          this.wetlandMeshes.push(obj);
        }
      }

      const isOverlay = nm.startsWith('ov_');
      const isWater = nm.includes('water_surface') || nm.includes('l8a_water');
      obj.castShadow = !isOverlay && !isWater && !nm.startsWith('sub_');
      obj.receiveShadow = !isOverlay;

      if (isOverlay) {
        obj.visible = false;
        obj.renderOrder = 6;
        if (obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 0.72;
          obj.material.depthWrite = false;
        }
      }
      if (key === 'master' && (nm.startsWith('diff_site_') || nm.startsWith('sub_'))) {
        obj.visible = false;
      }
    });

    if (key === 'macro') {
      this.macroBuildingsGroup.add(root);
    } else if (key === 'master') {
      this.masterGroup.add(root);
      this._buildWaterFlowVisuals(root);
    } else if (this.heroGroups[key]) {
      this.heroGroups[key].add(root);
    }
  }

  _computeLayerIndex(key, name) {
    const nm = name.toLowerCase();
    if (key === 'hero_sedum') {
      if (nm.includes('p1_slab') || nm.includes('biounit_sub')) return 0;
      if (nm.includes('p1b_root')) return 1;
      if (nm.includes('p2_butyl')) return 2;
      if (nm.includes('p3_pop_cone') || nm.includes('p3b_')) return 3;
      if (nm.includes('p4_pop_unit')) return 4;
      if (nm.includes('p5_ksoil')) return 5;
      if (nm.includes('p6_pop_corn') || nm.includes('p7_pop_net')) return 6;
      if (nm.includes('p8b_drip')) return 7;
      if (nm.includes('p8_plants')) return 8;
      return 4;
    }
    if (key === 'hero_drain') {
      if (nm.includes('l1_')) return 0;
      if (nm.includes('l2_')) return 1;
      if (nm.includes('l3_')) return 2;
      if (nm.includes('l4')) return 3;
      if (nm.includes('l5_')) return 4;
      if (nm.includes('l6_') || nm.includes('l9_')) return 5;
      if (nm.includes('l7')) return 6;
      if (nm.includes('l8')) return 7;
      return 3;
    }
    if (key === 'hero_paving') {
      if (nm.includes('slab') || nm.includes('l1')) return 0;
      if (nm.includes('waterproof') || nm.includes('l2')) return 1;
      if (nm.includes('drain') || nm.includes('l3')) return 2;
      if (nm.includes('base') || nm.includes('sand') || nm.includes('frame') || nm.includes('pedestal') || nm.includes('l4')) return 3;
      if (nm.includes('basalt') || nm.includes('deck') || nm.includes('l5') || nm.includes('plank')) return 4;
      return 2;
    }
    if (key === 'hero_wetland') {
      if (nm.includes('l1_')) return 0;
      if (nm.includes('l2_')) return 1;
      if (nm.includes('l3_')) return 2;
      if (nm.includes('l4_')) return 3;
      if (nm.includes('l5_') || nm.includes('planter') || nm.includes('gabion')) return 4;
      if (nm.includes('l6_') || nm.includes('check')) return 5;
      if (nm.includes('l7_') || nm.includes('reed') || nm.includes('cattail') || nm.includes('purple')) return 6;
      if (nm.includes('l8a_water')) return 7;
      if (nm.includes('l8')) return 8;
      return 4;
    }
    return 0;
  }

  _buildWaterFlowVisuals(masterRoot) {
    this.waterGroup = new THREE.Group();
    this.waterGroup.visible = false;

    const flowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: this.waterUniforms.uTime,
        uColor: { value: new THREE.Color(0x19687A) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float dash = smoothstep(0.35, 0.52, fract(vUv.x * 10.0 - uTime * 0.85))
                     * (1.0 - smoothstep(0.76, 0.92, fract(vUv.x * 10.0 - uTime * 0.85)));
          float edge = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          gl_FragColor = vec4(uColor, (0.22 + 0.72 * dash) * edge);
        }
      `
    });

    const paths = [
      [[-17, 0.44, -24], [-17, 0.44, -8], [-17, 0.44, 10]],
      [[18, 0.44, -24], [18, 0.44, -4], [18, 0.44, 18]],
      [[-14, 0.44, 23], [2, 0.44, 23], [16, 0.44, 23]],
      [[-12, 0.44, -26], [4, 0.44, -26], [16, 0.44, -26]]
    ];
    for (const pts of paths) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      const tube = new THREE.TubeGeometry(curve, 48, 0.12, 6, false);
      this.waterGroup.add(new THREE.Mesh(tube, flowMat));
    }
    masterRoot.add(this.waterGroup);
  }

  /* ========================================================================
     Slow Cinematic Wetland Fly-In Build-Up (4x Slower + Water Floor Rise!)
     ======================================================================== */
  _startWetlandFlyIn() {
    if (this.wetlandTimeline) {
      this.wetlandTimeline.kill();
      this.wetlandTimeline = null;
    }
    if (!this.wetlandMeshes.length || !window.gsap) return;

    this.state.wetlandAnimating = true;
    const tl = window.gsap.timeline({
      onComplete: () => {
        this.state.wetlandAnimating = false;
      }
    });

    const layers = new Map();
    for (const m of this.wetlandMeshes) {
      const idx = m.userData.layerIdx || 0;
      if (!layers.has(idx)) layers.set(idx, []);
      layers.get(idx).push(m);
    }

    const sortedKeys = Array.from(layers.keys()).sort((a, b) => a - b);
    let cursor = 0.25;
    for (const idx of sortedKeys) {
      const meshes = layers.get(idx);
      const isWaterStage = idx === 7;

      for (const m of meshes) {
        const mat = m.material;
        m.visible = true;
        mat.transparent = true;
        mat.opacity = 0;

        if (isWaterStage || m.userData.isWaterMesh) {
          m.position.y = m.userData.baseY - 0.16;
          m.scale.y = 0.02;
          tl.to(m.position, { y: m.userData.baseY, duration: 2.5, ease: 'sine.inOut' }, cursor);
          tl.to(m.scale, { y: m.userData.baseScaleY, duration: 2.5, ease: 'sine.inOut' }, cursor);
          tl.to(mat, { opacity: m.userData.origOpacity, duration: 2.0, ease: 'sine.out' }, cursor);
        } else {
          // Flies smoothly down from outside the top of the viewport and locks cleanly into place
          m.position.y = m.userData.baseY + 13.5;
          m.scale.y = m.userData.baseScaleY;
          tl.to(m.position, { y: m.userData.baseY, duration: 1.55, ease: 'power3.out' }, cursor);
          tl.to(mat, {
            opacity: m.userData.origOpacity,
            duration: 1.0,
            ease: 'power2.out',
            onComplete: () => {
              if (!m.userData.origTransparent) mat.transparent = false;
            }
          }, cursor);
        }
      }
      cursor += isWaterStage ? 2.6 : 1.85;
    }

    this.wetlandTimeline = tl;
  }

  _resetWetlandMeshes() {
    if (this.wetlandTimeline) {
      this.wetlandTimeline.kill();
      this.wetlandTimeline = null;
    }
    this.state.wetlandAnimating = false;
    for (const m of this.wetlandMeshes) {
      m.visible = true;
      m.position.y = m.userData.baseY;
      m.scale.y = m.userData.baseScaleY;
      m.material.opacity = m.userData.origOpacity;
      m.material.transparent = m.userData.origTransparent;
    }
  }

  /* ========================================================================
     Continuous Waypoint Choreography — ZERO Hard Cuts, ZERO Flicker
     ======================================================================== */
  async applyWaypoint(wp) {
    if (!wp) return;
    await this.ensureModel('master');
    if (wp.showMacro || wp.showSatellite) await this.ensureModel('macro');
    if (wp.activeHero) await this.ensureModel(wp.activeHero);

    // Pure crossfade: macro 3D city is ALWAYS full scale underneath the satellite plane!
    this.state.goalSatAlpha = wp.showSatellite ? 1.0 : 0.0;
    this.state.goalMacroAlpha = (wp.showMacro || wp.showSatellite) ? 1.0 : 0.0;
    this.state.showMaster = true;
    this.state.hideForPlan = !!wp.hideForPlan;
    this.state.fadeTallTrees = !!wp.fadeTallTrees;

    const hasPhotos = !!(wp.photos && wp.photos.length && wp.type !== 'editorial' && wp.type !== 'ending');
    this.viewShift.goalX = wp.viewShiftX !== undefined ? wp.viewShiftX : (hasPhotos ? 0.145 : 0.0);
    this.viewShift.goalY = wp.viewShiftY !== undefined ? wp.viewShiftY : 0.0;

    // One-shot Solar Shadow Sweep (09:00 -> 17:00 ONCE)
    this.state.sunSweep = !!wp.sunSweep;
    if (wp.sunSweep) {
      this.state.sunPhase = 0.0;
      this.state.sunDone = false;
    } else {
      this.keyLight.intensity = 3.05;
      this.hemiLight.intensity = 0.36;
      this.fillLight.intensity = 0.34;
      this.onSunHour(null, 0);
    }

    this.state.highlightPrefixes = wp.highlightPrefixes || null;
    this.state.liftPrefixes = wp.liftPrefixes || [];
    this.state.activeHero = wp.activeHero || null;
    this.state.goalExplode = wp.explode !== undefined ? wp.explode : 0;

    this.state.xray = !!wp.xray;
    this.state.waterFlow = !!wp.waterFlow;
    this.state.siteDiff = !!wp.siteDiff;
    this.state.overlay = wp.overlay || null;

    if (wp.wetlandBuildup) {
      this._startWetlandFlyIn();
    } else {
      this._resetWetlandMeshes();
    }

    this._refreshVisualStates();

    if (wp.camera && !this.freeOrbit) {
      this._flyCamera(
        wp.camera.pos,
        wp.camera.target,
        wp.camera.duration || 1.55,
        wp.camera.arc !== undefined ? wp.camera.arc : 0.85
      );
    }

    const shadowHalf = (wp.showMacro || wp.showSatellite) ? 190 : wp.activeHero ? 16 : wp.sunSweep ? 62 : 54;
    this._setShadowExtent(shadowHalf);
  }

  replayCurrentAnimation() {
    if (this.state.sunSweep) {
      this.state.sunPhase = 0.0;
      this.state.sunDone = false;
      return '일조 음영 시뮬레이션 재실행 (09:00 ~ 17:00)';
    }
    if (this.state.activeHero === 'hero_wetland') {
      this._startWetlandFlyIn();
      return '인공습지 8층 적층 시뮬레이션 재실행';
    }
    return null;
  }

  _flyCamera(goalPosArr, goalTargetArr, duration = 1.55, arcFactor = 0.85) {
    const startPos = this.camPos.clone();
    const endPos = new THREE.Vector3(...goalPosArr);
    const startTgt = this.camTarget.clone();
    const endTgt = new THREE.Vector3(...goalTargetArr);

    if (this.flightTween) this.flightTween.kill();

    if (this.reducedMotion || !window.gsap) {
      this.camPos.copy(endPos);
      this.camTarget.copy(endTgt);
      return;
    }

    const dist = startPos.distanceTo(endPos);
    const arcLift = Math.min(dist * 0.14, 34) * arcFactor;
    const prog = { t: 0 };

    this.flightTween = window.gsap.to(prog, {
      t: 1,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        const t = prog.t;
        this.camPos.lerpVectors(startPos, endPos, t);
        this.camPos.y += Math.sin(t * Math.PI) * arcLift;
        this.camTarget.lerpVectors(startTgt, endTgt, t);
      }
    });
  }

  _matchesAny(name, prefixes) {
    if (!prefixes || !prefixes.length) return false;
    for (const p of prefixes) {
      if (name.startsWith(p) || name.includes(p)) return true;
    }
    return false;
  }

  _isInsideWetlandCutout(obj) {
    const nm = obj.name || '';
    if (nm.startsWith('wetland_') || nm.startsWith('fac_deck_obs_') || nm.startsWith('soil_garden_wetland_') || nm.startsWith('fac_wetland_eco_')) {
      return true;
    }
    // Hide ANY surrounding shrub/reed/plant mesh sitting inside the wetland basin perimeter!
    if (nm.startsWith('species_') || nm.startsWith('fac_insect_hotel_') || nm.startsWith('fac_stone_piles_') || nm.startsWith('fac_wood_piles_')) {
      const c = obj.userData.worldCenter;
      if (c && c.x >= 2.0 && c.x <= 15.2 && c.z >= 0.8 && c.z <= 16.0) {
        return true;
      }
    }
    return false;
  }

  _refreshVisualStates() {
    const {
      showMaster, hideForPlan, fadeTallTrees, sunSweep,
      highlightPrefixes, liftPrefixes, activeHero,
      xray, waterFlow, siteDiff, overlay
    } = this.state;

    this.masterGroup.visible = showMaster;
    if (this.waterGroup) this.waterGroup.visible = waterFlow;

    for (const obj of this.clayMeshes) {
      const nm = obj.name || '';
      const mk = obj.userData.modelKey;
      const mat = obj.material;

      if (mk === 'macro') {
        obj.userData.goalClay = nm.includes('water') || nm.includes('corridor') ? 0.25 : 0.90;
        continue;
      }

      if (mk === 'master') {
        if (nm.startsWith('ov_')) {
          const showOv = !!(overlay && nm.startsWith(overlay));
          obj.visible = showOv;
          obj.userData.goalClay = 0.0;
          obj.userData.goalY = obj.userData.baseY + (showOv ? 0.65 : 0.0);
          continue;
        }

        if (nm.startsWith('sub_')) {
          obj.visible = xray || this._matchesAny(nm, highlightPrefixes);
          obj.userData.goalClay = 0.0;
          continue;
        }

        if (nm.startsWith('diff_site_')) {
          obj.visible = siteDiff && !hideForPlan && activeHero !== 'hero_wetland';
          obj.userData.goalClay = 0.0;
          continue;
        }
        if (siteDiff && (nm.startsWith('lawn_central_healthy_') || nm.startsWith('fac_bird_hotels_'))) {
          obj.visible = false;
          continue;
        }

        // CRITICAL Z-FIGHTING FIX on 03->04:
        // While macro 3D city is visible, hide master_roof's duplicate courthouse building shells
        // & base slab so ONLY macro draws the 17F courthouse while master draws the vivid 5F garden!
        const isDuplicateCourthouse =
          nm.startsWith('ctx_bldg_') ||
          nm.startsWith('ctx_parapet_') ||
          nm === 'ctx_roof_slab' ||
          nm.includes('roof_slab');
        if (this.state.goalMacroAlpha > 0.05 && isDuplicateCourthouse) {
          obj.visible = false;
          continue;
        }

        // Completely clear the wetland basin & all overhanging white shrubs during hero_wetland build-up!
        if (activeHero === 'hero_wetland' && this._isInsideWetlandCutout(obj)) {
          obj.visible = false;
          continue;
        }

        if (hideForPlan) {
          const isClutter =
            nm.startsWith('species_') ||
            nm.startsWith('fac_furn_') ||
            nm.startsWith('fac_bird_') ||
            nm.startsWith('fac_insect_') ||
            nm.startsWith('fac_tree_stakes_') ||
            nm.startsWith('fac_lighting_') ||
            nm.startsWith('fac_sodamwon_') ||
            nm.startsWith('fac_greencurtain_') ||
            nm.startsWith('fac_vine_trellis_') ||
            nm.startsWith('fac_corridor_');
          if (isClutter) {
            obj.visible = false;
            continue;
          }
          obj.visible = true;
          mat.transparent = obj.userData.origTransparent;
          mat.opacity = obj.userData.origOpacity;
          mat.depthWrite = !obj.userData.origTransparent;
          obj.userData.goalClay = 0.90;
          obj.userData.goalY = obj.userData.baseY;
          continue;
        }

        obj.visible = true;

        if (sunSweep) {
          mat.transparent = obj.userData.origTransparent;
          mat.opacity = obj.userData.origOpacity;
          mat.depthWrite = !obj.userData.origTransparent;
          obj.userData.goalClay = 0.94;
          obj.userData.goalY = obj.userData.baseY;
          continue;
        }

        if (fadeTallTrees && this._matchesAny(nm, TALL_TREE_PREFIXES)) {
          mat.transparent = true;
          mat.opacity = 0.14;
          mat.depthWrite = false;
          obj.userData.goalClay = 0.95;
          obj.userData.goalY = obj.userData.baseY;
          continue;
        }

        const isCoverSurface =
          nm.startsWith('soil_') ||
          nm.startsWith('lawn_') ||
          nm.startsWith('sedum_') ||
          nm.startsWith('fac_paving_') ||
          nm.startsWith('fac_deck_');

        if (xray && isCoverSurface) {
          mat.transparent = true;
          mat.opacity = 0.22;
          mat.depthWrite = false;
          obj.userData.goalClay = 0.85;
        } else if (activeHero && activeHero !== 'hero_wetland') {
          // For lifted airborne exploded assemblies (paving / drain / sedum):
          // Softly ghost the surrounding white roof to 0.26 opacity so ZERO white clutter
          // competes behind the hero while keeping spatial location context right below!
          mat.transparent = true;
          mat.opacity = 0.26;
          mat.depthWrite = false;
          obj.userData.goalClay = 0.96;
        } else {
          mat.transparent = obj.userData.origTransparent;
          mat.opacity = obj.userData.origOpacity;
          mat.depthWrite = !obj.userData.origTransparent;

          if (activeHero) {
            obj.userData.goalClay = 0.94;
          } else if (highlightPrefixes && highlightPrefixes.length) {
            const isFocus = this._matchesAny(nm, highlightPrefixes);
            obj.userData.goalClay = isFocus ? 0.0 : 0.92;
          } else {
            obj.userData.goalClay = 0.0;
          }
        }

        const shouldLift = this._matchesAny(nm, liftPrefixes);
        obj.userData.goalY = obj.userData.baseY + (shouldLift ? 0.85 : 0.0);
        continue;
      }

      if (mk && mk.startsWith('hero_')) {
        obj.userData.goalClay = 0.0;
      }
    }
  }

  toggleWaterFlow() { this.state.waterFlow = !this.state.waterFlow; this._refreshVisualStates(); return this.state.waterFlow; }
  toggleXRay()      { this.state.xray = !this.state.xray; this._refreshVisualStates(); return this.state.xray; }
  toggleSiteDiff()  { this.state.siteDiff = !this.state.siteDiff; this._refreshVisualStates(); return this.state.siteDiff; }
  toggleExplode()   {
    if (this.wetlandTimeline) this._resetWetlandMeshes();
    this.state.goalExplode = this.state.goalExplode > 0.3 ? 0 : 1.0;
    return this.state.goalExplode > 0.3;
  }
  toggleOverlay(p)  { this.state.overlay = this.state.overlay === p ? null : p; this._refreshVisualStates(); return this.state.overlay; }
  toggleFreeOrbit() {
    this.freeOrbit = !this.freeOrbit;
    this.controls.enabled = this.freeOrbit;
    if (this.freeOrbit) {
      if (this.flightTween) this.flightTween.kill();
      this.camera.clearViewOffset();
      this.controls.target.copy(this.camTarget);
      this.controls.update();
    } else {
      this.camPos.copy(this.camera.position);
      this.camTarget.copy(this.controls.target);
    }
    return this.freeOrbit;
  }

  projectWorld(worldArr) {
    const v = new THREE.Vector3(worldArr[0], worldArr[1], worldArr[2]);
    v.project(this.camera);
    if (v.z > 1 || v.z < -1) return { visible: false, x: 0, y: 0 };
    return {
      visible: true,
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight
    };
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _startLoop() {
    const tick = () => {
      requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.waterUniforms.uTime.value += dt;

      const rate = 1 - Math.exp(-5.2 * dt);
      this.state.explode += (this.state.goalExplode - this.state.explode) * rate;

      // 1. Lerp clay wash & vertical positions
      for (const obj of this.clayMeshes) {
        const u = obj.userData.uClayMix;
        if (u) u.value += (obj.userData.goalClay - u.value) * rate;

        const mk = obj.userData.modelKey;
        if (mk === 'master') {
          obj.position.y += (obj.userData.goalY - obj.position.y) * rate;
        } else if (mk && mk.startsWith('hero_') && this.heroGroups[mk]?.visible) {
          if (mk === 'hero_wetland' && this.state.wetlandAnimating) continue;
          const cfg = HERO_MOUNT[mk];
          const targetY = obj.userData.baseY + (obj.userData.layerIdx || 0) * cfg.explodeDist * this.state.explode;
          obj.position.y += (targetY - obj.position.y) * rate;
        }
      }

      // 2. Silky Satellite Dissolve (ZERO Z-fighting — 3D city sits full-scale right underneath!)
      this.state.satAlpha += (this.state.goalSatAlpha - this.state.satAlpha) * (1 - Math.exp(-3.4 * dt));
      this.satelliteMesh.visible = this.state.satAlpha > 0.01;
      if (this.satelliteMesh.visible) this.satelliteMesh.material.opacity = this.state.satAlpha;

      this.state.macroAlpha += (this.state.goalMacroAlpha - this.state.macroAlpha) * (1 - Math.exp(-3.8 * dt));
      if (this.models.macro) {
        const vis = this.state.macroAlpha > 0.02;
        this.macroBuildingsGroup.visible = vis;
        if (vis) {
          this.macroBuildingsGroup.traverse((o) => {
            if (o.isMesh && o.material) {
              if (this.state.macroAlpha < 0.99) {
                o.material.transparent = true;
                o.material.opacity = this.state.macroAlpha;
              } else {
                o.material.transparent = o.userData.origTransparent || false;
                o.material.opacity = o.userData.origOpacity !== undefined ? o.userData.origOpacity : 1.0;
              }
            }
          });
        }
      }

      // 3. Smooth In-Place Hero Rise
      for (const k of Object.keys(HERO_MOUNT)) {
        const g = this.heroGroups[k];
        const cfg = HERO_MOUNT[k];
        const goalP = this.state.activeHero === k ? 1 : 0;
        const curP = this.state.heroProgress[k] + (goalP - this.state.heroProgress[k]) * rate;
        this.state.heroProgress[k] = curP;

        if (curP > 0.015) {
          g.visible = true;
          const ease = 1 - Math.pow(1 - curP, 3);
          g.scale.setScalar(0.22 + (cfg.activeScale - 0.22) * ease);
          g.position.y = cfg.pos[1] + cfg.liftY * ease;
        } else {
          g.visible = false;
        }
      }

      // 4. Rock-Solid Architectural Camera (ZERO mouse parallax drift!)
      if (this.freeOrbit) {
        this.controls.update();
      } else {
        this.viewShift.x += (this.viewShift.goalX - this.viewShift.x) * (1 - Math.exp(-4.2 * dt));
        this.viewShift.y += (this.viewShift.goalY - this.viewShift.y) * (1 - Math.exp(-4.2 * dt));
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (Math.abs(this.viewShift.x) > 0.001 || Math.abs(this.viewShift.y) > 0.001) {
          this.camera.setViewOffset(w, h, this.viewShift.x * w, this.viewShift.y * h, w, h);
        } else {
          this.camera.clearViewOffset();
        }
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camTarget);

        // Dynamic near-plane scaling -> 16x higher WebGL depth-buffer precision at macro altitude (ZERO Z-fighting!)
        const camDist = this.camPos.distanceTo(this.camTarget);
        const desiredNear = camDist > 160 ? 5.0 : camDist > 60 ? 1.0 : 0.2;
        if (Math.abs(this.camera.near - desiredNear) > 0.05) {
          this.camera.near = desiredNear;
          this.camera.updateProjectionMatrix();
        }
      }

      // 5. ONE-SHOT Solar Shadow Sweep (09:00 -> 17:00 ONCE, drives middle-left Solar HUD)
      this.keyLight.target.position.copy(this.camTarget);
      if (this.state.sunSweep) {
        if (!this.state.sunDone) {
          this.state.sunPhase = Math.min(1.0, this.state.sunPhase + dt * 0.135);
          if (this.state.sunPhase >= 1.0) this.state.sunDone = true;
        }
        const hour = 9.0 + this.state.sunPhase * 8.0;
        const az = THREE.MathUtils.lerp(1.35, -1.75, this.state.sunPhase);
        const elev = Math.sin(Math.PI * (0.14 + this.state.sunPhase * 0.72)) * 0.78 + 0.18;
        const r = 135;
        const sx = Math.sin(az) * Math.cos(elev) * r;
        const sy = Math.sin(elev) * r;
        const sz = Math.cos(az) * Math.cos(elev) * r;
        this.keyLight.position.set(this.camTarget.x + sx, this.camTarget.y + sy, this.camTarget.z + sz);
        this.keyLight.intensity = 3.8;
        this.hemiLight.intensity = 0.18;
        this.fillLight.intensity = 0.12;
        this.onSunHour(hour, this.state.sunPhase);
      } else {
        this.keyLight.position.set(
          this.camTarget.x + 58,
          this.camTarget.y + 86,
          this.camTarget.z + 40
        );
      }

      this.renderer.render(this.scene, this.camera);
      this.onFrame(this);
    };
    tick();
  }
}
