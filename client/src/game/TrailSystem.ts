import * as THREE from 'three';
import type { TrailType } from '../../../shared/types';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  orbitCenter?: THREE.Vector3;
  orbitRadius?: number;
  orbitAngle?: number;
  orbitSpeed?: number;
}

const RAINBOW_HEX = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
const CHRONO_HEX = ['#fde047', '#22d3ee', '#c084fc', '#ffffff'];
const MAX_PARTICLES = 240;

export function createTrailShowcaseMesh(trail: TrailType): THREE.Group {
  const g = new THREE.Group();

  const makeGlow = (color: string, opacity = 0.95, wireframe = false) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      wireframe,
    });

  const makeStd = (color: string, emissive: string, intensity = 0.85, roughness = 0.22, metalness = 0.3) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      roughness,
      metalness,
    });

  if (trail === 'dust') {
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.28 - i * 0.04, 12, 10),
        makeStd('#f1f5f9', '#cbd5e1', 0.25, 0.75, 0)
      );
      s.position.set(-0.32 + i * 0.22, -0.22 + i * 0.18, (i % 2) * 0.12);
      g.add(s);
    }
  } else if (trail === 'neon_blue') {
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.24 - i * 0.03, 12, 10),
        makeStd('#38bdf8', '#0284c7', 1.1)
      );
      s.position.set(-0.34 + i * 0.24, -0.24 + i * 0.18, 0);
      g.add(s);
    }
  } else if (trail === 'stars') {
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32 - i * 0.06, 0),
        makeStd('#fde047', '#f59e0b', 1.0, 0.2, 0.5)
      );
      st.position.set(-0.28 + i * 0.3, -0.18 + i * 0.22, (i - 1) * 0.12);
      st.rotation.set(0.5, i * 0.8, 0.3);
      g.add(st);
    }
  } else if (trail === 'sakura_cute') {
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.05, 0.2),
        makeStd(i % 2 === 0 ? '#fbcfe8' : '#f472b6', '#ec4899', 0.65)
      );
      p.position.set(Math.cos(i * 1.3) * 0.36, -0.25 + i * 0.14, Math.sin(i * 1.3) * 0.22);
      p.rotation.set(0.4 + i * 0.3, i * 0.7, 0.5);
      g.add(p);
    }
  } else if (trail === 'rainbow') {
    RAINBOW_HEX.slice(0, 5).forEach((hex, i) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        makeStd(hex, hex, 0.75)
      );
      b.position.set(-0.4 + i * 0.2, -0.22 + i * 0.12, Math.sin(i) * 0.15);
      b.rotation.set(0.6, i * 0.5, 0.4);
      g.add(b);
    });
  } else if (trail === 'cyber_grid') {
    for (let i = 0; i < 4; i++) {
      const sz = 0.28 - i * 0.03;
      const solid = new THREE.Mesh(
        new THREE.BoxGeometry(sz, sz, sz),
        makeStd('#064e3b', '#10b981', 0.9, 0.2, 0.6)
      );
      const wire = new THREE.Mesh(
        new THREE.BoxGeometry(sz * 1.18, sz * 1.18, sz * 1.18),
        makeGlow(i % 2 === 0 ? '#22d3ee' : '#34d399', 0.95, true)
      );
      solid.position.set(-0.32 + i * 0.24, -0.24 + i * 0.18, (i % 2) * 0.16);
      wire.position.copy(solid.position);
      solid.rotation.set(0.5, i * 0.6, 0.3);
      wire.rotation.copy(solid.rotation);
      g.add(solid, wire);
    }
  } else if (trail === 'plasma_rings') {
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.46 - i * 0.1, 0.055, 10, 28),
        makeStd(i % 2 === 0 ? '#38bdf8' : '#818cf8', '#2563eb', 1.2)
      );
      r.position.set(-0.18 + i * 0.2, -0.15 + i * 0.16, -i * 0.18);
      r.rotation.set(0.65, 0.35, 0);
      g.add(r);
    }
  } else if (trail === 'repulsor_fire') {
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.85, 8),
      makeStd('#f97316', '#ef4444', 1.25)
    );
    core.rotation.z = -0.8;
    const tip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      makeStd('#fef08a', '#facc15', 1.4)
    );
    tip.position.set(0.25, 0.22, 0.08);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.04, 8, 22),
      makeStd('#fbbf24', '#f97316', 1.2)
    );
    ring.rotation.set(0.5, 0.8, 0);
    g.add(core, tip, ring);
  } else if (trail === 'doom_magic') {
    const hex = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.05, 6, 6),
      makeStd('#22c55e', '#4ade80', 1.25)
    );
    hex.rotation.x = 0.7;
    const inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      makeStd('#bbf7d0', '#16a34a', 1.3)
    );
    inner.position.y = 0.1;
    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.025, 6, 24),
      makeGlow('#4ade80', 0.9)
    );
    outer.rotation.x = 0.7;
    g.add(hex, inner, outer);
  } else if (trail === 'lightning') {
    const boltMat = makeStd('#e0f2fe', '#38bdf8', 1.4);
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), boltMat);
    seg1.position.set(-0.14, 0.24, 0);
    seg1.rotation.z = -0.45;
    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), boltMat);
    seg2.position.set(0.06, -0.02, 0);
    seg2.rotation.z = 0.55;
    const seg3 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), boltMat);
    seg3.position.set(0.22, -0.26, 0);
    seg3.rotation.z = -0.4;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 24), makeGlow('#60a5fa', 0.85));
    halo.rotation.set(0.4, 0.4, 0);
    g.add(seg1, seg2, seg3, halo);
  } else if (trail === 'holo_hex') {
    const colors = ['#22d3ee', '#a855f7', '#38bdf8'];
    for (let i = 0; i < 3; i++) {
      const hex = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.06, 6),
        makeStd(colors[i], colors[i], 1.1, 0.18, 0.5)
      );
      hex.position.set((i - 1) * 0.3, -0.2 + i * 0.22, (i % 2) * 0.18);
      hex.rotation.set(0.6, 0.2, 0.15);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.028, 6, 6),
        makeGlow('#ffffff', 0.9)
      );
      rim.position.copy(hex.position);
      rim.rotation.set(Math.PI / 2 + 0.6, 0.15, 0.2);
      g.add(hex, rim);
    }
  } else if (trail === 'quantum_orbit') {
    const nuc = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22, 0),
      makeStd('#ffffff', '#38bdf8', 1.4)
    );
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 28), makeStd('#22d3ee', '#06b6d4', 1.2));
    r1.rotation.set(0.8, 0.4, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 28), makeStd('#f472b6', '#a855f7', 1.2));
    r2.rotation.set(-0.8, -0.4, 0.6);
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), makeStd('#fde047', '#facc15', 1.4));
    e1.position.set(0.46, 0.24, 0.1);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), makeStd('#38bdf8', '#22d3ee', 1.4));
    e2.position.set(-0.44, -0.22, 0.12);
    g.add(nuc, r1, r2, e1, e2);
  } else if (trail === 'hyper_warp') {
    const colors = ['#00f5ff', '#3b82f6', '#ec4899', '#ffffff'];
    for (let i = 0; i < 4; i++) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 0.95),
        makeStd(colors[i], colors[i], 1.4)
      );
      beam.position.set((i - 1.5) * 0.22, ((i % 2) - 0.5) * 0.26, 0);
      beam.rotation.set(0.3, 0.55, 0);
      g.add(beam);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 28), makeStd('#22d3ee', '#06b6d4', 1.3));
    ring.rotation.y = 0.55;
    g.add(ring);
  } else if (trail === 'solar_flare') {
    const sun = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32, 1),
      makeStd('#fef08a', '#f59e0b', 1.5, 0.2, 0.2)
    );
    const corona = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.055, 8, 28),
      makeStd('#f97316', '#dc2626', 1.35)
    );
    corona.rotation.set(0.75, 0.35, 0);
    const flare2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.025, 8, 28),
      makeGlow('#fde047', 0.9)
    );
    flare2.rotation.set(-0.55, 0.6, 0);
    g.add(sun, corona, flare2);
  } else if (trail === 'void_rift') {
    const hole = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      new THREE.MeshStandardMaterial({ color: '#09090b', emissive: '#3b0764', emissiveIntensity: 0.7, roughness: 0.1, metalness: 0.9 })
    );
    const acc = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.055, 8, 28),
      makeStd('#c084fc', '#a855f7', 1.5)
    );
    acc.rotation.set(1.05, 0.2, 0.3);
    const acc2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.024, 8, 28),
      makeGlow('#f0abfc', 0.95)
    );
    acc2.rotation.set(1.05, 0.2, 0.3);
    for (let i = 0; i < 3; i++) {
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), makeStd('#e879f9', '#9333ea', 1.3));
      const a = i * 2.1;
      sh.position.set(Math.cos(a) * 0.44, 0.28 + (i % 2) * 0.12, Math.sin(a) * 0.3);
      sh.rotation.z = a;
      g.add(sh);
    }
    g.add(hole, acc, acc2);
  } else {
    // chrono_nova (Ultimate)
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      makeStd('#ffffff', '#22d3ee', 1.5, 0.1, 0.8)
    );
    const astro1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.048, 10, 32),
      makeStd('#fde047', '#f59e0b', 1.35, 0.15, 0.85)
    );
    astro1.rotation.set(0.85, 0.25, 0);
    const astro2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.04, 10, 32),
      makeStd('#22d3ee', '#06b6d4', 1.45, 0.15, 0.6)
    );
    astro2.rotation.set(-0.7, 0.8, 0.4);
    const astro3 = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.022, 8, 32),
      makeGlow('#e879f9', 0.95)
    );
    astro3.rotation.set(0.35, -0.5, 0);
    g.add(diamond, astro1, astro2, astro3);
  }

  return g;
}

export class TrailSystem {
  private group = new THREE.Group();
  private particles: Particle[] = [];

  private sphereGeo = new THREE.SphereGeometry(0.13, 8, 6);
  private starGeo = new THREE.OctahedronGeometry(0.17, 0);
  private cubeGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  private ringGeo = new THREE.TorusGeometry(0.42, 0.042, 8, 22);
  private ringThinGeo = new THREE.TorusGeometry(0.54, 0.026, 8, 24);
  private hexGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.045, 6);
  private beamGeo = new THREE.BoxGeometry(0.065, 0.065, 0.95);
  private petalGeo = new THREE.BoxGeometry(0.18, 0.03, 0.13);
  private shardGeo = new THREE.ConeGeometry(0.09, 0.34, 5);
  private coreGeo = new THREE.IcosahedronGeometry(0.22, 0);

  private colorIdx = 0;

  constructor(parent: THREE.Group) {
    parent.add(this.group);
  }

  public attachTo(parent: THREE.Group): void {
    parent.add(this.group);
  }

  private pushParticle(opts: {
    geo: THREE.BufferGeometry;
    color: string;
    emissive?: string;
    emissiveIntensity?: number;
    wireframe?: boolean;
    additive?: boolean;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    rot?: THREE.Euler;
    rotVel?: THREE.Vector3;
    maxLife: number;
    startScale?: number;
    endScale?: number;
    startOpacity?: number;
    orbitCenter?: THREE.Vector3;
    orbitRadius?: number;
    orbitAngle?: number;
    orbitSpeed?: number;
  }): void {
    if (this.particles.length >= MAX_PARTICLES) {
      const oldest = this.particles.shift();
      if (oldest) {
        this.group.remove(oldest.mesh);
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }

    const mat = opts.additive || opts.wireframe
      ? new THREE.MeshBasicMaterial({
          color: opts.color,
          transparent: true,
          opacity: opts.startOpacity ?? 0.9,
          wireframe: Boolean(opts.wireframe),
          blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
        })
      : new THREE.MeshStandardMaterial({
          color: opts.color,
          emissive: opts.emissive ?? '#000000',
          emissiveIntensity: opts.emissive ? (opts.emissiveIntensity ?? 0.9) : 0,
          transparent: true,
          opacity: opts.startOpacity ?? 0.9,
          roughness: 0.25,
          metalness: 0.25,
        });

    const mesh = new THREE.Mesh(opts.geo, mat);
    mesh.position.copy(opts.pos);
    if (opts.rot) mesh.rotation.copy(opts.rot);
    const s0 = opts.startScale ?? 1;
    mesh.scale.setScalar(s0);

    this.group.add(mesh);
    this.particles.push({
      mesh,
      vel: opts.vel,
      rotVel: opts.rotVel ?? new THREE.Vector3(0, 3.2, 0),
      life: 0,
      maxLife: opts.maxLife,
      startScale: s0,
      endScale: opts.endScale ?? 0.05,
      startOpacity: opts.startOpacity ?? 0.9,
      orbitCenter: opts.orbitCenter,
      orbitRadius: opts.orbitRadius,
      orbitAngle: opts.orbitAngle,
      orbitSpeed: opts.orbitSpeed,
    });
  }

  public spawn(pos: THREE.Vector3, trail: TrailType, intense = false, facingYaw?: number): void {
    const jitter = (r = 0.34) => (Math.random() - 0.5) * r;
    const basePos = () => new THREE.Vector3(pos.x + jitter(0.36), pos.y + 0.16 + Math.random() * 0.2, pos.z + jitter(0.36));

    if (trail === 'dust') {
      this.pushParticle({
        geo: this.sphereGeo,
        color: '#e2e8f0',
        pos: basePos(),
        vel: new THREE.Vector3(jitter(0.8), 0.7 + Math.random() * 0.6, jitter(0.8)),
        maxLife: intense ? 0.5 : 0.38,
        startScale: 1.0,
        endScale: 0.1,
        startOpacity: 0.72,
      });
      return;
    }

    if (trail === 'neon_blue') {
      const count = intense ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.pushParticle({
          geo: this.sphereGeo,
          color: '#38bdf8',
          emissive: '#0284c7',
          emissiveIntensity: 1.1,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(1.0), 0.8 + Math.random() * 0.8, jitter(1.0)),
          maxLife: intense ? 0.52 : 0.4,
          startScale: 1.05,
          endScale: 0.05,
        });
      }
      return;
    }

    if (trail === 'stars') {
      const count = intense ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.pushParticle({
          geo: this.starGeo,
          color: '#fde047',
          emissive: '#f59e0b',
          emissiveIntensity: 1.0,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(1.2), 1.0 + Math.random() * 0.8, jitter(1.2)),
          rotVel: new THREE.Vector3(3, 5, 2),
          maxLife: intense ? 0.6 : 0.45,
          startScale: 1.1,
          endScale: 0.05,
        });
      }
      return;
    }

    if (trail === 'sakura_cute') {
      const count = intense ? 3 : 2;
      for (let i = 0; i < count; i++) {
        this.pushParticle({
          geo: i === 0 ? this.petalGeo : this.sphereGeo,
          color: i % 2 === 0 ? '#fbcfe8' : '#f472b6',
          emissive: '#ec4899',
          emissiveIntensity: 0.65,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(1.6), 0.9 + Math.random() * 1.1, jitter(1.6)),
          rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3),
          rotVel: new THREE.Vector3(3.5, 4.5, 3.0),
          maxLife: 0.68,
          startScale: i === 0 ? 1.2 : 0.45,
          endScale: 0.08,
        });
      }
      return;
    }

    if (trail === 'rainbow') {
      const count = intense ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const hex = RAINBOW_HEX[this.colorIdx++ % RAINBOW_HEX.length];
        this.pushParticle({
          geo: i === 0 ? this.cubeGeo : this.starGeo,
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.95,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(1.2), 0.9 + Math.random() * 0.8, jitter(1.2)),
          rotVel: new THREE.Vector3(4, 5, 3),
          maxLife: 0.58,
          startScale: 0.95,
          endScale: 0.08,
        });
      }
      return;
    }

    if (trail === 'cyber_grid') {
      const p0 = basePos();
      const col = Math.random() < 0.5 ? '#22d3ee' : '#34d399';
      this.pushParticle({
        geo: this.cubeGeo,
        color: '#064e3b',
        emissive: col,
        emissiveIntensity: 1.0,
        pos: p0,
        vel: new THREE.Vector3(jitter(0.5), 1.4 + Math.random() * 0.7, jitter(0.5)),
        rotVel: new THREE.Vector3(0, 6.5, 0),
        maxLife: 0.62,
        startScale: 1.0,
        endScale: 0.15,
      });
      this.pushParticle({
        geo: this.cubeGeo,
        color: col,
        wireframe: true,
        pos: p0.clone(),
        vel: new THREE.Vector3(jitter(0.5), 1.4 + Math.random() * 0.7, jitter(0.5)),
        rotVel: new THREE.Vector3(2, -5.5, 2),
        maxLife: 0.62,
        startScale: 1.35,
        endScale: 1.7,
        startOpacity: 0.95,
      });
      return;
    }

    if (trail === 'plasma_rings') {
      // Expanding glowing 3D energy torus rings!
      this.pushParticle({
        geo: this.ringGeo,
        color: Math.random() < 0.5 ? '#38bdf8' : '#818cf8',
        additive: true,
        pos: new THREE.Vector3(pos.x, pos.y + 0.14, pos.z),
        vel: new THREE.Vector3(0, 0.35, 0),
        rot: new THREE.Euler(Math.PI / 2, 0, 0),
        rotVel: new THREE.Vector3(0, 0, 3.5),
        maxLife: intense ? 0.62 : 0.52,
        startScale: 0.45,
        endScale: 1.85,
        startOpacity: 0.95,
      });
      this.pushParticle({
        geo: this.sphereGeo,
        color: '#e0f2fe',
        additive: true,
        pos: basePos(),
        vel: new THREE.Vector3(jitter(1.5), 1.2, jitter(1.5)),
        maxLife: 0.4,
        startScale: 0.65,
        endScale: 0.05,
      });
      return;
    }

    if (trail === 'repulsor_fire') {
      const count = intense ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const hot = i === 0;
        this.pushParticle({
          geo: hot ? this.shardGeo : this.starGeo,
          color: hot ? '#fef08a' : '#f97316',
          emissive: '#ef4444',
          emissiveIntensity: 1.4,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(1.6), 1.2 + Math.random() * 1.1, jitter(1.6)),
          rot: new THREE.Euler(Math.random() * 2, Math.random() * 2, Math.random() * 2),
          rotVel: new THREE.Vector3(5, 6, 4),
          maxLife: 0.52,
          startScale: hot ? 1.2 : 0.85,
          endScale: 0.05,
        });
      }
      if (intense || Math.random() < 0.5) {
        this.pushParticle({
          geo: this.ringGeo,
          color: '#fb923c',
          additive: true,
          pos: new THREE.Vector3(pos.x, pos.y + 0.18, pos.z),
          vel: new THREE.Vector3(0, 0.4, 0),
          rot: new THREE.Euler(Math.PI / 2, 0, 0),
          rotVel: new THREE.Vector3(0, 0, 4),
          maxLife: 0.42,
          startScale: 0.4,
          endScale: 1.45,
          startOpacity: 0.85,
        });
      }
      return;
    }

    if (trail === 'doom_magic') {
      this.pushParticle({
        geo: this.ringThinGeo,
        color: '#4ade80',
        additive: true,
        pos: new THREE.Vector3(pos.x, pos.y + 0.1, pos.z),
        vel: new THREE.Vector3(0, 0.45, 0),
        rot: new THREE.Euler(Math.PI / 2, 0, Math.random() * 3),
        rotVel: new THREE.Vector3(0, 0, 5.5),
        maxLife: 0.65,
        startScale: 0.55,
        endScale: 1.65,
        startOpacity: 0.92,
      });
      for (let i = 0; i < (intense ? 2 : 1); i++) {
        this.pushParticle({
          geo: this.starGeo,
          color: i === 0 ? '#bbf7d0' : '#22c55e',
          emissive: '#16a34a',
          emissiveIntensity: 1.35,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(1.2), 1.5 + Math.random() * 0.8, jitter(1.2)),
          rotVel: new THREE.Vector3(2, 7, 2),
          maxLife: 0.6,
          startScale: 1.15,
          endScale: 0.05,
        });
      }
      return;
    }

    if (trail === 'lightning') {
      const count = intense ? 3 : 2;
      for (let i = 0; i < count; i++) {
        this.pushParticle({
          geo: this.beamGeo,
          color: i === 0 ? '#ffffff' : '#38bdf8',
          additive: true,
          pos: new THREE.Vector3(pos.x + jitter(0.55), pos.y + 0.25 + Math.random() * 0.55, pos.z + jitter(0.55)),
          vel: new THREE.Vector3(jitter(2.2), 0.7 + Math.random() * 0.9, jitter(2.2)),
          rot: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
          rotVel: new THREE.Vector3(10, 12, 8),
          maxLife: 0.34,
          startScale: 0.85,
          endScale: 0.12,
          startOpacity: 1.0,
        });
      }
      return;
    }

    if (trail === 'holo_hex') {
      const col = this.colorIdx++ % 2 === 0 ? '#22d3ee' : '#c084fc';
      const p0 = new THREE.Vector3(pos.x + jitter(0.25), pos.y + 0.08, pos.z + jitter(0.25));
      this.pushParticle({
        geo: this.hexGeo,
        color: col,
        emissive: col,
        emissiveIntensity: 1.15,
        pos: p0,
        vel: new THREE.Vector3(0, 0.55, 0),
        rot: new THREE.Euler(0, Math.random() * Math.PI, 0),
        rotVel: new THREE.Vector3(0, 2.2, 0),
        maxLife: 0.72,
        startScale: 1.15,
        endScale: 0.25,
        startOpacity: 0.78,
      });
      this.pushParticle({
        geo: this.hexGeo,
        color: '#ffffff',
        wireframe: true,
        pos: p0.clone().add(new THREE.Vector3(0, 0.03, 0)),
        vel: new THREE.Vector3(0, 0.72, 0),
        rotVel: new THREE.Vector3(0, -2.5, 0),
        maxLife: 0.65,
        startScale: 1.25,
        endScale: 1.65,
        startOpacity: 0.9,
      });
      return;
    }

    if (trail === 'quantum_orbit') {
      const center = new THREE.Vector3(pos.x, pos.y + 0.35, pos.z);
      this.pushParticle({
        geo: this.ringThinGeo,
        color: '#22d3ee',
        additive: true,
        pos: center.clone(),
        vel: new THREE.Vector3(0, 0.45, 0),
        rot: new THREE.Euler(0.9, Math.random() * Math.PI, 0.4),
        rotVel: new THREE.Vector3(2.5, 5.5, 1.5),
        maxLife: 0.68,
        startScale: 0.6,
        endScale: 1.6,
        startOpacity: 0.92,
      });
      for (let i = 0; i < 2; i++) {
        this.pushParticle({
          geo: this.sphereGeo,
          color: i === 0 ? '#fde047' : '#f472b6',
          additive: true,
          pos: center.clone(),
          vel: new THREE.Vector3(0, 1.1, 0),
          maxLife: 0.72,
          startScale: 0.72,
          endScale: 0.1,
          startOpacity: 1.0,
          orbitCenter: center.clone(),
          orbitRadius: 0.55 + i * 0.16,
          orbitAngle: i * Math.PI + Math.random() * 2,
          orbitSpeed: (i === 0 ? 1 : -1) * 9.5,
        });
      }
      return;
    }

    if (trail === 'hyper_warp') {
      const yaw = facingYaw ?? 0;
      const colors = ['#00f5ff', '#3b82f6', '#ec4899'];
      const count = intense ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const col = colors[this.colorIdx++ % colors.length];
        this.pushParticle({
          geo: this.beamGeo,
          color: col,
          additive: true,
          pos: new THREE.Vector3(pos.x + jitter(0.9), pos.y + 0.25 + Math.random() * 0.95, pos.z + jitter(0.9)),
          vel: new THREE.Vector3(Math.sin(yaw) * -2.2, 0.2, Math.cos(yaw) * -2.2),
          rot: new THREE.Euler(0, yaw, 0),
          rotVel: new THREE.Vector3(0, 0, 0),
          maxLife: 0.46,
          startScale: 1.15,
          endScale: 0.1,
          startOpacity: 0.95,
        });
      }
      this.pushParticle({
        geo: this.ringGeo,
        color: '#22d3ee',
        additive: true,
        pos: new THREE.Vector3(pos.x, pos.y + 0.55, pos.z),
        vel: new THREE.Vector3(0, 0.1, 0),
        rot: new THREE.Euler(0, yaw, 0),
        rotVel: new THREE.Vector3(0, 0, 6),
        maxLife: 0.44,
        startScale: 0.65,
        endScale: 1.9,
        startOpacity: 0.85,
      });
      return;
    }

    if (trail === 'solar_flare') {
      this.pushParticle({
        geo: this.ringGeo,
        color: '#f59e0b',
        additive: true,
        pos: new THREE.Vector3(pos.x, pos.y + 0.16, pos.z),
        vel: new THREE.Vector3(0, 0.35, 0),
        rot: new THREE.Euler(Math.PI / 2, 0, 0),
        rotVel: new THREE.Vector3(0, 0, 4.5),
        maxLife: 0.64,
        startScale: 0.5,
        endScale: 2.15,
        startOpacity: 0.95,
      });
      this.pushParticle({
        geo: this.coreGeo,
        color: '#fef08a',
        emissive: '#f97316',
        emissiveIntensity: 1.6,
        pos: basePos(),
        vel: new THREE.Vector3(jitter(1.5), 1.4 + Math.random() * 1.0, jitter(1.5)),
        rotVel: new THREE.Vector3(5, 6, 4),
        maxLife: 0.55,
        startScale: 0.95,
        endScale: 0.08,
      });
      for (let i = 0; i < (intense ? 2 : 1); i++) {
        this.pushParticle({
          geo: this.starGeo,
          color: '#dc2626',
          additive: true,
          pos: basePos(),
          vel: new THREE.Vector3(jitter(2.4), 1.8 + Math.random(), jitter(2.4)),
          maxLife: 0.5,
          startScale: 0.8,
          endScale: 0.05,
        });
      }
      return;
    }

    if (trail === 'void_rift') {
      const center = new THREE.Vector3(pos.x, pos.y + 0.28, pos.z);
      this.pushParticle({
        geo: this.coreGeo,
        color: '#09090b',
        emissive: '#581c87',
        emissiveIntensity: 1.0,
        pos: center.clone(),
        vel: new THREE.Vector3(0, 0.35, 0),
        rotVel: new THREE.Vector3(3, 5, 3),
        maxLife: 0.68,
        startScale: 1.15,
        endScale: 0.05,
        startOpacity: 0.95,
      });
      this.pushParticle({
        geo: this.ringThinGeo,
        color: '#e879f9',
        additive: true,
        pos: center.clone(),
        vel: new THREE.Vector3(0, 0.42, 0),
        rot: new THREE.Euler(1.15, Math.random() * 2, 0.25),
        rotVel: new THREE.Vector3(1.5, 6.5, 2.5),
        maxLife: 0.7,
        startScale: 0.55,
        endScale: 2.05,
        startOpacity: 0.98,
      });
      this.pushParticle({
        geo: this.shardGeo,
        color: '#c084fc',
        emissive: '#9333ea',
        emissiveIntensity: 1.4,
        pos: center.clone(),
        vel: new THREE.Vector3(0, 1.6, 0),
        rotVel: new THREE.Vector3(6, 8, 4),
        maxLife: 0.68,
        startScale: 1.1,
        endScale: 0.1,
        orbitCenter: center.clone(),
        orbitRadius: 0.62,
        orbitAngle: Math.random() * Math.PI * 2,
        orbitSpeed: 8.5,
      });
      return;
    }

    // chrono_nova (Ultimate 1200 Poin futuristic astrolabe supernova)
    const center = new THREE.Vector3(pos.x, pos.y + 0.3, pos.z);
    this.pushParticle({
      geo: this.ringGeo,
      color: '#fde047',
      additive: true,
      pos: center.clone(),
      vel: new THREE.Vector3(0, 0.35, 0),
      rot: new THREE.Euler(Math.PI / 2, 0, 0),
      rotVel: new THREE.Vector3(2.2, 4.5, 5.5),
      maxLife: 0.62,
      startScale: 0.48,
      endScale: 1.65,
      startOpacity: 0.72,
    });
    this.pushParticle({
      geo: this.ringThinGeo,
      color: '#22d3ee',
      additive: true,
      pos: center.clone(),
      vel: new THREE.Vector3(0, 0.48, 0),
      rot: new THREE.Euler(0.65, Math.random() * Math.PI, 0.45),
      rotVel: new THREE.Vector3(-4.2, -6.0, 3.0),
      maxLife: 0.58,
      startScale: 0.52,
      endScale: 1.5,
      startOpacity: 0.74,
    });
    for (let i = 0; i < (intense ? 2 : 1); i++) {
      const hex = CHRONO_HEX[this.colorIdx++ % CHRONO_HEX.length];
      this.pushParticle({
        geo: this.starGeo,
        color: hex,
        additive: true,
        pos: center.clone(),
        vel: new THREE.Vector3(jitter(0.5), 1.3 + Math.random() * 0.7, jitter(0.5)),
        rotVel: new THREE.Vector3(5, 8, 5),
        maxLife: 0.62,
        startScale: 0.95,
        endScale: 0.08,
        startOpacity: 0.85,
        orbitCenter: center.clone(),
        orbitRadius: 0.64,
        orbitAngle: i * 2.1 + Math.random() * 2,
        orbitSpeed: (i % 2 === 0 ? 1 : -1) * 8.5,
      });
    }
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }

      const t = p.life / p.maxLife;
      const inv = 1 - t;

      if (p.orbitCenter && p.orbitRadius !== undefined && p.orbitAngle !== undefined && p.orbitSpeed !== undefined) {
        p.orbitAngle += p.orbitSpeed * dt;
        p.orbitCenter.addScaledVector(p.vel, dt);
        const r = p.orbitRadius * (0.65 + t * 0.7);
        p.mesh.position.set(
          p.orbitCenter.x + Math.cos(p.orbitAngle) * r,
          p.orbitCenter.y,
          p.orbitCenter.z + Math.sin(p.orbitAngle) * r
        );
      } else {
        p.mesh.position.addScaledVector(p.vel, dt);
      }

      const scale = p.startScale + (p.endScale - p.startScale) * t;
      p.mesh.scale.setScalar(Math.max(0.03, scale));
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;

      const mat = p.mesh.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, inv * p.startOpacity);
    }
  }

  public clear(): void {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
  }
}
