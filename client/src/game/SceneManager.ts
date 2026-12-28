import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MapId } from '../../../shared/types';
import type { GraphicsQuality, HomeThemeId } from '../storage';

export type CameraMode = 'menu' | 'wardrobe' | 'gameplay' | 'podium';
export type WorldBiome = 'tropical' | 'volcano' | 'stadium' | 'cyber' | 'desert' | 'aurora' | 'urban';

interface BiomePalette {
  bg: string;
  fog: string;
  fogDensity: number;
  zenith: string;
  midSky: string;
  horizon: string;
  warmGlow: string;
  sunDir: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  oceanDeep: string;
  oceanShallow: string;
  showClouds: boolean;
  showIslands: boolean;
  showBalloons: boolean;
}

const BIOME_PALETTES: Record<WorldBiome, BiomePalette> = {
  tropical: {
    bg: '#9ed0fa',
    fog: '#c6e3fb',
    fogDensity: 0.0034,
    zenith: '#1354b8',
    midSky: '#63aef7',
    horizon: '#dceeff',
    warmGlow: '#ffeed8',
    sunDir: [0.42, 0.48, -0.76],
    sunColor: '#fff5e0',
    sunIntensity: 1.65,
    hemiSky: '#f0f8ff',
    hemiGround: '#5b82ad',
    hemiIntensity: 1.05,
    rimColor: '#93c5fd',
    oceanDeep: '#1d5e9f',
    oceanShallow: '#3b90cf',
    showClouds: true,
    showIslands: true,
    showBalloons: true,
  },
  volcano: {
    bg: '#2b1019',
    fog: '#5e1d1e',
    fogDensity: 0.0042,
    zenith: '#1a0a18',
    midSky: '#6e1d26',
    horizon: '#f97316',
    warmGlow: '#fde047',
    sunDir: [0.22, 0.24, -0.94],
    sunColor: '#ff9e64',
    sunIntensity: 1.55,
    hemiSky: '#fca5a5',
    hemiGround: '#7c2d12',
    hemiIntensity: 0.95,
    rimColor: '#f97316',
    oceanDeep: '#991b1b',
    oceanShallow: '#fb923c',
    showClouds: false,
    showIslands: false,
    showBalloons: false,
  },
  stadium: {
    bg: '#f59e0b',
    fog: '#fed7aa',
    fogDensity: 0.0028,
    zenith: '#1e3a8a',
    midSky: '#fb7185',
    horizon: '#fde68a',
    warmGlow: '#fff7ed',
    sunDir: [-0.38, 0.26, -0.88],
    sunColor: '#ffe0a8',
    sunIntensity: 1.75,
    hemiSky: '#ffedd5',
    hemiGround: '#475569',
    hemiIntensity: 1.05,
    rimColor: '#fb923c',
    oceanDeep: '#1e3a8a',
    oceanShallow: '#0ea5e9',
    showClouds: true,
    showIslands: false,
    showBalloons: false,
  },
  cyber: {
    bg: '#090d22',
    fog: '#14193a',
    fogDensity: 0.0044,
    zenith: '#050817',
    midSky: '#1e1b4b',
    horizon: '#6d28d9',
    warmGlow: '#38bdf8',
    sunDir: [0.15, 0.32, -0.92],
    sunColor: '#a5f3fc',
    sunIntensity: 1.35,
    hemiSky: '#818cf8',
    hemiGround: '#0f172a',
    hemiIntensity: 0.95,
    rimColor: '#ec4899',
    oceanDeep: '#090d22',
    oceanShallow: '#1e1b4b',
    showClouds: false,
    showIslands: false,
    showBalloons: false,
  },
  desert: {
    bg: '#fde68a',
    fog: '#fef3c7',
    fogDensity: 0.0032,
    zenith: '#0284c7',
    midSky: '#f472b6',
    horizon: '#fef08a',
    warmGlow: '#fffbeb',
    sunDir: [0.35, 0.44, -0.82],
    sunColor: '#fff4cc',
    sunIntensity: 1.7,
    hemiSky: '#fef9c3',
    hemiGround: '#d97706',
    hemiIntensity: 1.1,
    rimColor: '#fb7185',
    oceanDeep: '#b45309',
    oceanShallow: '#f59e0b',
    showClouds: true,
    showIslands: false,
    showBalloons: false,
  },
  aurora: {
    bg: '#0f2942',
    fog: '#254e70',
    fogDensity: 0.0032,
    zenith: '#0f172a',
    midSky: '#0e7490',
    horizon: '#a5f3fc',
    warmGlow: '#6ee7b7',
    sunDir: [-0.28, 0.42, -0.86],
    sunColor: '#e0f2fe',
    sunIntensity: 1.5,
    hemiSky: '#bae6fd',
    hemiGround: '#334155',
    hemiIntensity: 1.05,
    rimColor: '#34d399',
    oceanDeep: '#0c4a6e',
    oceanShallow: '#22d3ee',
    showClouds: true,
    showIslands: false,
    showBalloons: false,
  },
  urban: {
    bg: '#93c5fd',
    fog: '#dbeafe',
    fogDensity: 0.0042,
    zenith: '#1d4ed8',
    midSky: '#60a5fa',
    horizon: '#eff6ff',
    warmGlow: '#fff7ed',
    sunDir: [0.46, 0.54, -0.7],
    sunColor: '#fffbeb',
    sunIntensity: 1.85,
    hemiSky: '#f8fafc',
    hemiGround: '#64748b',
    hemiIntensity: 1.15,
    rimColor: '#93c5fd',
    oceanDeep: '#334155',
    oceanShallow: '#475569',
    showClouds: true,
    showIslands: false,
    showBalloons: false,
  },
};

export function getBiomeForMap(mapId: MapId | 'menu'): WorldBiome {
  if (mapId === 'crush_escape') return 'volcano';
  if (mapId === 'kart_gp') return 'stadium';
  if (mapId === 'laser_highway' || mapId === 'block_dash' || mapId === 'laser_ring') return 'cyber';
  if (mapId === 'red_light') return 'desert';
  if (mapId === 'sky_parkour' || mapId === 'glass_bridge') return 'aurora';
  return 'tropical';
}

interface AnimatedBiomeProp {
  obj: THREE.Object3D;
  kind: 'orbit' | 'rise' | 'bob' | 'spin' | 'cruise' | 'searchlight';
  speed: number;
  phase: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  range?: number;
}

export class SceneManager {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public worldGroup: THREE.Group;
  public previewGroup: THREE.Group;

  public cameraYaw = 0;
  public cameraPitch = 0.34;
  public mode: CameraMode = 'menu';

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private skyMat!: THREE.ShaderMaterial;
  private oceanMat!: THREE.ShaderMaterial;
  private envGroup = new THREE.Group();
  private islandsGroup = new THREE.Group();
  private cloudsGroup = new THREE.Group();
  private balloonsGroup = new THREE.Group();
  private biomePropsGroup = new THREE.Group();
  private currentBiome: WorldBiome = 'cyber';
  private homeTheme: HomeThemeId = 'cyber';
  private texCache = new Map<string, THREE.CanvasTexture>();
  private pedestalAccentMat!: THREE.MeshStandardMaterial;
  private pedestalDeckMat!: THREE.MeshStandardMaterial;
  private pedestalBaseMat!: THREE.MeshStandardMaterial;

  private followTarget = new THREE.Vector3(0, 4, 12);
  private lookTarget = new THREE.Vector3(0, 1, 0);
  private currentLookAt = new THREE.Vector3(0, 0.96, 0);
  private parallaxX = 0;
  private parallaxY = 0;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private clouds: { obj: THREE.Group; speed: number }[] = [];
  private balloons: { obj: THREE.Group; baseY: number; phase: number; speed: number }[] = [];
  private dioramaFloaters: { obj: THREE.Object3D; baseY: number; phase: number; speed: number }[] = [];
  private biomeAnimators: AnimatedBiomeProp[] = [];
  private baseGameplayFov = 56;
  private targetFov = 42;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9ed0fa');
    this.scene.fog = new THREE.FogExp2('#c6e3fb', 0.0034);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 700);
    this.worldGroup = new THREE.Group();
    this.previewGroup = new THREE.Group();
    this.envGroup.add(this.islandsGroup, this.cloudsGroup, this.balloonsGroup, this.biomePropsGroup);
    this.scene.add(this.envGroup, this.worldGroup, this.previewGroup);

    this.setupRealisticSkyDome();
    this.setupLighting();
    this.setupRealisticHorizonWorld();
    this.setupClouds();
    this.setupSkyBalloons();
    this.setupPreviewStage();
    this.camera.position.set(0, 1.56, 3.85);
    this.currentLookAt.set(0, 1.08, 0);
    this.camera.lookAt(this.currentLookAt);

    window.addEventListener('resize', this.onResize);
  }

  public setMenuParallax(nx: number, ny: number): void {
    this.targetParallaxX = THREE.MathUtils.clamp(nx, -1, 1);
    this.targetParallaxY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public setHomeTheme(theme: HomeThemeId): void {
    this.homeTheme = theme;
    this.applyPedestalTheme(theme);
    if (this.mode === 'menu' || this.mode === 'wardrobe' || this.mode === 'podium') {
      this.setWorldTheme('menu');
    }
  }

  private applyPedestalTheme(theme: HomeThemeId): void {
    if (!this.pedestalAccentMat) return;
    if (theme === 'cyber') {
      this.pedestalBaseMat.color.set('#0f172a');
      this.pedestalDeckMat.color.set('#1e293b');
      this.pedestalAccentMat.color.set('#22d3ee');
      this.pedestalAccentMat.emissive.set('#06b6d4');
      this.pedestalAccentMat.emissiveIntensity = 1.1;
    } else if (theme === 'urban') {
      this.pedestalBaseMat.color.set('#334155');
      this.pedestalDeckMat.color.set('#f8fafc');
      this.pedestalAccentMat.color.set('#f97316');
      this.pedestalAccentMat.emissive.set('#ea580c');
      this.pedestalAccentMat.emissiveIntensity = 0.35;
    } else {
      this.pedestalBaseMat.color.set('#1e293b');
      this.pedestalDeckMat.color.set('#ffffff');
      this.pedestalAccentMat.color.set('#f59e0b');
      this.pedestalAccentMat.emissive.set('#d97706');
      this.pedestalAccentMat.emissiveIntensity = 0.55;
    }
  }

  public setWorldTheme(mapId: MapId | 'menu'): void {
    const biome: WorldBiome = mapId === 'menu' ? this.homeTheme : getBiomeForMap(mapId);
    if (biome === this.currentBiome && this.biomePropsGroup.children.length > 0) return;
    this.currentBiome = biome;

    const p = BIOME_PALETTES[biome];
    (this.scene.background as THREE.Color).set(p.bg);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.set(p.fog);
    fog.density = p.fogDensity;

    this.skyMat.uniforms.uZenith.value.set(p.zenith);
    this.skyMat.uniforms.uMidSky.value.set(p.midSky);
    this.skyMat.uniforms.uHorizon.value.set(p.horizon);
    this.skyMat.uniforms.uWarmGlow.value.set(p.warmGlow);
    this.skyMat.uniforms.uSunDir.value.set(...p.sunDir).normalize();

    this.oceanMat.uniforms.uDeepColor.value.set(p.oceanDeep);
    this.oceanMat.uniforms.uShallowColor.value.set(p.oceanShallow);
    this.oceanMat.uniforms.uFogColor.value.set(p.fog);

    this.sunLight.color.set(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.hemiLight.color.set(p.hemiSky);
    this.hemiLight.groundColor.set(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.rimLight.color.set(p.rimColor);

    this.cloudsGroup.visible = p.showClouds;
    this.islandsGroup.visible = p.showIslands;
    this.balloonsGroup.visible = p.showBalloons;

    this.rebuildBiomeScenery(biome);
  }

  private getCachedTexture(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture {
    const existing = this.texCache.get(key);
    if (existing) return existing;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    this.texCache.set(key, tex);
    return tex;
  }

  private getUrbanFacadeTex(variant: number): THREE.CanvasTexture {
    return this.getCachedTexture(`urban-facade-${variant}`, 256, 512, (ctx, w, h) => {
      const bases = ['#dce3ec', '#cbd5e1', '#e5e0d8', '#b8c4d4'];
      const glassTones = ['#5b8fb9', '#4a7ba7', '#6899c2', '#3d6991'];
      const base = bases[variant % bases.length];
      const glass = glassTones[variant % glassTones.length];
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural panel seams
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Detailed recessed window grid with mullions & subtle sky reflections
      const cols = 6;
      const rows = 14;
      const padX = 10;
      const padY = 12;
      const cellW = (w - padX * 2) / cols;
      const cellH = (h - padY * 2) / rows;
      for (let r = 0; r < rows; r++) {
        // Spandrel ledge shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.fillRect(0, padY + r * cellH - 3, w, 3);
        for (let c = 0; c < cols; c++) {
          const x = padX + c * cellW + 4;
          const y = padY + r * cellH + 4;
          const ww = cellW - 8;
          const wh = cellH - 10;
          const seed = (r * 13 + c * 7 + variant * 17) % 11;

          // Window recess frame
          ctx.fillStyle = '#334155';
          ctx.fillRect(x - 1.5, y - 1.5, ww + 3, wh + 3);

          // Glass fill with sky/warm interior variation
          const grad = ctx.createLinearGradient(x, y, x, y + wh);
          if (seed === 0 || seed === 4) {
            grad.addColorStop(0, '#fef3c7');
            grad.addColorStop(1, '#d97706');
          } else if (seed === 2) {
            grad.addColorStop(0, '#bae6fd');
            grad.addColorStop(1, glass);
          } else {
            grad.addColorStop(0, '#93c5fd');
            grad.addColorStop(0.45, glass);
            grad.addColorStop(1, '#1e3a5f');
          }
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, ww, wh);

          // Diagonal glass reflection highlight
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fillRect(x + 2, y + 2, ww * 0.4, wh * 0.28);

          // Window mullion
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.fillRect(x + ww * 0.5 - 0.5, y, 1, wh);
        }
      }
    });
  }

  private getCyberFacadeTex(variant: number): THREE.CanvasTexture {
    return this.getCachedTexture(`cyber-facade-${variant}`, 256, 512, (ctx, w, h) => {
      const accents = ['#22d3ee', '#ec4899', '#a855f7', '#38bdf8', '#facc15'];
      const accent = accents[variant % accents.length];
      const accent2 = accents[(variant + 2) % accents.length];

      ctx.fillStyle = '#0a1024';
      ctx.fillRect(0, 0, w, h);

      // Metallic architectural panel grooves
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Micro-window matrix with lit neon office clusters
      const cols = 8;
      const rows = 20;
      const cellW = w / cols;
      const cellH = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const seed = (r * 19 + c * 11 + variant * 23) % 17;
          const x = c * cellW + 4;
          const y = r * cellH + 5;
          const ww = cellW - 8;
          const wh = cellH - 10;
          if (seed < 4) {
            ctx.fillStyle = accent;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(x, y, ww, wh);
            ctx.globalAlpha = 1;
          } else if (seed === 5) {
            ctx.fillStyle = accent2;
            ctx.globalAlpha = 0.72;
            ctx.fillRect(x, y, ww, wh);
            ctx.globalAlpha = 1;
          } else if (seed < 9) {
            ctx.fillStyle = '#1d3557';
            ctx.fillRect(x, y, ww, wh);
          } else {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(x, y, ww, wh);
          }
        }
      }

      // Horizontal glowing circuit accent bands
      ctx.fillStyle = accent;
      ctx.fillRect(0, 62, w, 4);
      ctx.fillRect(0, 254, w, 4);
      ctx.fillStyle = accent2;
      ctx.fillRect(0, 412, w, 3);
    });
  }

  private getCyberBillboardTex(variant: number): THREE.CanvasTexture {
    return this.getCachedTexture(`cyber-billboard-${variant}`, 512, 256, (ctx, w, h) => {
      const themes = [
        { bg: '#0b122b', border: '#22d3ee', title: 'RUSH', sub: 'NEO DISTRICT 09', accent: '#ec4899' },
        { bg: '#160c2e', border: '#ec4899', title: 'TURBO', sub: 'CYBER GP ARENA', accent: '#facc15' },
        { bg: '#091829', border: '#38bdf8', title: 'HYPER', sub: 'SKYLINE EXPRESS', accent: '#22d3ee' },
      ];
      const t = themes[variant % themes.length];
      ctx.fillStyle = t.bg;
      ctx.fillRect(0, 0, w, h);

      // Scanlines
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

      // Outer neon frame
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      // Accent bar
      ctx.fillStyle = t.accent;
      ctx.fillRect(32, 34, 140, 12);

      // Bold headline
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 92px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(t.title, 32, 152);

      ctx.fillStyle = t.border;
      ctx.font = 'bold 30px monospace';
      ctx.fillText(t.sub, 34, 206);
    });
  }

  private getRoadTex(): THREE.CanvasTexture {
    return this.getCachedTexture('urban-road', 512, 512, (ctx, w, h) => {
      // Asphalt base with aggregate texture
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(x, y, 2, 2);
      }
      // Subtle tire wear bands
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0, 115, w, 46);
      ctx.fillRect(0, 350, w, 46);

      // Double yellow center line
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, h / 2 - 9, w, 5);
      ctx.fillRect(0, h / 2 + 4, w, 5);

      // Crisp white edge lines
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 26, w, 6);
      ctx.fillRect(0, h - 32, w, 6);

      // Dashed lane dividers
      for (let x = 20; x < w; x += 96) {
        ctx.fillRect(x, 140, 48, 5);
        ctx.fillRect(x, h - 145, 48, 5);
      }
    }, 6, 1);
  }

  private getTurfTex(): THREE.CanvasTexture {
    return this.getCachedTexture('stadium-turf', 512, 512, (ctx, w, h) => {
      // Mowed stadium grass stripes
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#15803d';
        ctx.fillRect(0, i * (h / 16), w, h / 16);
      }
      // Fine grass noise
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect((i * 89) % w, (i * 151) % h, 2, 2);
      }
      // Crisp white pitch lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.beginPath();
      ctx.moveTo(24, h / 2);
      ctx.lineTo(w - 24, h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 64, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  private getStadiumCrowdTex(variant: number): THREE.CanvasTexture {
    return this.getCachedTexture(`stadium-crowd-${variant}`, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, h);
      const colors = ['#ef4444', '#facc15', '#38bdf8', '#f8fafc', '#22c55e', '#f97316'];
      for (let row = 0; row < 8; row++) {
        const y = row * 16;
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, y + 12, w, 4);
        for (let col = 0; col < 32; col++) {
          if (col === 15 || col === 16) continue; // concrete stair aisle
          const x = col * 8 + 1;
          ctx.fillStyle = colors[(row * 7 + col * 5 + variant * 3) % colors.length];
          ctx.fillRect(x, y + 3, 5, 8);
        }
      }
      // Concrete stairs
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(15 * 8, 0, 16, h);
    });
  }

  private getJumbotronTex(): THREE.CanvasTexture {
    return this.getCachedTexture('stadium-jumbotron', 512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0b132b';
      ctx.fillRect(0, 0, w, h);

      // Glowing stadium header bar
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, w, 44);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHAMPIONSHIP LIVE', w / 2, 31);

      // Main title
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText('rushGuy!', w / 2, 134);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('GRAND ARENA · 10 GAMES', w / 2, 184);

      // Bottom LED status strip
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(48, 214, w - 96, 14);
    });
  }

  private clearGroupDisposing(grp: THREE.Group): void {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    }
  }

  private rebuildBiomeScenery(biome: WorldBiome): void {
    this.clearGroupDisposing(this.biomePropsGroup);
    this.biomeAnimators = [];

    if (biome === 'volcano') {
      // Towering smoking volcano cones encircling the lava sea
      const rockMat = new THREE.MeshStandardMaterial({ color: '#27171c', roughness: 0.92 });
      const lavaMat = new THREE.MeshStandardMaterial({
        color: '#fb923c',
        emissive: '#ef4444',
        emissiveIntensity: 1.5,
      });
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 + 0.15;
        const dist = 135 + (i % 3) * 35;
        const h = 42 + (i % 4) * 16;
        const cone = new THREE.Group();
        cone.position.set(Math.cos(angle) * dist, -34, -120 + Math.sin(angle) * dist);
        const mtn = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 3) * 8, h, 7), rockMat);
        mtn.position.y = h * 0.48;
        const crater = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 4.2, 2, 10), lavaMat);
        crater.position.y = h * 0.92;
        cone.add(mtn, crater);
        this.biomePropsGroup.add(cone);
      }

      // Floating rising fiery volcanic embers all around the corridor!
      const emberGeo = new THREE.OctahedronGeometry(0.42);
      const emberMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
      for (let i = 0; i < 42; i++) {
        const ember = new THREE.Mesh(emberGeo, emberMat);
        const bx = (Math.random() - 0.5) * 90;
        const by = -18 + Math.random() * 44;
        const bz = 10 - Math.random() * 280;
        ember.position.set(bx, by, bz);
        this.biomePropsGroup.add(ember);
        this.biomeAnimators.push({
          obj: ember,
          kind: 'rise',
          speed: 3.5 + Math.random() * 4.5,
          phase: Math.random() * 6,
          baseX: bx,
          baseY: by,
          baseZ: bz,
        });
      }
      return;
    }

    if (biome === 'stadium') {
      // Giant animated Grand Prix Blimp cruising overhead!
      const blimp = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.SphereGeometry(9, 18, 14),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 })
      );
      hull.scale.set(2.3, 0.88, 0.88);
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(8.1, 8.1, 9, 18),
        new THREE.MeshStandardMaterial({ color: '#ff6b00', emissive: '#ea580c', emissiveIntensity: 0.3 })
      );
      stripe.rotation.z = Math.PI / 2;
      const gondola = new THREE.Mesh(
        new THREE.BoxGeometry(6, 2.4, 2.6),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 })
      );
      gondola.position.y = -8.6;
      blimp.add(hull, stripe, gondola);
      blimp.position.set(-60, 48, -160);
      this.biomePropsGroup.add(blimp);
      this.biomeAnimators.push({
        obj: blimp,
        kind: 'cruise',
        speed: 8.5,
        phase: 0,
        baseX: -120,
        baseY: 48,
        baseZ: -160,
        range: 240,
      });

      // Towering Stadium Floodlight Pylons + Distant Grandstands along the 360m racing skyline
      const pylonMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 });
      const lampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      const standMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
      const bannerColors = ['#ef4444', '#facc15', '#38bdf8', '#10b981'];

      for (let z = -20; z >= -340; z -= 64) {
        for (const side of [-1, 1]) {
          const px = side * 38;
          const tower = new THREE.Group();
          tower.position.set(px, -8, z);
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 34, 8), pylonMat);
          mast.position.y = 17;
          const head = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 2.2), pylonMat);
          head.position.set(-side * 2, 34, 0);
          head.rotation.y = side * 0.4;
          const lights = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.4, 0.3), lampMat);
          lights.position.set(-side * 2, 34, side > 0 ? 1.2 : -1.2);
          tower.add(mast, head, lights);
          this.biomePropsGroup.add(tower);

          // Colorful stadium floating grandstand!
          const stand = new THREE.Group();
          stand.position.set(side * 34, 2.5, z - 28);
          const deck = new THREE.Mesh(new THREE.BoxGeometry(8, 3.4, 24), standMat);
          const trim = new THREE.Mesh(
            new THREE.BoxGeometry(8.4, 0.7, 24.4),
            new THREE.MeshStandardMaterial({
              color: bannerColors[Math.abs(z) % bannerColors.length],
              emissive: bannerColors[Math.abs(z) % bannerColors.length],
              emissiveIntensity: 0.25,
            })
          );
          trim.position.y = 1.8;
          stand.add(deck, trim);
          this.biomePropsGroup.add(stand);
        }
      }

      // Detailed Curved Multi-Tier Stadium Bowl + Mowed Turf + Giant Jumbotron + Roof Truss
      const bowlConcrete = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72 });
      const darkSteel = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.65 });
      const turfTex = this.getTurfTex();
      const turf = new THREE.Mesh(
        new THREE.CylinderGeometry(42, 42, 1.0, 48),
        new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.85 })
      );
      turf.position.set(0, -2.0, -14);
      this.biomePropsGroup.add(turf);

      // Running track outer ring around the turf
      const trackRing = new THREE.Mesh(
        new THREE.RingGeometry(21, 25.5, 48),
        new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.78, side: THREE.DoubleSide })
      );
      trackRing.rotation.x = -Math.PI / 2;
      trackRing.position.set(0, -1.46, -12);
      this.biomePropsGroup.add(trackRing);

      // Textured 3-Tier Curved Seating Bowl with Crowd & Concrete Stair Aisles
      const crowdMats = [0, 1, 2].map(
        (v) => new THREE.MeshStandardMaterial({ map: this.getStadiumCrowdTex(v), roughness: 0.7 })
      );
      for (let tier = 0; tier < 3; tier++) {
        const radius = 22.5 + tier * 5.6;
        const yPos = 0.1 + tier * 3.4;
        const segCount = 16;
        for (let i = 0; i < segCount; i++) {
          const angle = -Math.PI * 0.92 + (i / (segCount - 1)) * (Math.PI * 0.84);
          const bowlSeg = new THREE.Group();
          bowlSeg.position.set(Math.cos(angle) * radius, yPos, -6 + Math.sin(angle) * radius);
          bowlSeg.rotation.y = -angle - Math.PI / 2;

          const base = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.2, 4.8), bowlConcrete);
          const crowdTier = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.4, 3.6), crowdMats[(i + tier) % 3]);
          crowdTier.position.set(0, 1.35, -0.35);
          crowdTier.rotation.x = 0.28;
          const fascia = new THREE.Mesh(
            new THREE.BoxGeometry(7.7, 0.45, 0.25),
            new THREE.MeshStandardMaterial({
              color: bannerColors[(i + tier) % bannerColors.length],
              emissive: bannerColors[(i + tier) % bannerColors.length],
              emissiveIntensity: 0.25,
            })
          );
          fascia.position.set(0, 0.9, 2.45);
          bowlSeg.add(base, crowdTier, fascia);
          this.biomePropsGroup.add(bowlSeg);
        }
      }

      // Giant Illuminated Central Stadium Jumbotron Scoreboard framed cleanly inside camera view!
      const jumbotron = new THREE.Group();
      jumbotron.position.set(0, 7.6, -35.5);
      const jbFrame = new THREE.Mesh(new THREE.BoxGeometry(14.8, 6.8, 1.2), darkSteel);
      const jbScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(13.8, 5.9),
        new THREE.MeshBasicMaterial({ map: this.getJumbotronTex() })
      );
      jbScreen.position.z = 0.65;
      const jbPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 8.5, 8), darkSteel);
      jbPostL.position.set(-5.2, -6.5, 0);
      const jbPostR = jbPostL.clone();
      jbPostR.position.x = 5.2;
      jumbotron.add(jbFrame, jbScreen, jbPostL, jbPostR);
      this.biomePropsGroup.add(jumbotron);

      // Twin Curved Steel Roof Trusses + Overhead Stadium Spotlights framed cleanly in view
      const stadiumArch = new THREE.Mesh(
        new THREE.TorusGeometry(24, 0.65, 10, 48, Math.PI),
        darkSteel
      );
      stadiumArch.position.set(0, 2.5, -27);
      const stadiumArchRear = new THREE.Mesh(
        new THREE.TorusGeometry(27, 0.5, 10, 48, Math.PI),
        pylonMat
      );
      stadiumArchRear.position.set(0, 3.2, -31);
      this.biomePropsGroup.add(stadiumArch, stadiumArchRear);

      // Stadium Roof Floodlight Pods along the arch
      for (let i = -3; i <= 3; i++) {
        const a = Math.PI * 0.5 + i * 0.26;
        const fx = Math.cos(a) * 24;
        const fy = 2.5 + Math.sin(a) * 24;
        const pod = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.1), darkSteel);
        pod.position.set(fx, fy - 0.55, -26.2);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 0.2), lampMat);
        glow.position.set(fx, fy - 0.55, -25.6);
        this.biomePropsGroup.add(pod, glow);
      }
      return;
    }

    if (biome === 'urban') {
      // High-Detail Realistic Sunlit Downtown Metropolis — Textured Skyscrapers, Crosswalk Avenue, Props & Detailed Vehicles
      const roadTex = this.getRoadTex();
      const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85, metalness: 0.05 });
      const asphaltBaseMat = new THREE.MeshStandardMaterial({ color: '#2d3748', roughness: 0.9 });
      const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#d8dee9', roughness: 0.8 });
      const curbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.75 });
      const roofDark = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });
      const metalDark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.65 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.92 });
      const leafMat1 = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.74 });
      const awningColors = ['#ef4444', '#2563eb', '#f59e0b', '#0d9488'];

      // Base city ground + textured multi-lane avenue
      const ground = new THREE.Mesh(new THREE.BoxGeometry(200, 1.2, 200), asphaltBaseMat);
      ground.position.set(0, -1.65, -45);
      this.biomePropsGroup.add(ground);

      const avenue = new THREE.Mesh(new THREE.PlaneGeometry(160, 11.5), roadMat);
      avenue.rotation.x = -Math.PI / 2;
      avenue.position.set(0, -1.02, -10.8);
      this.biomePropsGroup.add(avenue);

      // Crisp Zebra Crosswalk right behind the character stage
      const zebraMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      for (let z = -6.8; z >= -14.8; z -= 1.35) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 0.62), zebraMat);
        stripe.position.set(0, -1.0, z);
        this.biomePropsGroup.add(stripe);
      }

      // Raised Sidewalk + Concrete Curbstone
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(170, 0.34, 14), sidewalkMat);
      sidewalk.position.set(0, -0.88, -23.5);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(170, 0.38, 0.55), curbMat);
      curb.position.set(0, -0.86, -16.6);
      this.biomePropsGroup.add(sidewalk, curb);

      // Pre-build 4 distinct architectural facade materials with procedural window grids
      const facadeMats = [0, 1, 2, 3].map(
        (v) =>
          new THREE.MeshStandardMaterial({
            map: this.getUrbanFacadeTex(v),
            roughness: 0.32,
            metalness: 0.25,
          })
      );

      // Dense Packed Downtown Skyscrapers with Architectural Setbacks, Cornices, Storefronts & Rooftop Mechanicals
      for (let i = 0; i < 40; i++) {
        const row = i < 14 ? 0 : i < 27 ? 1 : 2;
        const colIdx = row === 0 ? i : row === 1 ? i - 14 : i - 27;
        const xSpread = (colIdx - 6.5) * (row === 0 ? 7.8 : row === 1 ? 10.6 : 14.0);
        const zPos = row === 0 ? -24.5 - (colIdx % 2) * 3.8 : row === 1 ? -44 - (colIdx % 3) * 6 : -72 - (colIdx % 3) * 9;
        const xPos = Math.abs(xSpread) < 4.0 && row === 0 ? xSpread + (xSpread >= 0 ? 5.2 : -5.2) : xSpread;

        const w = 5.8 + (i % 4) * 1.35;
        const d = 5.4 + ((i + 1) % 3) * 1.5;
        const h = (row === 0 ? 19 : row === 1 ? 34 : 50) + ((i * 7) % 5) * 7.2;

        const bldg = new THREE.Group();
        bldg.position.set(xPos, -1.0, zPos);

        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMats[i % facadeMats.length]);
        body.position.y = h / 2;
        bldg.add(body);

        // Architectural concrete cornice & mid-tower belt ledge
        const topCornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.7, d + 0.45), curbMat);
        topCornice.position.y = h - 0.35;
        bldg.add(topCornice);

        if (h > 24) {
          const setbackH = 5.5 + (i % 3) * 2.5;
          const upperTier = new THREE.Mesh(
            new THREE.BoxGeometry(w * 0.72, setbackH, d * 0.72),
            facadeMats[(i + 1) % facadeMats.length]
          );
          upperTier.position.y = h + setbackH / 2;
          bldg.add(upperTier);

          // Rooftop radio mast / antenna on tall towers
          if (i % 2 === 0) {
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 6.5, 6), metalDark);
            mast.position.y = h + setbackH + 3.2;
            const beacon = new THREE.Mesh(
              new THREE.SphereGeometry(0.22, 8, 8),
              new THREE.MeshBasicMaterial({ color: '#ef4444' })
            );
            beacon.position.y = h + setbackH + 6.5;
            bldg.add(mast, beacon);
          }
        } else {
          // Rooftop HVAC unit + water tank silhouette
          const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.38, 1.3, d * 0.38), roofDark);
          hvac.position.set(-w * 0.15, h + 0.65, 0);
          bldg.add(hvac);
        }

        // Front-row ground floor storefront canopy/awning
        if (row === 0) {
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(w * 0.85, 0.35, 1.4),
            new THREE.MeshStandardMaterial({ color: awningColors[i % awningColors.length], roughness: 0.55 })
          );
          awning.position.set(0, 3.2, d / 2 + 0.55);
          awning.rotation.x = 0.25;
          bldg.add(awning);
        }

        this.biomePropsGroup.add(bldg);
      }

      // Detailed Curbside Trees, Arched Streetlamps & Traffic Lights
      for (let i = -5; i <= 5; i++) {
        if (i === 0) continue;
        const tx = i * 7.0;
        const tree = new THREE.Group();
        tree.position.set(tx, -0.7, -17.8);
        const planter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 1.5), curbMat);
        planter.position.y = 0.16;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.3, 8), trunkMat);
        trunk.position.y = 1.25;
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), leafMat1);
        c1.position.set(0, 2.9, 0);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), leafMat2);
        c2.position.set(0.65, 3.25, 0.3);
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 10, 8), leafMat1);
        c3.position.set(-0.62, 3.05, -0.25);
        tree.add(planter, trunk, c1, c2, c3);
        this.biomePropsGroup.add(tree);

        if (Math.abs(i) % 2 === 1) {
          // Arched modern streetlamp
          const lamp = new THREE.Group();
          lamp.position.set(tx + 3.2, -0.72, -16.8);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.4, 8), metalDark);
          pole.position.y = 2.7;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.6), metalDark);
          arm.position.set(0, 5.3, 0.75);
          const head = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.16, 0.65),
            new THREE.MeshBasicMaterial({ color: '#fef3c7' })
          );
          head.position.set(0, 5.2, 1.45);
          lamp.add(pole, arm, head);
          this.biomePropsGroup.add(lamp);
        }
      }

      // Twin Detailed Traffic Lights flanking the crosswalk
      for (const side of [-1, 1]) {
        const tl = new THREE.Group();
        tl.position.set(side * 4.4, -0.72, -16.5);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.4, 8), metalDark);
        post.position.y = 2.2;
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.42), metalDark);
        housing.position.set(0, 4.1, 0.1);
        const red = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
        red.position.set(0, 4.45, 0.3);
        const yel = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: '#facc15' }));
        yel.position.set(0, 4.1, 0.3);
        const grn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
        grn.position.set(0, 3.75, 0.3);
        tl.add(post, housing, red, yel, grn);
        this.biomePropsGroup.add(tl);
      }

      // Detailed Multi-Part 3D Cars & City Buses (Wheels, Hubcaps, Windshields, Headlights & Taillights!)
      const carColors = ['#dc2626', '#f59e0b', '#2563eb', '#059669', '#f8fafc', '#334155'];
      const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });
      const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.25 });
      const glassMat = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.12, metalness: 0.6 });
      const headLightMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      const tailLightMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

      for (let i = 0; i < 8; i++) {
        const car = new THREE.Group();
        const isBus = i % 3 === 0;
        const col = carColors[i % carColors.length];
        const paintMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.35 });

        const len = isBus ? 5.2 : 2.9;
        const hBody = isBus ? 1.55 : 0.68;
        const wid = isBus ? 1.6 : 1.35;

        const chassis = new THREE.Mesh(new THREE.BoxGeometry(len, hBody, wid), paintMat);
        chassis.position.y = isBus ? 1.12 : 0.62;
        car.add(chassis);

        if (isBus) {
          const winStrip = new THREE.Mesh(new THREE.BoxGeometry(len - 0.3, 0.58, wid + 0.06), glassMat);
          winStrip.position.y = 1.42;
          const roofAC = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 1.0), curbMat);
          roofAC.position.y = 2.0;
          car.add(winStrip, roofAC);
        } else {
          const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, wid - 0.14), paintMat);
          cabin.position.set(-0.12, 1.16, 0);
          const windows = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, wid - 0.06), glassMat);
          windows.position.set(-0.12, 1.16, 0);
          car.add(cabin, windows);
        }

        // 4 Wheels + Silver Hubcaps
        const wheelOffsets = isBus
          ? [[-1.65, 0.42, wid / 2], [1.65, 0.42, wid / 2], [-1.65, 0.42, -wid / 2], [1.65, 0.42, -wid / 2]]
          : [[-0.9, 0.34, wid / 2], [0.9, 0.34, wid / 2], [-0.9, 0.34, -wid / 2], [0.9, 0.34, -wid / 2]];
        for (const [wx, wy, wz] of wheelOffsets) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(isBus ? 0.4 : 0.32, isBus ? 0.4 : 0.32, 0.22, 12), tireMat);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wx, wy, wz);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(isBus ? 0.22 : 0.18, isBus ? 0.22 : 0.18, 0.24, 10), rimMat);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(wx, wy, wz);
          car.add(wheel, rim);
        }

        // Headlights & Taillights
        for (const zOff of [-wid * 0.32, wid * 0.32]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.24), headLightMat);
          hl.position.set(len / 2 + 0.02, isBus ? 0.72 : 0.64, zOff);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.24), tailLightMat);
          tl.position.set(-len / 2 - 0.02, isBus ? 0.72 : 0.64, zOff);
          car.add(hl, tl);
        }

        const laneZ = i % 2 === 0 ? -8.4 : -13.1;
        car.position.set(-70, -1.0, laneZ);
        this.biomePropsGroup.add(car);
        this.biomeAnimators.push({
          obj: car,
          kind: 'cruise',
          speed: (i % 2 === 0 ? 11 : 14) + (i % 3) * 2,
          phase: i * 19,
          baseX: -75,
          baseY: -1.0,
          baseZ: laneZ,
          range: 150,
        });
      }
      return;
    }

    if (biome === 'cyber') {
      // High-Detail Realistic Futuristic 3D Cyberpunk Metropolis (Textured Lit Facades, Holographic Billboards, Sleek Hover-Cars)
      const darkMetal = new THREE.MeshStandardMaterial({ color: '#0c1326', roughness: 0.36, metalness: 0.68 });
      const midMetal = new THREE.MeshStandardMaterial({ color: '#16213e', roughness: 0.32, metalness: 0.6 });
      const neonColors = ['#22d3ee', '#ec4899', '#a855f7', '#facc15', '#38bdf8'];
      const cyberFacadeMats = [0, 1, 2, 3, 4].map((v) => {
        const tex = this.getCyberFacadeTex(v);
        return new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.65,
          roughness: 0.28,
          metalness: 0.55,
        });
      });
      const billboardMats = [0, 1, 2].map(
        (v) =>
          new THREE.MeshBasicMaterial({
            map: this.getCyberBillboardTex(v),
            transparent: true,
            opacity: 0.92,
          })
      );

      // Near + Mid + Far Detailed Cyberpunk Megastructures
      for (let i = 0; i < 34; i++) {
        const isFrontArc = i < 16;
        const angle = isFrontArc
          ? -Math.PI * 0.88 + (i / 15) * (Math.PI * 0.76)
          : (i / 18) * Math.PI * 2;
        const dist = isFrontArc ? 25 + (i % 4) * 14 : 74 + (i % 4) * 24;
        const bx = Math.cos(angle) * dist;
        const bz = isFrontArc ? -16 + Math.sin(angle) * dist : -80 + Math.sin(angle) * dist;
        const h = isFrontArc ? 28 + (i % 5) * 12 : 48 + (i % 5) * 18;
        const w = isFrontArc ? 5.8 + (i % 3) * 2.8 : 11 + (i % 3) * 5;
        const d = isFrontArc ? 5.8 + ((i + 1) % 3) * 2.4 : 11 + ((i + 1) % 3) * 4;
        const col = neonColors[i % neonColors.length];
        const col2 = neonColors[(i + 2) % neonColors.length];

        const tower = new THREE.Group();
        tower.position.set(bx, -26, bz);

        const body = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          cyberFacadeMats[i % cyberFacadeMats.length]
        );
        body.position.y = h / 2;
        tower.add(body);

        // Architectural crown setback + glowing vertical corner ribs
        const crownH = 4.2 + (i % 3) * 2;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, crownH, d * 0.68), darkMetal);
        crown.position.y = h + crownH / 2;
        const crownEdge = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.72, 0.35, d * 0.72),
          new THREE.MeshBasicMaterial({ color: col })
        );
        crownEdge.position.y = h + crownH;
        tower.add(crown, crownEdge);

        // Rooftop spire + glowing beacon
        if (i % 2 === 0) {
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.4, 10, 6), midMetal);
          spire.position.y = h + crownH + 5;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8), new THREE.MeshBasicMaterial({ color: col2 }));
          tip.position.y = h + crownH + 10.1;
          tower.add(spire, tip);
        }

        // Textured Holographic Cyber Billboards on front-arc towers
        if (isFrontArc && i % 2 === 1) {
          const bW = Math.max(5.4, w * 0.92);
          const bH = bW * 0.5;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.3, bH + 0.3, 0.25), darkMetal);
          frame.position.set(0, h * 0.72, d * 0.54);
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(bW, bH), billboardMats[i % billboardMats.length]);
          screen.position.set(0, h * 0.72, d * 0.54 + 0.16);
          tower.add(frame, screen);
        }

        this.biomePropsGroup.add(tower);
      }

      // Elevated Neon Monorail Sky-Bridges with Support Pillars
      for (const bz of [-28, -56]) {
        const bridge = new THREE.Group();
        bridge.position.set(0, bz === -28 ? -2.2 : 6.5, bz);
        const deck = new THREE.Mesh(new THREE.BoxGeometry(120, 1.2, 4.4), darkMetal);
        const underGlow = new THREE.Mesh(
          new THREE.BoxGeometry(120, 0.22, 1.4),
          new THREE.MeshBasicMaterial({ color: bz === -28 ? '#22d3ee' : '#ec4899' })
        );
        underGlow.position.y = -0.68;
        const railL = new THREE.Mesh(
          new THREE.BoxGeometry(120, 0.28, 0.28),
          new THREE.MeshBasicMaterial({ color: bz === -28 ? '#22d3ee' : '#ec4899' })
        );
        railL.position.set(0, 0.72, 2.05);
        const railR = railL.clone();
        railR.position.z = -2.05;
        bridge.add(deck, underGlow, railL, railR);

        for (let px = -42; px <= 42; px += 28) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 26, 2.2), midMetal);
          pillar.position.set(px, -13.5, 0);
          bridge.add(pillar);
        }
        this.biomePropsGroup.add(bridge);
      }

      // Sweeping Cyberpunk Sky Searchlights
      for (let i = 0; i < 6; i++) {
        const beamPivot = new THREE.Group();
        const bx = (i % 2 === 0 ? -1 : 1) * (18 + i * 7);
        const bz = -24 - i * 16;
        beamPivot.position.set(bx, -16, bz);
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 2.8, 78, 10, 1, true),
          new THREE.MeshBasicMaterial({
            color: neonColors[i % neonColors.length],
            transparent: true,
            opacity: 0.11,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        beam.position.y = 39;
        beamPivot.add(beam);
        this.biomePropsGroup.add(beamPivot);
        this.biomeAnimators.push({
          obj: beamPivot,
          kind: 'searchlight',
          speed: 0.45 + (i % 3) * 0.18,
          phase: i * 1.3,
          baseX: bx,
          baseY: -16,
          baseZ: bz,
        });
      }

      // Sleek Multi-Part Futuristic Cyberpunk Hover-Cars (Aero Hull, Tinted Canopy, Twin Thrusters & Underglow!)
      const canopyMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.1, metalness: 0.85 });
      for (let i = 0; i < 14; i++) {
        const car = new THREE.Group();
        const col = neonColors[i % neonColors.length];
        const neonMat = new THREE.MeshBasicMaterial({ color: col });

        const hull = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.48, 1.28), darkMetal);
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 1.06), midMetal);
        nose.position.set(1.65, -0.06, 0);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 0.92), canopyMat);
        canopy.position.set(0.1, 0.34, 0);
        const underGlow = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.36), neonMat);
        underGlow.position.y = -0.26;
        const thrusterL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.3, 8), neonMat);
        thrusterL.rotation.z = Math.PI / 2;
        thrusterL.position.set(-1.62, 0, 0.38);
        const thrusterR = thrusterL.clone();
        thrusterR.position.z = -0.38;
        car.add(hull, nose, canopy, underGlow, thrusterL, thrusterR);

        const by = -0.8 + (i % 5) * 4.0;
        const bz = -18 - i * 6.5;
        car.position.set(-75, by, bz);
        this.biomePropsGroup.add(car);
        this.biomeAnimators.push({
          obj: car,
          kind: 'cruise',
          speed: 14 + (i % 4) * 5,
          phase: i * 18,
          baseX: -85,
          baseY: by,
          baseZ: bz,
          range: 170,
        });
      }
      return;
    }

    if (biome === 'desert') {
      // Sculpted Desert Mesas + Rotating Giant Playground Geometric Totems (○ △ □)!
      const mesaMat = new THREE.MeshStandardMaterial({ color: '#c26a3b', roughness: 0.9 });
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const dist = 125 + (i % 3) * 32;
        const h = 26 + (i % 4) * 10;
        const mesa = new THREE.Mesh(new THREE.CylinderGeometry(16, 28, h, 7), mesaMat);
        mesa.position.set(Math.cos(angle) * dist, -34 + h / 2, -90 + Math.sin(angle) * dist);
        this.biomePropsGroup.add(mesa);
      }

      const totemColors = ['#ec4899', '#facc15', '#10b981'];
      for (let i = 0; i < 6; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: totemColors[i % 3],
          emissive: totemColors[i % 3],
          emissiveIntensity: 0.25,
          roughness: 0.35,
        });
        const shape =
          i % 3 === 0
            ? new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.85, 12, 28), mat)
            : i % 3 === 1
              ? new THREE.Mesh(new THREE.ConeGeometry(4.5, 7.5, 3), mat)
              : new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.2, 1.4), mat);
        const bx = (i % 2 === 0 ? -1 : 1) * (28 + (i % 3) * 8);
        const by = 16 + (i % 3) * 6;
        const bz = -28 - i * 28;
        shape.position.set(bx, by, bz);
        this.biomePropsGroup.add(shape);
        this.biomeAnimators.push({ obj: shape, kind: 'spin', speed: 0.85, phase: i, baseX: bx, baseY: by, baseZ: bz });
      }
      return;
    }

    if (biome === 'aurora') {
      // Shimmering Giant Aurora Halo Rings + Floating Sky Islands with Spinning Windmills!
      const ringColors = ['#34d399', '#38bdf8', '#a855f7'];
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(78 + i * 24, 1.3, 10, 64),
          new THREE.MeshBasicMaterial({ color: ringColors[i], transparent: true, opacity: 0.28 })
        );
        ring.rotation.x = Math.PI / 2 + (i - 1) * 0.16;
        ring.position.set(0, 42 + i * 10, -120);
        this.biomePropsGroup.add(ring);
        this.biomeAnimators.push({ obj: ring, kind: 'spin', speed: 0.15 * (i % 2 === 0 ? 1 : -1), phase: i, baseX: 0, baseY: 42 + i * 10, baseZ: -120 });
      }

      const islandRock = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
      const islandGrass = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.75 });
      const bladeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });

      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const bx = side * (32 + (i % 3) * 14);
        const by = 6 + (i % 4) * 7;
        const bz = -20 - i * 32;
        const isl = new THREE.Group();
        isl.position.set(bx, by, bz);

        const bottom = new THREE.Mesh(new THREE.ConeGeometry(8, 11, 6), islandRock);
        bottom.rotation.x = Math.PI;
        bottom.position.y = -5.5;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 7.6, 1.8, 7), islandGrass);
        isl.add(bottom, top);

        // Spinning sky-windmill on alternating floating islands!
        if (i % 2 === 0) {
          const mill = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 7, 8), bladeMat);
          mill.position.y = 4.4;
          const hub = new THREE.Group();
          hub.position.set(0, 7.0, 1.3);
          for (let b = 0; b < 4; b++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 0.18), bladeMat);
            blade.rotation.z = (b * Math.PI) / 2;
            hub.add(blade);
          }
          isl.add(mill, hub);
          this.biomeAnimators.push({ obj: hub, kind: 'spin', speed: 1.6, phase: i, baseX: 0, baseY: 7.0, baseZ: 1.3 });
        }

        this.biomePropsGroup.add(isl);
        this.biomeAnimators.push({ obj: isl, kind: 'bob', speed: 0.65, phase: i * 1.1, baseX: bx, baseY: by, baseZ: bz });
      }
    }
  }

  private setupRealisticSkyDome(): void {
    const sunDir = new THREE.Vector3(0.42, 0.48, -0.76).normalize();
    const skyGeo = new THREE.SphereGeometry(520, 32, 24);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: sunDir },
        uZenith: { value: new THREE.Color('#1354b8') },
        uMidSky: { value: new THREE.Color('#63aef7') },
        uHorizon: { value: new THREE.Color('#dceeff') },
        uWarmGlow: { value: new THREE.Color('#ffeed8') },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uWarmGlow;
        varying vec3 vDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = p * 2.04 + vec2(13.1, 7.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.28, max(0.0, h)));
          col = mix(col, uZenith, smoothstep(0.24, 0.85, max(0.0, h)));
          if (h < 0.0) {
            col = mix(uHorizon, uMidSky * 0.72, smoothstep(0.0, -0.2, h));
          }

          float sunDot = max(dot(d, uSunDir), 0.0);
          col += uWarmGlow * pow(sunDot, 5.0) * 0.36;
          col += vec3(1.0, 0.96, 0.86) * pow(sunDot, 64.0) * 0.55;
          col += vec3(1.0, 0.99, 0.95) * smoothstep(0.9985, 0.9995, sunDot) * 1.4;

          if (d.y > 0.03) {
            vec2 uv = d.xz / (d.y + 0.22);
            float n1 = fbm(uv * 1.15 + vec2(uTime * 0.012, uTime * 0.005));
            float n2 = fbm(uv * 2.4 - vec2(uTime * 0.008, 0.0));
            float clouds = smoothstep(0.48, 0.78, n1 * 0.72 + n2 * 0.35);
            float fade = smoothstep(0.03, 0.24, d.y) * smoothstep(0.95, 0.35, d.y);
            vec3 cloudCol = mix(uHorizon, vec3(1.0, 0.99, 0.97), 0.45 + 0.45 * pow(sunDot, 2.0));
            col = mix(col, cloudCol, clouds * fade * 0.48);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.envGroup.add(new THREE.Mesh(skyGeo, this.skyMat));
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight('#f0f8ff', '#5b82ad', 1.05);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff5e0', 1.65);
    this.sunLight.position.set(36, 56, -42);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 190;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.52);
    this.rimLight.position.set(-28, 20, 34);
    this.scene.add(this.rimLight);
  }

  private setupRealisticHorizonWorld(): void {
    const oceanGeo = new THREE.PlaneGeometry(1100, 1100);
    this.oceanMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color('#1d5e9f') },
        uShallowColor: { value: new THREE.Color('#3b90cf') },
        uFogColor: { value: new THREE.Color('#c6e3fb') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFogColor;
        varying vec3 vWorldPos;

        void main() {
          vec2 p = vWorldPos.xz * 0.035;
          float wave = sin(p.x * 2.1 + uTime * 0.8) * cos(p.y * 1.9 - uTime * 0.65);
          float shimmer = pow(max(0.0, sin(p.x * 6.5 - uTime * 1.4 + sin(p.y * 5.0))), 8.0);
          vec3 col = mix(uDeepColor, uShallowColor, 0.5 + 0.35 * wave);
          col += vec3(0.95, 0.98, 1.0) * shimmer * 0.22;

          float dist = length(vWorldPos.xz - vec2(0.0, -110.0));
          float fogFactor = smoothstep(140.0, 460.0, dist);
          col = mix(col, uFogColor, fogFactor);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const ocean = new THREE.Mesh(oceanGeo, this.oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, -34, -120);
    this.envGroup.add(ocean);

    const rockMat = new THREE.MeshStandardMaterial({ color: '#64798e', roughness: 0.92, metalness: 0.02 });
    const forestMat = new THREE.MeshStandardMaterial({ color: '#3b7d5e', roughness: 0.88, metalness: 0.02 });
    const snowMat = new THREE.MeshStandardMaterial({ color: '#f1f7fd', roughness: 0.78 });

    const islandRingCount = 14;
    for (let i = 0; i < islandRingCount; i++) {
      const angle = (i / islandRingCount) * Math.PI * 2 + 0.18;
      const dist = 175 + (i % 3) * 42;
      const cx = Math.cos(angle) * dist;
      const cz = -95 + Math.sin(angle) * dist;

      const island = new THREE.Group();
      island.position.set(cx, -34, cz);
      const baseRadius = 26 + (i % 4) * 11;
      const peakHeight = 28 + (i % 5) * 12;

      const base = new THREE.Mesh(new THREE.ConeGeometry(baseRadius, peakHeight, 7), rockMat);
      base.position.y = peakHeight * 0.45;
      base.rotation.y = i * 1.1;
      island.add(base);

      const hill = new THREE.Mesh(new THREE.ConeGeometry(baseRadius * 0.85, peakHeight * 0.55, 7), forestMat);
      hill.position.set(baseRadius * 0.35, peakHeight * 0.22, -baseRadius * 0.2);
      island.add(hill);

      if (peakHeight > 44) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(baseRadius * 0.34, peakHeight * 0.34, 7), snowMat);
        cap.position.y = peakHeight * 0.78;
        cap.rotation.y = i * 1.1;
        island.add(cap);
      }

      this.islandsGroup.add(island);
    }
  }

  private setupClouds(): void {
    const cloudTopMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
    const cloudBaseMat = new THREE.MeshStandardMaterial({ color: '#dce9f8', roughness: 0.98 });

    for (let i = 0; i < 22; i++) {
      const g = new THREE.Group();
      const puffs = 4 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const r = 2.8 + Math.random() * 2.6;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(r, 12, 10),
          j === 0 ? cloudBaseMat : cloudTopMat
        );
        puff.scale.set(1.25, 0.56, 1.0);
        puff.position.set((j - puffs / 2) * 2.5, (j % 2) * 0.9, (Math.random() - 0.5) * 2.4);
        g.add(puff);
      }

      const isLowSeaCloud = i < 10;
      g.position.set(
        (Math.random() - 0.5) * 240,
        isLowSeaCloud ? -20 - Math.random() * 6 : 24 + Math.random() * 24,
        20 - Math.random() * 290
      );
      this.cloudsGroup.add(g);
      this.clouds.push({ obj: g, speed: 0.35 + Math.random() * 0.45 });
    }
  }

  private setupSkyBalloons(): void {
    const palette = ['#ef4444', '#f59e0b', '#0ea5e9', '#10b981'];
    const positions = [
      { x: -48, y: 24, z: -48 },
      { x: 54, y: 30, z: -118 },
      { x: -58, y: 28, z: -175 },
      { x: 46, y: 22, z: -22 },
    ];

    positions.forEach((pos, idx) => {
      const g = new THREE.Group();
      const env = new THREE.Mesh(
        new THREE.SphereGeometry(4.2, 16, 14),
        new THREE.MeshStandardMaterial({ color: palette[idx % palette.length], roughness: 0.45 })
      );
      env.scale.y = 1.2;
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(4.1, 0.45, 8, 22),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
      );
      stripe.rotation.x = Math.PI / 2;
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.2, 1.5),
        new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 })
      );
      basket.position.y = -6.6;
      g.add(env, stripe, basket);
      g.position.set(pos.x, pos.y, pos.z);
      this.balloonsGroup.add(g);
      this.balloons.push({ obj: g, baseY: pos.y, phase: idx * 1.7, speed: 0.55 + idx * 0.08 });
    });
  }

  private setupPreviewStage(): void {
    this.pedestalBaseMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.34,
      metalness: 0.45,
    });
    const lowerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.95, 2.32, 0.48, 44),
      this.pedestalBaseMat
    );
    lowerBase.position.y = -0.42;
    lowerBase.receiveShadow = true;

    this.pedestalDeckMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.32,
      metalness: 0.35,
    });
    const upperDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.62, 0.22, 44),
      this.pedestalDeckMat
    );
    upperDeck.position.y = -0.11;
    upperDeck.receiveShadow = true;

    this.pedestalAccentMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.4,
    });
    const accentRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.54, 0.048, 12, 48),
      this.pedestalAccentMat
    );
    accentRing.rotation.x = Math.PI / 2;
    accentRing.position.y = 0.01;

    this.previewGroup.add(lowerBase, upperDeck, accentRing);
    this.applyPedestalTheme(this.homeTheme);
  }

  public applyGraphicsQuality(quality: GraphicsQuality): void {
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.clouds.forEach((c, i) => (c.obj.visible = i < 8));
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.clouds.forEach((c, i) => (c.obj.visible = i < 15));
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.clouds.forEach((c) => (c.obj.visible = true));
    }
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  public setBaseGameplayFov(fov: number): void {
    this.baseGameplayFov = THREE.MathUtils.clamp(fov, 46, 70);
    if (this.mode === 'gameplay') {
      this.targetFov = this.baseGameplayFov;
    }
  }

  public setMode(mode: CameraMode): void {
    this.mode = mode;
    this.previewGroup.visible = mode === 'menu' || mode === 'wardrobe';
    this.worldGroup.visible = mode === 'gameplay' || mode === 'podium';
    if (mode === 'gameplay') {
      this.targetFov = this.baseGameplayFov;
    }
  }

  public setDiveBoost(active: boolean): void {
    if (this.mode !== 'gameplay') return;
    this.targetFov = active ? this.baseGameplayFov + 8 : this.baseGameplayFov;
  }

  public clearWorld(): void {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    }
  }

  public update(dt: number, targetPos?: THREE.Vector3, velocity?: THREE.Vector3): void {
    const nowSec = performance.now() * 0.001;
    this.skyMat.uniforms.uTime.value = nowSec;
    this.oceanMat.uniforms.uTime.value = nowSec;

    if (this.cloudsGroup.visible) {
      for (const c of this.clouds) {
        c.obj.position.x += dt * c.speed;
        if (c.obj.position.x > 130) c.obj.position.x = -130;
      }
    }

    if (this.balloonsGroup.visible) {
      for (const b of this.balloons) {
        b.obj.position.y = b.baseY + Math.sin(nowSec * b.speed + b.phase) * 1.4;
        b.obj.rotation.y += dt * 0.12;
      }
    }

    // Animate live Biome World scenery!
    for (const item of this.biomeAnimators) {
      if (item.kind === 'rise') {
        item.obj.position.y += dt * item.speed;
        item.obj.position.x = item.baseX + Math.sin(nowSec * 1.8 + item.phase) * 2.2;
        if (item.obj.position.y > 32) item.obj.position.y = -24;
      } else if (item.kind === 'cruise') {
        const span = item.range || 240;
        item.obj.position.x = item.baseX + ((nowSec * item.speed + item.phase) % span);
      } else if (item.kind === 'spin') {
        item.obj.rotation.y += dt * item.speed;
        item.obj.rotation.z += dt * item.speed * 0.6;
      } else if (item.kind === 'bob') {
        item.obj.position.y = item.baseY + Math.sin(nowSec * item.speed + item.phase) * 1.6;
      } else if (item.kind === 'searchlight') {
        item.obj.rotation.z = Math.sin(nowSec * item.speed + item.phase) * 0.55;
        item.obj.rotation.x = Math.cos(nowSec * item.speed * 0.7 + item.phase) * 0.25;
      }
    }

    if (this.previewGroup.visible) {
      for (const f of this.dioramaFloaters) {
        f.obj.position.y = f.baseY + Math.sin(nowSec * f.speed + f.phase) * 0.22;
      }
    }

    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.targetFov, Math.min(1, dt * 8));
      this.camera.updateProjectionMatrix();
    }

    // Framerate-independent exponential damping for silky-smooth camera transitions
    const camSmooth = 1 - Math.exp(-5.8 * dt);
    const parallaxSmooth = 1 - Math.exp(-4.5 * dt);
    this.parallaxX = THREE.MathUtils.lerp(this.parallaxX, this.targetParallaxX, parallaxSmooth);
    this.parallaxY = THREE.MathUtils.lerp(this.parallaxY, this.targetParallaxY, parallaxSmooth);

    const aspect = this.camera.aspect || (window.innerWidth / Math.max(1, window.innerHeight));
    const isPortrait = aspect < 0.92;
    const isCompactMobile = window.innerWidth <= 820;

    if (this.mode === 'menu') {
      this.targetFov = isPortrait ? 48 : 42;
      const swayX = Math.sin(nowSec * 0.45) * 0.08 + this.parallaxX * 0.24;
      const swayY = Math.cos(nowSec * 0.35) * 0.03 + this.parallaxY * 0.10;
      const menuZ = isPortrait ? 3.85 + Math.min(2.4, (0.92 - aspect) * 4.4) : 3.85;
      const menuY = isPortrait ? 1.50 : 1.56;
      const lookY = isPortrait ? 0.94 : 1.08;
      this.camera.position.lerp(new THREE.Vector3(swayX, menuY + swayY, menuZ), camSmooth);
      this.currentLookAt.lerp(new THREE.Vector3(0, lookY, 0), camSmooth);
      this.camera.lookAt(this.currentLookAt);
      this.sunLight.position.set(36, 56, -42);
      this.sunLight.target.position.set(0, 0, 0);
      this.sunLight.target.updateMatrixWorld();
    } else if (this.mode === 'wardrobe') {
      this.targetFov = isPortrait ? 50 : 43;
      if (isCompactMobile) {
        const mobZ = isPortrait ? 6.15 : 3.9;
        const mobY = isPortrait ? 1.05 : 1.44;
        const mobLookY = isPortrait ? -0.22 : 0.72;
        this.camera.position.lerp(new THREE.Vector3(0, mobY, mobZ), camSmooth);
        this.currentLookAt.lerp(new THREE.Vector3(0, mobLookY, 0), camSmooth);
      } else {
        this.camera.position.lerp(new THREE.Vector3(0.72, 1.46, 3.68), camSmooth);
        this.currentLookAt.lerp(new THREE.Vector3(0.46, 0.90, 0), camSmooth);
      }
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'podium') {
      this.targetFov = isPortrait ? 52 : 46;
      const t = performance.now() * 0.00035;
      const podiumZ = isPortrait ? 8.6 : 7.2;
      this.camera.position.lerp(new THREE.Vector3(Math.sin(t) * 1.8, 2.9, podiumZ), camSmooth);
      this.currentLookAt.lerp(new THREE.Vector3(0, 1.35, 0), camSmooth);
      this.camera.lookAt(this.currentLookAt);
    } else if (this.mode === 'gameplay' && targetPos) {
      const dist = isPortrait ? 10.4 : 9.2;
      const height = (isPortrait ? 5.1 : 4.6) + this.cameraPitch * 3.0;
      const leadX = velocity ? THREE.MathUtils.clamp(velocity.x * 0.14, -1.2, 1.2) : 0;
      const leadZ = velocity ? THREE.MathUtils.clamp(velocity.z * 0.14, -1.2, 1.2) : 0;

      const desired = new THREE.Vector3(
        targetPos.x + Math.sin(this.cameraYaw) * dist,
        targetPos.y + height,
        targetPos.z + Math.cos(this.cameraYaw) * dist
      );
      const followSmooth = 1 - Math.exp(-9.5 * dt);
      const lookSmooth = 1 - Math.exp(-12.5 * dt);
      this.followTarget.lerp(desired, followSmooth);
      this.camera.position.copy(this.followTarget);

      this.lookTarget.lerp(
        new THREE.Vector3(targetPos.x + leadX, targetPos.y + 1.15, targetPos.z + leadZ),
        lookSmooth
      );
      this.currentLookAt.copy(this.lookTarget);
      this.camera.lookAt(this.lookTarget);

      this.sunLight.position.set(targetPos.x + 28, targetPos.y + 52, targetPos.z - 28);
      this.sunLight.target.position.set(targetPos.x, targetPos.y, targetPos.z);
      this.sunLight.target.updateMatrixWorld();
    }
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
