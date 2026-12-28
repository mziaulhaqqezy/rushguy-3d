import * as THREE from 'three';
import { getMapDefinition, type UnifiedMapDef } from '../../../server/maps/mapCatalog';
import type { TrafficVehicle } from '../../../server/maps/skyDashConfig';
import type { MapId } from '../../../shared/types';
import { ObstacleSystem } from './Obstacles';

export interface ConfettiPiece {
  mesh: THREE.Mesh;
  vy: number;
  rx: number;
  ry: number;
}

function createTrackTexture(baseColor: string, stripeColor: string, chevrons = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = stripeColor;
  ctx.fillRect(14, 0, 10, 256);
  ctx.fillRect(232, 0, 10, 256);

  if (chevrons) {
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.5;
    for (let y = 44; y < 256; y += 84) {
      ctx.beginPath();
      ctx.moveTo(86, y + 24);
      ctx.lineTo(128, y);
      ctx.lineTo(170, y + 24);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConveyorTexture(color: string, reverse: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [32, 96]) {
    ctx.beginPath();
    if (!reverse) {
      ctx.moveTo(22, y + 20);
      ctx.lineTo(64, y - 10);
      ctx.lineTo(106, y + 20);
    } else {
      ctx.moveTo(22, y - 10);
      ctx.lineTo(64, y + 20);
      ctx.lineTo(106, y - 10);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlazaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#dbeafe';
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      if (((x + y) / 64) % 2 === 0) ctx.fillRect(x, y, 64, 64);
    }
  }
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 244, 244);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHighwayTexture(isKartTrack = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isKartTrack ? '#1e2436' : '#1e293b';
  ctx.fillRect(0, 0, 256, 256);

  if (isKartTrack) {
    // Red & White F1 Grand Prix racing curbs along both sides!
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.fillRect(0, y, 14, 32);
      ctx.fillRect(242, y, 14, 32);
    }
    // Center dashed white racing line
    ctx.fillStyle = '#fde047';
    for (let y = 16; y < 256; y += 48) {
      ctx.fillRect(124, y, 8, 26);
    }
  } else {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(8, 0, 8, 256);
    ctx.fillRect(240, 0, 8, 256);
    ctx.fillStyle = '#f8fafc';
    for (let y = 32; y < 256; y += 42) {
      for (let x = 28; x < 230; x += 36) {
        ctx.fillRect(x, y, 20, 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShortcutTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 22, 256);
  ctx.fillRect(234, 0, 22, 256);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 42; y < 256; y += 84) {
    ctx.beginPath();
    ctx.moveTo(76, y + 32);
    ctx.lineTo(128, y);
    ctx.lineTo(180, y + 32);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoostTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [38, 82]) {
    ctx.beginPath();
    ctx.moveTo(26, y + 22);
    ctx.lineTo(64, y - 6);
    ctx.lineTo(102, y + 22);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStripeTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = colorB;
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 144, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBlockWallMesh(v: TrafficVehicle): THREE.Group {
  const g = new THREE.Group();
  const isJumpHurdle = v.h <= 1.15;
  const stripeTex = createStripeTexture(v.color, isJumpHurdle ? '#ffffff' : '#0f172a');
  const wallMat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.3,
    metalness: 0.2,
    emissive: v.color,
    emissiveIntensity: isJumpHurdle ? 0.32 : 0.22,
  });
  const block = new THREE.Mesh(new THREE.BoxGeometry(v.w, v.h, v.d), wallMat);
  block.castShadow = true;
  block.receiveShadow = true;
  g.add(block);

  // Glowing top bar (bright cyan/gold for jumpable low bars; danger red/white frame for tall walls!)
  const neonTop = new THREE.Mesh(
    new THREE.BoxGeometry(v.w + 0.08, 0.16, v.d + 0.08),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: isJumpHurdle ? '#38bdf8' : '#fef08a',
      emissiveIntensity: isJumpHurdle ? 1.25 : 0.75,
    })
  );
  neonTop.position.y = v.h / 2 + 0.05;
  g.add(neonTop);

  // Leading front danger bumper strip facing approaching players (+Z when direction === 1)
  if (v.axis === 'z') {
    const frontStrip = new THREE.Mesh(
      new THREE.BoxGeometry(v.w * 0.96, Math.min(0.32, v.h * 0.35), 0.14),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: isJumpHurdle ? '#38bdf8' : '#ef4444',
        emissiveIntensity: 1.1,
      })
    );
    frontStrip.position.set(0, 0, (v.d / 2 + 0.06) * v.direction);
    g.add(frontStrip);
  }
  return g;
}

function buildTrafficVehicleMesh(v: TrafficVehicle): THREE.Group {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.28, metalness: 0.28 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 1.1,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.9,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(v.w, v.h * 0.56, v.d), bodyMat);
  chassis.position.y = -v.h * 0.14;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabinW = v.kind === 'bus' ? v.w * 0.86 : v.w * 0.62;
  const cabinD = v.kind === 'bus' ? v.d * 0.88 : v.d * 0.72;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, v.h * 0.44, cabinD), glassMat);
  cabin.position.y = v.h * 0.28;
  cabin.castShadow = true;
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.94, 0.08, cabinD * 0.94), trimMat);
  roof.position.y = v.h * 0.51;
  g.add(roof);

  if (v.axis === 'x') {
    const frontX = (v.w / 2 + 0.03) * v.direction;
    const backX = -frontX;
    for (const sz of [-v.d * 0.28, v.d * 0.28]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.34), headLightMat);
      hl.position.set(frontX, -0.05, sz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.34), tailLightMat);
      tl.position.set(backX, -0.05, sz);
      g.add(hl, tl);
    }
  } else {
    const frontZ = (v.d / 2 + 0.03) * v.direction;
    const backZ = -frontZ;
    for (const sx of [-v.w * 0.28, v.w * 0.28]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), headLightMat);
      hl.position.set(sx, -0.05, frontZ);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), tailLightMat);
      tl.position.set(sx, -0.05, backZ);
      g.add(hl, tl);
    }
  }

  return g;
}

export class MapBuilder {
  public confetti: ConfettiPiece[] = [];

  public buildMap(mapId: MapId, worldGroup: THREE.Group, obstacles: ObstacleSystem): void {
    obstacles.clear();
    this.confetti = [];
    const mapDef = getMapDefinition(mapId);
    this.buildUnifiedArena(mapDef, worldGroup, obstacles);
  }

  private buildUnifiedArena(mapDef: UnifiedMapDef, worldGroup: THREE.Group, obstacles: ObstacleSystem): void {
    const cpTex = createTrackTexture('#16a34a', '#bbf7d0', false);
    const finishTex = createTrackTexture('#eab308', '#fef9c3', false);
    const highwayTex = createHighwayTexture(mapDef.vehicleMode === 'kart');
    const shortcutTex = createShortcutTexture();
    const boostTex = createBoostTexture();
    const plazaTex = createPlazaTexture();
    const cautionTex = createStripeTexture('#e05a2b', '#fffdf8');

    const colorTexCache = new Map<string, THREE.CanvasTexture>();
    const getColoredTrackTex = (hex: string, chevrons: boolean): THREE.CanvasTexture => {
      const key = `${hex}_${chevrons ? 'c' : 'n'}`;
      let tex = colorTexCache.get(key);
      if (!tex) {
        tex = createTrackTexture(hex, 'rgba(15, 28, 56, 0.22)', chevrons);
        colorTexCache.set(key, tex);
      }
      return tex;
    };

    const shortcutArchesBuilt = new Set<string>();

    // 1. Static Platforms & Solid Obstacle Walls
    for (const p of mapDef.staticPlatforms) {
      let mat: THREE.MeshStandardMaterial;

      if (p.solidSides) {
        // Bold Obstacle Block / Hurdle Wall standing on the track!
        const wallTex = createStripeTexture(p.color || '#ef4444', '#0f172a');
        mat = new THREE.MeshStandardMaterial({
          map: wallTex,
          roughness: 0.35,
          metalness: 0.16,
        });
      } else {
        let topTex: THREE.CanvasTexture;
        if (mapDef.id === 'lobby_plaza' && p.id === 'lobby_main') topTex = plazaTex;
        else if (p.isFinish) topTex = finishTex;
        else if (p.isHighway) topTex = highwayTex;
        else if (p.isShortcut) topTex = shortcutTex;
        else if (p.id.startsWith('cp')) topTex = cpTex;
        else if (p.isStart) topTex = getColoredTrackTex(p.color || '#2563eb', false);
        else topTex = getColoredTrackTex(p.color || '#f7f4ee', mapDef.kind === 'race' && p.d >= 12);

        mat = new THREE.MeshStandardMaterial({
          map: topTex,
          roughness: p.isHighway ? 0.65 : 0.48,
          metalness: 0.06,
        });
      }

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mat);
      mesh.position.set(p.x, p.y, p.z);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      worldGroup.add(mesh);

      if (p.solidSides) {
        // Crisp bright top rim on block hurdles so players clearly judge jump height
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.06, 0.14, p.d + 0.06),
          new THREE.MeshStandardMaterial({
            color: p.h <= 1.5 ? '#fef08a' : '#ffffff',
            emissive: p.h <= 1.5 ? '#eab308' : '#000000',
            emissiveIntensity: p.h <= 1.5 ? 0.45 : 0,
            roughness: 0.35,
          })
        );
        cap.position.set(p.x, p.y + p.h / 2 + 0.05, p.z);
        worldGroup.add(cap);
      } else {
        const underside = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.4, p.w - 0.25), 0.32, Math.max(0.4, p.d - 0.25)),
          new THREE.MeshStandardMaterial({
            color: p.isShortcut ? '#b45309' : p.isHighway ? '#0f172a' : '#cbd5e1',
            roughness: 0.72,
          })
        );
        underside.position.set(p.x, p.y - p.h / 2 - 0.15, p.z);
        worldGroup.add(underside);
      }

      obstacles.registerStaticPlatform(p);

      if (p.isShortcut && p.shortcutId && !shortcutArchesBuilt.has(p.shortcutId)) {
        shortcutArchesBuilt.add(p.shortcutId);
        const archMat = new THREE.MeshStandardMaterial({
          color: '#facc15',
          emissive: '#ca8a04',
          emissiveIntensity: 0.32,
          roughness: 0.25,
          metalness: 0.45,
        });
        const arch = new THREE.Mesh(new THREE.TorusGeometry(Math.max(1.3, p.w * 0.56), 0.14, 8, 22, Math.PI), archMat);
        arch.position.set(p.x, p.y + p.h / 2 + 0.1, p.z + p.d / 2 - 0.8);
        worldGroup.add(arch);
      }

      if (p.isFinish) {
        const halfSpan = Math.min(9.5, p.w * 0.42);
        const pillarMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 });
        const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8.2, 14), pillarMat);
        pillarL.position.set(p.x - halfSpan, p.y + 4.5, p.z + 3.0);
        pillarL.castShadow = true;
        const pillarR = pillarL.clone();
        pillarR.position.x = p.x + halfSpan;

        const banner = new THREE.Mesh(
          new THREE.BoxGeometry(halfSpan * 2 + 1.2, 1.45, 0.7),
          new THREE.MeshStandardMaterial({ map: cautionTex, roughness: 0.38 })
        );
        banner.position.set(p.x, p.y + 8.2, p.z + 3.0);

        const sqHalf = Math.floor(halfSpan);
        for (let i = -sqHalf; i < sqHalf; i++) {
          const sq = new THREE.Mesh(
            new THREE.BoxGeometry(1.0, 0.06, 1.6),
            new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#0f172a' : '#ffffff', roughness: 0.5 })
          );
          sq.position.set(p.x + i + 0.5, p.y + p.h / 2 + 0.03, p.z + 4.0);
          worldGroup.add(sq);
        }

        worldGroup.add(pillarL, pillarR, banner);
      }
    }

    // Playable Lobby Plaza festive decorations
    if (mapDef.id === 'lobby_plaza') {
      const archMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#f59e0b',
        emissiveIntensity: 0.25,
        roughness: 0.28,
        metalness: 0.38,
      });
      const stageArch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.22, 10, 32, Math.PI), archMat);
      stageArch.position.set(0, 1.6, -8.0);
      worldGroup.add(stageArch);

      const postMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.4 });
      const orbColors = ['#38bdf8', '#facc15', '#34d399', '#f472b6'];
      [[-11, -11], [11, -11], [-11, 11], [11, 11]].forEach(([cx, cz], idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.2, 12), postMat);
        post.position.set(cx, 1.8, cz);
        post.castShadow = true;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 14, 12),
          new THREE.MeshStandardMaterial({ color: orbColors[idx], emissive: orbColors[idx], emissiveIntensity: 0.45, roughness: 0.2 })
        );
        orb.position.set(cx, 3.05, cz);
        worldGroup.add(post, orb);
      });
    }

    // 2. GIANT CHASING CRUSHER WALL (Crush Escape!)
    if (mapDef.chaserWall) {
      const cw = mapDef.chaserWall;
      const wallGroup = new THREE.Group();
      wallGroup.position.set(0, cw.height / 2 + 0.3, cw.startZ);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(cw.width, cw.height, 3.4),
        new THREE.MeshStandardMaterial({
          map: createStripeTexture('#dc2626', '#1e1b4b'),
          emissive: '#ef4444',
          emissiveIntensity: 0.45,
          roughness: 0.3,
        })
      );
      body.castShadow = true;
      wallGroup.add(body);

      // Glowing crimson laser-face bar + spinning crusher roller + warning spikes pointing toward players (-Z)!
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#facc15',
        emissiveIntensity: 1.4,
      });
      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(cw.width + 0.3, 0.72, 3.65), beaconMat);
      neonBar.position.y = cw.height / 2 - 0.4;
      wallGroup.add(neonBar);

      // Spinning giant mechanical crusher roller at ground level!
      const roller = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, cw.width, 16),
        new THREE.MeshStandardMaterial({
          map: createStripeTexture('#ff6b00', '#0f172a'),
          emissive: '#dc2626',
          emissiveIntensity: 0.4,
          roughness: 0.3,
        })
      );
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, -cw.height / 2 + 1.15, -2.05);
      wallGroup.add(roller);

      const spikeGeo = new THREE.ConeGeometry(0.7, 1.5, 6);
      const spikeMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        emissive: '#dc2626',
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      for (let sx = -cw.width / 2 + 1.5; sx <= cw.width / 2 - 1.5; sx += 2.6) {
        const spike = new THREE.Mesh(spikeGeo, spikeMat);
        spike.rotation.x = -Math.PI / 2;
        spike.position.set(sx, 0.9, -2.35);
        wallGroup.add(spike);
      }

      worldGroup.add(wallGroup);
      obstacles.chaserWall = { def: cw, group: wallGroup, roller, beaconMat, z: cw.startZ };
    }

    // 3. GIANT RED-LIGHT TRAFFIC TOWER (Lampu Merah!)
    if (mapDef.redLightEnabled) {
      const tower = new THREE.Group();
      tower.position.set(0, 0, mapDef.finishZ - 11);

      const pole = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 17, 3.2),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.3 })
      );
      pole.position.y = 8.5;
      pole.castShadow = true;
      tower.add(pole);

      const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.08 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.08 });
      const greenMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.8 });

      const bulbGeo = new THREE.SphereGeometry(1.75, 20, 16);
      const redBulb = new THREE.Mesh(bulbGeo, redMat);
      redBulb.position.set(0, 14.0, 1.5);
      const yellowBulb = new THREE.Mesh(bulbGeo, yellowMat);
      yellowBulb.position.set(0, 9.8, 1.5);
      const greenBulb = new THREE.Mesh(bulbGeo, greenMat);
      greenBulb.position.set(0, 5.6, 1.5);

      tower.add(redBulb, yellowBulb, greenBulb);
      worldGroup.add(tower);
      obstacles.redLightTower = { redMat, yellowMat, greenMat };
    }

    // 4. Checkpoint Flags
    for (const cp of mapDef.checkpoints) {
      if (cp.index === 0) continue;
      const poleMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', metalness: 0.3, roughness: 0.35 });
      const flagMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.45 });
      for (const sx of [-6.8, 6.8]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.6, 10), poleMat);
        pole.position.set(cp.spawnX + sx, cp.spawnY + 0.85, cp.z);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.78, 0.1), flagMat);
        flag.position.set(cp.spawnX + sx + (sx < 0 ? 0.75 : -0.75), cp.spawnY + 2.45, cp.z);
        worldGroup.add(pole, flag);
        obstacles.flags.push(flag);
      }
    }

    // 5. Moving Platforms
    for (const mp of mapDef.movingPlatforms) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(mp.w, mp.h, mp.d),
        new THREE.MeshStandardMaterial({ color: mp.color, roughness: 0.42, metalness: 0.08 })
      );
      mesh.position.set(mp.baseX, mp.baseY, mp.baseZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(mp.w + 0.12, 0.16, mp.d + 0.12),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
      );
      border.position.y = mp.h / 2 - 0.08;
      mesh.add(border);
      worldGroup.add(mesh);
      obstacles.movingPlatforms.push({ def: mp, mesh, x: mp.baseX, y: mp.baseY, z: mp.baseZ, vx: 0, vy: 0, vz: 0 });
    }

    // 6. Blinking Rhythm Platforms (Tower Parkour!)
    for (const bl of mapDef.blinkingPlatforms) {
      const material = new THREE.MeshStandardMaterial({
        color: bl.color,
        transparent: true,
        opacity: 0.96,
        roughness: 0.3,
        metalness: 0.12,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bl.w, bl.h, bl.d), material);
      mesh.position.set(bl.x, bl.y, bl.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const outline = new THREE.Mesh(
        new THREE.BoxGeometry(bl.w + 0.1, 0.14, bl.d + 0.1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })
      );
      outline.position.y = bl.h / 2 - 0.04;
      mesh.add(outline);
      worldGroup.add(mesh);
      obstacles.blinkingPlatforms.push({ def: bl, mesh, material, state: 'solid' });
    }

    // 7. Trampoline Bounce Pads
    for (const bp of mapDef.bouncePads) {
      const grp = new THREE.Group();
      grp.position.set(bp.x, bp.y, bp.z);
      const springBase = new THREE.Mesh(
        new THREE.CylinderGeometry(bp.radius * 0.72, bp.radius * 0.85, 0.38, 16),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.4 })
      );
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(bp.radius, bp.radius * 1.04, 0.24, 24),
        new THREE.MeshStandardMaterial({
          color: bp.color,
          emissive: bp.color,
          emissiveIntensity: 0.35,
          roughness: 0.28,
        })
      );
      pad.position.y = 0.26;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(bp.radius * 0.76, 0.09, 8, 24),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 0.7 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.39;
      grp.add(springBase, pad, ring);
      worldGroup.add(grp);
      obstacles.bouncePads.push({ def: bp, mesh: grp, pulse: 0 });
    }

    // 8. Animated Conveyor Belts
    for (const cv of mapDef.conveyors) {
      const tex = createConveyorTexture(cv.color, cv.pushZ > 0);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(cv.w, cv.h, cv.d),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
      );
      mesh.position.set(cv.x, cv.y, cv.z);
      mesh.receiveShadow = true;
      worldGroup.add(mesh);
      obstacles.conveyors.push({ def: cv, mesh, tex });
    }

    // 9. Swinging Pendulum Hammers
    for (const pm of mapDef.pendulums) {
      const truss = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.5, 0.6),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.5 })
      );
      truss.position.set(pm.pivotX, pm.pivotY + 0.3, pm.pivotZ);
      worldGroup.add(truss);

      const pivot = new THREE.Group();
      pivot.position.set(pm.pivotX, pm.pivotY, pm.pivotZ);
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, pm.ropeLength, 10),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.25 })
      );
      rod.position.y = -pm.ropeLength / 2;
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(pm.headRadius, pm.headRadius, 2.3, 18),
        new THREE.MeshStandardMaterial({ map: createStripeTexture(pm.color, '#ffffff'), roughness: 0.3 })
      );
      head.rotation.x = Math.PI / 2;
      head.position.y = -pm.ropeLength;
      head.castShadow = true;
      pivot.add(rod, head);
      worldGroup.add(pivot);
      obstacles.pendulums.push({ def: pm, pivot, headX: pm.pivotX, headY: pm.pivotY - pm.ropeLength, headZ: pm.pivotZ });
    }

    // 10. Glass Bridge Panels (Jembatan Kaca!)
    if (mapDef.glassTiles.length > 0) {
      // Sleek metallic side rails flanking the glass walkway
      const railMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.3 });
      for (const rx of [-6.0, 0, 6.0]) {
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 55), railMat);
        r1.position.set(rx, 2.55, -41);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 55), railMat);
        r2.position.set(rx, 2.95, -105);
        worldGroup.add(r1, r2);
      }

      const glassMat = new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.56,
        roughness: 0.08,
        metalness: 0.25,
        emissive: '#38bdf8',
        emissiveIntensity: 0.14,
      });
      const frameMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.5, roughness: 0.3 });

      for (const gt of mapDef.glassTiles) {
        const grp = new THREE.Group();
        grp.position.set(gt.x, gt.y, gt.z);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(gt.w - 0.16, gt.h, gt.d - 0.16), glassMat);
        pane.receiveShadow = true;
        const rimF = new THREE.Mesh(new THREE.BoxGeometry(gt.w, gt.h + 0.04, 0.18), frameMat);
        rimF.position.z = gt.d / 2;
        const rimB = rimF.clone();
        rimB.position.z = -gt.d / 2;
        const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.18, gt.h + 0.04, gt.d), frameMat);
        rimL.position.x = -gt.w / 2;
        const rimR = rimL.clone();
        rimR.position.x = gt.w / 2;
        grp.add(pane, rimF, rimB, rimL, rimR);
        worldGroup.add(grp);
        obstacles.glassTiles.set(gt.id, { def: gt, mesh: grp, broken: false });
      }
    }

    // 11. Sweeping & Rotating Neon Laser Beams (Laser Dash!)
    for (const las of mapDef.lasers) {
      const pivot = new THREE.Group();
      pivot.position.set(las.x, las.y, las.z);

      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, las.length, 12),
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: las.color,
          emissiveIntensity: 2.2,
          roughness: 0.1,
        })
      );
      core.rotation.z = Math.PI / 2;

      const glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, las.length, 12),
        new THREE.MeshBasicMaterial({ color: las.color, transparent: true, opacity: 0.35 })
      );
      glow.rotation.z = Math.PI / 2;

      const emitterMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.3 });
      const emL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.7, 12), emitterMat);
      emL.rotation.z = Math.PI / 2;
      emL.position.x = -las.length / 2;
      const emR = emL.clone();
      emR.position.x = las.length / 2;

      pivot.add(core, glow, emL, emR);
      worldGroup.add(pivot);
      obstacles.lasers.push({ def: las, pivot, x: las.x, y: las.y, z: las.z, angle: 0 });
    }

    // 12. Spinning Sweepers
    for (const sw of mapDef.sweepers) {
      const pivot = new THREE.Group();
      pivot.position.set(sw.x, sw.y, sw.z);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.82, 0.96, 1.5, 16),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 })
      );
      hub.castShadow = true;
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(sw.armRadius, sw.armRadius, sw.armLength * 2, 14),
        new THREE.MeshStandardMaterial({ map: createStripeTexture(sw.color || '#ef4444', '#ffffff'), roughness: 0.36 })
      );
      arm.rotation.z = Math.PI / 2;
      arm.castShadow = true;
      pivot.add(hub, arm);
      worldGroup.add(pivot);
      obstacles.sweepers.push({ def: sw, pivot, angle: 0 });
    }

    // 13. Bumpers
    for (const bm of mapDef.bumpers) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(bm.radius, bm.radius * 1.06, bm.height, 22),
        new THREE.MeshStandardMaterial({ color: bm.color, roughness: 0.3, metalness: 0.1 })
      );
      mesh.position.set(bm.x, bm.y, bm.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(bm.radius * 0.98, 0.12, 10, 24),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = bm.height * 0.25;
      mesh.add(ring);
      worldGroup.add(mesh);
      obstacles.bumpers.push({ def: bm, mesh, pulse: 0 });
    }

    // 14. Live Traffic / Block Dash Waves / Crush Escape Oncoming Moving Walls
    const useBlockWallStyle = mapDef.id === 'block_dash' || mapDef.id === 'crush_escape';
    for (const tv of mapDef.trafficVehicles) {
      const group = useBlockWallStyle ? buildBlockWallMesh(tv) : buildTrafficVehicleMesh(tv);
      group.position.set(tv.laneX, tv.laneY, tv.laneZ);
      worldGroup.add(group);
      obstacles.traffic.push({
        def: tv,
        group,
        x: tv.laneX,
        y: tv.laneY,
        z: tv.laneZ,
        vx: 0,
        vz: 0,
        isBlockWall: useBlockWallStyle,
      });
    }

    // 15. Speed Boost Pads (with Glowing Overhead NOS Gates on Turbo Kart GP!)
    for (const bp of mapDef.boostPads) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(bp.w, 0.16, bp.d),
        new THREE.MeshStandardMaterial({
          map: boostTex,
          emissive: '#38bdf8',
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      mesh.position.set(bp.x, bp.y, bp.z);
      worldGroup.add(mesh);
      obstacles.boostPads.push({ def: bp, mesh });

      if (mapDef.vehicleMode === 'kart') {
        const ringMat = new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 1.1,
          roughness: 0.2,
        });
        const gateArch = new THREE.Mesh(
          new THREE.TorusGeometry(bp.w * 0.55, 0.22, 10, 26, Math.PI),
          ringMat
        );
        gateArch.position.set(bp.x, bp.y + 0.1, bp.z);
        worldGroup.add(gateArch);
      }
    }

    // 16. Collapsing Hexagonal Tiles (Hexa Drop)
    if (mapDef.hexTiles.length > 0) {
      const sampleR = mapDef.hexTiles[0].radius;
      const hexGeo = new THREE.CylinderGeometry(sampleR * 0.99, sampleR * 0.94, 0.54, 6);
      const rimGeo = new THREE.CylinderGeometry(sampleR * 0.86, sampleR * 0.86, 0.56, 6);
      const rimMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, roughness: 0.45 });

      for (const def of mapDef.hexTiles) {
        const material = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.42, metalness: 0.08 });
        const mesh = new THREE.Mesh(hexGeo, material);
        mesh.position.set(def.x, def.y, def.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.add(new THREE.Mesh(rimGeo, rimMat));
        worldGroup.add(mesh);
        obstacles.hexTiles.set(def.id, { def, mesh, material, state: 'active', warnAge: 0 });
      }

      for (const y of mapDef.hexRingHeights) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(mapDef.hexRingRadius || 17.4, 0.18, 8, 56),
          new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y - 0.12;
        worldGroup.add(ring);
      }
    }
  }

  public buildPodium(worldGroup: THREE.Group): void {
    this.confetti = [];
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 7.0, 1.1, 36),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 })
    );
    base.position.y = -0.55;
    base.receiveShadow = true;
    worldGroup.add(base);

    const podiums = [
      { x: 0, h: 1.9, color: '#facc15' },
      { x: -2.4, h: 1.2, color: '#cbd5e1' },
      { x: 2.4, h: 0.85, color: '#fb923c' },
    ];

    for (const p of podiums) {
      const block = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.14, p.h, 24),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.32, metalness: 0.22 })
      );
      block.position.set(p.x, p.h / 2, 0);
      block.castShadow = true;
      block.receiveShadow = true;
      worldGroup.add(block);
    }

    const colors = ['#ff6b00', '#facc15', '#10b981', '#38bdf8', '#ffffff'];
    const confGeo = new THREE.BoxGeometry(0.16, 0.16, 0.04);
    for (let i = 0; i < 72; i++) {
      const mesh = new THREE.Mesh(
        confGeo,
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.4 })
      );
      mesh.position.set((Math.random() - 0.5) * 11, 2 + Math.random() * 8, (Math.random() - 0.5) * 8);
      worldGroup.add(mesh);
      this.confetti.push({
        mesh,
        vy: 1.3 + Math.random() * 1.5,
        rx: (Math.random() - 0.5) * 5,
        ry: (Math.random() - 0.5) * 5,
      });
    }
  }

  public updatePodiumConfetti(dt: number): void {
    for (const c of this.confetti) {
      c.mesh.position.y -= c.vy * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      if (c.mesh.position.y < -0.5) c.mesh.position.y = 8.5 + Math.random() * 2;
    }
  }
}
