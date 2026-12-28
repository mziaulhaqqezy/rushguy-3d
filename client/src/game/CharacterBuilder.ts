import * as THREE from 'three';
import { EMOTE_CATALOG } from '../../../shared/constants';
import type { AnimState, BackType, EmoteType, FaceType, HandType, HatType, PlayerCustomization } from '../../../shared/types';
import { assetManager } from './AssetManager';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headSocket: THREE.Group;
  faceSocket: THREE.Group;
  chestSocket: THREE.Group;
  handSocket: THREE.Group;
  backSocket: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  bodyMaterials: THREE.MeshStandardMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  skinMaterials: THREE.MeshStandardMaterial[];
  customization: PlayerCustomization;
  animTime: number;
  labelSprite?: THREE.Sprite;
  emoteSprite?: THREE.Sprite;
  applyCustomization: (c: PlayerCustomization) => Promise<void>;
  updateAnimation: (dt: number, state: AnimState, speedRatio?: number, turnRate?: number) => void;
  triggerSquash: (amount?: number) => void;
  showEmoteBubble: (emote: EmoteType | null) => void;
  setKartMode: (enabled: boolean) => void;
  setNickname: (name: string) => void;
  dispose: () => void;
}

function makeVinylMat(color: string, roughness = 0.42, metalness = 0.06): THREE.MeshStandardMaterial {
  if (metalness >= 0.45) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
  }
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function createProceduralHat(type: HatType, accentColor: string): THREE.Group {
  const g = new THREE.Group();
  if (type === 'none') return g;

  if (type === 'cap') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      makeVinylMat(accentColor, 0.42)
    );
    dome.castShadow = true;
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.04),
      makeVinylMat('#ffffff', 0.45)
    );
    patch.position.set(0, 0.16, 0.32);
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.055, 0.34),
      makeVinylMat('#1e293b', 0.45)
    );
    brim.position.set(0, 0.02, 0.28);
    brim.castShadow = true;
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), makeVinylMat('#fde047'));
    button.position.set(0, 0.36, 0);
    g.add(dome, patch, brim, button);
  } else if (type === 'crown') {
    const gold = makeVinylMat('#facc15', 0.22, 0.65);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.17, 16), gold);
    band.position.y = 0.1;
    band.castShadow = true;
    const velvet = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10), makeVinylMat('#dc2626', 0.65));
    velvet.scale.y = 0.65;
    velvet.position.y = 0.14;
    g.add(band, velvet);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 6), gold);
      spike.position.set(Math.sin(a) * 0.23, 0.25, Math.cos(a) * 0.23);
      spike.castShadow = true;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), gold);
      tip.position.set(Math.sin(a) * 0.23, 0.35, Math.cos(a) * 0.23);
      g.add(spike, tip);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), makeVinylMat('#38bdf8', 0.12, 0.35));
    gem.position.set(0, 0.12, 0.27);
    g.add(gem);
  } else if (type === 'helmet') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.41, 20, 16),
      makeVinylMat('#f8fafc', 0.18, 0.3)
    );
    shell.position.y = -0.14;
    shell.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.46, 0.8),
      makeVinylMat(accentColor, 0.3)
    );
    stripe.position.y = 0.06;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.21, 0.25),
      makeVinylMat('#0f172a', 0.08, 0.8)
    );
    visor.position.set(0, -0.12, 0.31);
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), makeVinylMat(accentColor, 0.35));
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.41, -0.14, 0);
    const earR = earL.clone();
    earR.position.x = 0.41;
    g.add(shell, stripe, visor, earL, earR);
  } else if (type === 'bandana') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.07, 10, 20),
      makeVinylMat(accentColor, 0.52)
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.04;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.05), makeVinylMat('#cbd5e1', 0.2, 0.7));
    plate.position.set(0, 0.04, 0.34);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), makeVinylMat(accentColor, 0.55));
    knot.position.set(0, 0.04, -0.34);
    const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.04), makeVinylMat(accentColor, 0.55));
    tail1.position.set(-0.07, -0.09, -0.38);
    tail1.rotation.z = 0.35;
    const tail2 = tail1.clone();
    tail2.position.x = 0.07;
    tail2.rotation.z = -0.35;
    g.add(band, plate, knot, tail1, tail2);
  } else if (type === 'wizard') {
    const hatMat = makeVinylMat('#3b3a8c', 0.48);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.055, 18), hatMat);
    brim.position.y = 0.03;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.66, 16), hatMat);
    cone.position.set(0, 0.35, -0.04);
    cone.rotation.x = -0.16;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.09, 16), makeVinylMat('#facc15', 0.28, 0.45));
    band.position.y = 0.09;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), makeVinylMat('#fde047', 0.2, 0.5));
    star.position.set(0, 0.1, 0.33);
    g.add(brim, cone, band, star);
  } else if (type === 'iron_helm') {
    // Sleek Metallic Crimson & Gold Iron Armor Helmet with glowing cyan LED eyes!
    const crimsonMetal = makeVinylMat('#b91c1c', 0.16, 0.72);
    const goldMetal = makeVinylMat('#facc15', 0.18, 0.78);
    const eyeGlow = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#38bdf8',
      emissiveIntensity: 1.8,
      roughness: 0.1,
    });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.415, 22, 18), crimsonMetal);
    shell.position.y = -0.22;
    shell.castShadow = true;
    // Sculpted gold faceplate
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.16), goldMetal);
    plate.position.set(0, -0.22, 0.32);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.18), crimsonMetal);
    brow.position.set(0, -0.02, 0.33);
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), crimsonMetal);
    chin.position.set(0, -0.42, 0.32);
    // Glowing cyan eye slits
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.048, 0.05), eyeGlow);
    eyeL.position.set(-0.11, -0.17, 0.405);
    eyeL.rotation.z = -0.14;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    eyeR.rotation.z = 0.14;
    // Gold ear pods
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12), goldMetal);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.42, -0.22, 0);
    const earR = earL.clone();
    earR.position.x = 0.42;
    g.add(shell, plate, brow, chin, eyeL, eyeR, earL, earR);
  } else if (type === 'doom_hood') {
    // Iconic Deep Emerald Doctor Doom Royal Hood draping over the head!
    const hoodMat = makeVinylMat('#15803d', 0.62, 0.05);
    const hoodDark = makeVinylMat('#14532d', 0.72, 0.04);
    const hoodShell = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.78), hoodMat);
    hoodShell.position.set(0, -0.2, -0.04);
    hoodShell.rotation.x = -0.18;
    hoodShell.castShadow = true;
    // Draped front cowl rim framing the steel mask
    const cowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.09, 10, 22), hoodDark);
    cowlRim.position.set(0, -0.22, 0.18);
    // Pointed royal hood tip at back
    const hoodTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.46, 10), hoodMat);
    hoodTip.position.set(0, -0.05, -0.4);
    hoodTip.rotation.x = -1.25;
    g.add(hoodShell, cowlRim, hoodTip);
  } else if (type === 'cap_helm') {
    // Cobalt Tactical Captain Helmet with forehead crest & twin silver side wings!
    const blueCowl = makeVinylMat('#1d4ed8', 0.3, 0.25);
    const silverMat = makeVinylMat('#f8fafc', 0.2, 0.65);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.395, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), blueCowl);
    dome.position.y = -0.18;
    dome.castShadow = true;
    const emblem = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 3), silverMat);
    emblem.position.set(0, 0.02, 0.37);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.24), silverMat);
    wingL.position.set(-0.4, -0.08, -0.02);
    wingL.rotation.x = -0.35;
    wingL.rotation.y = -0.2;
    const wingR = wingL.clone();
    wingR.position.x = 0.4;
    wingR.rotation.y = 0.2;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 20, Math.PI), makeVinylMat('#78350f', 0.6));
    strap.rotation.z = Math.PI;
    strap.position.set(0, -0.22, 0.1);
    g.add(dome, emblem, wingL, wingR, strap);
  } else if (type === 'thor_helm') {
    // Brushed Steel Norse Thunder God Helmet with sweeping twin silver wings!
    const steel = makeVinylMat('#cbd5e1', 0.2, 0.78);
    const wingWhite = makeVinylMat('#f8fafc', 0.25, 0.45);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.39, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), steel);
    dome.position.y = -0.14;
    dome.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 20), makeVinylMat('#64748b', 0.25, 0.7));
    band.position.y = -0.14;
    const noseGuard = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.06), steel);
    noseGuard.position.set(0, -0.24, 0.38);
    for (const sx of [-1, 1]) {
      const wingMain = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.24), wingWhite);
      wingMain.position.set(sx * 0.46, 0.08, -0.04);
      wingMain.rotation.z = -sx * 0.32;
      wingMain.rotation.x = -0.35;
      const wingSub = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.18), steel);
      wingSub.position.set(sx * 0.44, -0.06, -0.06);
      wingSub.rotation.z = -sx * 0.22;
      wingSub.rotation.x = -0.2;
      g.add(wingMain, wingSub);
    }
    g.add(dome, band, noseGuard);
  } else if (type === 'spidey_mask') {
    // Full-head Crimson Web Hero Mask with large expressive angled white eyes & black trim!
    const redSuit = makeVinylMat('#dc2626', 0.38, 0.1);
    const trimBlack = makeVinylMat('#0f172a', 0.3);
    const whiteEye = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e2e8f0', emissiveIntensity: 0.35, roughness: 0.15 });
    const headWrap = new THREE.Mesh(new THREE.SphereGeometry(0.405, 22, 18), redSuit);
    headWrap.position.y = -0.22;
    headWrap.castShadow = true;
    for (const sx of [-1, 1]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.06), trimBlack);
      frame.position.set(sx * 0.135, -0.18, 0.365);
      frame.rotation.z = sx * 0.28;
      frame.rotation.y = sx * 0.22;
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.095, 0.072), whiteEye);
      lens.position.copy(frame.position);
      lens.rotation.copy(frame.rotation);
      g.add(frame, lens);
    }
    // Subtle dark web meridian lines
    const webRing = new THREE.Mesh(new THREE.TorusGeometry(0.406, 0.014, 6, 24), trimBlack);
    webRing.position.y = -0.22;
    webRing.rotation.y = Math.PI / 2;
    g.add(headWrap, webRing);
  } else if (type === 'loki_horns') {
    // Gleaming Royal Golden Circlet with dramatic twin curved battle horns!
    const gold = makeVinylMat('#eab308', 0.18, 0.82);
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 22), gold);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = -0.04;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.08), gold);
    crest.position.set(0, -0.02, 0.35);
    g.add(circlet, crest);
    for (const sx of [-1, 1]) {
      const hornLower = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.42, 10), gold);
      hornLower.position.set(sx * 0.24, 0.16, 0.24);
      hornLower.rotation.z = -sx * 0.42;
      hornLower.rotation.x = 0.28;
      const hornUpper = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.44, 10), gold);
      hornUpper.position.set(sx * 0.36, 0.52, 0.22);
      hornUpper.rotation.z = -sx * 0.18;
      hornUpper.rotation.x = -0.25;
      g.add(hornLower, hornUpper);
    }
  } else if (type === 'panther_helm') {
    // Sleek Obsidian Tactical Panther Helmet with sharp ears & glowing violet vibranium seams!
    const obsidian = makeVinylMat('#0f172a', 0.22, 0.55);
    const vibranium = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#7c3aed',
      emissiveIntensity: 1.2,
      roughness: 0.18,
    });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.405, 22, 18), obsidian);
    shell.position.y = -0.22;
    shell.castShadow = true;
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), obsidian);
      ear.position.set(sx * 0.24, 0.16, 0.02);
      ear.rotation.z = -sx * 0.28;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.05), vibranium);
      eye.position.set(sx * 0.12, -0.18, 0.39);
      eye.rotation.z = sx * 0.22;
      g.add(ear, eye);
    }
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.028, 8, 22), vibranium);
    necklace.rotation.x = Math.PI / 2;
    necklace.position.y = -0.5;
    g.add(shell, necklace);
  } else if (type === 'cat_ears') {
    // Cute Plush Cat Ear Headband!
    const bandMat = makeVinylMat(accentColor, 0.45);
    const pinkInner = makeVinylMat('#fda4af', 0.55);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.045, 8, 22, Math.PI), bandMat);
    band.position.y = -0.14;
    g.add(band);
    for (const sx of [-1, 1]) {
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), bandMat);
      outer.position.set(sx * 0.23, 0.18, 0.02);
      outer.rotation.z = -sx * 0.24;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), pinkInner);
      inner.position.set(sx * 0.23, 0.16, 0.08);
      inner.rotation.z = -sx * 0.24;
      g.add(outer, inner);
    }
  } else if (type === 'bunny_ears') {
    // Adorable Tall Bunny Ears (one slightly tilted playfully!)
    const furMat = makeVinylMat('#ffffff', 0.52);
    const innerPink = makeVinylMat('#f9a8d4', 0.55);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20, Math.PI), makeVinylMat(accentColor, 0.45));
    band.position.y = -0.14;
    g.add(band);
    for (const sx of [-1, 1]) {
      const earGrp = new THREE.Group();
      earGrp.position.set(sx * 0.18, 0.14, 0);
      earGrp.rotation.z = sx === -1 ? 0.16 : -0.34;
      earGrp.rotation.x = sx === 1 ? 0.22 : 0;
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.34, 8, 12), furMat);
      ear.position.y = 0.22;
      const pink = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 6, 10), innerPink);
      pink.position.set(0, 0.22, 0.05);
      earGrp.add(ear, pink);
      g.add(earGrp);
    }
  } else if (type === 'dino_hood') {
    // Cute Playful Dinosaur Hood with Jagged Yellow Spikes!
    const greenDino = makeVinylMat('#10b981', 0.45);
    const yellowSpike = makeVinylMat('#facc15', 0.35);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.41, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), greenDino);
    dome.position.y = -0.18;
    dome.castShadow = true;
    g.add(dome);
    const spikeOffsets: [number, number, number][] = [
      [0.24, 0.14, 0.35],
      [0.28, -0.05, -0.1],
      [0.14, -0.26, -0.65],
      [-0.08, -0.38, -1.2],
    ];
    for (const [sy, sz, rx] of spikeOffsets) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 5), yellowSpike);
      sp.position.set(0, sy, sz);
      sp.rotation.x = rx;
      g.add(sp);
    }
  } else if (type === 'frog_hat') {
    // Hilarious Cute Frog Beanie with Big Googly Frog Eyes on Top!
    const frogGreen = makeVinylMat('#84cc16', 0.46);
    const whiteEye = makeVinylMat('#ffffff', 0.22);
    const pupilMat = makeVinylMat('#0f172a', 0.1);
    const blush = makeVinylMat('#fda4af', 0.6);
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), frogGreen);
    beanie.position.y = -0.15;
    beanie.castShadow = true;
    g.add(beanie);
    for (const sx of [-1, 1]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), frogGreen);
      bump.position.set(sx * 0.22, 0.2, 0.12);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), whiteEye);
      eye.position.set(sx * 0.22, 0.21, 0.2);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), pupilMat);
      pupil.position.set(sx * 0.22, 0.21, 0.285);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), blush);
      cheek.position.set(sx * 0.27, 0.05, 0.31);
      g.add(bump, eye, pupil, cheek);
    }
  } else if (type === 'astro_helm') {
    // Glossy White Space Astronaut Helmet with Reflective Gold Visor & Antenna!
    const suitWhite = makeVinylMat('#f8fafc', 0.2, 0.25);
    const goldVisor = makeVinylMat('#f59e0b', 0.08, 0.88);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.45, 22, 18), suitWhite);
    shell.position.y = -0.21;
    shell.castShadow = true;
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.25, Math.PI * 0.45), goldVisor);
    visor.position.set(0, -0.21, 0.11);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 8, 22), makeVinylMat('#334155', 0.35, 0.6));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.52;
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8), makeVinylMat('#cbd5e1', 0.25, 0.7));
    ant.position.set(0.43, 0.02, -0.04);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.2 }));
    tip.position.set(0.43, 0.2, -0.04);
    g.add(shell, visor, ring, ant, tip);
  } else if (type === 'samurai_helm') {
    // Authentic Lacquered Crimson & Gold Samurai Kabuto Helmet with Crescent Crest!
    const crimsonLacquer = makeVinylMat('#991b1b', 0.22, 0.55);
    const gold = makeVinylMat('#eab308', 0.18, 0.85);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), crimsonLacquer);
    dome.position.y = -0.15;
    dome.castShadow = true;
    // Layered neck guard (shikoro) wrapping back & sides
    const guard1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.49, 0.16, 18, 1, true, Math.PI * 0.25, Math.PI * 1.5), crimsonLacquer);
    guard1.position.y = -0.24;
    const guard2 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 18, 1, true, Math.PI * 0.28, Math.PI * 1.44), makeVinylMat('#0f172a', 0.3, 0.5));
    guard2.position.y = -0.36;
    // Twin golden crescent horns (kuwagata)
    const crestHub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), gold);
    crestHub.rotation.x = Math.PI / 2;
    crestHub.position.set(0, 0.04, 0.38);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.03), gold);
      horn.position.set(sx * 0.2, 0.24, 0.36);
      horn.rotation.z = -sx * 0.52;
      g.add(horn);
    }
    g.add(dome, guard1, guard2, crestHub);
  } else if (type === 'titan_helm') {
    // Heavy Tactical War-Mech / Hulkbuster Armored Helmet!
    const gunmetal = makeVinylMat('#334155', 0.22, 0.82);
    const crimson = makeVinylMat('#dc2626', 0.22, 0.65);
    const eyeGlow = new THREE.MeshStandardMaterial({ color: '#fecaca', emissive: '#ef4444', emissiveIntensity: 1.8 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.44, 22, 18), gunmetal);
    shell.position.y = -0.22;
    shell.scale.set(1.06, 0.96, 1.04);
    shell.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.66), crimson);
    ridge.position.set(0, 0.12, 0.02);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.24), gunmetal);
    jaw.position.set(0, -0.34, 0.32);
    const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.06), eyeGlow);
    visorBar.position.set(0, -0.17, 0.44);
    g.add(shell, ridge, jaw, visorBar);
  } else if (type === 'panda_hat') {
    // Plush White Panda Hood with Round Black Ears & Cute Cheek Patches!
    const white = makeVinylMat('#f8fafc', 0.55);
    const black = makeVinylMat('#0f172a', 0.48);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), white);
    hood.position.y = -0.17;
    hood.castShadow = true;
    g.add(hood);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), black);
      ear.position.set(sx * 0.28, 0.18, 0);
      g.add(ear);
    }
  } else if (type === 'shark_hood') {
    // Cute Blue Shark Hood with Tall Dorsal Fin & Friendly White Teeth Rim!
    const sharkBlue = makeVinylMat('#0284c7', 0.42);
    const white = makeVinylMat('#f8fafc', 0.35);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68), sharkBlue);
    dome.position.y = -0.18;
    dome.castShadow = true;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 4), sharkBlue);
    fin.position.set(0, 0.28, -0.06);
    fin.rotation.x = -0.32;
    g.add(dome, fin);
    for (let i = -2; i <= 2; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), white);
      tooth.rotation.x = Math.PI;
      tooth.position.set(i * 0.1, -0.05, 0.39);
      g.add(tooth);
    }
  }

  return g;
}

export function createProceduralFace(type: FaceType): THREE.Group {
  const g = new THREE.Group();
  if (type === 'none') return g;

  if (type === 'sunglasses') {
    const dark = makeVinylMat('#0f172a', 0.1, 0.72);
    const rim = makeVinylMat('#334155', 0.3, 0.45);
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.055), dark);
    lensL.position.set(-0.13, 0, 0);
    const lensR = lensL.clone();
    lensR.position.x = 0.13;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.045), rim);
    bridge.position.set(0, 0.025, 0);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.28), rim);
    armL.position.set(-0.22, 0.02, -0.14);
    const armR = armL.clone();
    armR.position.x = 0.22;
    g.add(lensL, lensR, bridge, armL, armR);
  } else if (type === 'visor') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.17, 0.11), makeVinylMat('#1e293b', 0.25, 0.6));
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.12, 0.125),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.55,
      })
    );
    g.add(frame, visor);
  } else if (type === 'round_glasses') {
    const frameMat = makeVinylMat('#1e293b', 0.25, 0.6);
    const glassMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.45, roughness: 0.1 });
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 18), frameMat);
    ringL.position.set(-0.125, 0, 0);
    const lensL = new THREE.Mesh(new THREE.CircleGeometry(0.082, 16), glassMat);
    lensL.position.set(-0.125, 0, 0);
    const ringR = ringL.clone();
    ringR.position.x = 0.125;
    const lensR = lensL.clone();
    lensR.position.x = 0.125;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.022), frameMat);
    g.add(ringL, lensL, ringR, lensR, bridge);
  } else if (type === 'mask') {
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.14), makeVinylMat('#1e293b', 0.65));
    cloth.position.set(0, -0.1, -0.02);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.03), makeVinylMat('#475569', 0.4, 0.4));
    vent.position.set(0, -0.1, 0.055);
    g.add(cloth, vent);
  } else if (type === 'iron_plate') {
    // Gold Titanium Iron Armor Faceplate with glowing cyan eyes!
    const gold = makeVinylMat('#facc15', 0.18, 0.78);
    const glow = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.8 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.1), gold);
    plate.position.set(0, -0.03, 0.01);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), glow);
    eyeL.position.set(-0.12, 0.04, 0.065);
    eyeL.rotation.z = -0.14;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    eyeR.rotation.z = 0.14;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.03), makeVinylMat('#78350f', 0.4));
    mouth.position.set(0, -0.14, 0.065);
    g.add(plate, eyeL, eyeR, mouth);
  } else if (type === 'doom_mask') {
    // Riveted Steel Doctor Doom Iron Mask with vertical mouth grille & glowing green eyes!
    const steel = makeVinylMat('#94a3b8', 0.22, 0.82);
    const darkSteel = makeVinylMat('#334155', 0.35, 0.65);
    const eyeGlow = new THREE.MeshStandardMaterial({ color: '#bbf7d0', emissive: '#22c55e', emissiveIntensity: 1.5 });
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.12), steel);
    mask.position.set(0, -0.04, 0.01);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.15), darkSteel);
    brow.position.set(0, 0.12, 0.03);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.04), eyeGlow);
    eyeL.position.set(-0.11, 0.04, 0.075);
    eyeL.rotation.z = -0.16;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    eyeR.rotation.z = 0.16;
    // Iconic vertical iron mouth slits
    const grilleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), darkSteel);
    grilleBox.position.set(0, -0.15, 0.06);
    g.add(mask, brow, eyeL, eyeR, grilleBox);
    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.08), steel);
      bar.position.set(i * 0.055, -0.15, 0.068);
      g.add(bar);
    }
  } else if (type === 'hero_domino') {
    // Classic Sleek Superhero Domino Eye Mask
    const maskMat = makeVinylMat('#0f172a', 0.25, 0.2);
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.4 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), maskMat);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.09), white);
    eyeL.position.set(-0.13, 0, 0.005);
    eyeL.rotation.z = -0.12;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.13;
    eyeR.rotation.z = 0.12;
    g.add(strip, eyeL, eyeR);
  } else if (type === 'cyber_eye') {
    // Ruby Laser Cyclops Visor!
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.12), makeVinylMat('#cbd5e1', 0.2, 0.8));
    const ruby = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.09, 0.14),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 1.6, roughness: 0.1 })
    );
    g.add(frame, ruby);
  } else if (type === 'cat_whiskers') {
    // Cute Pink Nose + 6 Playful Whiskers!
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), makeVinylMat('#f472b6', 0.4));
    nose.position.set(0, -0.08, 0.06);
    const whiskMat = makeVinylMat('#1e293b', 0.4);
    g.add(nose);
    for (const sx of [-1, 1]) {
      for (const [ry, dy] of [[0.14, -0.05], [0, -0.09], [-0.14, -0.13]]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.018), whiskMat);
        w.position.set(sx * 0.22, dy, 0.02);
        w.rotation.z = sx * ry;
        g.add(w);
      }
    }
  } else if (type === 'star_shades') {
    // Oversized Gold Star Party Sunglasses!
    const starMat = makeVinylMat('#facc15', 0.18, 0.5);
    const lensMat = makeVinylMat('#ec4899', 0.15, 0.5);
    for (const sx of [-1, 1]) {
      const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), starMat);
      s1.scale.set(1.1, 1.1, 0.35);
      s1.position.set(sx * 0.14, 0, 0.02);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.075, 5), lensMat);
      lens.position.set(sx * 0.14, 0, 0.06);
      g.add(s1, lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), starMat);
    bridge.position.set(0, 0.01, 0.03);
    g.add(bridge);
  } else if (type === 'scar_mask') {
    // Expressive Crimson & Black Tactical Eye-Patch Mask (Deadpool style)!
    const dark = makeVinylMat('#0f172a', 0.35);
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f8fafc', emissiveIntensity: 0.4 });
    for (const sx of [-1, 1]) {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.05), dark);
      patch.position.set(sx * 0.13, 0.01, 0.03);
      patch.rotation.z = sx * 0.18;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.065), white);
      eye.position.set(sx * 0.13, 0.02, 0.035);
      eye.rotation.z = sx * 0.24;
      g.add(patch, eye);
    }
  } else if (type === 'knight_visor') {
    // Articulated Brushed-Steel Samurai / Knight Face Guard!
    const steel = makeVinylMat('#cbd5e1', 0.2, 0.82);
    const gold = makeVinylMat('#eab308', 0.2, 0.8);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.14), steel);
    plate.position.set(0, -0.1, 0.02);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.15), gold);
    trim.position.set(0, 0.0, 0.025);
    g.add(plate, trim);
  }

  return g;
}

export function createProceduralHand(type: HandType): THREE.Group {
  const g = new THREE.Group();
  if (type === 'none') return g;

  if (type === 'mjolnir') {
    // Sculpted Brushed-Steel Thunder War Hammer held in right hand!
    const steel = makeVinylMat('#cbd5e1', 0.18, 0.85);
    const darkSteel = makeVinylMat('#475569', 0.28, 0.75);
    const grip = makeVinylMat('#78350f', 0.65);
    const runeGlow = new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 1.5 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.56, 10), grip);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.02, 0.14);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), steel);
    pommel.position.set(0, -0.02, -0.15);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.24), steel);
    head.position.set(0, -0.02, 0.44);
    head.castShadow = true;
    const capL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.2), darkSteel);
    capL.position.set(-0.19, -0.02, 0.44);
    const capR = capL.clone();
    capR.position.x = 0.19;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.25), runeGlow);
    rune.position.set(0, -0.02, 0.44);
    g.add(handle, pommel, head, capL, capR, rune);
  } else if (type === 'storm_axe') {
    // Stormbreaker-inspired Battle Axe + Hammer!
    const wood = makeVinylMat('#5c3a21', 0.72);
    const steel = makeVinylMat('#e2e8f0', 0.18, 0.88);
    const spark = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.3 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.82, 10), wood);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, -0.02, 0.24);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.28), steel);
    blade.position.set(0, 0.14, 0.58);
    blade.castShadow = true;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.05), spark);
    edge.position.set(0, 0.14, 0.72);
    const hammerBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.22), makeVinylMat('#64748b', 0.25, 0.8));
    hammerBack.position.set(0, -0.14, 0.56);
    g.add(shaft, blade, edge, hammerBack);
  } else if (type === 'plasma_blade') {
    // Glowing Neon Plasma Energy Sword!
    const hiltMat = makeVinylMat('#1e293b', 0.25, 0.8);
    const bladeGlow = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#38bdf8', emissiveIntensity: 2.2, roughness: 0.1 });
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.26, 12), hiltMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.set(0, 0, 0.04);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.06), makeVinylMat('#facc15', 0.2, 0.8));
    guard.position.set(0, 0, 0.18);
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.88, 12), bladeGlow);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, 0, 0.64);
    g.add(hilt, guard, blade);
  } else if (type === 'katana_hand') {
    // Polished Curved Steel Katana!
    const steel = makeVinylMat('#f1f5f9', 0.12, 0.92);
    const wrap = makeVinylMat('#dc2626', 0.55);
    const gold = makeVinylMat('#facc15', 0.2, 0.82);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.26), wrap);
    handle.position.set(0, 0, 0.02);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.028, 14), gold);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(0, 0, 0.16);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.88), steel);
    blade.position.set(0, 0.01, 0.6);
    blade.castShadow = true;
    g.add(handle, guard, blade);
  } else if (type === 'vibranium_shield') {
    // Mini Forearm-Mounted Concentric Vibranium Star Shield!
    const sh = new THREE.Group();
    sh.position.set(0.12, -0.02, 0.08);
    sh.rotation.z = Math.PI / 2;
    sh.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), makeVinylMat('#dc2626', 0.2, 0.65)),
      new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 24), makeVinylMat('#f8fafc', 0.18, 0.6)),
      new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 24), makeVinylMat('#dc2626', 0.2, 0.65)),
      new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 20), makeVinylMat('#1d4ed8', 0.2, 0.65)),
      new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 5), makeVinylMat('#ffffff', 0.15, 0.75))
    );
    g.add(sh);
  } else if (type === 'repulsor_gauntlet') {
    // Crimson & Gold Iron Armor Repulsor Gauntlet with Glowing Palm Core!
    const crimson = makeVinylMat('#b91c1c', 0.16, 0.78);
    const gold = makeVinylMat('#facc15', 0.18, 0.82);
    const palmGlow = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 2.0 });
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.24, 14), crimson);
    cuff.position.set(0, 0.06, 0);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), gold);
    fist.position.set(0, -0.04, 0.02);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14), palmGlow);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, -0.04, 0.15);
    g.add(cuff, fist, core);
  } else if (type === 'doom_orb') {
    // Levitating Mystic Emerald Doom Energy Sphere with Orbiting Arcane Rings!
    const orbMat = new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#16a34a', emissiveIntensity: 2.0, roughness: 0.1 });
    const ringMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#eab308', emissiveIntensity: 1.0 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), orbMat);
    orb.position.set(0, -0.02, 0.24);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 22), ringMat);
    r1.position.copy(orb.position);
    r1.rotation.x = 0.8;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 22), orbMat);
    r2.position.copy(orb.position);
    r2.rotation.y = 1.1;
    g.add(orb, r1, r2);
  } else if (type === 'magic_wand') {
    // Gleaming Star Magic Wand!
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.54, 10), makeVinylMat('#ec4899', 0.35));
    stick.rotation.x = Math.PI / 2;
    stick.position.set(0, 0, 0.22);
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14),
      new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 1.0, roughness: 0.18 })
    );
    star.position.set(0, 0, 0.52);
    g.add(stick, star);
  } else if (type === 'toy_hammer') {
    // Classic Playful Squeaky Arcade Mallet!
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.52, 10), makeVinylMat('#facc15', 0.4));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, 0.16);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 16), makeVinylMat('#ef4444', 0.38));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0, 0, 0.44);
    const endL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), makeVinylMat('#facc15', 0.35));
    endL.rotation.z = Math.PI / 2;
    endL.position.set(-0.2, 0, 0.44);
    const endR = endL.clone();
    endR.position.x = 0.2;
    g.add(handle, barrel, endL, endR);
  } else if (type === 'lollipop') {
    // Cute Giant Swirl Candy Lollipop!
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 8), makeVinylMat('#f8fafc', 0.3));
    stick.rotation.x = Math.PI / 2;
    stick.position.set(0, 0, 0.18);
    const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 20), makeVinylMat('#ec4899', 0.22));
    candy.rotation.z = Math.PI / 2;
    candy.position.set(0, 0, 0.48);
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 18), makeVinylMat('#ffffff', 0.25));
    swirl.rotation.y = Math.PI / 2;
    swirl.position.set(0.035, 0, 0.48);
    g.add(stick, candy, swirl);
  } else if (type === 'golden_trophy') {
    // Gleaming Championship Gold Trophy!
    const gold = makeVinylMat('#facc15', 0.15, 0.88);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 14), makeVinylMat('#0f172a', 0.35));
    base.position.set(0, 0.02, 0.18);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.14, 12), gold);
    stem.position.set(0, 0.12, 0.18);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.24, 16), gold);
    cup.position.set(0, 0.28, 0.18);
    const handleL = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 14), gold);
    handleL.position.set(-0.15, 0.29, 0.18);
    const handleR = handleL.clone();
    handleR.position.x = 0.15;
    g.add(base, stem, cup, handleL, handleR);
  }

  return g;
}

export function createProceduralChest(c: PlayerCustomization): THREE.Group {
  const g = new THREE.Group();
  // Realistic 3D sculpted torso armor / chest emblems matching equipped hero/cute pieces!
  if (c.hat === 'iron_helm' || c.back === 'arc_pack' || c.hat === 'titan_helm') {
    const gold = makeVinylMat(c.hat === 'titan_helm' ? '#94a3b8' : '#facc15', 0.18, 0.82);
    const arcGlow = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 2.0 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.08), gold);
    plate.position.set(0, 0.06, 0.03);
    const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 18), makeVinylMat('#cbd5e1', 0.2, 0.85));
    reactorRing.position.set(0, 0.07, 0.08);
    const reactorCore = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), arcGlow);
    reactorCore.position.set(0, 0.07, 0.085);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.08, 20), gold);
    belt.position.set(0, -0.18, -0.3);
    g.add(plate, reactorRing, reactorCore, belt);
  } else if (c.hat === 'doom_hood' || c.face === 'doom_mask' || c.back === 'doom_cape') {
    const steel = makeVinylMat('#94a3b8', 0.22, 0.84);
    const gold = makeVinylMat('#eab308', 0.2, 0.8);
    const leather = makeVinylMat('#451a03', 0.65);
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.08), steel);
    chestPlate.position.set(0, 0.06, 0.03);
    for (const sx of [-0.18, 0.18]) {
      const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14), gold);
      medallion.rotation.x = Math.PI / 2;
      medallion.position.set(sx, 0.2, 0.06);
      g.add(medallion);
    }
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.358, 0.358, 0.09, 20), leather);
    belt.position.set(0, -0.18, -0.3);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.06), gold);
    buckle.position.set(0, -0.18, 0.06);
    g.add(chestPlate, belt, buckle);
  } else if (c.hat === 'cap_helm' || c.back === 'hero_shield') {
    const white = makeVinylMat('#f8fafc', 0.3, 0.2);
    const red = makeVinylMat('#dc2626', 0.35);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 5), white);
    star.rotation.x = Math.PI / 2;
    star.position.set(0, 0.08, 0.06);
    for (let i = -1; i <= 1; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.04), i === 0 ? red : white);
      stripe.position.set(i * 0.1, -0.11, 0.05);
      g.add(stripe);
    }
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.358, 0.358, 0.08, 20), makeVinylMat('#78350f', 0.6));
    belt.position.set(0, -0.2, -0.3);
    g.add(star, belt);
  } else if (c.hat === 'thor_helm' || c.back === 'thunder_hammer' || c.hand === 'mjolnir') {
    const silver = makeVinylMat('#cbd5e1', 0.18, 0.85);
    for (const rowY of [0.14, -0.02]) {
      for (const sx of [-0.14, 0.14]) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14), silver);
        disc.rotation.x = Math.PI / 2;
        disc.position.set(sx, rowY, 0.055);
        g.add(disc);
      }
    }
  } else if (c.hat === 'spidey_mask' || c.back === 'spidey_legs') {
    const emblemMat = makeVinylMat(c.back === 'spidey_legs' ? '#facc15' : '#0f172a', 0.2, 0.7);
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), emblemMat);
    body.scale.set(0.85, 1.3, 0.35);
    body.position.set(0, 0.07, 0.06);
    g.add(body);
    for (const sx of [-1, 1]) {
      for (const dy of [-0.04, 0.04]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.03), emblemMat);
        leg.position.set(sx * 0.1, 0.07 + dy, 0.055);
        leg.rotation.z = sx * dy * 8;
        g.add(leg);
      }
    }
  } else if (c.hat === 'samurai_helm') {
    const gold = makeVinylMat('#eab308', 0.2, 0.8);
    const crimson = makeVinylMat('#991b1b', 0.25, 0.5);
    for (let i = 0; i < 3; i++) {
      const lam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.07), i % 2 === 0 ? crimson : gold);
      lam.position.set(0, 0.14 - i * 0.1, 0.04);
      g.add(lam);
    }
  } else if (c.hat === 'dino_hood' || c.back === 'dino_tail' || c.hat === 'shark_hood') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), makeVinylMat('#fef9c3', 0.55));
    belly.scale.set(1.0, 1.25, 0.32);
    belly.position.set(0, 0.0, 0.01);
    g.add(belly);
  }
  return g;
}

export function createProceduralBack(type: BackType, accentColor: string): THREE.Group {
  const g = new THREE.Group();
  if (type === 'none') return g;

  if (type === 'jetpack') {
    const metal = makeVinylMat('#cbd5e1', 0.24, 0.68);
    const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 14), metal);
    tankL.position.set(-0.13, 0, 0);
    tankL.castShadow = true;
    const tankR = tankL.clone();
    tankR.position.x = 0.13;
    const capL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), makeVinylMat(accentColor, 0.35));
    capL.position.set(-0.13, 0.22, 0);
    const capR = capL.clone();
    capR.position.x = 0.13;
    const nozzleL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 10), makeVinylMat('#ff6b00', 0.3));
    nozzleL.position.set(-0.13, -0.27, 0);
    const nozzleR = nozzleL.clone();
    nozzleR.position.x = 0.13;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.09), makeVinylMat(accentColor, 0.4));
    plate.position.z = 0.06;
    g.add(tankL, tankR, capL, capR, nozzleL, nozzleR, plate);
  } else if (type === 'backpack') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.24), makeVinylMat(accentColor, 0.52));
    bag.castShadow = true;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.25), makeVinylMat('#1e293b', 0.5));
    flap.position.y = 0.18;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.09), makeVinylMat('#f8fafc', 0.48));
    pocket.position.set(0, -0.09, -0.14);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), makeVinylMat('#facc15', 0.25, 0.5));
    buckle.position.set(0, 0.09, -0.13);
    g.add(bag, flap, pocket, buckle);
  } else if (type === 'cape') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 0.05), makeVinylMat(accentColor, 0.58));
    cape.position.set(0, -0.18, -0.06);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), makeVinylMat('#facc15', 0.25, 0.6));
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(0, 0.16, -0.02);
    g.add(cape, clasp);
  } else if (type === 'wings') {
    const feather = makeVinylMat('#ffffff', 0.32);
    const tipMat = makeVinylMat('#bae6fd', 0.35);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.055), feather);
    wingL.position.set(-0.29, 0.06, -0.04);
    wingL.rotation.y = 0.35;
    wingL.rotation.z = 0.22;
    const subL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.045), tipMat);
    subL.position.set(-0.24, -0.1, -0.05);
    subL.rotation.y = 0.35;
    subL.rotation.z = 0.08;
    const wingR = wingL.clone();
    wingR.position.x = 0.29;
    wingR.rotation.y = -0.35;
    wingR.rotation.z = -0.22;
    const subR = subL.clone();
    subR.position.x = 0.24;
    subR.rotation.y = -0.35;
    subR.rotation.z = -0.08;
    g.add(wingL, subL, wingR, subR);
  } else if (type === 'hero_shield') {
    // Iconic Concentric Vibranium Star Shield strapped cleanly on the back!
    const shieldGrp = new THREE.Group();
    shieldGrp.position.set(0, 0.04, -0.08);
    shieldGrp.rotation.x = Math.PI / 2;
    const redRing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 28), makeVinylMat('#dc2626', 0.22, 0.6));
    const whiteRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 28), makeVinylMat('#f8fafc', 0.2, 0.55));
    const redInner = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 28), makeVinylMat('#dc2626', 0.22, 0.6));
    const blueCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 24), makeVinylMat('#1d4ed8', 0.22, 0.6));
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 5), makeVinylMat('#ffffff', 0.18, 0.7));
    shieldGrp.add(redRing, whiteRing, redInner, blueCore, star);
    g.add(shieldGrp);
  } else if (type === 'arc_pack') {
    // Iron Armor Repulsor Flight Pack with Glowing Cyan Arc Reactor Core!
    const crimson = makeVinylMat('#b91c1c', 0.18, 0.72);
    const gold = makeVinylMat('#facc15', 0.2, 0.78);
    const arcGlow = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.9, roughness: 0.1 });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.16), crimson);
    housing.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.18), gold);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 18), arcGlow);
    core.rotation.x = Math.PI / 2;
    core.position.z = -0.1;
    g.add(housing, trim, core);
    for (const sx of [-0.26, 0.26]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.06), crimson);
      fin.position.set(sx, 0.12, -0.06);
      fin.rotation.z = sx > 0 ? -0.35 : 0.35;
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 10), arcGlow);
      nozzle.position.set(sx * 0.65, -0.28, -0.02);
      g.add(fin, nozzle);
    }
  } else if (type === 'doom_cape') {
    // Royal Deep-Emerald Doctor Doom Flowing Cloak with Golden Shoulder Clasps!
    const emerald = makeVinylMat('#15803d', 0.6, 0.06);
    const gold = makeVinylMat('#eab308', 0.2, 0.78);
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.86, 0.06), emerald);
    cloak.position.set(0, -0.2, -0.08);
    cloak.rotation.x = 0.2;
    cloak.castShadow = true;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.1), makeVinylMat('#14532d', 0.65));
    collar.position.set(0, 0.22, -0.01);
    for (const sx of [-0.26, 0.26]) {
      const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14), gold);
      clasp.rotation.x = Math.PI / 2;
      clasp.position.set(sx, 0.22, -0.06);
      g.add(clasp);
    }
    const chain = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.04), gold);
    chain.position.set(0, 0.22, -0.06);
    g.add(cloak, collar, chain);
  } else if (type === 'thunder_hammer') {
    // Chunky Brushed-Steel Thunder War Hammer (Mjolnir-style) strapped diagonally!
    const steel = makeVinylMat('#cbd5e1', 0.22, 0.78);
    const grip = makeVinylMat('#78350f', 0.65);
    const spark = new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 1.4 });
    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0.05, -0.12);
    hGrp.rotation.z = -0.68;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.26), steel);
    head.position.y = 0.24;
    head.castShadow = true;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.28), spark);
    rune.position.y = 0.24;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 10), grip);
    handle.position.y = -0.12;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), steel);
    pommel.position.y = -0.4;
    hGrp.add(head, rune, handle, pommel);
    g.add(hGrp);
  } else if (type === 'spidey_legs') {
    // 4 Articulated Golden-Crimson Mechanical Iron-Spider Legs fanning behind back!
    const gold = makeVinylMat('#facc15', 0.18, 0.8);
    const crimson = makeVinylMat('#b91c1c', 0.25, 0.65);
    const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), crimson);
    hub.position.z = -0.06;
    g.add(hub);
    const configs: [number, number, number][] = [
      [-1, 0.26, 0.65],
      [1, 0.26, -0.65],
      [-1, -0.05, 1.15],
      [1, -0.05, -1.15],
    ];
    for (const [sx, py, rz] of configs) {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.12, py, -0.08);
      leg.rotation.z = rz;
      const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.54, 8), gold);
      seg1.position.set(0, 0.26, -0.08);
      seg1.rotation.x = -0.35;
      const joint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), crimson);
      joint.position.set(0, 0.52, -0.18);
      const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.5, 8), gold);
      seg2.position.set(sx * 0.1, 0.68, -0.02);
      seg2.rotation.x = 0.75;
      seg2.rotation.z = -sx * 0.35;
      leg.add(seg1, joint, seg2);
      g.add(leg);
    }
  } else if (type === 'dual_katanas') {
    // Crossed Twin Ninja Katanas with Red Wraps & Gold Guards!
    const scabbardMat = makeVinylMat('#0f172a', 0.3, 0.45);
    const wrapMat = makeVinylMat('#dc2626', 0.55);
    const gold = makeVinylMat('#facc15', 0.2, 0.78);
    for (const sx of [-1, 1]) {
      const sword = new THREE.Group();
      sword.position.set(0, 0.04, -0.09);
      sword.rotation.z = sx * 0.58;
      const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.04), scabbardMat);
      sheath.position.y = -0.08;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.09), gold);
      guard.position.y = 0.38;
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.045), wrapMat);
      hilt.position.y = 0.52;
      sword.add(sheath, guard, hilt);
      g.add(sword);
    }
  } else if (type === 'dino_tail') {
    // Cute Chunky Green Dinosaur Tail with Yellow Spikes!
    const green = makeVinylMat('#10b981', 0.45);
    const yellow = makeVinylMat('#facc15', 0.35);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.72, 10), green);
    tail.position.set(0, -0.28, -0.26);
    tail.rotation.x = -1.25;
    tail.castShadow = true;
    g.add(tail);
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), yellow);
      sp.position.set(0, -0.15 - i * 0.07, -0.14 - i * 0.18);
      sp.rotation.x = -0.35;
      g.add(sp);
    }
  } else if (type === 'angel_wings') {
    // Radiant White & Gold Feathered Guardian Wings!
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef3c7', emissiveIntensity: 0.25, roughness: 0.28 });
    const gold = makeVinylMat('#facc15', 0.2, 0.72);
    for (const sx of [-1, 1]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.055), white);
      top.position.set(sx * 0.38, 0.16, -0.06);
      top.rotation.y = -sx * 0.32;
      top.rotation.z = -sx * 0.35;
      const mid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.05), gold);
      mid.position.set(sx * 0.32, -0.02, -0.07);
      mid.rotation.y = -sx * 0.32;
      mid.rotation.z = -sx * 0.18;
      const low = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.045), white);
      low.position.set(sx * 0.24, -0.18, -0.08);
      low.rotation.y = -sx * 0.32;
      g.add(top, mid, low);
    }
  } else if (type === 'shoulder_cannon') {
    // War-Mech Articulated Over-Shoulder Tactical Cannon!
    const metal = makeVinylMat('#334155', 0.22, 0.85);
    const red = makeVinylMat('#ef4444', 0.28, 0.55);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.18), metal);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.46, 10), metal);
    arm.position.set(0.24, 0.34, -0.02);
    arm.rotation.z = -0.35;
    const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.44), metal);
    gunBody.position.set(0.34, 0.52, 0.18);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 10), red);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.34, 0.52, 0.48);
    g.add(pack, arm, gunBody, barrel);
  } else if (type === 'dragon_wings') {
    // Bold Sculpted Crimson & Gold Armored Dragon Wings!
    const crimson = makeVinylMat('#991b1b', 0.3, 0.45);
    const gold = makeVinylMat('#f59e0b', 0.22, 0.72);
    for (const sx of [-1, 1]) {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.07), gold);
      spine.position.set(sx * 0.42, 0.24, -0.1);
      spine.rotation.y = -sx * 0.36;
      spine.rotation.z = -sx * 0.34;
      const web1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 3), crimson);
      web1.position.set(sx * 0.42, -0.02, -0.12);
      web1.rotation.z = sx * 0.55;
      web1.rotation.y = -sx * 0.32;
      g.add(spine, web1);
    }
  }

  return g;
}

function createNameTag(name: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 56);

  ctx.fillStyle = 'rgba(31, 27, 22, 0.78)';
  ctx.beginPath();
  ctx.roundRect(22, 10, 212, 36, 10);
  ctx.fill();

  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdfbf7';
  ctx.fillText(name.slice(0, 14), 128, 29);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.39, 1);
  sprite.position.set(0, 2.08, 0);
  return sprite;
}

function createEmoteBubbleSprite(emote: EmoteType): THREE.Sprite {
  const def = EMOTE_CATALOG.find((e) => e.id === emote) || EMOTE_CATALOG[0];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 112);

  // Drop shadow pill
  ctx.fillStyle = 'rgba(11, 22, 48, 0.32)';
  ctx.beginPath();
  ctx.roundRect(22, 16, 212, 68, 30);
  ctx.fill();

  // Speech bubble pointer triangle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(112, 76);
  ctx.lineTo(144, 76);
  ctx.lineTo(128, 102);
  ctx.closePath();
  ctx.fill();

  // Main bright pill with white border
  ctx.fillStyle = def.color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(20, 10, 216, 68, 30);
  ctx.fill();
  ctx.stroke();

  // Inner subtle highlight strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.roundRect(34, 16, 188, 16, 8);
  ctx.fill();

  // Bold arcade label
  ctx.font = '800 32px "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f1c38';
  ctx.fillText(def.bubbleText, 128, 48);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(def.bubbleText, 128, 45);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.72, 0.75, 1);
  sprite.position.set(0, 2.72, 0);
  return sprite;
}

function clearGroup(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      }
    });
  }
}

export async function createCharacterRig(
  initialCustomization: PlayerCustomization,
  nickname?: string
): Promise<CharacterRig> {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const bodyMaterials: THREE.MeshStandardMaterial[] = [];
  const accentMaterials: THREE.MeshStandardMaterial[] = [];
  const skinMaterials: THREE.MeshStandardMaterial[] = [];

  const bodyMat = makeVinylMat(initialCustomization.bodyColor, 0.42);
  const accentMat = makeVinylMat(initialCustomization.accentColor, 0.45);
  const skinMat = makeVinylMat(initialCustomization.skinColor, 0.48);
  bodyMaterials.push(bodyMat);
  accentMaterials.push(accentMat);
  skinMaterials.push(skinMat);

  let headSocket = new THREE.Group();
  let faceSocket = new THREE.Group();
  let chestSocket = new THREE.Group();
  let handSocket = new THREE.Group();
  let backSocket = new THREE.Group();
  let leftArm: THREE.Object3D = new THREE.Group();
  let rightArm: THREE.Object3D = new THREE.Group();
  let leftLeg: THREE.Object3D = new THREE.Group();
  let rightLeg: THREE.Object3D = new THREE.Group();

  const glbBase = await assetManager.loadModel('base_character');
  if (glbBase) {
    bodyPivot.add(glbBase);
    glbBase.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const mName = (mat?.name || mesh.name || '').toLowerCase();
        if (mName.includes('body')) bodyMaterials.push(mat);
        else if (mName.includes('accent') || mName.includes('shoe') || mName.includes('pants')) accentMaterials.push(mat);
        else if (mName.includes('skin') || mName.includes('head') || mName.includes('hand')) skinMaterials.push(mat);
      }
    });

    headSocket = (glbBase.getObjectByName('head_socket') as THREE.Group) || headSocket;
    faceSocket = (glbBase.getObjectByName('face_socket') as THREE.Group) || faceSocket;
    backSocket = (glbBase.getObjectByName('back_socket') as THREE.Group) || backSocket;
    if (!headSocket.parent) { headSocket.position.set(0, 1.54, 0); bodyPivot.add(headSocket); }
    if (!faceSocket.parent) { faceSocket.position.set(0, 1.32, 0.34); bodyPivot.add(faceSocket); }
    if (!backSocket.parent) { backSocket.position.set(0, 0.85, -0.34); bodyPivot.add(backSocket); }

    leftArm = glbBase.getObjectByName('arm_l') || leftArm;
    rightArm = glbBase.getObjectByName('arm_r') || rightArm;
    leftLeg = glbBase.getObjectByName('leg_l') || leftLeg;
    rightLeg = glbBase.getObjectByName('leg_r') || rightLeg;
  } else {
    // Expressive matte-vinyl runner figure
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.36, 10, 20), bodyMat);
    torso.position.y = 0.78;
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyPivot.add(torso);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), makeVinylMat('#fdfbf7', 0.5));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.03;
    bodyPivot.add(collar);

    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.33, 0.22, 20), accentMat);
    shorts.position.y = 0.56;
    shorts.castShadow = true;
    bodyPivot.add(shorts);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.355, 22, 18), skinMat);
    head.position.y = 1.33;
    head.scale.set(1.03, 0.96, 1.0);
    head.castShadow = true;
    bodyPivot.add(head);

    // Expressive eyes with glossy catchlights + rosy cheeks
    const eyeMat = makeVinylMat('#1f1b16', 0.08, 0.2);
    const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const blushMat = new THREE.MeshStandardMaterial({
      color: '#f4847a',
      transparent: true,
      opacity: 0.45,
      roughness: 0.8,
    });

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), eyeMat);
      eye.scale.set(0.85, 1.15, 0.7);
      eye.position.set(sx * 0.115, 1.35, 0.325);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glintMat);
      glint.position.set(sx * 0.115 + 0.016, 1.372, 0.358);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), blushMat);
      cheek.scale.set(1.1, 0.6, 0.35);
      cheek.position.set(sx * 0.19, 1.27, 0.295);
      bodyPivot.add(eye, glint, cheek);
    }

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.095, 0.25, 8, 12);
    const buildArm = (sx: number) => {
      const grp = new THREE.Group();
      grp.position.set(sx * 0.42, 0.94, 0);
      const m = new THREE.Mesh(armGeo, bodyMat);
      m.position.y = -0.14;
      m.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), skinMat);
      hand.position.y = -0.32;
      grp.add(m, hand);
      bodyPivot.add(grp);
      return grp;
    };
    leftArm = buildArm(-1);
    rightArm = buildArm(1);

    // Legs + sneakers with white sole
    const legGeo = new THREE.CapsuleGeometry(0.108, 0.22, 8, 12);
    const shoeGeo = new THREE.BoxGeometry(0.22, 0.13, 0.33);
    const soleGeo = new THREE.BoxGeometry(0.23, 0.045, 0.34);
    const soleMat = makeVinylMat('#fdfbf7', 0.6);

    const buildLeg = (sx: number) => {
      const grp = new THREE.Group();
      grp.position.set(sx * 0.16, 0.44, 0);
      const m = new THREE.Mesh(legGeo, accentMat);
      m.position.y = -0.14;
      m.castShadow = true;
      const shoe = new THREE.Mesh(shoeGeo, accentMat);
      shoe.position.set(0, -0.33, 0.05);
      shoe.castShadow = true;
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(0, -0.39, 0.05);
      grp.add(m, shoe, sole);
      bodyPivot.add(grp);
      return grp;
    };
    leftLeg = buildLeg(-1);
    rightLeg = buildLeg(1);

    headSocket.name = 'head_socket';
    headSocket.position.set(0, 1.56, 0);
    bodyPivot.add(headSocket);

    faceSocket.name = 'face_socket';
    faceSocket.position.set(0, 1.35, 0.35);
    bodyPivot.add(faceSocket);

    chestSocket.name = 'chest_socket';
    chestSocket.position.set(0, 0.78, 0.3);
    bodyPivot.add(chestSocket);

    handSocket.name = 'hand_socket';
    handSocket.position.set(0, -0.34, 0.06);
    rightArm.add(handSocket);

    backSocket.name = 'back_socket';
    backSocket.position.set(0, 0.86, -0.34);
    bodyPivot.add(backSocket);
  }

  if (!chestSocket.parent) {
    chestSocket.position.set(0, 0.78, 0.3);
    bodyPivot.add(chestSocket);
  }
  if (!handSocket.parent) {
    handSocket.position.set(0, -0.34, 0.06);
    rightArm.add(handSocket);
  }

  // Soft contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 22),
    new THREE.MeshBasicMaterial({ color: '#1f1b16', transparent: true, opacity: 0.2, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Squash & stretch spring state
  let squashVal = 0;
  let squashVel = 0;
  let prevState: AnimState = 'idle';
  let bubbleTimer = 0;
  let bubbleAge = 0;
  let currentBubbleEmote: EmoteType | null = null;
  let kartMode = false;
  let kartGroup: THREE.Group | null = null;
  let kartWheels: THREE.Mesh[] = [];
  let kartFlames: THREE.Mesh[] = [];

  const buildKartGroup = (c: PlayerCustomization): THREE.Group => {
    const g = new THREE.Group();
    const chassisMat = makeVinylMat(c.bodyColor, 0.26, 0.32);
    const accentMatK = makeVinylMat(c.accentColor, 0.32, 0.25);
    const darkMat = makeVinylMat('#0f172a', 0.45, 0.25);
    const rimMat = makeVinylMat('#e2e8f0', 0.2, 0.7);

    // Main low-slung arcade kart body
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 1.88), chassisMat);
    base.position.set(0, 0.34, 0.02);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Tapered front nose cone
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 0.56), accentMatK);
    nose.position.set(0, 0.32, 1.06);
    nose.castShadow = true;
    g.add(nose);

    // Front bumper bar
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 0.18), darkMat);
    bumper.position.set(0, 0.22, 1.32);
    g.add(bumper);

    // Sidepods with racing stripes
    for (const sx of [-0.64, 0.64]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.02), accentMatK);
      pod.position.set(sx, 0.32, -0.02);
      pod.castShadow = true;
      g.add(pod);
    }

    // Rear racing wing / spoiler
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.34), accentMatK);
    wing.position.set(0, 0.92, -0.92);
    wing.rotation.x = 0.18;
    wing.castShadow = true;
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.16), darkMat);
    strutL.position.set(-0.42, 0.68, -0.88);
    const strutR = strutL.clone();
    strutR.position.x = 0.42;
    g.add(wing, strutL, strutR);

    // Twin glowing turbo exhaust pipes + dynamic NOS fire cones!
    kartFlames = [];
    const nosFlameMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 });
    for (const sx of [-0.26, 0.26]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.36, 10), darkMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.44, -1.04);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 10), nosFlameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(sx, 0.44, -1.48);
      flame.scale.set(0.55, 0.35, 0.55);
      g.add(pipe, flame);
      kartFlames.push(flame);
    }

    // Steering wheel
    const steer = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 16), darkMat);
    steer.position.set(0, 0.74, 0.56);
    steer.rotation.x = 0.55;
    g.add(steer);

    // 4 Chunky Racing Wheels
    kartWheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.24, 16);
    const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.26, 10);
    const wheelPositions: [number, number, number][] = [
      [-0.72, 0.28, 0.76],
      [0.72, 0.28, 0.76],
      [-0.74, 0.3, -0.68],
      [0.74, 0.3, -0.68],
    ];
    for (const [wx, wy, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      wheel.castShadow = true;
      const hub = new THREE.Mesh(hubGeo, rimMat);
      wheel.add(hub);
      g.add(wheel);
      kartWheels.push(wheel);
    }
    return g;
  };

  const disposeKartGroup = () => {
    if (!kartGroup) return;
    root.remove(kartGroup);
    kartGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
    kartGroup = null;
    kartWheels = [];
    kartFlames = [];
  };

  const disposeEmoteSprite = () => {
    if (rig.emoteSprite) {
      rig.root.remove(rig.emoteSprite);
      (rig.emoteSprite.material as THREE.SpriteMaterial).map?.dispose();
      rig.emoteSprite.material.dispose();
      rig.emoteSprite = undefined;
    }
    currentBubbleEmote = null;
    bubbleTimer = 0;
  };

  const rig: CharacterRig = {
    root,
    bodyPivot,
    headSocket,
    faceSocket,
    chestSocket,
    handSocket,
    backSocket,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    bodyMaterials,
    accentMaterials,
    skinMaterials,
    customization: { ...initialCustomization },
    animTime: Math.random() * 10,
    triggerSquash: (amount = -0.22) => {
      squashVel += amount * 14;
    },
    showEmoteBubble: (emote: EmoteType | null) => {
      if (!emote) {
        disposeEmoteSprite();
        return;
      }
      if (currentBubbleEmote === emote && rig.emoteSprite && bubbleTimer > 0.4) {
        bubbleTimer = 2.3;
        return;
      }
      disposeEmoteSprite();
      currentBubbleEmote = emote;
      bubbleTimer = 2.3;
      bubbleAge = 0;
      rig.emoteSprite = createEmoteBubbleSprite(emote);
      rig.emoteSprite.scale.set(0.01, 0.01, 1);
      rig.root.add(rig.emoteSprite);
    },
    setKartMode: (enabled: boolean) => {
      kartMode = enabled;
      disposeKartGroup();
      if (enabled) {
        kartGroup = buildKartGroup(rig.customization);
        rig.root.add(kartGroup);
      }
    },
    applyCustomization: async (c: PlayerCustomization) => {
      rig.customization = { ...c };
      rig.bodyMaterials.forEach((m) => m.color.set(c.bodyColor));
      rig.accentMaterials.forEach((m) => m.color.set(c.accentColor));
      rig.skinMaterials.forEach((m) => m.color.set(c.skinColor));

      clearGroup(rig.headSocket);
      if (c.hat !== 'none') {
        const glb = await assetManager.loadModel(`hat_${c.hat}`);
        if (glb) {
          glb.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
              if (mat?.name?.toLowerCase().includes('accent')) mat.color.set(c.accentColor);
            }
          });
          rig.headSocket.add(glb);
        } else {
          rig.headSocket.add(createProceduralHat(c.hat, c.accentColor));
        }
      }

      clearGroup(rig.faceSocket);
      if (c.face !== 'none') {
        const glb = await assetManager.loadModel(`face_${c.face}`);
        if (glb) rig.faceSocket.add(glb);
        else rig.faceSocket.add(createProceduralFace(c.face));
      }

      clearGroup(rig.chestSocket);
      rig.chestSocket.add(createProceduralChest(c));

      clearGroup(rig.handSocket);
      const handId = c.hand || 'none';
      if (handId !== 'none') {
        rig.handSocket.add(createProceduralHand(handId));
      }

      clearGroup(rig.backSocket);
      if (c.back !== 'none') {
        const glb = await assetManager.loadModel(`back_${c.back}`);
        if (glb) {
          glb.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
              if (mat?.name?.toLowerCase().includes('accent')) mat.color.set(c.accentColor);
            }
          });
          rig.backSocket.add(glb);
        } else {
          rig.backSocket.add(createProceduralBack(c.back, c.accentColor));
        }
      }
    },
    updateAnimation: (dt: number, state: AnimState, speedRatio = 1, turnRate = 0) => {
      // Trigger automatic squash/stretch on state transitions
      if (state !== prevState) {
        if (state === 'jump') squashVel += 3.2; // stretch upward
        if (state === 'dive') squashVel += 2.6;
        if ((prevState === 'fall' || prevState === 'jump' || prevState === 'dive') && (state === 'run' || state === 'idle')) {
          squashVel -= 3.6; // squash on land
        }
        prevState = state;
      }

      // Damped harmonic spring for squash & stretch
      const stiffness = 140;
      const damping = 14;
      squashVel += (-stiffness * squashVal - damping * squashVel) * dt;
      squashVal += squashVel * dt;
      const sy = THREE.MathUtils.clamp(1 + squashVal, 0.76, 1.26);
      const sxz = 1 / Math.sqrt(sy);
      rig.bodyPivot.scale.set(sxz, sy, sxz);

      rig.animTime += dt * (state === 'run' ? THREE.MathUtils.clamp(speedRatio, 0.65, 1.35) : 1);
      const t = rig.animTime;
      const k = Math.min(1, dt * 14);

      let targetPitch = 0;
      let targetRoll = THREE.MathUtils.clamp(-turnRate * 0.14, -0.22, 0.22);
      let targetY = 0;
      let lArmX = 0;
      let rArmX = 0;
      let lArmZ = 0;
      let rArmZ = 0;
      let lLegX = 0;
      let rLegX = 0;

      if (state === 'idle') {
        targetY = Math.sin(t * 2.8) * 0.025;
        lArmX = Math.sin(t * 2.2) * 0.08;
        rArmX = -Math.sin(t * 2.2) * 0.08;
      } else if (state === 'run') {
        const freq = 12.5;
        const swing = Math.sin(t * freq);
        lLegX = swing * 0.9;
        rLegX = -swing * 0.9;
        lArmX = -swing * 0.8;
        rArmX = swing * 0.8;
        targetY = Math.abs(swing) * 0.095;
        targetPitch = 0.16 * Math.min(1, speedRatio);
        targetRoll += swing * 0.07;
      } else if (state === 'jump') {
        lArmX = -2.35;
        rArmX = -2.35;
        lLegX = 0.45;
        rLegX = -0.25;
        targetPitch = -0.08;
      } else if (state === 'fall') {
        lArmX = -2.1 + Math.sin(t * 14) * 0.22;
        rArmX = -2.1 - Math.sin(t * 14) * 0.22;
        lLegX = 0.25;
        rLegX = -0.25;
        targetPitch = 0.06;
      } else if (state === 'dive') {
        targetPitch = 1.28;
        targetY = 0.44;
        lArmX = -2.75;
        rArmX = -2.75;
        lLegX = 0.35;
        rLegX = 0.35;
      } else if (state === 'stunned') {
        targetRoll = Math.sin(t * 18) * 0.42;
        lArmX = -1.6;
        rArmX = -1.6;
      } else if (state === 'win') {
        targetY = Math.abs(Math.sin(t * 6)) * 0.24;
        lArmX = -2.65 + Math.sin(t * 9) * 0.28;
        rArmX = -2.65 - Math.sin(t * 9) * 0.28;
        lLegX = Math.sin(t * 6) * 0.32;
        rLegX = -Math.sin(t * 6) * 0.32;
      } else if (state === 'emote_wave') {
        // Friendly big right-hand wave!
        targetY = Math.abs(Math.sin(t * 5.2)) * 0.08;
        targetRoll = -0.1 + Math.sin(t * 8) * 0.06;
        rArmX = -2.75;
        rArmZ = 0.42 + Math.sin(t * 16) * 0.48;
        lArmX = -0.25;
        lArmZ = -0.2;
      } else if (state === 'emote_taunt') {
        // Mischievous mocking sway + bouncy knees + teasing arms!
        targetY = Math.abs(Math.sin(t * 10.5)) * 0.14;
        targetRoll = Math.sin(t * 10.5) * 0.28;
        targetPitch = -0.08 + Math.sin(t * 21) * 0.06;
        lArmX = -1.35 + Math.sin(t * 14) * 0.35;
        rArmX = -1.35 - Math.sin(t * 14) * 0.35;
        lArmZ = -0.75 - Math.sin(t * 10.5) * 0.25;
        rArmZ = 0.75 - Math.sin(t * 10.5) * 0.25;
        lLegX = Math.sin(t * 10.5) * 0.38;
        rLegX = -Math.sin(t * 10.5) * 0.38;
      } else if (state === 'emote_dance') {
        // Funky rhythmic arcade party dance!
        const beat = Math.sin(t * 11);
        targetY = Math.abs(beat) * 0.18;
        targetRoll = beat * 0.22;
        lArmX = -1.8 + beat * 0.9;
        rArmX = -1.8 - beat * 0.9;
        lArmZ = -0.55;
        rArmZ = 0.55;
        lLegX = beat * 0.52;
        rLegX = -beat * 0.52;
      } else if (state === 'emote_flex') {
        // Confident double-bicep champion pose!
        targetY = 0.05 + Math.abs(Math.sin(t * 6)) * 0.06;
        targetPitch = -0.12;
        lArmX = -2.25;
        rArmX = -2.25;
        lArmZ = -0.95 + Math.sin(t * 12) * 0.12;
        rArmZ = 0.95 - Math.sin(t * 12) * 0.12;
        lLegX = -0.14;
        rLegX = 0.14;
      } else if (state === 'emote_cry') {
        // Dramatic comedic crying wobble with hands near eyes!
        targetPitch = 0.18;
        targetRoll = Math.sin(t * 12) * 0.16;
        targetY = Math.sin(t * 16) * 0.03;
        lArmX = -1.95 + Math.sin(t * 16) * 0.14;
        rArmX = -1.95 - Math.sin(t * 16) * 0.14;
        lArmZ = 0.42;
        rArmZ = -0.42;
      } else if (state === 'emote_clap') {
        // Enthusiastic rhythmic clapping!
        const clap = Math.abs(Math.sin(t * 13));
        targetY = clap * 0.07;
        lArmX = -1.35;
        rArmX = -1.35;
        lArmZ = 0.12 + clap * 0.48;
        rArmZ = -0.12 - clap * 0.48;
      }

      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, kartMode ? 0.05 : targetPitch, k);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(
        rig.bodyPivot.rotation.z,
        kartMode ? THREE.MathUtils.clamp(-turnRate * 0.22, -0.26, 0.26) : targetRoll,
        k
      );
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, kartMode ? 0.14 : targetY, k);
      rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, kartMode && !state.startsWith('emote_') ? -1.15 : lArmX, k);
      rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, kartMode && !state.startsWith('emote_') ? -1.15 : rArmX, k);
      rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, lArmZ, k);
      rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, rArmZ, k);
      rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, kartMode ? -0.9 : lLegX, k);
      rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, kartMode ? -0.9 : rLegX, k);

      if (kartMode && kartGroup) {
        kartGroup.rotation.z = THREE.MathUtils.lerp(
          kartGroup.rotation.z,
          THREE.MathUtils.clamp(-turnRate * 0.16, -0.2, 0.2),
          k
        );
        const wheelSpin = Math.max(0.2, speedRatio) * dt * 16;
        for (const w of kartWheels) {
          w.rotation.x += wheelSpin;
        }
        // Flare blazing NOS exhaust flames when boosting (> 1.15x cruise speed)!
        const isBoosting = speedRatio > 1.15;
        const pulse = 1 + Math.sin(t * 36) * 0.22;
        for (const fl of kartFlames) {
          const mat = fl.material as THREE.MeshBasicMaterial;
          mat.color.set(isBoosting ? '#38bdf8' : '#fb923c');
          fl.scale.set(
            isBoosting ? 1.35 * pulse : 0.45,
            isBoosting ? 2.1 * pulse : 0.35,
            isBoosting ? 1.35 * pulse : 0.45
          );
        }
      }

      // Animate floating 3D emote speech bubble
      if (rig.emoteSprite && bubbleTimer > 0) {
        bubbleTimer -= dt;
        bubbleAge += dt;
        if (bubbleTimer <= 0) {
          disposeEmoteSprite();
        } else {
          const pop = Math.min(1, bubbleAge * 7.5);
          const overshoot = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.22 : 1;
          const fadeOut = bubbleTimer < 0.35 ? bubbleTimer / 0.35 : 1;
          const s = pop * overshoot * fadeOut;
          rig.emoteSprite.scale.set(1.72 * s, 0.75 * s, 1);
          rig.emoteSprite.position.y = 2.72 + Math.sin(bubbleAge * 6.5) * 0.08;
        }
      }
    },
    setNickname: (name: string) => {
      if (rig.labelSprite) {
        rig.root.remove(rig.labelSprite);
        (rig.labelSprite.material as THREE.SpriteMaterial).map?.dispose();
        rig.labelSprite.material.dispose();
      }
      if (name) {
        rig.labelSprite = createNameTag(name);
        rig.root.add(rig.labelSprite);
      }
    },
    dispose: () => {
      clearGroup(rig.headSocket);
      clearGroup(rig.faceSocket);
      clearGroup(rig.chestSocket);
      clearGroup(rig.handSocket);
      clearGroup(rig.backSocket);
      disposeKartGroup();
      disposeEmoteSprite();
      if (rig.labelSprite) {
        (rig.labelSprite.material as THREE.SpriteMaterial).map?.dispose();
        rig.labelSprite.material.dispose();
      }
      rig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    },
  };

  if (nickname) rig.setNickname(nickname);
  await rig.applyCustomization(initialCustomization);
  return rig;
}
