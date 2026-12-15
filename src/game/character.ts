import * as THREE from 'three';
import type { GameTextureSet } from './textures';

export interface OutfitPreset {
  name: string;
  shirtTint: number;
  trimColor: number;
  capColor: number;
  capSeamColor: number;
}

const OUTFIT_PRESETS: OutfitPreset[] = [
  {
    name: 'Classic Green & White Cap',
    shirtTint: 0xffffff, // Exact light green #68b84c cotton texture
    trimColor: 0x62af47,
    capColor: 0xf9fafb,
    capSeamColor: 0xe3e7ec,
  },
  {
    name: 'Royal Navy Jacket & Gold Cap',
    shirtTint: 0x3b68b8,
    trimColor: 0x1e3a8a,
    capColor: 0xfacc15,
    capSeamColor: 0xd97706,
  },
  {
    name: 'Crimson Street Jacket & Black Cap',
    shirtTint: 0xe84848,
    trimColor: 0x991b1b,
    capColor: 0x1f2937,
    capSeamColor: 0x374151,
  },
  {
    name: 'Saffron Kurta & Cream Cap',
    shirtTint: 0xf59e38,
    trimColor: 0xc2410c,
    capColor: 0xfef3c7,
    capSeamColor: 0xd97706,
  },
  {
    name: 'Teal Bomber & Red Cap',
    shirtTint: 0x2ec4b6,
    trimColor: 0x0f766e,
    capColor: 0xdc2626,
    capSeamColor: 0x991b1b,
  },
];

export interface CharacterAnimInput {
  dt: number;
  elapsed: number;
  moveSpeed: number;
  maxRunSpeed: number;
  isRunning: boolean;
  isGrounded: boolean;
  verticalVelocity: number;
  inWater: boolean;
  punchTimer: number;
  punchDuration: number;
  punchSide: 1 | -1;
  seatedMode?: 'none' | 'car' | 'bike';
  steerAngle?: number;
  isEating?: boolean;
}

/**
 * Generates an organic lofted torso mesh with curved chest/pectorals, rounded
 * shoulders, subtle athletic waist taper, and soft sculpted shirt folds.
 */
function createSculptedTorsoGeometry(): THREE.BufferGeometry {
  const radialSegs = 32;
  const heightSegs = 22;
  const height = 0.56;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const t = iy / heightSegs; // 0 = lower hip hem, 1 = neck base
    const y = t * height;

    // Athletic male width (rx) and chest-to-back depth (rz) along vertical spine
    let rx: number;
    let rz: number;
    let zShift = 0;

    if (t < 0.22) {
      // Slightly flared untucked shirt hem over waist
      const u = t / 0.22;
      rx = THREE.MathUtils.lerp(0.195, 0.176, u);
      rz = THREE.MathUtils.lerp(0.128, 0.118, u);
    } else if (t < 0.72) {
      // Waist expanding smoothly into broad ribcage & pectorals
      const u = (t - 0.22) / 0.5;
      const ease = Math.sin(u * Math.PI * 0.5);
      rx = THREE.MathUtils.lerp(0.176, 0.232, ease);
      rz = THREE.MathUtils.lerp(0.118, 0.144, ease);
      zShift = Math.sin(u * Math.PI) * 0.012;
    } else {
      // Curved shoulder dome & trapezius slope tapering smoothly into collar
      const u = (t - 0.72) / 0.28;
      const dome = Math.cos(u * Math.PI * 0.5);
      rx = THREE.MathUtils.lerp(0.088, 0.232, Math.pow(dome, 0.65));
      rz = THREE.MathUtils.lerp(0.078, 0.144, Math.pow(dome, 0.72));
      zShift = (1 - u) * 0.008;
    }

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Subtle anatomical chest swell on front (+Z) and spine groove on back (-Z)
      const chestFactor = Math.max(0, cosT) * Math.sin(THREE.MathUtils.clamp((t - 0.35) / 0.48, 0, 1) * Math.PI);
      const pectoralBump = chestFactor * (0.014 + 0.008 * Math.sin(Math.abs(sinT) * Math.PI));
      const spineGroove = Math.max(0, -cosT) * Math.pow(Math.max(0, -cosT), 4) * -0.008;

      // Soft organic shirt fabric folds near the lower torso & sides
      const hemWave = (1 - t) * 0.006 * Math.sin(theta * 5.0 + t * 4.5);
      const sideDrape = 0.004 * Math.sin(theta * 7.0 - t * 6.0) * Math.sin(t * Math.PI);

      const x = sinT * (rx + hemWave + sideDrape);
      const z = cosT * (rz + hemWave + sideDrape) + pectoralBump + spineGroove + zShift;

      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a curved, downward-arched baseball cap front visor with smooth normals.
 */
function createCurvedVisorGeometry(): THREE.BufferGeometry {
  const segX = 18;
  const segZ = 10;
  const width = 0.255;
  const length = 0.165;
  const thickness = 0.012;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushLayer = (yOffset: number) => {
    const startIdx = positions.length / 3;
    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ; // 0 = forehead join, 1 = front tip
      // Rounded visor contour width narrows smoothly toward front tip
      const contourW = Math.cos(tz * Math.PI * 0.48) * width;
      for (let ix = 0; ix <= segX; ix++) {
        const tx = ix / segX; // 0..1
        const nx = tx * 2 - 1; // -1..1
        const x = nx * contourW * 0.5;
        // Front curve sweeps forward in center
        const z = tz * length * (1 - 0.22 * nx * nx) + 0.072;
        // Authentic curved baseball brim arch (drops down on sides & slopes slightly forward)
        const archDrop = -0.028 * nx * nx * (0.35 + 0.65 * tz);
        const forwardSlope = -0.022 * tz;
        const y = archDrop + forwardSlope + yOffset;

        positions.push(x, y, z);
        uvs.push(tx, tz);
      }
    }
    return startIdx;
  };

  const topStart = pushLayer(thickness * 0.5);
  const botStart = pushLayer(-thickness * 0.5);
  const stride = segX + 1;

  // Top faces (+Y normal)
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = topStart + iz * stride + ix;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  // Bottom faces (-Y normal)
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = botStart + iz * stride + ix;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  // Stitch perimeter edges (front, left, right)
  for (let ix = 0; ix < segX; ix++) {
    const t0 = topStart + segZ * stride + ix;
    const t1 = t0 + 1;
    const b0 = botStart + segZ * stride + ix;
    const b1 = b0 + 1;
    indices.push(t0, b0, t1, t1, b0, b1);
  }
  for (let iz = 0; iz < segZ; iz++) {
    const tl0 = topStart + iz * stride;
    const tl1 = tl0 + stride;
    const bl0 = botStart + iz * stride;
    const bl1 = bl0 + stride;
    indices.push(tl0, bl0, tl1, tl1, bl0, bl1);

    const tr0 = topStart + iz * stride + segX;
    const tr1 = tr0 + stride;
    const br0 = botStart + iz * stride + segX;
    const br1 = br0 + stride;
    indices.push(tr0, tr1, br0, br0, tr1, br1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a flowing, cloth-like sculpted Indian gamcha drape hanging over a shoulder
 * with soft longitudinal pleats, organic chest curve, and smooth normals.
 */
function createDrapedGamchaTailGeometry(
  length: number,
  width: number,
  sideBias: -1 | 1,
): THREE.BufferGeometry {
  const segX = 12;
  const segY = 18;
  const geo = new THREE.PlaneGeometry(width, length, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const u = vx / width + 0.5; // 0..1 across cloth width
    const t = 0.5 - vy / length; // 0 = shoulder top, 1 = hanging bottom hem

    // Soft wavy fabric pleats along the cloth
    const pleatZ = Math.sin(u * Math.PI * 3.0 + t * 2.4) * 0.011 * (0.4 + 0.6 * t);
    // Natural outward chest drape curve over pectorals then hanging freely
    const chestCurveZ = Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.032;
    // Slight widening/relaxing toward lower fringed hem
    const flareX = vx * (0.86 + 0.24 * t) + sideBias * Math.sin(t * Math.PI * 0.7) * 0.018;
    // Slight organic edge curl
    const edgeCurlZ = -Math.pow(u - 0.5, 2) * 0.032;

    pos.setXYZ(i, flareX, vy - length * 0.5, chestCurveZ + pleatZ + edgeCurlZ);
  }

  geo.computeVertexNormals();
  return geo;
}

export class PlayerCharacter {
  public readonly root: THREE.Group;
  public readonly shadowMesh: THREE.Mesh;

  private readonly hips: THREE.Group;
  private readonly torso: THREE.Group;
  private readonly headGroup: THREE.Group;

  private readonly leftShoulder: THREE.Group;
  private readonly leftElbow: THREE.Group;
  private readonly leftWrist: THREE.Group;
  private readonly leftFingers: THREE.Group;

  private readonly rightShoulder: THREE.Group;
  private readonly rightElbow: THREE.Group;
  private readonly rightWrist: THREE.Group;
  private readonly rightFingers: THREE.Group;

  private readonly leftHip: THREE.Group;
  private readonly leftKnee: THREE.Group;
  private readonly leftAnkle: THREE.Group;

  private readonly rightHip: THREE.Group;
  private readonly rightKnee: THREE.Group;
  private readonly rightAnkle: THREE.Group;

  private readonly gamchaLeftTail: THREE.Group;
  private readonly gamchaRightTail: THREE.Group;
  private readonly punchSwoosh: THREE.Mesh;

  // Dynamic outfit materials for the Shop's Jacket / Cap Color Change!
  private readonly shirtMatRef: THREE.MeshStandardMaterial;
  private readonly shirtTrimMatRef: THREE.MeshStandardMaterial;
  private readonly capMatRef: THREE.MeshStandardMaterial;
  private readonly capSeamMatRef: THREE.MeshStandardMaterial;
  private outfitIndex = 0;

  private walkPhase = 0;
  private landingSquash = 0;
  private wasGrounded = true;
  private lastStepIndex = -1;

  public onFootstep?: (inWater: boolean, running: boolean) => void;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(textures: GameTextureSet) {
    this.root = new THREE.Group();

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      this.materials.push(m);
      return m;
    };

    // =========================================================================
    // CALIBRATED PBR MATERIALS (Warm Indian Skin #c68642, Light Green Shirt #68b84c)
    // =========================================================================
    const skinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc68642,
        roughness: 0.56,
        metalness: 0.0,
      }),
    );
    const hairMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x191412,
        roughness: 0.82,
        metalness: 0.04,
      }),
    );
    const lipMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x99583e,
        roughness: 0.52,
        metalness: 0.0,
      }),
    );
    const eyeWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.16,
        metalness: 0.0,
      }),
    );
    const irisMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c130d,
        roughness: 0.08,
        metalness: 0.1,
      }),
    );
    const shirtMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.shirtCotton,
        color: 0xffffff, // Texture base is exact #68b84c
        roughness: 0.78,
        metalness: 0.0,
      }),
    );
    const shirtTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x62af47,
        roughness: 0.76,
        metalness: 0.0,
      }),
    );
    const buttonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f7f2,
        roughness: 0.3,
        metalness: 0.08,
      }),
    );
    const jeansMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.blueDenim,
        color: 0x3b6ca8,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );
    const denimCuffMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x264873,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    const beltMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2416,
        roughness: 0.48,
        metalness: 0.05,
      }),
    );
    const buckleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9b34a,
        roughness: 0.22,
        metalness: 0.9,
      }),
    );
    const capWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf9fafb,
        roughness: 0.64,
        metalness: 0.02,
      }),
    );
    const capSeamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe3e7ec,
        roughness: 0.72,
        metalness: 0.0,
      }),
    );
    this.shirtMatRef = shirtMat;
    this.shirtTrimMatRef = shirtTrimMat;
    this.capMatRef = capWhiteMat;
    this.capSeamMatRef = capSeamMat;
    const gamchaMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.gamchaWhite,
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    const sneakerWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7f9fb,
        roughness: 0.44,
        metalness: 0.02,
      }),
    );
    const sneakerAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3a6a44,
        roughness: 0.55,
        metalness: 0.04,
      }),
    );
    const sneakerSoleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.62,
        metalness: 0.0,
      }),
    );
    const sneakerTreadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x252b34,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    // Soft radial contact shadow grounded at y = 0.03
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    );
    this.shadowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 1.18)), shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    this.root.add(this.shadowMesh);

    // Dynamic punch air-swoosh arc
    const swooshMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.punchSwoosh = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.2, 0.4, 22, 1, -0.5, 1.7)),
      swooshMat,
    );
    this.punchSwoosh.rotation.x = Math.PI / 2;
    this.punchSwoosh.position.set(0, 1.3, 0.55);
    this.punchSwoosh.visible = false;
    this.root.add(this.punchSwoosh);

    // =========================================================================
    // 1. SCULPTED PELVIS / HIPS & LEATHER BELT (pivot y = 0.94m)
    // =========================================================================
    this.hips = new THREE.Group();
    this.hips.position.y = 0.94;
    this.root.add(this.hips);

    const pelvisProfile = [
      new THREE.Vector2(0.02, -0.11),
      new THREE.Vector2(0.145, -0.095),
      new THREE.Vector2(0.184, -0.02),
      new THREE.Vector2(0.186, 0.065),
      new THREE.Vector2(0.172, 0.105),
      new THREE.Vector2(0.02, 0.115),
    ];
    const pelvisGeo = trackGeo(new THREE.LatheGeometry(pelvisProfile, 26));
    const pelvisMesh = new THREE.Mesh(pelvisGeo, jeansMat);
    pelvisMesh.scale.set(1.06, 1.0, 0.72);
    pelvisMesh.castShadow = true;
    pelvisMesh.receiveShadow = true;
    this.hips.add(pelvisMesh);

    // Curved contoured leather belt + metallic buckle
    const beltMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.186, 0.024, 10, 28)),
      beltMat,
    );
    beltMesh.rotation.x = Math.PI / 2;
    beltMesh.scale.set(1.04, 0.72, 1.0);
    beltMesh.position.y = 0.088;
    this.hips.add(beltMesh);

    const buckleRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.024, 0.007, 8, 16)),
      buckleMat,
    );
    buckleRing.scale.set(1.25, 0.9, 0.7);
    buckleRing.position.set(0, 0.088, 0.142);
    this.hips.add(buckleRing);

    // =========================================================================
    // 2. ROUNDED ATHLETIC TORSO IN LIGHT GREEN SHIRT (#68b84c) + COLLAR + FOLDS
    // =========================================================================
    this.torso = new THREE.Group();
    this.torso.position.y = 0.065;
    this.hips.add(this.torso);

    const torsoGeo = trackGeo(createSculptedTorsoGeometry());
    const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.torso.add(torsoMesh);

    // Sculpted curved button placket down center front of chest
    const placketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03, 0.132),
      new THREE.Vector3(0, 0.18, 0.138),
      new THREE.Vector3(0, 0.34, 0.162),
      new THREE.Vector3(0, 0.48, 0.128),
    ]);
    const placketMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(placketCurve, 14, 0.014, 8, false)),
      shirtTrimMat,
    );
    placketMesh.scale.set(1.3, 1.0, 0.45);
    this.torso.add(placketMesh);

    // 4 crisp domed pearl-white shirt buttons
    const btnGeo = trackGeo(new THREE.SphereGeometry(0.0085, 10, 8));
    [0.14, 0.24, 0.34, 0.43].forEach((by) => {
      const btn = new THREE.Mesh(btnGeo, buttonMat);
      const bz = by > 0.22 && by < 0.4 ? 0.163 : 0.141;
      btn.scale.set(1.0, 1.0, 0.45);
      btn.position.set(0, by, bz);
      this.torso.add(btn);
    });

    // Curved left chest pocket facing +Z (phi = PI/2)
    const pocketGeo = trackGeo(
      new THREE.SphereGeometry(0.052, 12, 10, Math.PI * 0.5 - 0.45, 0.9, 0.85, 1.15),
    );
    const pocket = new THREE.Mesh(pocketGeo, shirtTrimMat);
    pocket.scale.set(1.15, 1.2, 0.38);
    pocket.position.set(0.088, 0.345, 0.145);
    this.torso.add(pocket);

    // Sculpted upturned cotton shirt collar wrapping smoothly around the neck
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048, 0.515, 0.095),
      new THREE.Vector3(-0.092, 0.545, 0.042),
      new THREE.Vector3(-0.086, 0.57, -0.048),
      new THREE.Vector3(0, 0.578, -0.082),
      new THREE.Vector3(0.086, 0.57, -0.048),
      new THREE.Vector3(0.092, 0.545, 0.042),
      new THREE.Vector3(0.048, 0.515, 0.095),
    ]);
    const collarMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(collarCurve, 24, 0.022, 10, false)),
      shirtTrimMat,
    );
    collarMesh.castShadow = true;
    this.torso.add(collarMesh);

    // =========================================================================
    // 3. DRAPED CLOTH-LIKE WHITE INDIAN GAMCHA SCARF OVER BOTH SHOULDERS
    // =========================================================================
    const gamchaGroup = new THREE.Group();
    gamchaGroup.position.set(0, 0.535, 0.008);
    this.torso.add(gamchaGroup);

    // Smooth cloth wrap curving around the back of neck & draping over both shoulders
    const scarfWrapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.135, -0.045, 0.142),
      new THREE.Vector3(-0.175, -0.002, 0.045),
      new THREE.Vector3(-0.145, 0.032, -0.072),
      new THREE.Vector3(0.0, 0.045, -0.108),
      new THREE.Vector3(0.145, 0.032, -0.072),
      new THREE.Vector3(0.175, -0.002, 0.045),
      new THREE.Vector3(0.135, -0.045, 0.142),
    ]);
    const scarfWrapMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(scarfWrapCurve, 32, 0.034, 12, false)),
      gamchaMat,
    );
    scarfWrapMesh.scale.set(1.04, 0.85, 1.0);
    scarfWrapMesh.castShadow = true;
    gamchaGroup.add(scarfWrapMesh);

    // Soft shoulder fold pads blending collar wrap into hanging front tails
    const shoulderPadGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.09, 8, 12));
    const padL = new THREE.Mesh(shoulderPadGeo, gamchaMat);
    padL.rotation.set(0.55, 0.12, 0.25);
    padL.position.set(-0.142, -0.04, 0.112);
    const padR = new THREE.Mesh(shoulderPadGeo, gamchaMat);
    padR.rotation.set(0.55, -0.12, -0.25);
    padR.position.set(0.142, -0.04, 0.112);
    gamchaGroup.add(padL, padR);

    // Twin sculpted cloth-like gamcha tails hanging naturally over BOTH shoulders down the chest
    const buildGamchaTail = (xPos: number, length: number, sideBias: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(xPos, -0.045, 0.142);

      const clothGeo = trackGeo(createDrapedGamchaTailGeometry(length, 0.122, sideBias));
      const clothMesh = new THREE.Mesh(clothGeo, gamchaMat);
      clothMesh.castShadow = true;
      clothMesh.receiveShadow = true;
      pivot.add(clothMesh);

      // Soft woven fringe strands along the hanging hem
      const tasselGeo = trackGeo(new THREE.CapsuleGeometry(0.0042, 0.022, 4, 6));
      for (let f = -3; f <= 3; f++) {
        const tassel = new THREE.Mesh(tasselGeo, capSeamMat);
        tassel.position.set(f * 0.017 + sideBias * 0.014, -length - 0.012, 0.005);
        pivot.add(tassel);
      }
      return pivot;
    };

    this.gamchaLeftTail = buildGamchaTail(-0.132, 0.38, -1);
    this.gamchaRightTail = buildGamchaTail(0.132, 0.44, 1);
    gamchaGroup.add(this.gamchaLeftTail, this.gamchaRightTail);

    // =========================================================================
    // 4. DETAILED ORGANIC HEAD, HAIR, EARS, 3D EYES & CURVED WHITE BASEBALL CAP
    // =========================================================================
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 0.555;
    this.torso.add(this.headGroup);

    // Smooth anatomical neck
    const neckProfile = [
      new THREE.Vector2(0.076, 0.0),
      new THREE.Vector2(0.064, 0.045),
      new THREE.Vector2(0.061, 0.09),
      new THREE.Vector2(0.066, 0.12),
    ];
    const neckMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(neckProfile, 18)), skinMat);
    neckMesh.castShadow = true;
    this.headGroup.add(neckMesh);

    // Sculpted organic human cranium & tapered jawline via LatheGeometry
    const headProfile = [
      new THREE.Vector2(0.001, 0.075), // chin bottom
      new THREE.Vector2(0.056, 0.092), // chin contour
      new THREE.Vector2(0.096, 0.128), // lower jaw
      new THREE.Vector2(0.122, 0.185), // cheekbones
      new THREE.Vector2(0.129, 0.248), // temples/brow
      new THREE.Vector2(0.124, 0.305), // upper forehead
      new THREE.Vector2(0.094, 0.348), // crown slope
      new THREE.Vector2(0.001, 0.365), // crown top
    ];
    const headGeo = trackGeo(new THREE.LatheGeometry(headProfile, 28));
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.scale.set(0.92, 1.0, 1.02);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    this.headGroup.add(headMesh);

    // Sculpted 3D Nose (smooth nasal bridge + nostrils)
    const noseBridge = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.013, 0.036, 6, 10)),
      skinMat,
    );
    noseBridge.rotation.x = -0.26;
    noseBridge.position.set(0, 0.205, 0.126);
    const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 10, 8)), skinMat);
    noseTip.scale.set(1.18, 0.85, 0.95);
    noseTip.position.set(0, 0.186, 0.135);
    this.headGroup.add(noseBridge, noseTip);

    // Sculpted 3D Eyes (white sclera + dark brown iris + curved eyebrows)
    const buildEye = (side: -1 | 1) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.044, 0.226, 0.108);

      const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017, 14, 12)), eyeWhiteMat);
      sclera.scale.set(1.18, 0.72, 0.75);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0105, 12, 10)), irisMat);
      iris.scale.set(1.0, 1.0, 0.6);
      iris.position.set(0, 0, 0.01);
      eyeGroup.add(iris);

      // Curved 3D eyebrow ridge
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.02, 0.02, 0.008),
        new THREE.Vector3(0, 0.027, 0.014),
        new THREE.Vector3(side * 0.022, 0.021, 0.004),
      ]);
      const brow = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(browCurve, 10, 0.0055, 6, false)),
        hairMat,
      );
      eyeGroup.add(brow);
      return eyeGroup;
    };
    this.headGroup.add(buildEye(-1), buildEye(1));

    // Neat Indian Mustache + Sculpted Lips
    const mustacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.036, 0.156, 0.114),
      new THREE.Vector3(-0.016, 0.166, 0.126),
      new THREE.Vector3(0.0, 0.164, 0.129),
      new THREE.Vector3(0.016, 0.166, 0.126),
      new THREE.Vector3(0.036, 0.156, 0.114),
    ]);
    const mustache = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(mustacheCurve, 14, 0.0068, 6, false)),
      hairMat,
    );
    const lowerLip = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.007, 0.024, 6, 8)), lipMat);
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.position.set(0, 0.144, 0.117);
    this.headGroup.add(mustache, lowerLip);

    // Sculpted Curved Realistic Ears (outer helix ring + inner concha)
    const buildEar = (side: -1 | 1) => {
      const ear = new THREE.Group();
      ear.position.set(side * 0.116, 0.212, -0.004);
      ear.rotation.y = side * 0.28;
      const helix = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.021, 0.0072, 8, 16, Math.PI * 1.45)),
        skinMat,
      );
      helix.scale.set(0.76, 1.32, 0.8);
      helix.rotation.z = side > 0 ? -0.45 : Math.PI * 0.7;
      const lobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 10, 8)), skinMat);
      lobe.scale.set(0.65, 1.1, 0.85);
      lobe.position.set(0, -0.01, -0.002);
      ear.add(helix, lobe);
      return ear;
    };
    this.headGroup.add(buildEar(-1), buildEar(1));

    // Sculpted Dark Hair (back fade + temples cleanly framing behind the face, centered around -Z = 1.5*PI)
    const backHair = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(0.132, 22, 16, Math.PI * 0.86, Math.PI * 1.28, 0.35, 1.48),
      ),
      hairMat,
    );
    backHair.scale.set(0.94, 1.02, 1.03);
    backHair.position.set(0, 0.236, -0.01);
    backHair.castShadow = true;
    this.headGroup.add(backHair);

    const sideburnGeo = trackGeo(new THREE.CapsuleGeometry(0.011, 0.036, 5, 8));
    const sbL = new THREE.Mesh(sideburnGeo, hairMat);
    sbL.position.set(-0.112, 0.216, 0.025);
    const sbR = new THREE.Mesh(sideburnGeo, hairMat);
    sbR.position.set(0.112, 0.216, 0.025);
    this.headGroup.add(sbL, sbR);

    // Curved 3D White Baseball Cap with 6-Panel Seams & Sculpted Bent Front Visor
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.264, 0.004);
    capGroup.rotation.x = -0.08;
    this.headGroup.add(capGroup);

    const capCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.139, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      capWhiteMat,
    );
    capCrown.scale.set(0.96, 0.96, 1.06);
    capCrown.castShadow = true;
    capGroup.add(capCrown);

    // 6-panel stitched crown seams
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const seamCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.132, 0),
        new THREE.Vector3(Math.sin(ang) * 0.088, 0.096, Math.cos(ang) * 0.098),
        new THREE.Vector3(Math.sin(ang) * 0.133, 0.012, Math.cos(ang) * 0.146),
      ]);
      const seam = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(seamCurve, 10, 0.0028, 5, false)),
        capSeamMat,
      );
      capGroup.add(seam);
    }

    const capSweatband = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.133, 0.01, 8, 28)),
      capSeamMat,
    );
    capSweatband.rotation.x = Math.PI / 2;
    capSweatband.scale.set(0.96, 1.06, 1.0);
    capSweatband.position.y = 0.004;
    capGroup.add(capSweatband);

    const capTopButton = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.015, 10, 8)),
      capSeamMat,
    );
    capTopButton.scale.set(1, 0.65, 1);
    capTopButton.position.y = 0.134;
    capGroup.add(capTopButton);

    const curvedVisor = new THREE.Mesh(trackGeo(createCurvedVisorGeometry()), capWhiteMat);
    curvedVisor.position.set(0, 0.008, 0.02);
    curvedVisor.castShadow = true;
    capGroup.add(curvedVisor);

    // =========================================================================
    // 5. ROUNDED MUSCULAR ARMS, ELBOWS & ARTICULATED FINGERS (#c68642 SKIN)
    // =========================================================================
    const buildMuscularArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.242, 0.445, 0.004);
      this.torso.add(shoulder);

      // Curved shoulder cap & organic flared light-green half-sleeve
      const deltoidCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.076, 18, 14)),
        shirtMat,
      );
      deltoidCap.scale.set(0.96, 1.02, 0.98);
      deltoidCap.castShadow = true;
      shoulder.add(deltoidCap);

      const sleeveProfile = [
        new THREE.Vector2(0.068, -0.195), // relaxed open half-sleeve cuff
        new THREE.Vector2(0.064, -0.178), // hem fold
        new THREE.Vector2(0.066, -0.105),
        new THREE.Vector2(0.074, -0.02),
        new THREE.Vector2(0.066, 0.025),
      ];
      const sleeveMesh = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(sleeveProfile, 20)),
        shirtMat,
      );
      sleeveMesh.castShadow = true;
      sleeveMesh.receiveShadow = true;
      shoulder.add(sleeveMesh);

      // Sculpted muscular bicep/tricep emerging smoothly from half-sleeve
      const upperArmProfile = [
        new THREE.Vector2(0.044, -0.295), // elbow taper
        new THREE.Vector2(0.053, -0.235), // bicep peak
        new THREE.Vector2(0.056, -0.175),
        new THREE.Vector2(0.052, -0.115),
      ];
      const upperArm = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(upperArmProfile, 18)),
        skinMat,
      );
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      // Smooth spherical elbow joint
      const elbow = new THREE.Group();
      elbow.position.y = -0.295;
      shoulder.add(elbow);

      const elbowJoint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 14, 12)), skinMat);
      elbowJoint.castShadow = true;
      elbow.add(elbowJoint);

      // Anatomically tapered muscular forearm (full brachioradialis -> slender wrist)
      const forearmProfile = [
        new THREE.Vector2(0.032, -0.265), // wrist
        new THREE.Vector2(0.038, -0.185),
        new THREE.Vector2(0.048, -0.082), // muscular upper forearm
        new THREE.Vector2(0.045, -0.01),
      ];
      const forearm = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(forearmProfile, 18)),
        skinMat,
      );
      forearm.castShadow = true;
      forearm.receiveShadow = true;
      elbow.add(forearm);

      // Articulated Wrist + Rounded Palm + Thumb + 4 Individual Fingers
      const wrist = new THREE.Group();
      wrist.position.y = -0.268;
      elbow.add(wrist);

      const palm = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 14, 12)), skinMat);
      palm.scale.set(0.68, 1.05, 0.96);
      palm.position.y = -0.036;
      palm.castShadow = true;
      wrist.add(palm);

      // Articulated Thumb on inner front edge
      const thumbBase = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.011, 0.026, 5, 8)),
        skinMat,
      );
      thumbBase.position.set(-side * 0.02, -0.034, 0.034);
      thumbBase.rotation.set(0.55, 0, -side * 0.35);
      wrist.add(thumbBase);

      // 4 Individual Rounded Fingers (curl dynamically into a fist when punching!)
      const fingersGroup = new THREE.Group();
      fingersGroup.position.set(0, -0.068, 0.006);
      wrist.add(fingersGroup);

      const fingerSpecs: Array<[number, number, number]> = [
        [0.024, 0.034, 0.0085], // Index
        [0.008, 0.039, 0.0088], // Middle
        [-0.008, 0.036, 0.0084], // Ring
        [-0.023, 0.029, 0.0074], // Pinky
      ];
      fingerSpecs.forEach(([fz, flen, frad]) => {
        const finger = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(frad, flen, 5, 8)),
          skinMat,
        );
        finger.position.set(0, -flen * 0.52, fz);
        finger.rotation.z = -side * 0.22; // gentle natural inward curl
        finger.castShadow = true;
        fingersGroup.add(finger);
      });

      return { shoulder, elbow, wrist, fingersGroup };
    };

    const leftArm = buildMuscularArm(-1);
    const rightArm = buildMuscularArm(1);
    this.leftShoulder = leftArm.shoulder;
    this.leftElbow = leftArm.elbow;
    this.leftWrist = leftArm.wrist;
    this.leftFingers = leftArm.fingersGroup;
    this.rightShoulder = rightArm.shoulder;
    this.rightElbow = rightArm.elbow;
    this.rightWrist = rightArm.wrist;
    this.rightFingers = rightArm.fingersGroup;

    // =========================================================================
    // 6. SCULPTED DENIM JEANS LEGS, KNEE JOINTS & DETAILED ATHLETIC SNEAKERS
    // =========================================================================
    const buildSculptedLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.104, -0.04, 0);
      this.hips.add(hip);

      // Sculpted organic thigh in blue denim jeans
      const thighProfile = [
        new THREE.Vector2(0.066, -0.42), // above knee
        new THREE.Vector2(0.072, -0.35), // subtle knee crease
        new THREE.Vector2(0.084, -0.22), // quad contour
        new THREE.Vector2(0.094, -0.08), // upper thigh
        new THREE.Vector2(0.088, 0.02),
      ];
      const thigh = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(thighProfile, 20)),
        jeansMat,
      );
      thigh.scale.set(0.96, 1.0, 1.04);
      thigh.castShadow = true;
      thigh.receiveShadow = true;
      hip.add(thigh);

      // Rounded Knee Joint Pivot
      const knee = new THREE.Group();
      knee.position.y = -0.425;
      hip.add(knee);

      const kneeCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 16, 12)), jeansMat);
      kneeCap.scale.set(0.95, 1.0, 1.04);
      kneeCap.castShadow = true;
      knee.add(kneeCap);

      // Sculpted Denim Lower Leg / Calf + Rolled Ankle Hem Cuff
      const calfProfile = [
        new THREE.Vector2(0.061, -0.382), // denim ankle hem
        new THREE.Vector2(0.056, -0.34), // subtle denim bunching fold
        new THREE.Vector2(0.062, -0.26),
        new THREE.Vector2(0.071, -0.14), // calf muscle fullness
        new THREE.Vector2(0.067, -0.02),
      ];
      const calf = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(calfProfile, 20)),
        jeansMat,
      );
      calf.scale.set(0.96, 1.0, 1.03);
      calf.castShadow = true;
      calf.receiveShadow = true;
      knee.add(calf);

      const hemCuff = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.06, 0.01, 8, 18)),
        denimCuffMat,
      );
      hemCuff.rotation.x = Math.PI / 2;
      hemCuff.position.y = -0.382;
      knee.add(hemCuff);

      // Ankle Pivot + Multi-Part Detailed Athletic Sneaker (flush at y = 0!)
      // Hip is 0.94, hip.y = -0.04, knee.y = -0.425, ankle.y = -0.415 => ankle at y = 0.06m
      const ankle = new THREE.Group();
      ankle.position.y = -0.415;
      knee.add(ankle);

      // Padded sneaker ankle collar
      const ankleCollar = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.05, 0.016, 8, 16)),
        sneakerWhiteMat,
      );
      ankleCollar.rotation.x = Math.PI / 2;
      ankleCollar.position.set(0, 0.022, -0.008);
      ankle.add(ankleCollar);

      // Contoured white sneaker upper body
      const upperMesh = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.052, 0.135, 8, 16)),
        sneakerWhiteMat,
      );
      upperMesh.rotation.x = Math.PI / 2;
      upperMesh.scale.set(1.06, 1.0, 0.86);
      upperMesh.position.set(0, -0.008, 0.046);
      upperMesh.castShadow = true;
      ankle.add(upperMesh);

      // Rounded sneaker toe-box dome
      const toeCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.052, 14, 10)),
        sneakerWhiteMat,
      );
      toeCap.scale.set(1.02, 0.68, 1.15);
      toeCap.position.set(0, -0.018, 0.125);
      ankle.add(toeCap);

      // Sculpted cushioned midsole + dark tread outsole bottom at y = -0.06 (world y = 0.0!)
      const midsole = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.058, 0.15, 8, 16)),
        sneakerSoleMat,
      );
      midsole.rotation.x = Math.PI / 2;
      midsole.scale.set(1.08, 1.0, 0.42);
      midsole.position.set(0, -0.036, 0.05);
      ankle.add(midsole);

      const outsole = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.059, 0.152, 8, 16)),
        sneakerTreadMat,
      );
      outsole.rotation.x = Math.PI / 2;
      outsole.scale.set(1.08, 1.0, 0.18);
      outsole.position.set(0, -0.05, 0.05);
      ankle.add(outsole);

      // Green side accent stripe + 3 curved shoelace bars
      const sideAccent = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.011, 0.075, 4, 8)),
        sneakerAccentMat,
      );
      sideAccent.rotation.x = Math.PI / 2 - 0.14;
      sideAccent.position.set(side * 0.052, -0.012, 0.045);
      ankle.add(sideAccent);

      const laceGeo = trackGeo(new THREE.CapsuleGeometry(0.0045, 0.048, 4, 6));
      for (let l = 0; l < 3; l++) {
        const lace = new THREE.Mesh(laceGeo, capSeamMat);
        lace.rotation.z = Math.PI / 2;
        lace.position.set(0, 0.028 - l * 0.008, 0.042 + l * 0.026);
        ankle.add(lace);
      }

      return { hip, knee, ankle };
    };

    const leftLeg = buildSculptedLeg(-1);
    const rightLeg = buildSculptedLeg(1);
    this.leftHip = leftLeg.hip;
    this.leftKnee = leftLeg.knee;
    this.leftAnkle = leftLeg.ankle;
    this.rightHip = rightLeg.hip;
    this.rightKnee = rightLeg.knee;
    this.rightAnkle = rightLeg.ankle;
  }

  public cycleOutfitColors(): string {
    this.outfitIndex = (this.outfitIndex + 1) % OUTFIT_PRESETS.length;
    const preset = OUTFIT_PRESETS[this.outfitIndex];
    this.shirtMatRef.color.setHex(preset.shirtTint);
    this.shirtTrimMatRef.color.setHex(preset.trimColor);
    this.capMatRef.color.setHex(preset.capColor);
    this.capSeamMatRef.color.setHex(preset.capSeamColor);
    return preset.name;
  }

  public getOutfitName(): string {
    return OUTFIT_PRESETS[this.outfitIndex].name;
  }

  public update(input: CharacterAnimInput): void {
    const {
      dt,
      elapsed,
      moveSpeed,
      maxRunSpeed,
      isRunning,
      isGrounded,
      verticalVelocity,
      inWater,
      punchTimer,
      punchDuration,
      punchSide,
      seatedMode = 'none',
      steerAngle = 0,
      isEating = false,
    } = input;

    // Detect landing squash
    if (isGrounded && !this.wasGrounded) {
      this.landingSquash = 1.0;
    }
    this.wasGrounded = isGrounded;
    this.landingSquash = THREE.MathUtils.damp(this.landingSquash, 0, 12, dt);

    const speedRatio = THREE.MathUtils.clamp(moveSpeed / Math.max(maxRunSpeed, 0.01), 0, 1);
    const isMoving = moveSpeed > 0.25;

    // Advance gait cycle & trigger footsteps (only on foot)
    if (seatedMode === 'none' && isMoving && isGrounded) {
      const freq = inWater ? 5.2 : isRunning ? 12.2 : 7.8;
      this.walkPhase += dt * freq * (0.45 + 0.55 * speedRatio);
      const stepIndex = Math.floor(this.walkPhase / Math.PI);
      if (stepIndex !== this.lastStepIndex) {
        this.lastStepIndex = stepIndex;
        this.onFootstep?.(inWater, isRunning);
      }
    } else if (seatedMode === 'none' && inWater && !isMoving) {
      this.walkPhase += dt * 2.4;
    }

    // Target joint angles
    let targetHipY = 0.94;
    let targetHipRoll = 0;
    let targetTorsoX = 0;
    let targetTorsoY = 0;
    let targetHeadX = 0;

    let lHipX = 0;
    let rHipX = 0;
    let lHipZ = 0;
    let rHipZ = 0;
    let lKneeX = 0;
    let rKneeX = 0;
    let lAnkleX = 0;
    let rAnkleX = 0;

    let lShoulderX = 0;
    let rShoulderX = 0;
    let lShoulderZ = -0.1;
    let rShoulderZ = 0.1;
    let lElbowX = -0.16;
    let rElbowX = -0.16;
    let lFingerCurl = 0.28;
    let rFingerCurl = 0.28;

    if (seatedMode === 'car') {
      // Natural seated Jeep / SUV driving pose gripping steering wheel
      const roadVib = Math.sin(elapsed * 18) * 0.008 * speedRatio;
      targetHipY = 0.36 + roadVib;
      targetTorsoX = -0.08;
      targetTorsoY = steerAngle * 0.16;
      targetHeadX = 0.05;
      lHipX = -1.36;
      rHipX = -1.36;
      lHipZ = -0.06;
      rHipZ = 0.06;
      lKneeX = 1.28;
      rKneeX = 1.28;
      lAnkleX = -0.12;
      rAnkleX = -0.12;
      lShoulderX = -1.04 - steerAngle * 0.28;
      rShoulderX = -1.04 + steerAngle * 0.28;
      lShoulderZ = 0.12;
      rShoulderZ = -0.12;
      lElbowX = -0.58;
      rElbowX = -0.58;
      lFingerCurl = 1.35;
      rFingerCurl = 1.35;
    } else if (seatedMode === 'bike') {
      // Athletic forward-leaning bike & hover-bike riding pose straddling tank
      const roadVib = Math.sin(elapsed * 22) * 0.007 * speedRatio;
      targetHipY = 0.44 + roadVib;
      targetTorsoX = 0.32 + speedRatio * 0.14;
      targetTorsoY = steerAngle * 0.22;
      targetHeadX = -0.18;
      lHipX = -0.92;
      rHipX = -0.92;
      lHipZ = -0.24;
      rHipZ = 0.24;
      lKneeX = 1.28;
      rKneeX = 1.28;
      lAnkleX = 0.18;
      rAnkleX = 0.18;
      lShoulderX = -1.16 - steerAngle * 0.24;
      rShoulderX = -1.16 + steerAngle * 0.24;
      lShoulderZ = -0.16;
      rShoulderZ = 0.16;
      lElbowX = -0.44;
      rElbowX = -0.44;
      lFingerCurl = 1.45;
      rFingerCurl = 1.45;
    } else if (!isGrounded && !inWater) {
      // Athletic airborne jump / ramp launch pose
      const rising = verticalVelocity > 0;
      targetHipY = 0.96;
      targetTorsoX = rising ? 0.15 : 0.25;
      lHipX = rising ? -0.68 : -0.26;
      rHipX = rising ? 0.22 : -0.36;
      lKneeX = rising ? 1.02 : 0.48;
      rKneeX = rising ? 0.54 : 0.58;
      lAnkleX = rising ? 0.25 : -0.15;
      rAnkleX = rising ? 0.2 : -0.15;
      lShoulderX = rising ? -1.18 : -0.78;
      rShoulderX = rising ? -0.88 : -0.68;
      lShoulderZ = -0.34;
      rShoulderZ = 0.34;
      lElbowX = -0.68;
      rElbowX = -0.58;
    } else if (inWater && isMoving) {
      // Buoyant wading & swimming arm strokes
      const s = Math.sin(this.walkPhase);
      const c = Math.cos(this.walkPhase);
      targetHipY = 0.87 + Math.abs(s) * 0.04;
      targetTorsoX = 0.2;
      lHipX = s * 0.46;
      rHipX = -s * 0.46;
      lKneeX = Math.max(0, -c) * 0.64;
      rKneeX = Math.max(0, c) * 0.64;
      lShoulderX = -0.65 + s * 0.45;
      rShoulderX = -0.65 - s * 0.45;
      lShoulderZ = -0.45 - Math.abs(c) * 0.25;
      rShoulderZ = 0.45 + Math.abs(c) * 0.25;
      lElbowX = -0.52;
      rElbowX = -0.52;
    } else if (isMoving) {
      // Smooth Walk / Athletic Run cycle
      const s = Math.sin(this.walkPhase);
      const c = Math.cos(this.walkPhase);
      const stride = isRunning ? 0.94 : 0.56 * Math.min(1, moveSpeed / 3.8);
      const armSwing = isRunning ? 1.06 : 0.54 * Math.min(1, moveSpeed / 3.8);

      targetHipY = 0.94 + Math.abs(s) * (isRunning ? 0.08 : 0.032) - this.landingSquash * 0.11;
      targetHipRoll = s * (isRunning ? 0.045 : 0.028);
      targetTorsoX = isRunning ? 0.22 : 0.065;
      targetTorsoY = s * (isRunning ? 0.18 : 0.09);

      lHipX = s * stride;
      rHipX = -s * stride;
      lKneeX = Math.max(0, -c) * (isRunning ? 1.28 : 0.68) + (s < 0 ? -s * 0.24 : 0);
      rKneeX = Math.max(0, c) * (isRunning ? 1.28 : 0.68) + (s > 0 ? s * 0.24 : 0);
      lAnkleX = -lHipX * 0.25 - lKneeX * 0.22;
      rAnkleX = -rHipX * 0.25 - rKneeX * 0.22;

      lShoulderX = -s * armSwing;
      rShoulderX = s * armSwing;
      lElbowX = isRunning ? -1.36 + Math.max(0, s) * 0.35 : -0.36 - Math.max(0, -s) * 0.26;
      rElbowX = isRunning ? -1.36 + Math.max(0, -s) * 0.35 : -0.36 - Math.max(0, s) * 0.26;
      lShoulderZ = -0.12;
      rShoulderZ = 0.12;
      lFingerCurl = isRunning ? 1.1 : 0.38;
      rFingerCurl = isRunning ? 1.1 : 0.38;
    } else {
      // Relaxed breathing idle stance
      const breath = Math.sin(elapsed * 2.2);
      targetHipY = 0.94 + breath * 0.01 - this.landingSquash * 0.12;
      targetTorsoX = 0.02 + breath * 0.015;
      targetHeadX = Math.sin(elapsed * 1.1) * 0.03;
      lShoulderX = breath * 0.04;
      rShoulderX = -breath * 0.04;
      lElbowX = -0.18;
      rElbowX = -0.18;
      lKneeX = this.landingSquash * 0.36;
      rKneeX = this.landingSquash * 0.36;
    }

    let targetHeadY = -targetTorsoY * 0.35;
    let targetHeadZ = 0;
    let lWristY = punchTimer > 0 && punchSide === -1 ? -0.6 : 0;
    let rWristY = punchTimer > 0 && punchSide === 1 ? 0.6 : 0;

    // Brief celebratory Eating Food animation at Sharma Hotel & Dhaba
    if (isEating && seatedMode === 'none') {
      const chew = Math.sin(elapsed * 12.5);
      const lift = 0.5 + 0.5 * Math.sin(elapsed * 7.2);
      targetHeadX = 0.14 + chew * 0.08;
      targetTorsoX = 0.06;
      // Right hand (leftShoulder, -X) brings food smoothly up to mouth
      lShoulderX = -1.25 - lift * 0.32;
      lShoulderZ = 0.42;
      lElbowX = -1.45 - lift * 0.35;
      lFingerCurl = 1.25;
      // Left hand (rightShoulder, +X) holds a warm thali plate level in front
      rShoulderX = -0.82;
      rShoulderZ = -0.25;
      rElbowX = -0.88;
    }

    // Dynamic 2-Hit Punch Combo (when on foot & not eating)
    const swooshMat = this.punchSwoosh.material as THREE.MeshBasicMaterial;
    if (punchTimer > 0 && !isEating && seatedMode === 'none') {
      const progress = 1 - punchTimer / punchDuration;
      const thrust =
        progress < 0.36
          ? THREE.MathUtils.smoothstep(progress, 0, 0.36)
          : progress < 0.55
            ? 1
            : 1 - THREE.MathUtils.smoothstep(progress, 0.55, 1);

      targetTorsoY += -punchSide * thrust * 0.74;
      targetTorsoX += thrust * 0.22;
      lFingerCurl = THREE.MathUtils.lerp(lFingerCurl, 1.65, thrust);
      rFingerCurl = THREE.MathUtils.lerp(rFingerCurl, 1.65, thrust);

      if (punchSide === 1) {
        rShoulderX = THREE.MathUtils.lerp(rShoulderX, -1.64, thrust);
        rShoulderZ = THREE.MathUtils.lerp(rShoulderZ, -0.12, thrust);
        rElbowX = THREE.MathUtils.lerp(rElbowX, -0.06, thrust);
        lShoulderX = THREE.MathUtils.lerp(lShoulderX, -0.84, thrust);
        lElbowX = THREE.MathUtils.lerp(lElbowX, -1.55, thrust);
      } else {
        lShoulderX = THREE.MathUtils.lerp(lShoulderX, -1.58, thrust);
        lShoulderZ = THREE.MathUtils.lerp(lShoulderZ, 0.18, thrust);
        lElbowX = THREE.MathUtils.lerp(lElbowX, -0.14, thrust);
        rShoulderX = THREE.MathUtils.lerp(rShoulderX, -0.84, thrust);
        rElbowX = THREE.MathUtils.lerp(rElbowX, -1.55, thrust);
      }

      const swooshAlpha =
        progress > 0.14 && progress < 0.64
          ? Math.sin(((progress - 0.14) / 0.5) * Math.PI) * 0.72
          : 0;
      this.punchSwoosh.visible = swooshAlpha > 0.02;
      swooshMat.opacity = swooshAlpha;
      this.punchSwoosh.scale.setScalar(0.85 + progress * 0.46);
      this.punchSwoosh.rotation.z = punchSide * (progress * 1.45 - 0.6);
    } else {
      this.punchSwoosh.visible = false;
      swooshMat.opacity = 0;
    }

    // Exponentially damp every anatomical joint for silky-smooth organic motion
    const dampK = 16;
    this.hips.position.y = THREE.MathUtils.damp(this.hips.position.y, targetHipY, dampK, dt);
    this.hips.rotation.z = THREE.MathUtils.damp(this.hips.rotation.z, targetHipRoll, dampK, dt);
    this.torso.rotation.x = THREE.MathUtils.damp(this.torso.rotation.x, targetTorsoX, dampK, dt);
    this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, targetTorsoY, 20, dt);
    this.headGroup.rotation.x = THREE.MathUtils.damp(
      this.headGroup.rotation.x,
      targetHeadX - targetTorsoX * 0.42,
      dampK,
      dt,
    );
    this.headGroup.rotation.y = THREE.MathUtils.damp(
      this.headGroup.rotation.y,
      targetHeadY,
      dampK,
      dt,
    );
    this.headGroup.rotation.z = THREE.MathUtils.damp(
      this.headGroup.rotation.z,
      targetHeadZ,
      dampK,
      dt,
    );

    this.leftHip.rotation.x = THREE.MathUtils.damp(this.leftHip.rotation.x, lHipX, dampK, dt);
    this.rightHip.rotation.x = THREE.MathUtils.damp(this.rightHip.rotation.x, rHipX, dampK, dt);
    this.leftHip.rotation.z = THREE.MathUtils.damp(this.leftHip.rotation.z, lHipZ, dampK, dt);
    this.rightHip.rotation.z = THREE.MathUtils.damp(this.rightHip.rotation.z, rHipZ, dampK, dt);
    this.leftKnee.rotation.x = THREE.MathUtils.damp(this.leftKnee.rotation.x, lKneeX, dampK, dt);
    this.rightKnee.rotation.x = THREE.MathUtils.damp(this.rightKnee.rotation.x, rKneeX, dampK, dt);
    this.leftAnkle.rotation.x = THREE.MathUtils.damp(this.leftAnkle.rotation.x, lAnkleX, dampK, dt);
    this.rightAnkle.rotation.x = THREE.MathUtils.damp(this.rightAnkle.rotation.x, rAnkleX, dampK, dt);

    this.leftShoulder.rotation.x = THREE.MathUtils.damp(
      this.leftShoulder.rotation.x,
      lShoulderX,
      20,
      dt,
    );
    this.rightShoulder.rotation.x = THREE.MathUtils.damp(
      this.rightShoulder.rotation.x,
      rShoulderX,
      20,
      dt,
    );
    this.leftShoulder.rotation.z = THREE.MathUtils.damp(
      this.leftShoulder.rotation.z,
      lShoulderZ,
      18,
      dt,
    );
    this.rightShoulder.rotation.z = THREE.MathUtils.damp(
      this.rightShoulder.rotation.z,
      rShoulderZ,
      18,
      dt,
    );
    this.leftElbow.rotation.x = THREE.MathUtils.damp(this.leftElbow.rotation.x, lElbowX, 20, dt);
    this.rightElbow.rotation.x = THREE.MathUtils.damp(this.rightElbow.rotation.x, rElbowX, 20, dt);

    // Subtle wrist pronation for punches / AK-M reload + finger curl around grip
    this.leftWrist.rotation.y = THREE.MathUtils.damp(
      this.leftWrist.rotation.y,
      lWristY,
      18,
      dt,
    );
    this.rightWrist.rotation.y = THREE.MathUtils.damp(
      this.rightWrist.rotation.y,
      rWristY,
      18,
      dt,
    );
    this.leftFingers.rotation.z = THREE.MathUtils.damp(
      this.leftFingers.rotation.z,
      lFingerCurl,
      22,
      dt,
    );
    this.rightFingers.rotation.z = THREE.MathUtils.damp(
      this.rightFingers.rotation.z,
      -rFingerCurl,
      22,
      dt,
    );

    // Secondary cloth sway on the draped white Indian gamcha scarf tails
    const breeze = Math.sin(elapsed * 3.2) * 0.06;
    const speedFlutter = speedRatio * (0.46 + Math.sin(elapsed * 15) * 0.16);
    const jumpFlutter = !isGrounded ? THREE.MathUtils.clamp(-verticalVelocity * 0.06, -0.35, 0.55) : 0;

    this.gamchaLeftTail.rotation.x = THREE.MathUtils.damp(
      this.gamchaLeftTail.rotation.x,
      -0.06 - speedFlutter - jumpFlutter + breeze,
      10,
      dt,
    );
    this.gamchaRightTail.rotation.x = THREE.MathUtils.damp(
      this.gamchaRightTail.rotation.x,
      -0.04 - speedFlutter * 1.12 - jumpFlutter - breeze,
      10,
      dt,
    );
    this.gamchaLeftTail.rotation.z = THREE.MathUtils.damp(
      this.gamchaLeftTail.rotation.z,
      -0.05 + Math.sin(elapsed * 4.0) * 0.045 + targetTorsoY * 0.32,
      10,
      dt,
    );
    this.gamchaRightTail.rotation.z = THREE.MathUtils.damp(
      this.gamchaRightTail.rotation.z,
      0.05 + Math.cos(elapsed * 4.4) * 0.045 + targetTorsoY * 0.32,
      10,
      dt,
    );
  }

  public updateContactShadow(heightAboveGround: number, inWater: boolean): void {
    const h = Math.max(0, heightAboveGround);
    const scale = THREE.MathUtils.clamp(1 - h * 0.12, 0.42, 1.0);
    const opacity = inWater ? 0.16 : THREE.MathUtils.clamp(0.62 - h * 0.12, 0.12, 0.62);
    this.shadowMesh.scale.setScalar(scale);
    this.shadowMesh.position.y = -heightAboveGround + 0.03;
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity = opacity;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
