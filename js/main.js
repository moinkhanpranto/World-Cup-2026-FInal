// ============================================================
// MAIN.JS — Argentina vs Spain | Cinematic 3D Landing Page
// ============================================================

/* global THREE, gsap, ScrollTrigger, Lenis */

// ── Wait for DOM ─────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// ══════════════════════════════════════════════════════════════
//  APP — Main Orchestrator
// ══════════════════════════════════════════════════════════════
const App = {
  lenis: null,
  mouse: { x: 0, y: 0, vx: 0, vy: 0, prevX: 0, prevY: 0 },

  async init() {
    this.initLoadingScreen();
    await this.waitForLibraries();
    SoundManager.init();
    this.initLenis();
    this.initMouse();
    this.initMuteButton();
    this.initProgressBar();

    // Preload video frames before initializing components
    await this.preloadAllVideoFrames();

    HeroSection.init();
    CountdownSection.init();
    TunnelSection.init();
    CinemaFramesSection.init();
    MessiSection.init();
    VSSection.init();
    YamalSection.init();
    TimelineSection.init();
    TrophySection.init();
    PredictionSection.init();
    FinaleSection.init();
    this.hideLoadingScreen();
  },

  initLoadingScreen() {
    // Progress is updated by preloadAllVideoFrames
    this._loadingBar = document.getElementById('loading-bar-fill');
  },

  async preloadAllVideoFrames() {
    return new Promise((resolve) => {
      const loader = new THREE.TextureLoader();
      let loaded = 0;
      const total = 211;
      window.preloadedFrames = [];

      for (let i = 1; i <= total; i++) {
        const pad = String(i).padStart(3, '0');
        const url = `FIFA Logo Frames/ezgif-frame-${pad}.jpg`;
        loader.load(url,
          (texture) => {
            window.preloadedFrames[i] = texture;
            loaded++;
            const pct = Math.min((loaded / total) * 100, 100);
            if (this._loadingBar) {
              this._loadingBar.style.width = pct + '%';
            }
            if (loaded === total) {
              resolve();
            }
          },
          undefined,
          (err) => {
            console.warn(`Failed to load frame ${i}:`, err);
            loaded++;
            if (loaded === total) {
              resolve();
            }
          }
        );
      }
    });
  },

  async waitForLibraries() {
    return new Promise(resolve => {
      const check = () => {
        if (window.THREE && window.gsap && window.ScrollTrigger && window.Lenis) {
          resolve();
        } else {
          requestAnimationFrame(check);
        }
      };
      check();
    });
  },

  hideLoadingScreen() {
    clearInterval(this._loadingInterval);
    if (this._loadingBar) this._loadingBar.style.width = '100%';
    setTimeout(() => {
      const screen = document.getElementById('loading-screen');
      if (screen) screen.classList.add('hidden');
      // Start crowd sound after interaction
      document.addEventListener('click', () => {
        SoundManager.resume();
        SoundManager.createCrowdNoise();
      }, { once: true });
    }, 600);
  },

  initLenis() {
    this.lenis = new Lenis({
      duration: 1.4,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
    });

    gsap.registerPlugin(ScrollTrigger);
    this.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => {
      this.lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  },

  initMouse() {
    window.addEventListener('mousemove', e => {
      this.mouse.prevX = this.mouse.x;
      this.mouse.prevY = this.mouse.y;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.vx = this.mouse.x - this.mouse.prevX;
      this.mouse.vy = this.mouse.y - this.mouse.prevY;
    });
  },

  initMuteButton() {
    const btn = document.getElementById('mute-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const muted = !SoundManager.isMuted();
      SoundManager.setMuted(muted);
      btn.innerHTML = muted ? '🔇' : '🔊';
      SoundManager.playClick();
    });
  },

  initProgressBar() {
    const bar = document.getElementById('progress-bar');
    if (!bar) return;
    window.addEventListener('scroll', () => {
      const pct = window.scrollY / (document.body.scrollHeight - window.innerHeight);
      bar.style.width = (pct * 100) + '%';
    });
  },
};

// ══════════════════════════════════════════════════════════════
//  HERO SECTION — Black opening, FIFA frames, particles
// ══════════════════════════════════════════════════════════════
const HeroSection = {
  canvas: null,
  renderer: null,
  scene: null,
  camera: null,
  particles: null,
  frameImages: [],
  currentFrame: 0,
  frameTextures: [],
  logoMesh: null,
  stadiumLights: [],
  particlesExploded: false,
  particleTargets: [],
  clock: null,

  init() {
    this.canvas = document.getElementById('hero-canvas');
    this.clock = new THREE.Clock();
    this.setupRenderer();
    this.setupScene();
    this.loadFrames();
    this.createStadiumLights();
    this.createParticles();
    this.setupScrollTrigger();
    this.animate();
    this.revealIntro();
  },

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  },

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.FogExp2(0x000000, 0.02);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 0, 8);

    const ambient = new THREE.AmbientLight(0xffffff, 0.1);
    this.scene.add(ambient);
  },

  loadFrames() {
    if (window.preloadedFrames && window.preloadedFrames[1]) {
      this.createLogoMesh(window.preloadedFrames[1]);
    } else {
      const loader = new THREE.TextureLoader();
      loader.load('FIFA Logo Frames/ezgif-frame-001.jpg', (texture) => {
        this.createLogoMesh(texture);
      });
    }
  },

  createLogoMesh(texture) {
    const geo = new THREE.PlaneGeometry(4, 4 * (texture.image.height / texture.image.width));
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
    });
    this.logoMesh = new THREE.Mesh(geo, mat);
    this.scene.add(this.logoMesh);

    // Animate logo in
    gsap.to(mat, {
      opacity: 1,
      duration: 2,
      delay: 1,
      ease: 'power2.out',
      onComplete: () => {
        const hint = document.getElementById('scroll-hint');
        if (hint) gsap.to(hint, { opacity: 1, duration: 1 });
      }
    });

    // Frame animation loop
    this._frameInterval = setInterval(() => {
      this.currentFrame = (this.currentFrame + 2) % 211;
      const tex = window.preloadedFrames[this.currentFrame + 1];
      if (tex && this.logoMesh && !this.particlesExploded) {
        this.logoMesh.material.map = tex;
        this.logoMesh.material.needsUpdate = true;
      }
    }, 40); // ~25fps frame playback
  },

  createStadiumLights() {
    // Distant stadium lights that slowly appear
    const lightPositions = [
      [-15, 10, -30], [15, 10, -30],
      [-12, 14, -25], [12, 14, -25],
      [0, 16, -35],
    ];

    lightPositions.forEach((pos, i) => {
      const light = new THREE.PointLight(0xFFEECC, 0, 50);
      light.position.set(...pos);
      this.scene.add(light);

      // Small glowing sphere for the light source
      const geo = new THREE.SphereGeometry(0.08, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: 0xFFEECC });
      const sphere = new THREE.Mesh(geo, mat);
      sphere.position.set(...pos);
      sphere.visible = false;
      this.scene.add(sphere);

      this.stadiumLights.push({ light, sphere });

      // Staggered appearance
      gsap.delayedCall(0.3 + i * 0.4, () => {
        sphere.visible = true;
        gsap.to(light, { intensity: 0.8, duration: 2, ease: 'power2.out' });
      });
    });
  },

  createParticles() {
    const count = window.innerWidth < 768 ? 2000 : 5000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const opacities = new Float32Array(count);

    const colorOptions = [
      new THREE.Color(0xFFD700), // gold
      new THREE.Color(0x74ACDF), // argentina blue
      new THREE.Color(0xFFFFFF), // white
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 10;
      const c = colorOptions[Math.floor(Math.random() * colorOptions.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = Math.random() * 2 + 0.5;
      opacities[i] = Math.random() * 0.3;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.particleVertex,
      fragmentShader: SHADERS.particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
    this.particleCount = count;
    this.particlePositions = positions;
  },

  setupScrollTrigger() {
    ScrollTrigger.create({
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 1,
      onUpdate: (self) => {
        const p = self.progress;

        if (p > 0.1 && !this.particlesExploded) {
          this.explodeLogo();
        }

        // Camera zoom
        if (this.camera) {
          this.camera.position.z = 8 - p * 6;
        }

        // Particle chaos
        if (this.particles) {
          this.particles.rotation.y = p * Math.PI * 0.5;
          const opacities = this.particles.geometry.attributes.aOpacity.array;
          for (let i = 0; i < opacities.length; i++) {
            opacities[i] = Math.random() * 0.6 * p;
          }
          this.particles.geometry.attributes.aOpacity.needsUpdate = true;
        }
      }
    });
  },

  explodeLogo() {
    if (this.particlesExploded) return;
    this.particlesExploded = true;

    // Fade out logo
    if (this.logoMesh) {
      clearInterval(this._frameInterval);
      gsap.to(this.logoMesh.material, { opacity: 0, duration: 0.5 });
    }

    // Energize particles
    const positions = this.particles.geometry.attributes.position.array;
    const colors = this.particles.geometry.attributes.aColor.array;

    for (let i = 0; i < this.particleCount; i++) {
      // Explode from center
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 20;
      const height = (Math.random() - 0.5) * 20;

      // Animate to new position
      const dummy = { x: positions[i * 3], y: positions[i * 3 + 1], z: positions[i * 3 + 2] };
      const target = {
        x: Math.cos(angle) * radius,
        y: height,
        z: Math.sin(angle) * radius - 5,
      };

      gsap.to(dummy, {
        x: target.x, y: target.y, z: target.z,
        duration: 1.5 + Math.random(),
        ease: 'power3.out',
        onUpdate: () => {
          positions[i * 3] = dummy.x;
          positions[i * 3 + 1] = dummy.y;
          positions[i * 3 + 2] = dummy.z;
          this.particles.geometry.attributes.position.needsUpdate = true;
        }
      });

      // Color shift: randomly become Argentina or Spain colors
      const rnd = Math.random();
      let tc;
      if (rnd < 0.4) tc = new THREE.Color(0x74ACDF); // argentina
      else if (rnd < 0.7) tc = new THREE.Color(0xC60B1E); // spain
      else tc = new THREE.Color(0xFFD700); // gold
      colors[i * 3] = tc.r;
      colors[i * 3 + 1] = tc.g;
      colors[i * 3 + 2] = tc.b;
    }
    this.particles.geometry.attributes.aColor.needsUpdate = true;
  },

  animate() {
    const tick = () => {
      requestAnimationFrame(tick);
      const elapsed = this.clock.getElapsedTime();

      // Update particle shader time
      if (this.particles) {
        this.particles.material.uniforms.uTime.value = elapsed;
        if (!this.particlesExploded) {
          this.particles.rotation.y = elapsed * 0.02;
        }
      }

      // Subtle logo rotation
      if (this.logoMesh) {
        this.logoMesh.rotation.y = Math.sin(elapsed * 0.3) * 0.08;
      }

      // Camera breathe
      if (this.camera && !this.particlesExploded) {
        this.camera.position.x = Math.sin(elapsed * 0.15) * 0.2;
        this.camera.position.y = Math.cos(elapsed * 0.1) * 0.1;
      }

      this.renderer.render(this.scene, this.camera);
    };
    tick();
  },

  revealIntro() {
    // FIFA logo appears with dramatic entrance
    const img = document.getElementById('fifa-logo-display');
    if (img) {
      gsap.to(img, { opacity: 1, y: 0, duration: 2, delay: 0.5, ease: 'power3.out' });
    }
  },
};

// ══════════════════════════════════════════════════════════════
//  COUNTDOWN SECTION
// ══════════════════════════════════════════════════════════════
const CountdownSection = {
  canvas: null,
  renderer: null,
  scene: null,
  camera: null,
  clock: null,

  init() {
    this.canvas = document.getElementById('countdown-bg-canvas');
    if (this.canvas) {
      this.setupRenderer();
      this.setupScene();
      this.animate();
    }
    this.startCountdown();
    this.setupScrollReveal();
  },

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  },

  setupScene() {
    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);
    this.camera.position.set(0, 0, 20);

    // Volumetric spotlights
    const spotColors = [0x74ACDF, 0xFFD700, 0xC60B1E];
    spotColors.forEach((color, i) => {
      const spot = new THREE.SpotLight(color, 2, 100, Math.PI / 8, 0.5, 1);
      const angle = (i / spotColors.length) * Math.PI * 2;
      spot.position.set(Math.cos(angle) * 20, 20, -10);
      spot.target.position.set(0, 0, 0);
      this.scene.add(spot);
      this.scene.add(spot.target);
    });

    // Floating particle field
    const count = window.innerWidth < 768 ? 500 : 1200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const op = new Float32Array(count);
    const palette = [
      new THREE.Color(0xFFD700),
      new THREE.Color(0x74ACDF),
      new THREE.Color(0xFFFFFF),
      new THREE.Color(0xC60B1E),
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 5;
      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      sz[i] = Math.random() * 1.5 + 0.3;
      op[i] = Math.random() * 0.6 + 0.1;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(op, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.particleVertex,
      fragmentShader: SHADERS.particleFragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.particles = pts;
    this.particleMat = mat;
  },

  animate() {
    const tick = () => {
      requestAnimationFrame(tick);
      const t = this.clock.getElapsedTime();
      if (this.particleMat) this.particleMat.uniforms.uTime.value = t;
      if (this.particles) {
        this.particles.rotation.y = t * 0.03;
        this.particles.position.y = Math.sin(t * 0.2) * 0.5;
      }
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  },

  startCountdown() {
    const TARGET = new Date('2026-07-20T18:00:00+06:00').getTime();

    const update = () => {
      const now = Date.now();
      const diff = Math.max(0, TARGET - now);

      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      this.setDigit('cd-days', String(days).padStart(2, '0'));
      this.setDigit('cd-hours', String(hours).padStart(2, '0'));
      this.setDigit('cd-mins', String(mins).padStart(2, '0'));
      this.setDigit('cd-secs', String(secs).padStart(2, '0'));
    };

    update();
    setInterval(update, 1000);
  },

  setDigit(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.textContent !== val) {
      gsap.to(el, {
        y: -10, opacity: 0.3, duration: 0.15,
        onComplete: () => {
          el.textContent = val;
          gsap.fromTo(el, { y: 10, opacity: 0.3 }, { y: 0, opacity: 1, duration: 0.2, ease: 'power2.out' });
        }
      });
    }
  },

  setupScrollReveal() {
    ScrollTrigger.create({
      trigger: '#countdown',
      start: 'top 80%',
      onEnter: () => {
        gsap.from('.countdown-glass', { y: 60, opacity: 0, duration: 1.2, ease: 'power3.out' });
        gsap.from('.countdown-eyebrow', { y: 30, opacity: 0, duration: 0.8, delay: 0.3 });
        gsap.from('.countdown-title', { y: 40, opacity: 0, duration: 1, delay: 0.4, ease: 'power3.out' });
        gsap.from('.digit-card', { scale: 0.8, opacity: 0, stagger: 0.1, duration: 0.8, delay: 0.6, ease: 'back.out(2)' });
      },
      once: true,
    });
  },
};

// ══════════════════════════════════════════════════════════════
//  TUNNEL SECTION — Camera flies through tube
// ══════════════════════════════════════════════════════════════
const TunnelSection = {
  init() {
    const canvas = document.getElementById('tunnel-canvas');
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.06);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);

    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });

    // ── Tunnel Tube ──────────────────────────────────────────
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.5, -1, -8),
      new THREE.Vector3(-0.3, 0.5, -16),
      new THREE.Vector3(0, -0.5, -24),
      new THREE.Vector3(0, 0, -32),
    ]);

    const tubeGeo = new THREE.TubeGeometry(path, 200, 3, 16, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      side: THREE.BackSide,
      roughness: 0.8,
      metalness: 0.4,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tube);

    // ── LED Strips ───────────────────────────────────────────
    const ledColors = [0x74ACDF, 0xFFD700, 0xC60B1E, 0xFFFFFF];
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const ledPath = new THREE.CatmullRomCurve3(
        Array.from({ length: 20 }, (_, j) => {
          const t = j / 19;
          const pt = path.getPoint(t);
          return new THREE.Vector3(
            pt.x + Math.cos(angle) * 2.8,
            pt.y + Math.sin(angle) * 2.8,
            pt.z,
          );
        })
      );
      const ledGeo = new THREE.TubeGeometry(ledPath, 100, 0.03, 8, false);
      const ledMat = new THREE.MeshBasicMaterial({ color: ledColors[i] });
      scene.add(new THREE.Mesh(ledGeo, ledMat));

      // Point lights along tunnel
      for (let k = 0; k < 8; k++) {
        const t = k / 7;
        const pt = ledPath.getPoint(t);
        const light = new THREE.PointLight(ledColors[i], 1, 6);
        light.position.copy(pt);
        scene.add(light);
      }
    }

    // ── Smoke Particles ──────────────────────────────────────
    const smokeCount = 300;
    const smokeGeo = new THREE.BufferGeometry();
    const smokePos = new Float32Array(smokeCount * 3);
    const smokeCol = new Float32Array(smokeCount * 3);
    const smokeSz = new Float32Array(smokeCount);
    const smokeOp = new Float32Array(smokeCount);
    for (let i = 0; i < smokeCount; i++) {
      const t = Math.random();
      const pt = path.getPoint(t);
      smokePos[i * 3] = pt.x + (Math.random() - 0.5) * 4;
      smokePos[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 4;
      smokePos[i * 3 + 2] = pt.z;
      smokeCol[i * 3] = 0.8; smokeCol[i * 3 + 1] = 0.8; smokeCol[i * 3 + 2] = 0.8;
      smokeSz[i] = Math.random() * 8 + 4;
      smokeOp[i] = Math.random() * 0.15;
    }
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
    smokeGeo.setAttribute('aColor', new THREE.BufferAttribute(smokeCol, 3));
    smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(smokeSz, 1));
    smokeGeo.setAttribute('aOpacity', new THREE.BufferAttribute(smokeOp, 1));
    const smokeMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.particleVertex,
      fragmentShader: SHADERS.particleFragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    });
    scene.add(new THREE.Points(smokeGeo, smokeMat));

    // ── Scroll animation ──────────────────────────────────────
    let scrollProgress = 0;
    ScrollTrigger.create({
      trigger: '#tunnel',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5,
      pin: true,
      onUpdate: (self) => {
        scrollProgress = self.progress;
        const t = scrollProgress * 0.9;
        const pt = path.getPoint(t);
        const ahead = path.getPoint(Math.min(t + 0.01, 1));
        camera.position.copy(pt);
        camera.lookAt(ahead);

        // Show tunnel text at end
        const tunnelText = document.querySelector('.tunnel-text');
        if (tunnelText) {
          gsap.to(tunnelText, { opacity: scrollProgress > 0.7 ? 1 : 0, duration: 0.3 });
        }
      }
    });

    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      smokeMat.uniforms.uTime.value = clock.getElapsedTime();
      renderer.render(scene, camera);
    };
    tick();
  },
};

// ══════════════════════════════════════════════════════════════
//  CINEMATIC FRAMES SECTION — Scroll-bound video frames
// ══════════════════════════════════════════════════════════════
const CinemaFramesSection = {
  canvas: null,
  ctx: null,

  init() {
    this.canvas = document.getElementById('cinema-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();

    window.addEventListener('resize', () => this.resizeCanvas());

    // Draw frame 1 initially
    this.drawFrame(1, 1, 0, 0);

    // Setup ScrollTrigger for cinematic scroll playback
    ScrollTrigger.create({
      trigger: '#cinema-frames',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      pin: true,
      onUpdate: (self) => {
        const progress = self.progress;

        // Map scroll progress (0-1) to frame index (1-211)
        const totalFrames = 211;
        const frameIndex = Math.min(
          Math.max(1, Math.floor(progress * totalFrames) + 1),
          totalFrames
        );

        // Apply scale, depth blur, and motion parallax values based on scroll speed/progress
        const scale = 1.0 + progress * 0.08;
        const blur = Math.max(0, Math.sin(progress * Math.PI) * 5); // Peak blur in middle

        this.drawFrame(frameIndex, scale, blur, progress);

        // Fade in/out cinematic text overlay based on scroll progress
        const overlay = document.querySelector('.cinema-overlay');
        if (overlay) {
          if (progress > 0.15 && progress < 0.85) {
            overlay.classList.add('visible');
          } else {
            overlay.classList.remove('visible');
          }
        }
      }
    });
  },

  resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.drawFrame(1, 1, 0, 0);
  },

  drawFrame(index, scale, blur, progress) {
    if (!this.ctx || !window.preloadedFrames || !window.preloadedFrames[index]) return;
    const ctx = this.ctx;
    const tex = window.preloadedFrames[index];
    const img = tex.image;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();

    // Volumetric/Cinematic filter effects
    if (blur > 0) {
      ctx.filter = `blur(${blur}px) contrast(1.1) brightness(${1.0 - progress * 0.1})`;
    }

    ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
    ctx.scale(scale, scale);

    const canvasAspect = this.canvas.width / this.canvas.height;
    const imgAspect = img.width / img.height;
    let w, h;

    if (canvasAspect > imgAspect) {
      w = this.canvas.width;
      h = this.canvas.width / imgAspect;
    } else {
      h = this.canvas.height;
      w = this.canvas.height * imgAspect;
    }

    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
};

// ══════════════════════════════════════════════════════════════
//  MESSI SECTION — Argentina blue, face paint shader
// ══════════════════════════════════════════════════════════════
const MessiSection = {
  init() {
    this.setupPortrait('messi-portrait', 'Messi.svg', 'Argentina Flag.jpg', 'argentina');
    this.setupTextReveal('#messi');
    this.setupScrollReveal('#messi', '.player-tag', '.player-name', '.player-goat', '.player-bio', '.player-stats');
    this.setupStatsCounter('#messi');
    this.setupParticleField('#messi-particles', 0x74ACDF);
  },

  setupPortrait(canvasId, playerSrc, flagSrc, team) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    const parent = canvas.parentElement;
    const W = parent.offsetWidth || 480;
    const H = parent.offsetHeight || 640;
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, H / W, -H / W, 0.1, 10);
    camera.position.z = 2;

    const loader = new THREE.TextureLoader();

    Promise.all([
      new Promise(r => loader.load(playerSrc, r)),
      new Promise(r => loader.load(flagSrc, r)),
    ]).then(([playerTex, flagTex]) => {
      flagTex.wrapS = THREE.RepeatWrapping;
      flagTex.wrapT = THREE.RepeatWrapping;

      const geo = new THREE.PlaneGeometry(2, 2 * H / W);
      const mat = new THREE.ShaderMaterial({
        vertexShader: SHADERS.facePaintVertex,
        fragmentShader: SHADERS.facePaintFragment,
        uniforms: {
          uPlayerTex: { value: playerTex },
          uFlagTex: { value: flagTex },
          uTime: { value: 0 },
          uHover: { value: 0 },
          uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        },
        transparent: true,
      });

      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      // Mouse tracking
      const container = canvas.closest('.player-portrait-container');
      if (container) {
        container.addEventListener('mouseenter', () => {
          gsap.to(mat.uniforms.uHover, { value: 1, duration: 0.6, ease: 'power2.out' });
          SoundManager.playHoverSwoosh();

          // 3D tilt
          gsap.to(container, { rotateY: 0, rotateX: 0, duration: 0.3 });
        });

        container.addEventListener('mouseleave', () => {
          gsap.to(mat.uniforms.uHover, { value: 0, duration: 0.6 });
          gsap.to(container, { rotateY: 0, rotateX: 0, duration: 0.5 });
        });

        container.addEventListener('mousemove', (e) => {
          const rect = container.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width;
          const y = (e.clientY - rect.top) / rect.height;
          mat.uniforms.uMouse.value.set(x, 1 - y);

          // Tilt effect
          const tiltX = (y - 0.5) * -20;
          const tiltY = (x - 0.5) * 20;
          gsap.to(container, {
            rotateX: tiltX, rotateY: tiltY,
            duration: 0.3,
            ease: 'power2.out',
            overwrite: true,
          });
        });
      }

      const clock = new THREE.Clock();
      const tick = () => {
        requestAnimationFrame(tick);
        mat.uniforms.uTime.value = clock.getElapsedTime();
        renderer.render(scene, camera);
      };
      tick();
    }).catch(err => {
      // Fallback: show image directly
      console.warn('Portrait shader fallback:', err);
    });
  },

  setupScrollReveal(section, tagSel, nameSel, goatSel, bioSel, statsSel) {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 70%',
      onEnter: () => {
        const tag = document.querySelector(`${section} ${tagSel}`);
        const name = document.querySelector(`${section} ${nameSel}`);
        const goat = document.querySelector(`${section} ${goatSel}`);
        const bio = document.querySelector(`${section} ${bioSel}`);
        const stats = document.querySelector(`${section} ${statsSel}`);

        const tl = gsap.timeline();
        if (tag) tl.to(tag, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out' });
        if (name) tl.to(name, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }, '-=0.4');
        if (goat) tl.to(goat, { opacity: 1, duration: 0.8 }, '-=0.3');
        if (bio) tl.to(bio, { opacity: 1, y: 0, duration: 0.8 }, '-=0.2');
        if (stats) tl.to(stats, { opacity: 1, y: 0, duration: 0.8 }, '-=0.3');
      },
      once: true,
    });
  },

  setupTextReveal(section) {
    // Nothing extra needed — handled in setupScrollReveal
  },

  setupStatsCounter(section) {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 60%',
      onEnter: () => {
        document.querySelectorAll(`${section} [data-target]`).forEach(el => {
          const target = parseInt(el.dataset.target);
          gsap.to({ val: 0 }, {
            val: target,
            duration: 2,
            ease: 'power2.out',
            onUpdate: function () {
              el.textContent = Math.round(this.targets()[0].val);
            }
          });
        });
      },
      once: true,
    });
  },

  setupParticleField(id, color) {
    const container = document.getElementById(id);
    if (!container) return;
    // CSS particle system using keyframes - lightweight
    for (let i = 0; i < 20; i++) {
      const dot = document.createElement('div');
      dot.style.cssText = `
        position:absolute;
        width:${Math.random() * 4 + 1}px;
        height:${Math.random() * 4 + 1}px;
        background:rgb(${color >> 16 & 255},${color >> 8 & 255},${color & 255});
        border-radius:50%;
        left:${Math.random() * 100}%;
        top:${Math.random() * 100}%;
        opacity:${Math.random() * 0.5};
        animation:float${i % 3} ${Math.random() * 6 + 4}s ease-in-out infinite;
        animation-delay:${Math.random() * 4}s;
        pointer-events:none;
      `;
      container.appendChild(dot);
    }
  },
};

// ══════════════════════════════════════════════════════════════
//  VS SECTION — 3D banners, rotating football
// ══════════════════════════════════════════════════════════════
const VSSection = {
  init() {
    const canvas = document.getElementById('vs-canvas');
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 0, 20);

    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });

    // ── Football ──────────────────────────────────────────────
    const footballGeo = new THREE.IcosahedronGeometry(2.5, 2);
    const footballMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.footballVertex,
      fragmentShader: SHADERS.footballFragment,
      uniforms: {
        uTime: { value: 0 },
        uLightDir: { value: new THREE.Vector3(1, 1, 1) },
      },
    });
    const football = new THREE.Mesh(footballGeo, footballMat);
    football.position.set(0, 0, -5);
    scene.add(football);

    // ── Lights ────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const spotlight = new THREE.SpotLight(0xFFD700, 3, 100, Math.PI / 6, 0.3);
    spotlight.position.set(0, 20, 5);
    scene.add(spotlight);

    const argLight = new THREE.PointLight(0x74ACDF, 2, 40);
    argLight.position.set(-15, 5, 0);
    scene.add(argLight);

    const spaLight = new THREE.PointLight(0xC60B1E, 2, 40);
    spaLight.position.set(15, 5, 0);
    scene.add(spaLight);

    // ── Flash Lights ──────────────────────────────────────────
    const flashLights = [
      new THREE.PointLight(0x74ACDF, 0, 60),
      new THREE.PointLight(0xC60B1E, 0, 60),
    ];
    flashLights[0].position.set(-10, 10, 5);
    flashLights[1].position.set(10, 10, 5);
    flashLights.forEach(l => scene.add(l));

    // Strobe animation
    setInterval(() => {
      const idx = Math.floor(Math.random() * flashLights.length);
      gsap.to(flashLights[idx], { intensity: 3, duration: 0.05, yoyo: true, repeat: 3 });
    }, 2000);

    // ── Particle Field ────────────────────────────────────────
    const count = 800;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const op = new Float32Array(count);
    const palette = [new THREE.Color(0x74ACDF), new THREE.Color(0xC60B1E), new THREE.Color(0xFFD700)];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 10;
      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      sz[i] = Math.random() + 0.3;
      op[i] = Math.random() * 0.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(op, 1));
    const ptMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.particleVertex,
      fragmentShader: SHADERS.particleFragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(geo, ptMat));

    // ── 3D Flag Cloth Simulation ──────────────────────────────
    const loader = new THREE.TextureLoader();
    const flagGeo = new THREE.PlaneGeometry(6, 4, 30, 20);

    const argFlagTex = loader.load('Argentina Flag.jpg');
    const argFlagMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.flagVertex,
      fragmentShader: SHADERS.flagFragment,
      uniforms: {
        uTexture: { value: argFlagTex },
        uTime: { value: 0 },
        uFrequency: { value: 2.0 },
        uAmplitude: { value: 0.3 },
        uOpacity: { value: 0 }
      },
      transparent: true,
      side: THREE.DoubleSide
    });

    const spaFlagTex = loader.load('Spain Flag.jpg');
    const spaFlagMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.flagVertex,
      fragmentShader: SHADERS.flagFragment,
      uniforms: {
        uTexture: { value: spaFlagTex },
        uTime: { value: 0 },
        uFrequency: { value: 2.0 },
        uAmplitude: { value: 0.3 },
        uOpacity: { value: 0 }
      },
      transparent: true,
      side: THREE.DoubleSide
    });

    const argFlagMesh = new THREE.Mesh(flagGeo, argFlagMat);
    argFlagMesh.position.set(-7.5, 0, -5);
    scene.add(argFlagMesh);

    const spaFlagMesh = new THREE.Mesh(flagGeo, spaFlagMat);
    spaFlagMesh.position.set(7.5, 0, -5);
    scene.add(spaFlagMesh);

    // ── Scroll reveal ─────────────────────────────────────────
    ScrollTrigger.create({
      trigger: '#vs',
      start: 'top 80%',
      onEnter: () => {
        gsap.to('.vs-team-name', { opacity: 1, x: 0, stagger: 0.2, duration: 1, ease: 'power3.out' });
        gsap.to('.vs-text', { opacity: 1, scale: 1, duration: 0.8, delay: 0.4, ease: 'back.out(2)' });
        gsap.to('.vs-flag-3d-placeholder', { opacity: 1, duration: 0.8, delay: 0.6 });
        
        // Fade in 3D cloth flag simulation meshes
        gsap.to(argFlagMat.uniforms.uOpacity, { value: 1.0, duration: 0.8, delay: 0.6 });
        gsap.to(spaFlagMat.uniforms.uOpacity, { value: 1.0, duration: 0.8, delay: 0.6 });

        SoundManager.playWhistle();
      },
      once: true,
    });

    // Mouse parallax
    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      football.rotation.y = t * 0.3;
      football.rotation.x = t * 0.1;
      football.position.y = Math.sin(t * 0.5) * 0.5;
      footballMat.uniforms.uTime.value = t;
      ptMat.uniforms.uTime.value = t;

      // Update 3D cloth waving flag simulation uniforms
      argFlagMat.uniforms.uTime.value = t;
      spaFlagMat.uniforms.uTime.value = t;

      // Mouse parallax on camera
      const mx = (App.mouse.x / window.innerWidth - 0.5) * 2;
      const my = (App.mouse.y / window.innerHeight - 0.5) * 2;
      camera.position.x += (mx * 2 - camera.position.x) * 0.05;
      camera.position.y += (-my * 1 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    tick();
  },
};

// ══════════════════════════════════════════════════════════════
//  YAMAL SECTION — Spain red/gold, same interaction as Messi
// ══════════════════════════════════════════════════════════════
const YamalSection = {
  init() {
    MessiSection.setupPortrait('yamal-portrait', 'Yamal.svg', 'Spain Flag.jpg', 'spain');
    MessiSection.setupScrollReveal('#yamal', '.player-tag', '.player-name', '.player-goat', '.player-bio', '.player-stats');
    MessiSection.setupStatsCounter('#yamal');
    MessiSection.setupParticleField('yamal-particles', 0xC60B1E);
  },
};

// ══════════════════════════════════════════════════════════════
//  TIMELINE SECTION — Horizontal scroll
// ══════════════════════════════════════════════════════════════
const TimelineSection = {
  init() {
    const track = document.querySelector('.timeline-track');
    if (!track) return;

    ScrollTrigger.create({
      trigger: '#timeline',
      start: 'top top',
      end: () => `+=${track.scrollWidth - window.innerWidth + 200}`,
      pin: '.timeline-sticky',
      scrub: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        gsap.set(track, {
          x: -(track.scrollWidth - window.innerWidth) * self.progress,
        });
      }
    });

    // Card reveal
    document.querySelectorAll('.timeline-card').forEach((card, i) => {
      ScrollTrigger.create({
        trigger: card,
        containerAnimation: ScrollTrigger.getById('timeline-scroll'),
        start: 'left 80%',
        onEnter: () => {
          gsap.from(card, { y: 40, opacity: 0, duration: 0.6, ease: 'power3.out' });
        },
        once: true,
      });
    });
  },
};

// ══════════════════════════════════════════════════════════════
//  TROPHY SECTION — Gold 3D trophy with god rays
// ══════════════════════════════════════════════════════════════
const TrophySection = {
  init() {
    const canvas = document.getElementById('trophy-canvas');
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050300);
    scene.fog = new THREE.FogExp2(0x050300, 0.015);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
    camera.position.set(0, 4, 20);

    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });

    const trophy = this.buildTrophy(scene);

    // ── God Rays (volumetric) ─────────────────────────────────
    this.addGodRays(scene);

    // ── Particle Halo ─────────────────────────────────────────
    const count = 800;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const op = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 4 + Math.random() * 8;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 3;
      pos[i * 3 + 2] = r * Math.cos(phi);
      const gold = new THREE.Color(0xFFD700);
      col[i * 3] = gold.r; col[i * 3 + 1] = gold.g; col[i * 3 + 2] = gold.b;
      sz[i] = Math.random() * 2 + 0.5;
      op[i] = Math.random() * 0.7 + 0.2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(op, 1));
    const ptMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.particleVertex,
      fragmentShader: SHADERS.particleFragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, ptMat);
    scene.add(pts);

    // Lighting
    scene.add(new THREE.AmbientLight(0x332200, 0.5));
    const topLight = new THREE.SpotLight(0xFFD700, 5, 80, Math.PI / 8, 0.5);
    topLight.position.set(0, 30, 10);
    topLight.target.position.set(0, 0, 0);
    scene.add(topLight, topLight.target);

    // Orbit on scroll
    ScrollTrigger.create({
      trigger: '#trophy',
      start: 'top top',
      end: 'bottom top',
      scrub: 1,
      pin: true,
      onUpdate: (self) => {
        const p = self.progress;
        camera.position.x = Math.sin(p * Math.PI * 2) * 15;
        camera.position.z = Math.cos(p * Math.PI * 2) * 15 + 5;
        camera.position.y = 4 + p * 3;
        camera.lookAt(0, 2, 0);
      }
    });

    // Text reveal
    ScrollTrigger.create({
      trigger: '#trophy',
      start: 'top 70%',
      onEnter: () => {
        gsap.to('.trophy-text', { opacity: 1, y: 0, duration: 1 });
      },
      once: true,
    });

    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      if (trophy) {
        trophy.rotation.y = t * 0.3;
        trophy.children.forEach(c => {
          if (c.material && c.material.uniforms) {
            c.material.uniforms.uTime.value = t;
          }
        });
      }
      ptMat.uniforms.uTime.value = t;
      pts.rotation.y = t * 0.05;
      renderer.render(scene, camera);
    };
    tick();
  },

  buildTrophy(scene) {
    const group = new THREE.Group();
    const trophyMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.trophyVertex,
      fragmentShader: SHADERS.trophyFragment,
      uniforms: {
        uTime: { value: 0 },
        uCamPos: { value: new THREE.Vector3(0, 4, 20) },
      },
    });

    // Base disc
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2, 0.4, 32), trophyMat.clone());
    base.position.y = -4;
    group.add(base);

    // Stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.8, 2.5, 16), trophyMat.clone());
    stem.position.y = -2.5;
    group.add(stem);

    // World (globe)
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 32), trophyMat.clone());
    globe.position.y = -0.5;
    group.add(globe);

    // Torso taper
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.2, 1.5, 16), trophyMat.clone());
    torso.position.y = 1.0;
    group.add(torso);

    // Cup
    const cupPoints = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.4, 0.2),
      new THREE.Vector2(0.7, 0.6),
      new THREE.Vector2(1.0, 1.2),
      new THREE.Vector2(1.3, 2.0),
      new THREE.Vector2(1.5, 2.8),
      new THREE.Vector2(1.6, 3.4),
      new THREE.Vector2(1.5, 3.8),
      new THREE.Vector2(1.2, 4.0),
    ];
    const cupGeo = new THREE.LatheGeometry(cupPoints, 32);
    const cup = new THREE.Mesh(cupGeo, trophyMat.clone());
    cup.position.y = 2;
    group.add(cup);

    scene.add(group);
    return group;
  },

  addGodRays(scene) {
    // Vertical light shafts using transparent planes
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const geo = new THREE.PlaneGeometry(0.3, 20);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xFFD700,
        transparent: true,
        opacity: 0.03,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const plane = new THREE.Mesh(geo, mat);
      plane.position.set(Math.cos(angle) * 0.5, 8, Math.sin(angle) * 0.5);
      plane.rotation.z = angle;
      plane.rotation.y = angle;
      scene.add(plane);

      gsap.to(mat, {
        opacity: 0.08,
        duration: 2 + Math.random() * 2,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        delay: Math.random() * 2,
      });
    }
  },
};

// ══════════════════════════════════════════════════════════════
//  PREDICTION ARENA — 3D pitch, ball click animation
// ══════════════════════════════════════════════════════════════
const PredictionSection = {
  votes: { argentina: 56, spain: 44 },
  totalVotes: 100,
  hasVoted: false,

  init() {
    this.setupPitchCanvas();
    this.setupButtons();
    this.setupScrollReveal();
    this.initConfetti();
  },

  setupPitchCanvas() {
    const canvas = document.getElementById('prediction-canvas');
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.Fog(0x000000, 30, 80);

    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 12, 25);
    camera.lookAt(0, 0, 0);

    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });

    // ── Football Pitch ─────────────────────────────────────
    const pitchGeo = new THREE.PlaneGeometry(60, 40, 1, 1);
    const pitchMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.pitchVertex,
      fragmentShader: SHADERS.pitchFragment,
      uniforms: { uTime: { value: 0 } },
    });
    const pitch = new THREE.Mesh(pitchGeo, pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    scene.add(pitch);

    // ── Pitch Markings (white lines) ──────────────────────
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 0.5, transparent: true });
    // Center circle
    const circleGeo = new THREE.RingGeometry(4.8, 5, 64);
    const circle = new THREE.Mesh(circleGeo, lineMat);
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = 0.01;
    scene.add(circle);
    // Center dot
    const dotGeo = new THREE.CircleGeometry(0.2, 16);
    const dot = new THREE.Mesh(dotGeo, lineMat);
    dot.rotation.x = -Math.PI / 2;
    dot.position.y = 0.01;
    scene.add(dot);
    // Halfway line
    const halfGeo = new THREE.PlaneGeometry(0.1, 40);
    const halfLine = new THREE.Mesh(halfGeo, lineMat);
    halfLine.rotation.x = -Math.PI / 2;
    halfLine.position.y = 0.01;
    scene.add(halfLine);
    // Boundary lines
    const borderGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(58, 38));
    const borderLine = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 0.4, transparent: true }));
    borderLine.rotation.x = -Math.PI / 2;
    borderLine.position.y = 0.01;
    scene.add(borderLine);

    // ── Goals ─────────────────────────────────────────────
    [-29, 29].forEach((x) => {
      const goalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true, opacity: 0.4, transparent: true });
      const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const post2 = post1.clone();
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      crossbar.rotation.z = Math.PI / 2;
      post1.position.set(x, 1.2, 1.8);
      post2.position.set(x, 1.2, -1.8);
      crossbar.position.set(x, 2.4, 0);
      scene.add(post1, post2, crossbar);
    });

    // ── Stadium Lights ────────────────────────────────────
    const stadLightPositions = [[-20, 15, -15], [20, 15, -15], [-20, 15, 15], [20, 15, 15]];
    stadLightPositions.forEach(([lx, ly, lz]) => {
      const light = new THREE.SpotLight(0xfff5e0, 2, 80, Math.PI / 6, 0.5);
      light.position.set(lx, ly, lz);
      light.target.position.set(0, 0, 0);
      light.castShadow = true;
      scene.add(light, light.target);
      // Fixture
      const fix = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffee }));
      fix.position.set(lx, ly, lz);
      scene.add(fix);
    });
    scene.add(new THREE.AmbientLight(0x111111, 1));

    // ── Football (cursor animation target) ────────────────
    const footballGeo = new THREE.IcosahedronGeometry(0.4, 2);
    const footballMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.footballVertex,
      fragmentShader: SHADERS.footballFragment,
      uniforms: { uTime: { value: 0 }, uLightDir: { value: new THREE.Vector3(1, 1, 0.5) } },
    });
    const ball = new THREE.Mesh(footballGeo, footballMat);
    ball.position.set(0, 0.4, 0);
    ball.castShadow = true;
    scene.add(ball);
    this.ball = ball;
    this.scene = scene;
    this.camera = camera;

    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      pitchMat.uniforms.uTime.value = t;
      footballMat.uniforms.uTime.value = t;
      ball.rotation.x = t;
      ball.rotation.z = t * 0.7;
      ball.position.y = 0.4 + Math.sin(t) * 0.1;

      // Camera sway
      camera.position.x += (App.mouse.x / window.innerWidth - 0.5) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    tick();

    this.renderer = renderer;
    this.camera = camera;
  },

  setupButtons() {
    const argBtn = document.getElementById('predict-argentina');
    const spaBtn = document.getElementById('predict-spain');
    if (!argBtn || !spaBtn) return;

    argBtn.addEventListener('click', () => this.castVote('argentina'));
    spaBtn.addEventListener('click', () => this.castVote('spain'));
  },

  castVote(team) {
    if (this.hasVoted) return;
    this.hasVoted = true;
    SoundManager.playClick();

    // Animate ball flying into goal
    if (this.ball && this.scene && this.camera) {
      const targetX = team === 'argentina' ? 29 : -29;
      gsap.to(this.ball.position, {
        x: targetX, y: 2, z: 0,
        duration: 1.2,
        ease: 'power2.in',
        onComplete: () => {
          SoundManager.playGoalCelebration();
          this.launchConfetti();
          SoundManager.playFireworks();
          this.updateScoreboard(team);
          document.getElementById('social')?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }

    // Update votes
    this.votes[team] += Math.floor(Math.random() * 20 + 5);
    this.totalVotes += Math.floor(Math.random() * 20 + 5);

    gsap.to('.prediction-scoreboard', { opacity: 1, duration: 0.5, delay: 0.5 });
  },

  updateScoreboard(winner) {
    const total = this.votes.argentina + this.votes.spain;
    const argPct = Math.round((this.votes.argentina / total) * 100);
    const spaPct = 100 - argPct;

    const argEl = document.getElementById('score-argentina-pct');
    const spaEl = document.getElementById('score-spain-pct');
    const argBar = document.getElementById('score-argentina-bar');
    const spaBar = document.getElementById('score-spain-bar');

    if (argEl) gsap.to({ val: 0 }, { val: argPct, duration: 2, ease: 'power2.out', onUpdate: function () { argEl.textContent = Math.round(this.targets()[0].val) + '%'; } });
    if (spaEl) gsap.to({ val: 0 }, { val: spaPct, duration: 2, ease: 'power2.out', onUpdate: function () { spaEl.textContent = Math.round(this.targets()[0].val) + '%'; } });
    if (argBar) gsap.to(argBar, { width: argPct + '%', duration: 2, ease: 'power2.out' });
    if (spaBar) gsap.to(spaBar, { width: spaPct + '%', duration: 2, ease: 'power2.out' });

    // Show social section
    setTimeout(() => {
      const confirmed = document.querySelector('.social-confirmed');
      const sub = document.querySelector('.social-sub');
      const btns = document.querySelector('.social-buttons');
      if (confirmed) gsap.to(confirmed, { opacity: 1, y: 0, duration: 1 });
      if (sub) gsap.to(sub, { opacity: 1, duration: 0.8, delay: 0.4 });
      if (btns) gsap.to(btns, { opacity: 1, duration: 0.8, delay: 0.8 });
    }, 2000);
  },

  initConfetti() {
    this.confettiCanvas = document.getElementById('confetti-canvas');
    if (!this.confettiCanvas) return;
    this.confettiCtx = this.confettiCanvas.getContext('2d');
    this.confettiCanvas.width = window.innerWidth;
    this.confettiCanvas.height = window.innerHeight;
    window.addEventListener('resize', () => {
      this.confettiCanvas.width = window.innerWidth;
      this.confettiCanvas.height = window.innerHeight;
    });
    this.confettiPieces = [];
  },

  launchConfetti() {
    const colors = ['#74ACDF', '#C60B1E', '#FFD700', '#FFFFFF', '#F1BF00'];
    for (let i = 0; i < 200; i++) {
      this.confettiPieces.push({
        x: Math.random() * window.innerWidth,
        y: -20 - Math.random() * 100,
        w: Math.random() * 10 + 4,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 6,
        vy: Math.random() * 4 + 2,
        rot: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 0.2,
        alpha: 1,
      });
    }
    this.animateConfetti();
  },

  animateConfetti() {
    if (!this.confettiCtx || !this.confettiPieces.length) return;
    const ctx = this.confettiCtx;
    ctx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);

    this.confettiPieces = this.confettiPieces.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.rotV;
      if (p.y > this.confettiCanvas.height) p.alpha -= 0.05;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();

      return p.alpha > 0;
    });

    if (this.confettiPieces.length > 0) {
      requestAnimationFrame(() => this.animateConfetti());
    }
  },

  setupScrollReveal() {
    ScrollTrigger.create({
      trigger: '#prediction',
      start: 'top 80%',
      onEnter: () => {
        gsap.from('.prediction-title', { y: 40, opacity: 0, duration: 1, ease: 'power3.out' });
        gsap.from('.predict-btn', { scale: 0.8, opacity: 0, stagger: 0.2, duration: 0.8, delay: 0.4, ease: 'back.out(2)' });
        SoundManager.playCrowdSwell();
      },
      once: true,
    });
  },
};

// ══════════════════════════════════════════════════════════════
//  FINALE SECTION — Stadium inside football zoom-out
// ══════════════════════════════════════════════════════════════
const FinaleSection = {
  init() {
    const canvas = document.getElementById('finale-canvas');
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 0, 5);

    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });

    // ── Stars ─────────────────────────────────────────────
    const starCount = 2000;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starSz = new Float32Array(starCount);
    const starOp = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 2000;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 2000;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 2000 - 100;
      starCol[i * 3] = 1; starCol[i * 3 + 1] = 1; starCol[i * 3 + 2] = 1;
      starSz[i] = Math.random() * 1.5;
      starOp[i] = Math.random();
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSz, 1));
    starGeo.setAttribute('aOpacity', new THREE.BufferAttribute(starOp, 1));
    const starMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.particleVertex,
      fragmentShader: SHADERS.particleFragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // ── Giant Football ────────────────────────────────────
    const bigBall = new THREE.IcosahedronGeometry(8, 3);
    const ballMat = new THREE.ShaderMaterial({
      vertexShader: SHADERS.footballVertex,
      fragmentShader: SHADERS.footballFragment,
      uniforms: { uTime: { value: 0 }, uLightDir: { value: new THREE.Vector3(1, 1, 0.5) } },
    });
    const bigFootball = new THREE.Mesh(bigBall, ballMat);
    bigFootball.position.set(0, 0, -100);
    scene.add(bigFootball);
    this.bigFootball = bigFootball;

    // Lights
    scene.add(new THREE.AmbientLight(0x222222, 1));
    const spotlight = new THREE.SpotLight(0xffffff, 5, 300, Math.PI / 8, 0.5);
    spotlight.position.set(20, 40, 30);
    scene.add(spotlight);

    // ── Firework Particles ────────────────────────────────
    this.fireworkParticles = [];
    this.fwScene = scene;

    // ── Scroll trigger ────────────────────────────────────
    ScrollTrigger.create({
      trigger: '#finale',
      start: 'top 80%',
      onEnter: () => {
        // Zoom-out reveal
        gsap.to(camera.position, {
          z: 60,
          duration: 3,
          ease: 'power2.inOut',
          onComplete: () => {
            // Show finale text
            gsap.to('.finale-text', { opacity: 1, y: 0, duration: 1.5, ease: 'power3.out' });
            // Launch fireworks
            this.launchFinaleFireworks(scene);
            SoundManager.playFireworks();
          }
        });
      },
      once: true,
    });

    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      starMat.uniforms.uTime.value = t;
      ballMat.uniforms.uTime.value = t;
      if (bigFootball) {
        bigFootball.rotation.y = t * 0.1;
        bigFootball.rotation.x = t * 0.05;
      }
      renderer.render(scene, camera);
    };
    tick();
  },

  launchFinaleFireworks(scene) {
    const colors = [0xFFD700, 0x74ACDF, 0xC60B1E, 0xFF69B4, 0x00FF88];
    for (let fw = 0; fw < 8; fw++) {
      setTimeout(() => {
        const origin = new THREE.Vector3(
          (Math.random() - 0.5) * 40,
          (Math.random() - 0.5) * 20 + 5,
          -80,
        );
        const count = 150;
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const sz = new Float32Array(count);
        const op = new Float32Array(count);
        const c = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);
        for (let i = 0; i < count; i++) {
          pos[i * 3] = origin.x; pos[i * 3 + 1] = origin.y; pos[i * 3 + 2] = origin.z;
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
          sz[i] = Math.random() * 3 + 1;
          op[i] = 1;
        }
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
        geo.setAttribute('aOpacity', new THREE.BufferAttribute(op, 1));
        const mat = new THREE.ShaderMaterial({
          vertexShader: SHADERS.particleVertex,
          fragmentShader: SHADERS.particleFragment,
          uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        });
        const pts = new THREE.Points(geo, mat);
        scene.add(pts);

        // Animate particles outward
        const velocities = Array.from({ length: count }, () => ({
          x: (Math.random() - 0.5) * 0.5,
          y: (Math.random() - 0.5) * 0.5,
          z: (Math.random() - 0.5) * 0.5,
        }));

        let frame = 0;
        const animFw = () => {
          frame++;
          for (let i = 0; i < count; i++) {
            pos[i * 3] += velocities[i].x;
            pos[i * 3 + 1] += velocities[i].y - frame * 0.001;
            pos[i * 3 + 2] += velocities[i].z;
            op[i] = Math.max(0, 1 - frame / 80);
          }
          geo.attributes.position.needsUpdate = true;
          geo.attributes.aOpacity.needsUpdate = true;
          if (frame < 80) requestAnimationFrame(animFw);
          else scene.remove(pts);
        };
        animFw();
      }, fw * 500 + Math.random() * 300);
    }
  },
};

// ══════════════════════════════════════════════════════════════
//  FOOTBALL CURSOR
// ══════════════════════════════════════════════════════════════
const FootballCursor = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  targetX: window.innerWidth / 2,
  targetY: window.innerHeight / 2,
  rotation: 0,
  scale: 1,
  canvas: null,
  ctx: null,
  size: 32,

  init() {
    this.canvas = document.getElementById('cursor-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    });

    window.addEventListener('mousemove', (e) => {
      this.targetX = e.clientX;
      this.targetY = e.clientY;
    });

    document.addEventListener('mousedown', () => {
      gsap.to(this, { scale: 0.6, duration: 0.1, ease: 'power2.in' });
    });

    document.addEventListener('mouseup', () => {
      gsap.to(this, { scale: 1.2, duration: 0.15, ease: 'back.out(3)', onComplete: () => {
        gsap.to(this, { scale: 1, duration: 0.2 });
      }});
    });

    this.animate();
  },

  animate() {
    const tick = () => {
      requestAnimationFrame(tick);
      const speed = 0.12;
      this.x += (this.targetX - this.x) * speed;
      this.y += (this.targetY - this.y) * speed;

      const vx = App.mouse.vx;
      const vy = App.mouse.vy;
      const velocity = Math.sqrt(vx * vx + vy * vy);
      this.rotation += (velocity * 0.5 + 1) * 0.05;

      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.draw();
    };
    tick();
  },

  draw() {
    const ctx = this.ctx;
    const s = this.size * this.scale;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);

    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    // White base
    ctx.beginPath();
    ctx.arc(0, 0, this.size, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Black hex patches (simplified football pattern)
    ctx.fillStyle = '#111111';
    ctx.shadowBlur = 0;
    // Center pentagon
    this.drawPolygon(ctx, 0, 0, this.size * 0.35, 5, this.rotation * 0.5);
    // Surrounding patches
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const r = this.size * 0.65;
      this.drawPolygon(ctx, Math.cos(angle) * r, Math.sin(angle) * r, this.size * 0.28, 5, angle);
    }

    // Subtle shine
    const grad = ctx.createRadialGradient(-this.size * 0.3, -this.size * 0.3, 0, 0, 0, this.size);
    grad.addColorStop(0, 'rgba(255,255,255,0.4)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(0, 0, this.size, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.restore();
  },

  drawPolygon(ctx, cx, cy, r, sides, startAngle = 0) {
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const angle = startAngle + (i / sides) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
      else ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    }
    ctx.fill();
  },
};

// ── Start cursor ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  FootballCursor.init();
});
