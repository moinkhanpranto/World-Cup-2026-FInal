// ============================================================
// SHADERS.JS — All GLSL shader strings for the landing page
// ============================================================

window.SHADERS = {

  // ── Particle / Point Shader ──────────────────────────────
  particleVertex: `
    attribute float aSize;
    attribute vec3 aColor;
    attribute float aOpacity;
    uniform float uTime;
    uniform float uPixelRatio;
    varying vec3 vColor;
    varying float vOpacity;
    void main() {
      vColor = aColor;
      vOpacity = aOpacity;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * uPixelRatio * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  particleFragment: `
    varying vec3 vColor;
    varying float vOpacity;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float alpha = 1.0 - smoothstep(0.3, 0.5, d);
      gl_FragColor = vec4(vColor, alpha * vOpacity);
    }
  `,

  // ── Flag Cloth Wave Shader ───────────────────────────────
  flagVertex: `
    uniform float uTime;
    uniform float uFrequency;
    uniform float uAmplitude;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 pos = position;
      float wave = sin(pos.x * uFrequency + uTime) * uAmplitude;
      wave += sin(pos.x * uFrequency * 0.5 + uTime * 1.3) * uAmplitude * 0.5;
      pos.z += wave * (uv.x);
      pos.y += sin(pos.x * uFrequency * 0.3 + uTime * 0.8) * uAmplitude * 0.3 * uv.x;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  flagFragment: `
    uniform sampler2D uTexture;
    uniform float uTime;
    uniform float uOpacity;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      vec4 color = texture2D(uTexture, uv);
      float brightness = 0.9 + sin(uv.x * 3.0 + uTime * 2.0) * 0.1;
      gl_FragColor = vec4(color.rgb * brightness, color.a * uOpacity);
    }
  `,

  // ── Face Paint / Distortion Shader ──────────────────────
  facePaintVertex: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  facePaintFragment: `
    uniform sampler2D uPlayerTex;
    uniform sampler2D uFlagTex;
    uniform float uTime;
    uniform float uHover;
    uniform vec2 uMouse;
    varying vec2 vUv;

    float noise(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv;

      // Liquid distortion when hovered
      float dist = length(uv - uMouse);
      float ripple = sin(dist * 20.0 - uTime * 3.0) * 0.01 * uHover;
      vec2 distortedUv = uv + normalize(uv - uMouse) * ripple;

      vec4 player = texture2D(uPlayerTex, distortedUv);
      vec4 flag = texture2D(uFlagTex, uv + vec2(uTime * 0.02, sin(uTime * 0.5) * 0.01));

      // Use player alpha (silhouette) as mask for flag
      float mask = player.a;
      float flagMix = uHover * mask;

      // Animated flag reveal
      vec4 result = mix(player, vec4(flag.rgb, 1.0), flagMix * 0.7);

      // Subtle glow on hover
      float glow = uHover * mask * 0.3 * (0.5 + 0.5 * sin(uTime * 4.0));
      result.rgb += glow * vec3(0.5, 0.8, 1.0);

      gl_FragColor = result;
    }
  `,

  // ── Chromatic Aberration Post-Process ───────────────────
  chromAberVertex: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  chromAberFragment: `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 offset = vec2(uStrength * (0.5 + 0.5 * sin(uTime * 0.3)));
      float r = texture2D(tDiffuse, vUv + vec2(offset.x, 0.0)).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - vec2(offset.x, 0.0)).b;
      gl_FragColor = vec4(r, g, b, 1.0);
    }
  `,

  // ── Film Grain Post-Process ──────────────────────────────
  filmGrainFragment: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uIntensity;
    varying vec2 vUv;
    float random(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      float grain = random(vUv + uTime * 0.01) * uIntensity;
      color.rgb += grain - uIntensity * 0.5;
      gl_FragColor = color;
    }
  `,

  // ── Football Hex Shader ──────────────────────────────────
  footballVertex: `
    varying vec3 vNormal;
    varying vec3 vPosition;
    uniform float uTime;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  footballFragment: `
    varying vec3 vNormal;
    varying vec3 vPosition;
    uniform float uTime;
    uniform vec3 uLightDir;

    float hexDist(vec2 p) {
      p = abs(p);
      float c = dot(p, normalize(vec2(1.0, 1.73)));
      c = max(c, p.x);
      return c;
    }

    vec2 hexCoords(vec2 uv) {
      vec2 r = vec2(1.0, 1.73);
      vec2 h = r * 0.5;
      vec2 a = mod(uv, r) - h;
      vec2 b = mod(uv - h, r) - h;
      return dot(a, a) < dot(b, b) ? a : b;
    }

    void main() {
      // Spherical UV
      float u = atan(vPosition.z, vPosition.x) / (2.0 * 3.14159) + 0.5;
      float v = asin(vPosition.y / length(vPosition)) / 3.14159 + 0.5;
      vec2 uv = vec2(u, v) * 8.0;

      vec2 hc = hexCoords(uv);
      float d = hexDist(hc);
      float hex = step(0.45, d);

      // Diffuse lighting
      float light = dot(vNormal, normalize(uLightDir)) * 0.5 + 0.5;

      vec3 blackColor = vec3(0.05, 0.05, 0.05);
      vec3 whiteColor = vec3(0.95, 0.95, 0.95);
      vec3 color = mix(blackColor, whiteColor, hex) * light;

      // Specular
      vec3 viewDir = normalize(-vPosition);
      vec3 halfDir = normalize(normalize(uLightDir) + viewDir);
      float spec = pow(max(dot(vNormal, halfDir), 0.0), 64.0) * 0.8;
      color += vec3(spec);

      gl_FragColor = vec4(color, 1.0);
    }
  `,

  // ── Trophy Metallic Shader ───────────────────────────────
  trophyVertex: `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vWorldPos;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vPosition = position;
      vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  trophyFragment: `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vWorldPos;
    uniform float uTime;
    uniform vec3 uCamPos;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(uCamPos - vWorldPos);

      // Gold base color
      vec3 goldColor = vec3(1.0, 0.84, 0.0);
      vec3 darkGold = vec3(0.6, 0.4, 0.0);

      // Fresnel
      float fresnel = pow(1.0 - dot(normal, viewDir), 3.0);

      // Animated light
      vec3 lightDir = normalize(vec3(sin(uTime * 0.5), 1.0, cos(uTime * 0.5)));
      float diffuse = dot(normal, lightDir) * 0.5 + 0.5;

      // Specular highlight
      vec3 halfDir = normalize(lightDir + viewDir);
      float spec = pow(max(dot(normal, halfDir), 0.0), 128.0);

      vec3 color = mix(darkGold, goldColor, diffuse);
      color += vec3(1.0, 0.9, 0.6) * spec * 2.0;
      color += goldColor * fresnel * 0.5;

      // God ray shimmer
      float shimmer = sin(vPosition.y * 5.0 + uTime * 2.0) * 0.05;
      color += vec3(shimmer);

      gl_FragColor = vec4(color, 1.0);
    }
  `,

  // ── Pitch Grass Shader ───────────────────────────────────
  pitchVertex: `
    varying vec2 vUv;
    varying vec3 vNormal;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  pitchFragment: `
    varying vec2 vUv;
    varying vec3 vNormal;
    uniform float uTime;

    void main() {
      // Stripe pattern
      float stripe = mod(floor(vUv.y * 12.0), 2.0);
      vec3 grassDark = vec3(0.1, 0.35, 0.1);
      vec3 grassLight = vec3(0.15, 0.45, 0.15);
      vec3 color = mix(grassDark, grassLight, stripe);

      // Fresnel edge
      float edge = 1.0 - abs(dot(vNormal, vec3(0.0, 1.0, 0.0)));
      color = mix(color, vec3(0.05, 0.2, 0.05), edge * 0.5);

      // Subtle animated shimmer
      float shimmer = sin(vUv.x * 50.0 + uTime) * 0.01 + sin(vUv.y * 50.0 + uTime * 0.7) * 0.01;
      color += shimmer;

      gl_FragColor = vec4(color, 1.0);
    }
  `,

  // ── Noise / Vignette Overlay ─────────────────────────────
  overlayFragment: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p * 0.017, vec2(14.91, 67.31))) * 45758.5453);
    }

    void main() {
      vec4 color = texture2D(tDiffuse, vUv);

      // Film grain
      float grain = (hash(vUv + uTime * 0.1) - 0.5) * 0.04;
      color.rgb += grain;

      // Vignette
      float vig = length(vUv - 0.5) * uVignette;
      vig = smoothstep(0.3, 1.0, vig);
      color.rgb *= 1.0 - vig;

      gl_FragColor = color;
    }
  `,
};
