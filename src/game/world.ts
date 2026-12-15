import * as THREE from 'three';
import type { GameTextureSet } from './textures';
import type {
  BuildingMapRect,
  PoiMarker,
  PoolBounds,
  RectBox,
  RoadSegment,
  StuntRampDef,
  WorldLayout,
} from './types';

export interface PunchableProp {
  kind: 'crate' | 'cone' | 'matka';
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotVelocity: THREE.Vector3;
  radius: number;
  baseY: number;
  bonusCooldown: number;
}

export interface EnterableBuildingBounds {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
}

export interface BuiltWorld {
  group: THREE.Group;
  layout: WorldLayout;
  waterMesh: THREE.Mesh;
  punchableProps: PunchableProp[];
  enterableBuildings: EnterableBuildingBounds[];
  isInsideBuilding: (x: number, z: number) => EnterableBuildingBounds | null;
  getGroundHeight: (x: number, z: number) => { height: number; onRamp: boolean; rampBoost: number };
  getZoneName: (x: number, z: number) => string;
  setNightMode: (isNight: boolean) => void;
  setRainMode: (isRaining: boolean) => void;
  setDeliveryBeaconVisible: (visible: boolean) => void;
  setCheckpointTarget: (active: boolean, x: number, z: number) => void;
  setChaiBeacons: (targets: Array<{ x: number; z: number; active: boolean }>) => void;
  setTiffinBeacon: (active: boolean, x: number, z: number, isPickup: boolean) => void;
  setSprintRoute: (active: boolean, activeCpX: number, activeCpZ: number) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildIndianCityWorld(textures: GameTextureSet): BuiltWorld {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const colliders: RectBox[] = [];
  const roads: RoadSegment[] = [];
  const ramps: StuntRampDef[] = [];
  const buildings: BuildingMapRect[] = [];
  const pois: PoiMarker[] = [];
  const punchableProps: PunchableProp[] = [];
  const enterableBuildings: EnterableBuildingBounds[] = [];
  const signTextures: THREE.CanvasTexture[] = [];

  const makeSignTexture = (
    title: string,
    subtitle: string,
    bgHex: string,
    borderHex: string,
    textHex = '#ffffff',
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = textHex;
    ctx.font = '800 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, c.width * 0.5, 62);
    ctx.fillStyle = borderHex;
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, c.width * 0.5, 114);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(tex);
    return tex;
  };

  const worldHalfSize = 265;
  const compoundBounds: RectBox = { minX: -18, maxX: 18, minZ: -18, maxZ: 16 };
  const pool: PoolBounds = {
    minX: 4.0,
    maxX: 14.2,
    minZ: -3.5,
    maxZ: 9.5,
    waterY: -0.14,
    floorY: -1.15,
  };

  // --- Shared PBR Materials ---
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassGround,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.brickColor,
      bumpMap: textures.brickBump,
      bumpScale: 0.04,
      roughness: 0.85,
      metalness: 0.0,
    }),
  );
  const poolTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.poolTile,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );
  const marbleCopingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0ece3,
      roughness: 0.42,
      metalness: 0.02,
    }),
  );
  const wallStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.stuccoWall,
      color: 0xf4ecdf,
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const terracottaTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb65d3f,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const sandstoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9b384,
      roughness: 0.76,
      metalness: 0.0,
    }),
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22272e,
      roughness: 0.36,
      metalness: 0.82,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6edf5,
      roughness: 0.16,
      metalness: 0.95,
    }),
  );
  const teakWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b3f24,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const tintedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x264866,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalkTile,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.curbStripe,
      roughness: 0.78,
      metalness: 0.0,
    }),
  );
  const warmLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffd27a,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  );
  const rampDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rampDeck,
      roughness: 0.62,
      metalness: 0.15,
    }),
  );
  const rampSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b323c,
      roughness: 0.42,
      metalness: 0.78,
    }),
  );

  // =========================================================================
  // 1. EXPANSIVE GROUND BASE (extends far into horizon fog, recessed at pool)
  // =========================================================================
  // Create outer ground in 4 slabs around the pool cutout so the pool is genuinely recessed below y=0
  const addGroundSlab = (minX: number, maxX: number, minZ: number, maxZ: number, y: number, mat: THREE.Material) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    if (w <= 0 || d <= 0) return;
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((minX + maxX) * 0.5, y, (minZ + maxZ) * 0.5);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const ext = 420;
  // Base grass around the pool opening
  addGroundSlab(-ext, pool.minX, -ext, ext, -0.02, grassMat);
  addGroundSlab(pool.maxX, ext, -ext, ext, -0.02, grassMat);
  addGroundSlab(pool.minX, pool.maxX, -ext, pool.minZ, -0.02, grassMat);
  addGroundSlab(pool.minX, pool.maxX, pool.maxZ, ext, -0.02, grassMat);

  // =========================================================================
  // 2. MODERN INDIAN HOUSE COMPOUND: BRICK COURTYARD + BLUE TILED POOL
  // =========================================================================
  // Brick courtyard slabs cleanly framing the recessed pool
  const addBrickSlab = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    if (w <= 0 || d <= 0) return;
    const geo = trackGeo(new THREE.BoxGeometry(w, 0.08, d));
    // Scale UVs proportionally so bricks stay uniform size everywhere
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * (w / 18), uv.getY(i) * (d / 18));
    }
    const mesh = new THREE.Mesh(geo, brickMat);
    mesh.position.set((minX + maxX) * 0.5, -0.02, (minZ + maxZ) * 0.5);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  addBrickSlab(compoundBounds.minX, pool.minX, compoundBounds.minZ, compoundBounds.maxZ);
  addBrickSlab(pool.maxX, compoundBounds.maxX, compoundBounds.minZ, compoundBounds.maxZ);
  addBrickSlab(pool.minX, pool.maxX, compoundBounds.minZ, pool.minZ);
  addBrickSlab(pool.minX, pool.maxX, pool.maxZ, compoundBounds.maxZ);

  // Recessed Blue-Tiled Swimming Pool Basin
  const poolW = pool.maxX - pool.minX;
  const poolD = pool.maxZ - pool.minZ;
  const poolCX = (pool.minX + pool.maxX) * 0.5;
  const poolCZ = (pool.minZ + pool.maxZ) * 0.5;
  const poolDepth = Math.abs(pool.floorY);

  const poolFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(poolW, poolD)), poolTileMat);
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(poolCX, pool.floorY, poolCZ);
  poolFloor.receiveShadow = true;
  group.add(poolFloor);

  // 4 tiled pool interior walls
  const addPoolWall = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), poolTileMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    group.add(m);
  };
  addPoolWall(poolW, poolDepth, poolCX, -poolDepth * 0.5, pool.minZ, 0);
  addPoolWall(poolW, poolDepth, poolCX, -poolDepth * 0.5, pool.maxZ, Math.PI);
  addPoolWall(poolD, poolDepth, pool.minX, -poolDepth * 0.5, poolCZ, Math.PI / 2);
  addPoolWall(poolD, poolDepth, pool.maxX, -poolDepth * 0.5, poolCZ, -Math.PI / 2);

  // White marble pool coping border around all 4 edges
  const copingW = 0.55;
  const copingH = 0.1;
  const copingTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(poolW + copingW * 2, copingH, copingW)),
    marbleCopingMat,
  );
  copingTop.position.set(poolCX, 0.04, pool.minZ - copingW * 0.5);
  copingTop.receiveShadow = true;
  const copingBottom = copingTop.clone();
  copingBottom.position.z = pool.maxZ + copingW * 0.5;
  const copingLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(copingW, copingH, poolD)),
    marbleCopingMat,
  );
  copingLeft.position.set(pool.minX - copingW * 0.5, 0.04, poolCZ);
  copingLeft.receiveShadow = true;
  const copingRight = copingLeft.clone();
  copingRight.position.x = pool.maxX + copingW * 0.5;
  group.add(copingTop, copingBottom, copingLeft, copingRight);

  // Animated shimmering blue pool water
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2cc8f0,
      emissive: 0x053a54,
      emissiveIntensity: 0.25,
      bumpMap: textures.poolWaterNormal,
      bumpScale: 0.03,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );
  const waterMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(poolW - 0.04, poolD - 0.04)), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(poolCX, pool.waterY, poolCZ);
  waterMesh.renderOrder = 2;
  group.add(waterMesh);

  // Chrome stainless-steel pool ladder (TubeGeometry handrails + rungs)
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(pool.minX + 0.08, 0.04, pool.maxZ - 1.6);
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 0.0, 0),
    new THREE.Vector3(-0.28, 0.62, 0),
    new THREE.Vector3(0.18, 0.62, 0),
    new THREE.Vector3(0.22, -1.05, 0),
  ]);
  const railGeo = trackGeo(new THREE.TubeGeometry(railCurve, 18, 0.028, 8, false));
  const railL = new THREE.Mesh(railGeo, chromeMat);
  railL.position.z = -0.28;
  const railR = new THREE.Mesh(railGeo, chromeMat);
  railR.position.z = 0.28;
  ladderGroup.add(railL, railR);
  for (let i = 0; i < 3; i++) {
    const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.025, 0.56)), chromeMat);
    rung.position.set(0.21, -0.22 - i * 0.3, 0);
    ladderGroup.add(rung);
  }
  group.add(ladderGroup);

  // Poolside loungers & terracotta planters
  const buildLounger = (x: number, z: number, ry: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.02, z);
    g.rotation.y = ry;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.12, 1.95)), teakWoodMat);
    frame.position.y = 0.28;
    frame.castShadow = true;
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.1, 1.35)), marbleCopingMat);
    cushion.position.set(0, 0.38, 0.24);
    const backRest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.1, 0.66)), marbleCopingMat);
    backRest.position.set(0, 0.56, -0.62);
    backRest.rotation.x = 0.52;
    g.add(frame, cushion, backRest);
    const legGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.28, 0.08));
    [
      [-0.34, -0.82],
      [0.34, -0.82],
      [-0.34, 0.82],
      [0.34, 0.82],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, teakWoodMat);
      leg.position.set(lx, 0.14, lz);
      g.add(leg);
    });
    group.add(g);
    colliders.push({ minX: x - 0.6, maxX: x + 0.6, minZ: z - 1.0, maxZ: z + 1.0 });
  };
  buildLounger(16.0, 1.2, -Math.PI / 2);
  buildLounger(16.0, 5.2, -Math.PI / 2);

  // Courtyard Teak Bench (Chai Wali mission spot nearby at -10.8, 9.5)
  const cBench = new THREE.Group();
  cBench.position.set(-12.6, 0.02, 9.5);
  cBench.rotation.y = Math.PI / 2;
  const cbSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.1, 0.68)), teakWoodMat);
  cbSeat.position.y = 0.48;
  cbSeat.castShadow = true;
  const cbBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.5, 0.1)), teakWoodMat);
  cbBack.position.set(0, 0.82, -0.28);
  cbBack.rotation.x = -0.14;
  cbBack.castShadow = true;
  [-0.95, 0.95].forEach((bx) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.48, 0.62)), darkIronMat);
    leg.position.set(bx, 0.24, 0);
    cBench.add(leg);
  });
  cBench.add(cbSeat, cbBack);
  group.add(cBench);
  colliders.push({ minX: -13.1, maxX: -12.1, minZ: 8.2, maxZ: 10.8 });

  // =========================================================================
  // 3. MODERN INDIAN VILLA / KOTHI (Enterable Ground Floor + Procedural Rooms)
  // =========================================================================
  const interiorFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8dfd1,
      roughness: 0.42,
      metalness: 0.04,
    }),
  );
  const interiorWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5efe6,
      roughness: 0.86,
      metalness: 0.0,
    }),
  );
  const sofaFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b5c78,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9c3b34,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  const villa = new THREE.Group();
  const villaX = -6.5;
  const villaZ = -11.2;
  const villaFloorY = 0.16;
  const villaGfH = 3.95;
  const villaW = 16.6;
  const villaD = 9.6;
  const vWallT = 0.36;
  villa.position.set(villaX, 0.02, villaZ);
  group.add(villa);

  // Low walk-in stone plinth + interior cream marble floor
  const villaPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.6, villaFloorY, 10.6)), sandstoneMat);
  villaPlinth.position.y = villaFloorY * 0.5;
  villaPlinth.receiveShadow = true;
  villaPlinth.castShadow = true;
  villa.add(villaPlinth);

  const villaInteriorFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(villaW - 0.3, villaD - 0.3)),
    interiorFloorMat,
  );
  villaInteriorFloor.rotation.x = -Math.PI / 2;
  villaInteriorFloor.position.y = villaFloorY + 0.015;
  villaInteriorFloor.receiveShadow = true;
  villa.add(villaInteriorFloor);

  // Gentle entrance doorstep
  const porchStep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.1, 1.4)), marbleCopingMat);
  porchStep.position.set(0.8, 0.05, 5.65);
  porchStep.receiveShadow = true;
  villa.add(porchStep);

  // Helper to build a solid villa ground-floor wall segment + matching world collider
  const addVillaWall = (
    lx: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    bottomY = villaFloorY,
    mat: THREE.Material = wallStuccoMat,
    withCollider = true,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(lx, bottomY + h * 0.5, lz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    villa.add(mesh);
    if (withCollider) {
      colliders.push({
        minX: villaX + lx - w * 0.5,
        maxX: villaX + lx + w * 0.5,
        minZ: villaZ + lz - d * 0.5,
        maxZ: villaZ + lz + d * 0.5,
        maxY: bottomY + h + 0.2,
      });
    }
  };

  // Hollow Ground Floor Exterior Walls (Front wall at +Z has open 2.7m double-door entrance centered at lx = 0.8)
  const vDoorX = 0.8;
  const vDoorW = 2.7;
  const vDoorH = 2.75;
  const vFrontZ = villaD * 0.5 - vWallT * 0.5;
  const vBackZ = -villaD * 0.5 + vWallT * 0.5;
  const vLeftX = -villaW * 0.5 + vWallT * 0.5;
  const vRightX = villaW * 0.5 - vWallT * 0.5;

  // Back, Left, Right solid exterior walls
  addVillaWall(0, vBackZ, villaW, villaGfH, vWallT);
  addVillaWall(vLeftX, 0, vWallT, villaGfH, villaD - vWallT * 2);
  addVillaWall(vRightX, 0, vWallT, villaGfH, villaD - vWallT * 2);

  // Front wall split cleanly around the open entrance doorway (x: -8.3..-0.55 and +2.15..+8.3)
  const vFrontLeftEnd = vDoorX - vDoorW * 0.5;
  const vFrontRightStart = vDoorX + vDoorW * 0.5;
  const vFrontLeftW = vFrontLeftEnd - -villaW * 0.5;
  const vFrontRightW = villaW * 0.5 - vFrontRightStart;
  addVillaWall(-villaW * 0.5 + vFrontLeftW * 0.5, vFrontZ, vFrontLeftW, villaGfH, vWallT);
  addVillaWall(vFrontRightStart + vFrontRightW * 0.5, vFrontZ, vFrontRightW, villaGfH, vWallT);
  // Lintel above open front door (no ground collider so player walks right under!)
  addVillaWall(vDoorX, vFrontZ, vDoorW, villaGfH - vDoorH, vWallT, villaFloorY + vDoorH, wallStuccoMat, false);

  // Interior Partition Wall dividing Living Hall (right/center) & Private Study Room (left) with open 2.2m doorway
  const vPartX = -2.1;
  addVillaWall(vPartX, -2.55, 0.24, villaGfH, 4.1, villaFloorY, interiorWallMat, true);
  addVillaWall(vPartX, 3.1, 0.24, villaGfH, 3.0, villaFloorY, interiorWallMat, true);
  addVillaWall(vPartX, 0.55, 0.24, villaGfH - 2.6, 2.2, villaFloorY + 2.6, interiorWallMat, false);

  // Interior Ceiling Slab + 3 Warm Glowing Ceiling Lamps
  const villaCeiling = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(villaW - 0.1, 0.22, villaD - 0.1)),
    interiorWallMat,
  );
  villaCeiling.position.set(0, villaFloorY + villaGfH, 0);
  villa.add(villaCeiling);

  [
    [-5.2, 0.0],
    [1.8, -0.6],
    [5.6, 0.6],
  ].forEach(([lx, lz]) => {
    const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 1.1)), warmLampMat);
    lamp.position.set(lx, villaFloorY + villaGfH - 0.14, lz);
    villa.add(lamp);
  });

  // Interior Living Room Rug + Sofa + Wooden Center Table + Study Desk
  const rug = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 3.0)), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(3.2, villaFloorY + 0.025, -0.8);
  villa.add(rug);

  const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 0.52, 0.95)), sofaFabricMat);
  sofaBase.position.set(3.2, villaFloorY + 0.26, -3.55);
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 0.58, 0.24)), sofaFabricMat);
  sofaBack.position.set(3.2, villaFloorY + 0.68, -3.92);
  villa.add(sofaBase, sofaBack);
  colliders.push({
    minX: villaX + 1.6,
    maxX: villaX + 4.8,
    minZ: villaZ - 4.1,
    maxZ: villaZ - 3.0,
    maxY: 1.2,
  });

  const coffeeTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.44, 0.85)), teakWoodMat);
  coffeeTable.position.set(3.2, villaFloorY + 0.22, -1.55);
  coffeeTable.castShadow = true;
  villa.add(coffeeTable);

  const studyDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.78, 0.9)), teakWoodMat);
  studyDesk.position.set(-5.8, villaFloorY + 0.39, -3.7);
  studyDesk.castShadow = true;
  villa.add(studyDesk);

  // Warm sandstone feature wall on right facade
  const featureClad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 7.6, 0.24)), sandstoneMat);
  featureClad.position.set(5.4, 4.15, 4.82);
  featureClad.castShadow = true;
  villa.add(featureClad);

  // Grand double teakwood entrance frame with BOTH door leaves swung wide open inward!
  const doorFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.16, 0.42)), darkIronMat);
  doorFrameTop.position.set(vDoorX, villaFloorY + vDoorH + 0.04, vFrontZ);
  const doorPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, vDoorH, 0.42)), darkIronMat);
  doorPostL.position.set(vDoorX - vDoorW * 0.5, villaFloorY + vDoorH * 0.5, vFrontZ);
  const doorPostR = doorPostL.clone();
  doorPostR.position.x = vDoorX + vDoorW * 0.5;
  villa.add(doorFrameTop, doorPostL, doorPostR);

  // Open teakwood double doors angled inward into the hallway
  const leafGeo = trackGeo(new THREE.BoxGeometry(1.22, vDoorH - 0.1, 0.09));
  const openDoorL = new THREE.Mesh(leafGeo, teakWoodMat);
  openDoorL.position.set(vDoorX - vDoorW * 0.5 + 0.18, villaFloorY + vDoorH * 0.5, vFrontZ - 0.68);
  openDoorL.rotation.y = Math.PI * 0.42;
  const openDoorR = new THREE.Mesh(leafGeo, teakWoodMat);
  openDoorR.position.set(vDoorX + vDoorW * 0.5 - 0.18, villaFloorY + vDoorH * 0.5, vFrontZ - 0.68);
  openDoorR.rotation.y = -Math.PI * 0.42;
  villa.add(openDoorL, openDoorR);

  // Cantilevered concrete porch canopy + warm entrance downlight
  const porchCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.28, 2.4)), marbleCopingMat);
  porchCanopy.position.set(0.8, 3.65, 5.8);
  porchCanopy.castShadow = true;
  const porchLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 0.4)), warmLampMat);
  porchLamp.position.set(0.8, 3.48, 5.45);
  villa.add(porchCanopy, porchLamp);

  // Upper floor cantilevered contemporary block (starts cleanly above the walkable ground floor!)
  const ffBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 3.6, 9.2)), wallStuccoMat);
  ffBody.position.set(-0.6, 6.08, -0.1);
  ffBody.castShadow = true;
  ffBody.receiveShadow = true;
  villa.add(ffBody);

  // Terracotta architectural accent band
  const accentBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.2, 0.36, 10.2)), terracottaTrimMat);
  accentBand.position.set(0, 4.28, 0.1);
  accentBand.castShadow = true;
  villa.add(accentBand);

  // Upper floor recessed balcony + glass railing + wooden pergola louvers
  const balconySlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.24, 2.2)), marbleCopingMat);
  balconySlab.position.set(-4.2, 4.4, 5.4);
  balconySlab.castShadow = true;
  const balconyGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 1.0, 0.08)), tintedGlassMat);
  balconyGlass.position.set(-4.2, 5.02, 6.42);
  const balconyRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.7, 0.07, 0.1)), darkIronMat);
  balconyRail.position.set(-4.2, 5.55, 6.42);
  villa.add(balconySlab, balconyGlass, balconyRail);

  // Wooden vertical louvers accent on balcony
  for (let i = 0; i < 6; i++) {
    const louver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 3.2, 0.22)), teakWoodMat);
    louver.position.set(-7.3 + i * 0.28, 6.0, 5.4);
    louver.castShadow = true;
    villa.add(louver);
  }

  // Modern glass windows with chajja sunshades
  const addWindow = (x: number, y: number, z: number, w: number, h: number) => {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.16)), darkIronMat);
    frame.position.set(x, y, z);
    const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.18)), tintedGlassMat);
    pane.position.set(x, y, z + 0.02);
    const chajja = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.5, 0.12, 0.72)), marbleCopingMat);
    chajja.position.set(x, y + h * 0.5 + 0.14, z + 0.32);
    chajja.castShadow = true;
    villa.add(frame, pane, chajja);
  };
  addWindow(-4.8, 2.25, 4.82, 3.4, 1.85);
  addWindow(5.4, 2.25, 4.88, 2.6, 1.85);
  addWindow(-4.2, 6.1, 4.54, 4.6, 2.2);
  addWindow(1.8, 6.1, 4.54, 2.4, 1.9);
  addWindow(5.4, 6.1, 4.88, 2.4, 1.9);

  // Rooftop parapet wall + iconic black Indian overhead Sintex water tank!
  const roofY = 7.9;
  const parapetFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.6, 0.85, 0.28)), wallStuccoMat);
  parapetFront.position.set(-0.6, roofY + 0.42, 4.4);
  const parapetBack = parapetFront.clone();
  parapetBack.position.z = -4.6;
  const parapetLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.85, 9.2)), wallStuccoMat);
  parapetLeft.position.set(-8.26, roofY + 0.42, -0.1);
  const parapetRight = parapetLeft.clone();
  parapetRight.position.x = 7.06;
  villa.add(parapetFront, parapetBack, parapetLeft, parapetRight);

  const tankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.46, metalness: 0.1 }));
  const tankStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.65, 1.8)), sandstoneMat);
  tankStand.position.set(-5.2, roofY + 0.32, -2.4);
  const sintexTank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.78, 1.55, 16)), tankMat);
  sintexTank.position.set(-5.2, roofY + 1.42, -2.4);
  sintexTank.castShadow = true;
  const tankLid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 12)), tankMat);
  tankLid.position.set(-5.2, roofY + 2.26, -2.4);
  villa.add(tankStand, sintexTank, tankLid);

  // Register Sharma Villa walkable interior bounds
  enterableBuildings.push({
    name: 'Sharma Villa Interior',
    minX: villaX - villaW * 0.5,
    maxX: villaX + villaW * 0.5,
    minZ: villaZ - villaD * 0.5,
    maxZ: villaZ + villaD * 0.5,
    floorY: villaFloorY + 0.02,
    ceilingY: villaFloorY + villaGfH,
  });
  buildings.push({ x: villaX, z: villaZ, width: 17.6, depth: 10.6, color: '#e6c8a0' });

  // =========================================================================
  // 4. COMPOUND BOUNDARY WALLS & ORNATE FRONT GATE
  // =========================================================================
  const wallH = 2.45;
  const wallT = 0.55;
  const addBoundarySegment = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, wallH, d)), wallStuccoMat);
    wall.position.set(cx, wallH * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Terracotta coping top cap
    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.14, 0.16, d + 0.14)),
      terracottaTrimMat,
    );
    cap.position.set(cx, wallH + 0.08, cz);
    group.add(cap);

    colliders.push({ minX: minX - 0.1, maxX: maxX + 0.1, minZ: minZ - 0.1, maxZ: maxZ + 0.1 });
  };

  // Back wall (North: z = -18)
  addBoundarySegment(-18.2, 18.2, -18.25, -17.7);
  // Left wall (West: x = -18)
  addBoundarySegment(-18.25, -17.7, -18.0, 16.25);
  // Right wall (East: x = 18)
  addBoundarySegment(17.7, 18.25, -18.0, 16.25);
  // Front wall (South: z = 16) with wide 8m open main gate from x = -7 to x = 1!
  addBoundarySegment(-18.2, -7.0, 15.7, 16.25);
  addBoundarySegment(1.0, 18.2, 15.7, 16.25);

  // Decorative boundary pillars + warm globe lamps
  const addWallPillar = (x: number, z: number, isGatePillar = false) => {
    const h = isGatePillar ? 3.1 : 2.7;
    const sz = isGatePillar ? 0.92 : 0.72;
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz, h, sz)), sandstoneMat);
    pillar.position.set(x, h * 0.5, z);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz + 0.16, 0.16, sz + 0.16)), terracottaTrimMat);
    cap.position.set(x, h + 0.08, z);
    group.add(cap);

    const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), warmLampMat);
    globe.position.set(x, h + 0.34, z);
    group.add(globe);
  };

  [
    [-18, -18],
    [0, -18],
    [18, -18],
    [-18, 0],
    [18, 0],
    [-18, 16],
    [18, 16],
    [10, 16],
  ].forEach(([px, pz]) => addWallPillar(px, pz, false));

  addWallPillar(-7.0, 16.0, true);
  addWallPillar(1.0, 16.0, true);

  // Villa nameplate mounted on right gate pillar facing the city street
  const plateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.villaNameplate,
      roughness: 0.38,
      metalness: 0.3,
    }),
  );
  const namePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.32, 0.04)), plateMat);
  namePlate.position.set(1.0, 2.05, 16.48);
  group.add(namePlate);

  // Open wrought-iron gate leaves swung inward so player can walk freely out onto the boulevard
  const buildGateLeaf = (hingeX: number, openAngle: number) => {
    const leaf = new THREE.Group();
    leaf.position.set(hingeX, 0.1, 15.85);
    leaf.rotation.y = openAngle;
    const dir = hingeX < 0 ? 1 : -1;
    const leafW = 3.55;
    const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.08, 0.08)), darkIronMat);
    frameTop.position.set(dir * leafW * 0.5, 2.1, 0);
    const frameBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.1, 0.08)), darkIronMat);
    frameBot.position.set(dir * leafW * 0.5, 0.2, 0);
    leaf.add(frameTop, frameBot);
    for (let i = 0; i <= 10; i++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 2.0, 6)), darkIronMat);
      bar.position.set(dir * (0.1 + i * ((leafW - 0.2) / 10)), 1.15, 0);
      leaf.add(bar);
    }
    group.add(leaf);
  };
  buildGateLeaf(-6.5, -Math.PI * 0.48);
  buildGateLeaf(0.5, Math.PI * 0.48);

  // Driveway apron connecting compound gate to the main avenue
  const driveway = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 6.2)), sidewalkMat);
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(-3.0, 0.025, 19.0);
  driveway.receiveShadow = true;
  group.add(driveway);

  // =========================================================================
  // 5. EXPANSIVE INDIAN CITY ROAD NETWORK + SIDEWALKS + STREETLAMPS
  // =========================================================================
  const roadWidth = 14;
  const ewRoadZs = [-152, -94, -36, 28, 86, 144];
  const nsRoadXs = [-150, -92, -34, 34, 92, 150];

  const makeRoadMaterial = (baseTex: THREE.CanvasTexture, repeatX: number, repeatY: number) => {
    const cloned = baseTex.clone();
    cloned.repeat.set(repeatX, repeatY);
    cloned.needsUpdate = true;
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: cloned,
        roughness: 0.86,
        metalness: 0.04,
      }),
    );
  };

  // East-West Avenues (6 wide boulevards spanning 440m across the expanded city)
  const ewLength = 440;
  const ewMat = makeRoadMaterial(textures.asphaltEW, 32, 1);
  for (const rz of ewRoadZs) {
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(ewLength, roadWidth)), ewMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.015, rz);
    mesh.receiveShadow = true;
    group.add(mesh);
    roads.push({ x: 0, z: rz, width: roadWidth, length: ewLength, orientation: 'ew' });
  }

  // North-South Avenues (6 wide boulevards spanning 390m north-to-south)
  const nsLength = 390;
  const nsCenterZ = -4;
  const nsMat = makeRoadMaterial(textures.asphaltNS, 1, 28);
  for (const rx of nsRoadXs) {
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roadWidth, nsLength)), nsMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(rx, 0.02, nsCenterZ);
    mesh.receiveShadow = true;
    group.add(mesh);
    roads.push({ x: rx, z: nsCenterZ, width: roadWidth, length: nsLength, orientation: 'ns' });
  }

  // Zebra-Crosswalk Intersections (36 major crossings raised +0.008 so zero Z-fighting)
  const crossMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltIntersection,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const crossGeo = trackGeo(new THREE.PlaneGeometry(roadWidth + 0.2, roadWidth + 0.2));
  for (const rx of nsRoadXs) {
    for (const rz of ewRoadZs) {
      const m = new THREE.Mesh(crossGeo, crossMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(rx, 0.028, rz);
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Raised sidewalks & yellow-black Indian roadside curbs across all inner and outer city blocks
  const addCityBlockSidewalk = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.14, d)), sidewalkMat);
    slab.position.set(cx, 0.0, cz);
    slab.receiveShadow = true;
    group.add(slab);

    const curbFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.16, 0.24)), curbMat);
    curbFront.position.set(cx, 0.01, maxZ - 0.1);
    const curbBack = curbFront.clone();
    curbBack.position.z = minZ + 0.1;
    group.add(curbFront, curbBack);
  };

  // Inner & Mid-Ring City Blocks
  addCityBlockSidewalk(-84, -42, -28, 20);
  addCityBlockSidewalk(42, 84, -28, 20);
  addCityBlockSidewalk(-84, -42, 36, 78);
  addCityBlockSidewalk(-26, 26, 36, 78);
  addCityBlockSidewalk(42, 84, 36, 78); // Indra Stunt Plaza
  addCityBlockSidewalk(-26, 26, -86, -44);
  addCityBlockSidewalk(-84, -42, -86, -44);
  // Expanded Outer City Blocks (North, South, East, West)
  addCityBlockSidewalk(-142, -100, -28, 20);
  addCityBlockSidewalk(-142, -100, 36, 78);
  addCityBlockSidewalk(-142, -100, -86, -44);
  addCityBlockSidewalk(100, 142, -28, 20);
  addCityBlockSidewalk(100, 142, -86, -44);
  addCityBlockSidewalk(-84, -42, 94, 136);
  addCityBlockSidewalk(-26, 26, 94, 136); // Ghanta Ghar Clock Tower Plaza
  addCityBlockSidewalk(42, 84, 94, 136);
  addCityBlockSidewalk(100, 142, 94, 136);
  addCityBlockSidewalk(-142, -100, 94, 136);
  addCityBlockSidewalk(-26, 26, -144, -102);
  addCityBlockSidewalk(42, 84, -144, -102);
  addCityBlockSidewalk(-84, -42, -144, -102);

  // Roadside streetlights along MG Boulevard, South Market Ave & North Park Ave
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 6.4, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.5));
  const headGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.65));
  const addStreetLamp = (x: number, z: number, facingDir: number) => {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    const pole = new THREE.Mesh(poleGeo, darkIronMat);
    pole.position.y = 3.2;
    pole.castShadow = true;
    const arm = new THREE.Mesh(armGeo, darkIronMat);
    arm.position.set(0, 6.3, facingDir * 0.65);
    const head = new THREE.Mesh(headGeo, warmLampMat);
    head.position.set(0, 6.24, facingDir * 1.25);
    lamp.add(pole, arm, head);
    group.add(lamp);
  };

  for (let x = -134; x <= 134; x += 28) {
    if (Math.abs(x - 34) < 10 || Math.abs(x + 34) < 10 || Math.abs(x - 92) < 10 || Math.abs(x + 92) < 10) {
      continue;
    }
    if (Math.abs(x + 3) > 8) addStreetLamp(x, 20.4, 1);
    addStreetLamp(x, 35.6, -1);
    if (Math.abs(x) <= 108) {
      addStreetLamp(x, 78.4, 1);
      addStreetLamp(x, -43.6, 1);
    }
  }

  // =========================================================================
  // 6. PROCEDURAL INDIAN CITY HOUSES (createHouse with Enterable Interiors!)
  // =========================================================================
  const buildingPalettes = [
    { wall: 0xebd9c5, trim: 0xc26c47, mapHex: '#d9b08c' }, // Jaipur peach-sandstone
    { wall: 0xdce6df, trim: 0x456b5e, mapHex: '#9ab8aa' }, // Modern mint-sage apartment
    { wall: 0xf0e4c8, trim: 0xb88635, mapHex: '#d9c088' }, // Ochre cream complex
    { wall: 0xe3d8d5, trim: 0x7c4a48, mapHex: '#c4a6a2' }, // Dusty terracotta residence
    { wall: 0xd8e0e8, trim: 0x3b526b, mapHex: '#98aebf' }, // Slate modern commercial
    { wall: 0xf4e8d8, trim: 0xc45c3e, mapHex: '#ddb796' }, // Classic warm Delhi flat
  ];

  // Shared palette PBR materials so 50+ city buildings keep draw overhead super light
  const paletteMaterials = buildingPalettes.map((pal) => ({
    wall: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.stuccoWall,
        color: pal.wall,
        roughness: 0.84,
      }),
    ),
    trim: trackMat(
      new THREE.MeshStandardMaterial({
        color: pal.trim,
        roughness: 0.72,
      }),
    ),
  }));

  const awningMaterials = [0xd9483b, 0x2a7f62, 0x2c6eb5, 0xd98a2b].map((col) =>
    trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })),
  );
  const randCity = seededRand(2026);
  type DoorFace = 'north' | 'south' | 'east' | 'west';

  /**
   * Procedurally builds an Indian residential/commercial house.
   * When `enterable` is true, generates a hollow walkable ground floor with an open
   * street-facing doorway, a procedurally chosen interior floor plan (partition walls +
   * internal archway + warm ceiling lights + furniture), and exact per-wall colliders.
   */
  const createHouse = (
    x: number,
    z: number,
    w: number,
    d: number,
    floors: number,
    paletteIdx: number,
    hasShopfront: boolean,
    enterable = false,
    doorFace: DoorFace = 'north',
    houseIndex = 0,
  ) => {
    const palIndex = paletteIdx % buildingPalettes.length;
    const pal = buildingPalettes[palIndex];
    const bWallMat = paletteMaterials[palIndex].wall;
    const bTrimMat = paletteMaterials[palIndex].trim;
    const groundFloorH = enterable ? 3.7 : 3.3;
    const upperFloorH = 3.3;
    const totalH = groundFloorH + Math.max(0, floors - 1) * upperFloorH;
    const baseY = 0.06;
    const bGroup = new THREE.Group();
    bGroup.position.set(x, baseY, z);

    if (enterable) {
      const wallT = 0.34;
      const floorThick = 0.1;
      const doorW = 2.6;
      const doorH = 2.65;

      // Ground-floor interior tiled floor slab (flush walkable height = baseY + floorThick = 0.16m)
      const floorSlab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.1, floorThick, d - 0.1)),
        interiorFloorMat,
      );
      floorSlab.position.y = floorThick * 0.5;
      floorSlab.receiveShadow = true;
      bGroup.add(floorSlab);

      const addHouseWall = (
        lx: number,
        lz: number,
        sw: number,
        sh: number,
        sd: number,
        bottomY = floorThick,
        mat: THREE.Material = bWallMat,
        withCollider = true,
      ) => {
        if (sw <= 0.05 || sh <= 0.05 || sd <= 0.05) return;
        const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, sd)), mat);
        m.position.set(lx, bottomY + sh * 0.5, lz);
        m.castShadow = true;
        m.receiveShadow = true;
        bGroup.add(m);
        if (withCollider) {
          colliders.push({
            minX: x + lx - sw * 0.5,
            maxX: x + lx + sw * 0.5,
            minZ: z + lz - sd * 0.5,
            maxZ: z + lz + sd * 0.5,
            maxY: baseY + bottomY + sh + 0.15,
          });
        }
      };

      const addDoorwayFacade = (face: DoorFace) => {
        const wallH = groundFloorH - floorThick;
        const lintelH = Math.max(0.4, wallH - doorH);
        const frameDepth = wallT + 0.08;

        if (face === 'north' || face === 'south') {
          const sign = face === 'south' ? 1 : -1;
          const fz = sign * (d * 0.5 - wallT * 0.5);
          const sideW = (w - doorW) * 0.5;
          addHouseWall(-w * 0.5 + sideW * 0.5, fz, sideW, wallH, wallT);
          addHouseWall(w * 0.5 - sideW * 0.5, fz, sideW, wallH, wallT);
          addHouseWall(0, fz, doorW, lintelH, wallT, floorThick + doorH, bWallMat, false);

          // Crisp dark-iron door frame + swung-open teak door + glowing entrance lamp
          const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW + 0.2, 0.14, frameDepth)), darkIronMat);
          topBar.position.set(0, floorThick + doorH + 0.04, fz);
          const postL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, doorH, frameDepth)), darkIronMat);
          postL.position.set(-doorW * 0.5, floorThick + doorH * 0.5, fz);
          const postR = postL.clone();
          postR.position.x = doorW * 0.5;
          const openLeaf = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.18, doorH - 0.1, 0.08)),
            teakWoodMat,
          );
          openLeaf.position.set(-doorW * 0.5 + 0.18, floorThick + doorH * 0.5, fz - sign * 0.62);
          openLeaf.rotation.y = sign * Math.PI * 0.43;
          const doorLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.12, 0.24)), warmLampMat);
          doorLamp.position.set(0, floorThick + doorH + 0.36, fz + sign * 0.24);
          const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW + 0.5, 0.08, 0.8)), marbleCopingMat);
          step.position.set(0, 0.04, fz + sign * 0.52);
          bGroup.add(topBar, postL, postR, openLeaf, doorLamp, step);
        } else {
          const sign = face === 'east' ? 1 : -1;
          const fx = sign * (w * 0.5 - wallT * 0.5);
          const sideD = (d - doorW) * 0.5;
          addHouseWall(fx, -d * 0.5 + sideD * 0.5, wallT, wallH, sideD);
          addHouseWall(fx, d * 0.5 - sideD * 0.5, wallT, wallH, sideD);
          addHouseWall(fx, 0, wallT, lintelH, doorW, floorThick + doorH, bWallMat, false);

          const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, 0.14, doorW + 0.2)), darkIronMat);
          topBar.position.set(fx, floorThick + doorH + 0.04, 0);
          const postL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, doorH, 0.12)), darkIronMat);
          postL.position.set(fx, floorThick + doorH * 0.5, -doorW * 0.5);
          const postR = postL.clone();
          postR.position.z = doorW * 0.5;
          const openLeaf = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.08, doorH - 0.1, 1.18)),
            teakWoodMat,
          );
          openLeaf.position.set(fx - sign * 0.62, floorThick + doorH * 0.5, -doorW * 0.5 + 0.18);
          openLeaf.rotation.y = -sign * Math.PI * 0.43;
          const doorLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.12, 0.9)), warmLampMat);
          doorLamp.position.set(fx + sign * 0.24, floorThick + doorH + 0.36, 0);
          const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.08, doorW + 0.5)), marbleCopingMat);
          step.position.set(fx + sign * 0.52, 0.04, 0);
          bGroup.add(topBar, postL, postR, openLeaf, doorLamp, step);
        }
      };

      // Build all 4 exterior ground-floor walls (one with the open entrance doorway, three solid)
      const wallH = groundFloorH - floorThick;
      if (doorFace === 'north') addDoorwayFacade('north');
      else addHouseWall(0, -d * 0.5 + wallT * 0.5, w, wallH, wallT);

      if (doorFace === 'south') addDoorwayFacade('south');
      else addHouseWall(0, d * 0.5 - wallT * 0.5, w, wallH, wallT);

      if (doorFace === 'west') addDoorwayFacade('west');
      else addHouseWall(-w * 0.5 + wallT * 0.5, 0, wallT, wallH, d - wallT * 2);

      if (doorFace === 'east') addDoorwayFacade('east');
      else addHouseWall(w * 0.5 - wallT * 0.5, 0, wallT, wallH, d - wallT * 2);

      // Solid ceiling slab + 2 warm glowing indoor ceiling lights
      const ceiling = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.1, 0.2, d - 0.1)),
        interiorWallMat,
      );
      ceiling.position.y = groundFloorH - 0.1;
      bGroup.add(ceiling);

      const lamp1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.07, 1.0)), warmLampMat);
      lamp1.position.set(-w * 0.22, groundFloorH - 0.22, 0);
      const lamp2 = lamp1.clone();
      lamp2.position.x = w * 0.22;
      bGroup.add(lamp1, lamp2);

      // -----------------------------------------------------------------------
      // PROCEDURAL INTERIOR FLOOR PLAN (3 Distinct Room Layouts!)
      // -----------------------------------------------------------------------
      const layoutRand = seededRand(4100 + houseIndex * 97);
      const layoutKind = houseIndex % 3;
      const partT = 0.22;
      const innerW = w - wallT * 2;
      const innerD = d - wallT * 2;
      const innerDoorW = 2.25;

      if (layoutKind === 0) {
        // Layout 0: Split Hall + Private Side Room (lengthwise X partition with open inner doorway)
        const partX = (layoutRand() > 0.5 ? 1 : -1) * (innerW * 0.12);
        const segLen = Math.max(1.2, (innerD - innerDoorW) * 0.5);
        addHouseWall(partX, -innerD * 0.5 + segLen * 0.5, partT, wallH, segLen, floorThick, interiorWallMat, true);
        addHouseWall(partX, innerD * 0.5 - segLen * 0.5, partT, wallH, segLen, floorThick, interiorWallMat, true);
        addHouseWall(partX, 0, partT, wallH - 2.55, innerDoorW, floorThick + 2.55, interiorWallMat, false);

        const mainSideSign = partX > 0 ? -1 : 1;
        const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.68, 0.85)), teakWoodMat);
        table.position.set(mainSideSign * (innerW * 0.26), floorThick + 0.34, 0);
        table.castShadow = true;
        bGroup.add(table);
      } else if (layoutKind === 1) {
        // Layout 1: Front Foyer + Private Back Room (partition always perpendicular to entrance face!)
        if (doorFace === 'east' || doorFace === 'west') {
          const backSign = doorFace === 'east' ? -1 : 1;
          const partX = backSign * (innerW * 0.08);
          const doorCenterZ = (layoutRand() > 0.5 ? 1 : -1) * (innerD * 0.2);
          const minEnd = doorCenterZ - innerDoorW * 0.5;
          const maxStart = doorCenterZ + innerDoorW * 0.5;
          const segA = minEnd - -innerD * 0.5;
          const segB = innerD * 0.5 - maxStart;
          if (segA > 0.4) {
            addHouseWall(partX, -innerD * 0.5 + segA * 0.5, partT, wallH, segA, floorThick, interiorWallMat, true);
          }
          if (segB > 0.4) {
            addHouseWall(partX, maxStart + segB * 0.5, partT, wallH, segB, floorThick, interiorWallMat, true);
          }
          addHouseWall(partX, doorCenterZ, partT, wallH - 2.55, innerDoorW, floorThick + 2.55, interiorWallMat, false);

          const houseRug = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.8, 2.6)), rugMat);
          houseRug.rotation.x = -Math.PI / 2;
          houseRug.position.set(-backSign * (innerW * 0.24), floorThick + 0.015, -doorCenterZ * 0.4);
          bGroup.add(houseRug);
        } else {
          const backSign = doorFace === 'north' ? 1 : -1;
          const partZ = backSign * (innerD * 0.08);
          const doorCenterX = (layoutRand() > 0.5 ? 1 : -1) * (innerW * 0.2);
          const leftEnd = doorCenterX - innerDoorW * 0.5;
          const rightStart = doorCenterX + innerDoorW * 0.5;
          const leftW = leftEnd - -innerW * 0.5;
          const rightW = innerW * 0.5 - rightStart;
          if (leftW > 0.4) {
            addHouseWall(-innerW * 0.5 + leftW * 0.5, partZ, leftW, wallH, partT, floorThick, interiorWallMat, true);
          }
          if (rightW > 0.4) {
            addHouseWall(rightStart + rightW * 0.5, partZ, rightW, wallH, partT, floorThick, interiorWallMat, true);
          }
          addHouseWall(doorCenterX, partZ, innerDoorW, wallH - 2.55, partT, floorThick + 2.55, interiorWallMat, false);

          const houseRug = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 1.8)), rugMat);
          houseRug.rotation.x = -Math.PI / 2;
          houseRug.position.set(-doorCenterX * 0.4, floorThick + 0.015, -backSign * (innerD * 0.24));
          bGroup.add(houseRug);
        }
      } else {
        // Layout 2: L-Shaped Corner Study + Open Living Hall
        const cornerXSign = doorFace === 'east' ? -1 : doorFace === 'west' ? 1 : layoutRand() > 0.5 ? 1 : -1;
        const cornerZSign = doorFace === 'south' ? -1 : doorFace === 'north' ? 1 : layoutRand() > 0.5 ? 1 : -1;
        const wallLenX = innerW * 0.46;
        const wallLenZ = innerD * 0.42;

        addHouseWall(
          cornerXSign * (innerW * 0.5 - wallLenX),
          cornerZSign * (innerD * 0.5 - wallLenZ * 0.5),
          partT,
          wallH,
          wallLenZ,
          floorThick,
          interiorWallMat,
          true,
        );
        const stubW = Math.max(1.2, wallLenX - 2.3);
        addHouseWall(
          cornerXSign * (innerW * 0.5 - stubW * 0.5),
          cornerZSign * (innerD * 0.5 - wallLenZ),
          stubW,
          wallH,
          partT,
          floorThick,
          interiorWallMat,
          true,
        );

        const sofa = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.54, 0.82)), sofaFabricMat);
        sofa.position.set(-cornerXSign * (innerW * 0.26), floorThick + 0.27, -cornerZSign * (innerD * 0.34));
        bGroup.add(sofa);
      }

      const houseLabel = `House #${houseIndex + 1}`;
      enterableBuildings.push({
        name: houseLabel,
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
        floorY: baseY + floorThick,
        ceilingY: baseY + groundFloorH,
      });

      // Upper stories (solid architectural block resting cleanly above the hollow ground floor)
      if (floors > 1) {
        const upperH = (floors - 1) * upperFloorH;
        const upperBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, upperH, d)), bWallMat);
        upperBody.position.y = groundFloorH + upperH * 0.5;
        upperBody.castShadow = true;
        upperBody.receiveShadow = true;
        bGroup.add(upperBody);
      }
    } else {
      // Lightweight solid distant skyline building
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, totalH, d)), bWallMat);
      body.position.y = totalH * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);

      colliders.push({
        minX: x - w * 0.5 - 0.15,
        maxX: x + w * 0.5 + 0.15,
        minZ: z - d * 0.5 - 0.15,
        maxZ: z + d * 0.5 + 0.15,
      });
    }

    // Rooftop parapet trim + overhead water tank
    const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35)), bTrimMat);
    parapet.position.y = totalH + 0.25;
    bGroup.add(parapet);

    const roofTank = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.65, 0.68, 1.3, 10)),
      tankMat,
    );
    roofTank.position.set((randCity() - 0.5) * (w * 0.45), totalH + 1.15, (randCity() - 0.5) * (d * 0.45));
    bGroup.add(roofTank);

    // Architectural window bands + chajja sunshades + balconies on facades
    for (let f = 0; f < floors; f++) {
      const fy = f === 0 ? 2.0 : groundFloorH + (f - 1) * upperFloorH + 1.85;

      // Ground floor colorful Indian shopfront awning (placed neatly above open doorway if enterable!)
      if (f === 0 && hasShopfront) {
        const awnMat = awningMaterials[Math.floor(randCity() * awningMaterials.length)];
        if (enterable && (doorFace === 'north' || doorFace === 'south')) {
          const sign = doorFace === 'south' ? 1 : -1;
          const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 1.2, 0.2, 1.35)), awnMat);
          awning.position.set(0, 3.25, sign * (d * 0.5 + 0.58));
          awning.rotation.x = sign * 0.22;
          bGroup.add(awning);
        } else if (!enterable) {
          const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 1.2, 0.2, 1.4)), awnMat);
          awning.position.set(0, 2.95, d * 0.5 + 0.6);
          awning.rotation.x = 0.24;
          bGroup.add(awning);

          const shutter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 2.2, 2.3, 0.16)), darkIronMat);
          shutter.position.set(0, 1.25, d * 0.5 + 0.04);
          bGroup.add(shutter);
        }
        continue;
      }

      // Skip ground-floor decorative windows on the exact doorway slot so doors stay 100% open
      if (f === 0 && enterable) continue;

      // Window rows on +Z and -Z facades
      const winCount = Math.max(2, Math.floor(w / 4.2));
      for (let i = 0; i < winCount; i++) {
        const wx = -w * 0.5 + ((i + 0.5) * w) / winCount;
        const winFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.35, 0.16)), tintedGlassMat);
        winFront.position.set(wx, fy, d * 0.5 + 0.02);
        const shadeFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.12, 0.52)), bTrimMat);
        shadeFront.position.set(wx, fy + 0.74, d * 0.5 + 0.24);
        bGroup.add(winFront, shadeFront);

        const winBack = winFront.clone();
        winBack.position.z = -d * 0.5 - 0.02;
        bGroup.add(winBack);
      }

      // Cantilevered balcony on alternating upper floors
      if (f >= 1 && f % 2 === 1) {
        const balcW = Math.min(5.2, w * 0.45);
        const balcY = groundFloorH + (f - 1) * upperFloorH;
        const balcSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(balcW, 0.18, 1.3)), bTrimMat);
        balcSlab.position.set(0, balcY + 0.15, d * 0.5 + 0.65);
        const balcRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(balcW, 0.85, 0.1)), darkIronMat);
        balcRail.position.set(0, balcY + 0.62, d * 0.5 + 1.24);
        bGroup.add(balcSlab, balcRail);
      }
    }

    group.add(bGroup);
    buildings.push({ x, z, width: w, depth: d, color: pal.mapHex });
  };

  // Populate expanded urban neighborhoods: inner-ring houses are enterable with procedural floor plans!
  const buildingSpecs: Array<
    [number, number, number, number, number, number, boolean, boolean, DoorFace]
  > = [
    // South of main boulevard (front plots reserved for General Store, Sharma Hotel & Dhaba, and Chai Tapri!)
    [-14, 68, 15, 11, 5, 2, false, true, 'north'],
    [13, 68, 14, 11, 3, 3, false, true, 'north'],
    // Inner West block (doors facing East toward West Bazaar Rd / South toward MG Blvd)
    [-56, -12, 16, 14, 4, 4, false, true, 'east'],
    [-74, -10, 14, 15, 5, 5, false, false, 'east'],
    [-55, 8, 15, 12, 3, 1, true, true, 'south'],
    [-74, 9, 14, 12, 4, 0, true, false, 'south'],
    // Inner Southwest block (front plot [-48, 46] reserved for buyable City Café Property!)
    [-74, 52, 14, 16, 6, 4, false, false, 'north'],
    [-56, 68, 15, 11, 3, 3, false, false, 'east'],
    // Inner East block
    [56, -12, 16, 14, 5, 5, false, true, 'west'],
    [74, -10, 14, 14, 4, 0, false, false, 'west'],
    [55, 8, 15, 12, 3, 2, true, true, 'south'],
    [74, 9, 14, 12, 4, 1, true, false, 'south'],
    // Inner North blocks (block [42..84, -86..-44] is Central Park; block [-84..-42, -86..-44] is Indra Enclave!)
    [-14, -58, 16, 14, 4, 3, false, true, 'south'],
    [12, -58, 15, 14, 5, 4, false, true, 'south'],
    [-14, -76, 15, 12, 5, 1, false, false, 'north'],
    [12, -76, 15, 12, 4, 5, false, false, 'north'],
    // South Market District flanking Ghanta Ghar Clock Tower Plaza (block [-26..26, 94..136])
    [-56, 108, 16, 14, 4, 0, true, true, 'north'],
    [-74, 124, 15, 14, 6, 3, false, false, 'east'],
    [-54, 126, 14, 12, 5, 5, true, false, 'south'],
    [56, 108, 16, 14, 4, 1, true, true, 'north'],
    [74, 124, 15, 14, 6, 4, false, false, 'west'],
    [54, 126, 14, 12, 5, 2, true, false, 'south'],
    // Far West Commercial & Residential District (-142..-100)
    [-114, -12, 17, 16, 6, 4, false, false, 'east'],
    [-132, 8, 15, 14, 5, 0, true, false, 'south'],
    [-112, 10, 15, 13, 4, 2, true, true, 'south'],
    [-114, 49, 16, 14, 5, 1, true, false, 'north'],
    [-132, 66, 15, 16, 7, 5, false, false, 'east'],
    [-114, -58, 17, 15, 6, 3, false, false, 'south'],
    [-132, -74, 15, 14, 5, 0, false, false, 'east'],
    [-116, 114, 18, 18, 7, 4, false, false, 'east'],
    // Far East Skyline & Tech Corridor (100..142; note [100..142, 36..78] is City Cricket Ground!)
    [114, -12, 17, 16, 6, 5, false, false, 'west'],
    [132, 8, 15, 14, 5, 1, true, false, 'south'],
    [112, 10, 15, 13, 4, 0, true, true, 'south'],
    [114, -58, 17, 15, 7, 4, false, false, 'west'],
    [132, -74, 15, 14, 5, 2, false, false, 'south'],
    [114, 108, 16, 15, 6, 3, true, false, 'north'],
    [132, 124, 15, 14, 7, 0, false, false, 'west'],
    // Far North Express District (-144..-102)
    [-14, -118, 18, 16, 7, 4, false, false, 'south'],
    [14, -118, 16, 16, 6, 2, false, false, 'south'],
    [-62, -120, 20, 18, 8, 5, false, false, 'south'],
    [62, -120, 20, 18, 7, 1, false, false, 'south'],
    // Grand Outer Perimeter Skyline Towers (framing all 4 city horizons!)
    [-174, -20, 20, 20, 7, 3, false, false, 'east'],
    [-174, 56, 20, 22, 8, 4, false, false, 'east'],
    [174, -18, 20, 20, 8, 1, false, false, 'west'],
    [174, 62, 20, 20, 7, 5, false, false, 'west'],
    [0, 170, 24, 18, 7, 2, false, false, 'north'],
    [-66, 170, 20, 18, 6, 0, false, false, 'north'],
    [66, 170, 20, 18, 8, 4, false, false, 'north'],
  ];

  let enterableCounter = 0;
  buildingSpecs.forEach(([bx, bz, bw, bd, fl, pal, shop, canEnter, face]) => {
    const idx = canEnter ? enterableCounter++ : 0;
    createHouse(bx, bz, bw, bd, fl, pal, shop, canEnter, face, idx);
  });

  // =========================================================================
  // 6A. INTERACTIVE CITY LIFE LANDMARKS (Shop, Hotel, Chai Tapri, City Café, Indra Enclave)
  // =========================================================================
  const animatedRings: THREE.Mesh[] = [];
  const createInteractionCircle = (x: number, z: number, radius: number, hexColor: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0.08, z);
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(radius - 0.34, radius, 36)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: hexColor,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        }),
      ),
    );
    ring.rotation.x = -Math.PI / 2;
    const disc = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(radius - 0.36, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: hexColor,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -0.01;
    g.add(ring, disc);
    animatedRings.push(ring);
    group.add(g);
    return g;
  };

  // 1) GENERAL STORE / OUTFIT SHOP (Across MG Blvd from Sharma Villa at x: -12.5, z: 47)
  const shopGroup = new THREE.Group();
  shopGroup.position.set(-12.5, 0.06, 47);
  group.add(shopGroup);

  const shopWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }));
  const shopAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 }));
  const shopBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 5.4, 8.6)), shopWallMat);
  shopBody.position.y = 2.7;
  shopBody.castShadow = true;
  shopBody.receiveShadow = true;
  const shopRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 0.55, 9.2)), shopAccentMat);
  shopRoof.position.y = 5.6;
  shopRoof.castShadow = true;
  const shopAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.0, 0.22, 2.2)), shopAccentMat);
  shopAwning.position.set(0, 3.35, -5.1);
  shopAwning.rotation.x = -0.24;
  shopAwning.castShadow = true;
  const shopGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 2.5, 0.18)), tintedGlassMat);
  shopGlass.position.set(0, 1.55, -4.32);
  const shopCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 1.05, 0.9)), teakWoodMat);
  shopCounter.position.set(0, 0.52, -4.75);
  shopCounter.castShadow = true;
  const shopSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 1.45, 0.22)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('GENERAL STORE', 'OUTFITS • MEDKITS • GIFTS', '#1e293b', '#facc15'),
        roughness: 0.4,
      }),
    ),
  );
  shopSign.position.set(0, 4.45, -4.42);
  shopSign.rotation.y = Math.PI;
  shopGroup.add(shopBody, shopRoof, shopAwning, shopGlass, shopCounter, shopSign);

  // Colorful outfit showcase mannequins on counter edge
  [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b].forEach((hex, idx) => {
    const displayItem = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.65, 0.72, 0.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5 })),
    );
    displayItem.position.set(-2.4 + idx * 1.6, 1.4, -4.55);
    shopGroup.add(displayItem);
  });

  colliders.push({ minX: -12.5 - 5.9, maxX: -12.5 + 5.9, minZ: 47 - 4.8, maxZ: 47 + 4.4 });
  buildings.push({ x: -12.5, z: 47, width: 11.5, depth: 8.6, color: '#f59e0b' });
  createInteractionCircle(-12.5, 38.2, 2.8, 0xfacc15);
  pois.push({
    id: 'shop',
    label: 'General Store',
    letter: 'S',
    x: -12.5,
    z: 38.2,
    radius: 3.1,
    color: '#facc15',
  });

  // 2) CHAI TAPRI STALL (Wooden Roadside Tapri + Orange Canopy + Vendor at x: -23.0, z: 41.5)
  const tapriGroup = new THREE.Group();
  tapriGroup.position.set(-23.0, 0.06, 41.5);
  group.add(tapriGroup);

  const tapriAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.58 }));
  const tapriCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.1, 2.0)), teakWoodMat);
  tapriCounter.position.y = 0.55;
  tapriCounter.castShadow = true;
  const tapriCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.25, 2.9)), tapriAccentMat);
  tapriCanopy.position.set(0, 2.75, -0.15);
  tapriCanopy.rotation.x = -0.15;
  tapriCanopy.castShadow = true;
  tapriGroup.add(tapriCounter, tapriCanopy);

  [
    [-1.6, -0.9],
    [1.6, -0.9],
    [-1.6, 0.9],
    [1.6, 0.9],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6)), darkIronMat);
    post.position.set(px, 1.35, pz);
    tapriGroup.add(post);
  });

  // Brass tea kettle + kulhad cups on counter + cheerful Chaiwala vendor behind counter
  const kettle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 })),
  );
  kettle.position.set(-0.6, 1.28, -0.35);
  tapriGroup.add(kettle);
  const tapriSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.6, 0.72, 0.14)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('CHAI TAPRI', 'CUTTING CHAI • BUN MASKA', '#7c2d12', '#fb923c'),
        roughness: 0.4,
      }),
    ),
  );
  tapriSign.position.set(0, 3.22, -1.45);
  tapriSign.rotation.y = Math.PI;
  tapriGroup.add(tapriSign);

  // Simple Chaiwala figure behind the tapri counter
  const vendorSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 }));
  const vendorShirt = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75 }));
  const vTorso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.19, 0.44, 6, 10)), vendorShirt);
  vTorso.position.set(0.3, 1.32, 0.55);
  const vHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), vendorSkin);
  vHead.position.set(0.3, 1.82, 0.55);
  tapriGroup.add(vTorso, vHead);

  colliders.push({ minX: -23.0 - 1.9, maxX: -23.0 + 1.9, minZ: 41.5 - 1.2, maxZ: 41.5 + 1.2 });
  buildings.push({ x: -23.0, z: 41.5, width: 3.6, depth: 2.2, color: '#fb923c' });
  createInteractionCircle(-23.0, 37.8, 2.3, 0xfb923c);
  pois.push({
    id: 'tapri',
    label: 'Chai Tapri',
    letter: 'T',
    x: -23.0,
    z: 37.8,
    radius: 2.7,
    color: '#fb923c',
  });

  // 3) SHARMA HOTEL & DHABA (Across MG Blvd at x: 13.0, z: 49.5 + Outdoor Dining Patio!)
  const hotelGroup = new THREE.Group();
  hotelGroup.position.set(13.0, 0.06, 49.5);
  group.add(hotelGroup);

  const hotelWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.8 }));
  const hotelTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 }));
  const hotelBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 6.2, 8.8)), hotelWallMat);
  hotelBody.position.y = 3.1;
  hotelBody.castShadow = true;
  hotelBody.receiveShadow = true;
  const hotelRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.5, 0.6, 9.4)), hotelTrimMat);
  hotelRoof.position.y = 6.45;
  const hotelSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, 1.55, 0.22)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('SHARMA HOTEL & DHABA', 'THALI • SAMOSA • TIFFIN DELIVERY', '#064e3b', '#34d399'),
        roughness: 0.38,
      }),
    ),
  );
  hotelSign.position.set(0, 5.1, -4.52);
  hotelSign.rotation.y = Math.PI;
  const hotelDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.7, 0.18)), teakWoodMat);
  hotelDoor.position.set(0, 1.35, -4.42);
  hotelGroup.add(hotelBody, hotelRoof, hotelSign, hotelDoor);

  // Outdoor Dhaba Patio Tables, Thali Plates, Chairs & Warm Overhead Fairy Lights
  const plateChromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 }));
  const tableOffsets: Array<[number, number]> = [
    [-4.2, -7.2],
    [-4.2, -10.0],
    [4.2, -7.2],
    [4.2, -10.0],
  ];
  tableOffsets.forEach(([tx, tz]) => {
    const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.1, 1.1)), teakWoodMat);
    tTop.position.set(tx, 0.78, tz);
    tTop.castShadow = true;
    const tLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.78, 8)), darkIronMat);
    tLeg.position.set(tx, 0.39, tz);
    const thali = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.03, 12)), plateChromeMat);
    thali.position.set(tx - 0.35, 0.85, tz);
    const thali2 = thali.clone();
    thali2.position.x = tx + 0.35;
    hotelGroup.add(tTop, tLeg, thali, thali2);

    // 3 Chairs around each table
    [
      [tx - 1.15, tz],
      [tx + 1.15, tz],
      [tx, tz - 0.85],
    ].forEach(([cx, cz]) => {
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.08, 0.46)), hotelTrimMat);
      seat.position.set(cx, 0.46, cz);
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.46, 0.38)), darkIronMat);
      leg.position.set(cx, 0.23, cz);
      hotelGroup.add(seat, leg);
    });
  });

  // Fairy light string across patio posts
  for (let i = 0; i < 9; i++) {
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), warmLampMat);
    bulb.position.set(-5.6 + i * 1.4, 3.25 - Math.sin((i / 8) * Math.PI) * 0.35, -8.5);
    hotelGroup.add(bulb);
  }

  colliders.push({ minX: 13.0 - 7.0, maxX: 13.0 + 7.0, minZ: 49.5 - 4.6, maxZ: 49.5 + 4.6 });
  buildings.push({ x: 13.0, z: 49.5, width: 13.8, depth: 8.8, color: '#10b981' });
  createInteractionCircle(13.0, 38.0, 2.9, 0x22c55e);
  pois.push({
    id: 'hotel',
    label: 'Sharma Hotel & Dhaba',
    letter: 'H',
    x: 13.0,
    z: 38.0,
    radius: 3.2,
    color: '#22c55e',
  });

  // 4) BUYABLE CITY CAFÉ PROPERTY (Purple-Gold Modern Café at x: -52.0, z: 47.0)
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-52.0, 0.06, 47.0);
  group.add(cafeGroup);

  const cafeWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xede9fe, roughness: 0.78 }));
  const cafePurpleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.48 }));
  const cafeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.0, 6.4, 9.2)), cafeWallMat);
  cafeBody.position.y = 3.2;
  cafeBody.castShadow = true;
  cafeBody.receiveShadow = true;
  const cafeRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 0.65, 9.8)), cafePurpleMat);
  cafeRoof.position.y = 6.65;
  const cafeAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 0.24, 2.1)), cafePurpleMat);
  cafeAwning.position.set(0, 3.5, -5.3);
  cafeAwning.rotation.x = -0.22;
  const cafeGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 2.8, 0.18)), tintedGlassMat);
  cafeGlass.position.set(0, 1.65, -4.62);
  const cafeSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.8, 1.5, 0.22)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('CITY CAFÉ PROPERTY', 'BUY FOR ₹800 • +₹50 / 20s INCOME', '#3b0764', '#c084fc'),
        roughness: 0.36,
      }),
    ),
  );
  cafeSign.position.set(0, 5.1, -4.72);
  cafeSign.rotation.y = Math.PI;
  cafeGroup.add(cafeBody, cafeRoof, cafeAwning, cafeGlass, cafeSign);

  colliders.push({ minX: -52.0 - 6.6, maxX: -52.0 + 6.6, minZ: 47.0 - 4.7, maxZ: 47.0 + 4.7 });
  buildings.push({ x: -52.0, z: 47.0, width: 13.0, depth: 9.2, color: '#a855f7' });
  createInteractionCircle(-52.0, 38.2, 3.0, 0xa855f7);
  pois.push({
    id: 'property',
    label: 'City Café Property',
    letter: 'P',
    x: -52.0,
    z: 38.2,
    radius: 3.3,
    color: '#a855f7',
  });

  // 5) INDRA ENCLAVE VILLA (2-Story Indian Bungalow at x: -64, z: -64)
  const enclaveHomeGroup = new THREE.Group();
  enclaveHomeGroup.position.set(-64, 0.06, -64);
  group.add(enclaveHomeGroup);

  const enclaveWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5ebe0, roughness: 0.8 }));
  const enclaveTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 }));
  const enclaveBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.6, 4.2, 11.2)), enclaveWallMat);
  enclaveBase.position.y = 2.1;
  enclaveBase.castShadow = true;
  enclaveBase.receiveShadow = true;
  const enclaveUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 3.6, 9.4)), enclaveWallMat);
  enclaveUpper.position.set(0, 6.0, -0.4);
  enclaveUpper.castShadow = true;
  const enclaveBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.2, 0.45, 11.8)), enclaveTrimMat);
  enclaveBand.position.y = 4.25;
  const enclaveRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 0.5, 10.0)), enclaveTrimMat);
  enclaveRoof.position.set(0, 7.95, -0.4);
  const enclavePorch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.28, 2.6)), marbleCopingMat);
  enclavePorch.position.set(0, 3.35, 6.6);
  const enclaveDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.75, 0.2)), teakWoodMat);
  enclaveDoor.position.set(0, 1.38, 5.65);
  const enclaveSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.8, 1.35, 0.2)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('INDRA ENCLAVE', 'NORTH PARK AVENUE • VILLA', '#78350f', '#fde68a'),
        roughness: 0.36,
      }),
    ),
  );
  enclaveSign.position.set(0, 5.8, 4.45);
  enclaveHomeGroup.add(enclaveBase, enclaveUpper, enclaveBand, enclaveRoof, enclavePorch, enclaveDoor, enclaveSign);

  [-6.8, 6.8].forEach((px) => {
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.8, 0.95)), enclaveTrimMat);
    pillar.position.set(px, 1.4, 15.8);
    pillar.castShadow = true;
    const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), warmLampMat);
    lamp.position.set(px, 3.05, 15.8);
    enclaveHomeGroup.add(pillar, lamp);
  });

  colliders.push({ minX: -64 - 8.0, maxX: -64 + 8.0, minZ: -64 - 5.8, maxZ: -64 + 5.8 });
  buildings.push({ x: -64, z: -64, width: 15.6, depth: 11.2, color: '#d97706' });

  // 6) TIFFIN DELIVERY DROP-OFF BEACON (East Block House Gate at x: 55, z: 16.5)
  const deliveryMarkerGroup = createInteractionCircle(55, 16.5, 3.8, 0x0ea5e9);
  const deliveryBeacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 1.25, 34, 16, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  deliveryBeacon.position.set(0, 17, 0);
  deliveryMarkerGroup.add(deliveryBeacon);
  deliveryMarkerGroup.visible = false;
  pois.push({
    id: 'delivery_drop',
    label: 'Tiffin Delivery House',
    letter: 'D',
    x: 55,
    z: 16.5,
    radius: 4.2,
    color: '#38bdf8',
  });

  // 7) TIMED RACE / CHECKPOINT SPEED CHALLENGE RING + GOLDEN-CYAN SKY BEACON
  const raceMarkerGroup = createInteractionCircle(0, 86, 4.5, 0x22d3ee);
  const raceBeacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.55, 1.6, 42, 18, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  raceBeacon.position.set(0, 21, 0);
  raceMarkerGroup.add(raceBeacon);
  raceMarkerGroup.visible = false;

  // 8) COURTYARD "RACE FLAG" INTERACTIVE STAND NEAR PARKED RED JEEP (-5.6, 11.2)
  const sprintFlagGroup = createInteractionCircle(-5.6, 11.2, 1.85, 0xfacc15);
  const flagPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 8)), chromeMat);
  flagPole.position.y = 1.18;
  flagPole.castShadow = true;
  const flagBanner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 0.56, 0.05)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('SPRINT', '90s TIME TRIAL', '#0f172a', '#facc15', '#ffffff'),
        roughness: 0.35,
      }),
    ),
  );
  flagBanner.position.set(0.48, 2.02, 0);
  sprintFlagGroup.add(flagPole, flagBanner);

  // 9) MISSION 1 (CHAI DELIVERY) 3 GREEN ARROW WAYPOINT BEACONS
  const chaiArrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  const chaiBeaconGroups: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const cg = createInteractionCircle(0, 0, 3.2, 0x22c55e);
    const arrowCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.65, 1.35, 8)), chaiArrowMat);
    arrowCone.rotation.x = Math.PI;
    arrowCone.position.y = 3.2;
    const arrowStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.0, 8)), chaiArrowMat);
    arrowStem.position.y = 4.2;
    cg.add(arrowCone, arrowStem);
    cg.visible = false;
    chaiBeaconGroups.push(cg);
  }

  // 10) MISSION 2 (TIFFIN SERVICE) LONG ORANGE WAYPOINT BEACON
  const tiffinArrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );
  const tiffinBeaconGroup = createInteractionCircle(-5.7, -4.5, 3.8, 0xf97316);
  const tiffinBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 1.15, 38, 16, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  tiffinBeam.position.y = 19;
  const tiffinArrow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 1.5, 8)), tiffinArrowMat);
  tiffinArrow.rotation.x = Math.PI;
  tiffinArrow.position.y = 3.6;
  tiffinBeaconGroup.add(tiffinBeam, tiffinArrow);
  tiffinBeaconGroup.visible = false;

  // 11) MISSION 3 (SHARMA VILLA SPRINT) VISIBLE CONE ROUTE & FINISH ARCH
  const sprintRouteGroup = new THREE.Group();
  sprintRouteGroup.visible = false;
  group.add(sprintRouteGroup);

  const sprintConeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    }),
  );
  const sprintLoopPts: Array<[number, number]> = [
    [-3.0, 24.0],
    [16.0, 28.0],
    [34.0, 28.0],
    [34.0, -4.0],
    [34.0, -36.0],
    [0.0, -36.0],
    [-34.0, -36.0],
    [-34.0, -4.0],
    [-34.0, 28.0],
    [-16.0, 28.0],
    [-3.0, 18.5],
  ];
  const sConeGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.9, 10));
  const sBaseGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.1, 0.66));
  sprintLoopPts.forEach(([sx, sz]) => {
    const cg = new THREE.Group();
    cg.position.set(sx, 0.04, sz);
    const cMesh = new THREE.Mesh(sConeGeo, sprintConeMat);
    cMesh.position.y = 0.48;
    const bMesh = new THREE.Mesh(sBaseGeo, darkIronMat);
    bMesh.position.y = 0.05;
    cg.add(bMesh, cMesh);
    sprintRouteGroup.add(cg);
  });

  // Checkered Finish Banner Arch across Villa Gate (-3.0, 18.5)
  const archPostGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 4.4, 8));
  const archL = new THREE.Mesh(archPostGeo, chromeMat);
  archL.position.set(-6.4, 2.2, 18.5);
  const archR = new THREE.Mesh(archPostGeo, chromeMat);
  archR.position.set(0.4, 2.2, 18.5);
  const finishBanner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 1.05, 0.18)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: makeSignTexture('FINISH LINE', 'SHARMA VILLA SPRINT', '#0f172a', '#facc15', '#ffffff'),
        roughness: 0.3,
      }),
    ),
  );
  finishBanner.position.set(-3.0, 4.2, 18.5);
  sprintRouteGroup.add(archL, archR, finishBanner);

  const sprintCpMarker = createInteractionCircle(34, 28, 4.4, 0xfacc15);
  const sprintCpBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.55, 1.5, 36, 16, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  sprintCpBeam.position.y = 18;
  sprintCpMarker.add(sprintCpBeam);
  sprintCpMarker.visible = false;

  // =========================================================================
  // 6B. ICONIC INDIAN CITY LANDMARKS (Ghanta Ghar Plaza, Central Park, Cricket Ground)
  // =========================================================================
  // 1) GHANTA GHAR (Indian Heritage Clock Tower) Plaza at South-Central (x: 0, z: 115)
  const ghantaGhar = new THREE.Group();
  ghantaGhar.position.set(0, 0.06, 115);
  group.add(ghantaGhar);

  const plinth1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 0.5, 11.5)), sandstoneMat);
  plinth1.position.y = 0.25;
  plinth1.receiveShadow = true;
  const plinth2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.6, 8.2)), terracottaTrimMat);
  plinth2.position.y = 0.8;
  plinth2.castShadow = true;
  const towerBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 9.5, 5.6)), sandstoneMat);
  towerBase.position.y = 5.85;
  towerBase.castShadow = true;
  towerBase.receiveShadow = true;
  const towerCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.65, 6.4)), terracottaTrimMat);
  towerCornice.position.y = 10.9;
  const clockTier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 4.6, 4.8)), wallStuccoMat);
  clockTier.position.y = 13.5;
  clockTier.castShadow = true;
  const topCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.55, 5.8)), terracottaTrimMat);
  topCornice.position.y = 16.0;
  const dome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    sandstoneMat,
  );
  dome.position.y = 16.25;
  dome.castShadow = true;
  const finial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.24, 2.2, 8)), warmLampMat);
  finial.position.y = 19.3;
  ghantaGhar.add(plinth1, plinth2, towerBase, towerCornice, clockTier, topCornice, dome, finial);

  // 4 Illuminated Clock Faces with dark iron rims & clock hands
  const dialGeo = trackGeo(new THREE.CylinderGeometry(1.55, 1.55, 0.14, 20));
  const rimGeo = trackGeo(new THREE.TorusGeometry(1.56, 0.12, 8, 22));
  const handBigGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.15, 0.08));
  const handSmallGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.12, 0.08));
  [
    [0, 2.42, 0],
    [0, -2.42, Math.PI],
    [2.42, 0, Math.PI / 2],
    [-2.42, 0, -Math.PI / 2],
  ].forEach(([cx, cz, ry]) => {
    const face = new THREE.Group();
    face.position.set(cx, 13.55, cz);
    face.rotation.y = ry;
    const dial = new THREE.Mesh(dialGeo, warmLampMat);
    dial.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(rimGeo, darkIronMat);
    rim.position.z = 0.06;
    const h1 = new THREE.Mesh(handBigGeo, darkIronMat);
    h1.position.set(0, 0.42, 0.12);
    const h2 = new THREE.Mesh(handSmallGeo, darkIronMat);
    h2.position.set(0.32, 0, 0.12);
    face.add(dial, rim, h1, h2);
    ghantaGhar.add(face);
  });

  // 4 Plaza Heritage Lamp Posts + Teak Benches around Ghanta Ghar
  const benchGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.45, 0.72));
  [
    [-12, -12],
    [12, -12],
    [-12, 12],
    [12, 12],
  ].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 4.2, 8)), darkIronMat);
    post.position.set(lx, 2.1, lz);
    const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 10, 8)), warmLampMat);
    lantern.position.set(lx, 4.4, lz);
    ghantaGhar.add(post, lantern);
  });
  [
    [0, -14, 0],
    [0, 14, 0],
    [-14, 0, Math.PI / 2],
    [14, 0, Math.PI / 2],
  ].forEach(([bx, bz, ry]) => {
    const bench = new THREE.Mesh(benchGeo, teakWoodMat);
    bench.position.set(bx, 0.3, bz);
    bench.rotation.y = ry;
    bench.castShadow = true;
    ghantaGhar.add(bench);
  });
  colliders.push({ minX: -5.9, maxX: 5.9, minZ: 115 - 5.9, maxZ: 115 + 5.9 });
  buildings.push({ x: 0, z: 115, width: 11.5, depth: 11.5, color: '#e6b87a' });

  // 2) INDRA CENTRAL PARK & FOUNTAIN (Block x: 42..84, z: -86..-44, center 63, -65)
  const parkGroup = new THREE.Group();
  parkGroup.position.set(63, 0.02, -65);
  group.add(parkGroup);

  const parkLawnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f9446, roughness: 0.92 }));
  const parkLawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40, 0.16, 40)), parkLawnMat);
  parkLawn.position.y = 0.02;
  parkLawn.receiveShadow = true;
  parkGroup.add(parkLawn);

  // Cross walkways + circular promenade ring
  const walkNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.19, 40.4)), sandstoneMat);
  walkNS.position.y = 0.025;
  walkNS.receiveShadow = true;
  const walkEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40.4, 0.19, 4.4)), sandstoneMat);
  walkEW.position.y = 0.025;
  walkEW.receiveShadow = true;
  const plazaRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9.6, 9.8, 0.2, 24)), marbleCopingMat);
  plazaRing.position.y = 0.03;
  plazaRing.receiveShadow = true;
  parkGroup.add(walkNS, walkEW, plazaRing);

  // Tiered Marble Water Fountain at center of Central Park
  const fountainRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.6, 0.42, 10, 28)), marbleCopingMat);
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.y = 0.5;
  const fountainWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 0.46, 24)), waterMat);
  fountainWater.position.y = 0.36;
  const fountainPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 1.15, 2.3, 14)), marbleCopingMat);
  fountainPedestal.position.y = 1.25;
  fountainPedestal.castShadow = true;
  const fountainBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 1.0, 0.45, 18)), marbleCopingMat);
  fountainBowl.position.y = 2.4;
  const fountainSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.48, 1.4, 12)), marbleCopingMat);
  fountainSpire.position.y = 3.2;
  const fountainJet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.65, 1.5, 12)), waterMat);
  fountainJet.position.y = 3.7;
  parkGroup.add(fountainRim, fountainWater, fountainPedestal, fountainBowl, fountainSpire, fountainJet);

  colliders.push({ minX: 63 - 4.9, maxX: 63 + 4.9, minZ: -65 - 4.9, maxZ: -65 + 4.9 });
  buildings.push({ x: 63, z: -65, width: 38, depth: 38, color: '#3b8c52' });

  // 3) INDRA NAGAR CRICKET GROUND (East-South Block x: 100..142, z: 36..78, center 121, 57)
  const cricketGroup = new THREE.Group();
  cricketGroup.position.set(121, 0.02, 57);
  group.add(cricketGroup);

  const cricketFieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3d8a3f, roughness: 0.9 }));
  const pitchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8c298, roughness: 0.88 }));
  const outfield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40, 0.14, 40)), cricketFieldMat);
  outfield.position.y = 0.02;
  outfield.receiveShadow = true;
  const boundaryRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(16.8, 17.35, 36)), marbleCopingMat);
  boundaryRing.rotation.x = -Math.PI / 2;
  boundaryRing.position.y = 0.11;
  const pitchStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 19.5)), pitchMat);
  pitchStrip.rotation.x = -Math.PI / 2;
  pitchStrip.position.y = 0.115;
  cricketGroup.add(outfield, boundaryRing, pitchStrip);

  // Wooden cricket wickets (3 stumps + bails) on north & south ends of pitch
  const stumpGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.82, 6));
  const bailGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.04, 0.04));
  [-8.6, 8.6].forEach((sz) => {
    [-0.14, 0, 0.14].forEach((sx) => {
      const stump = new THREE.Mesh(stumpGeo, teakWoodMat);
      stump.position.set(sx, 0.5, sz);
      cricketGroup.add(stump);
    });
    const bail = new THREE.Mesh(bailGeo, sandstoneMat);
    bail.position.set(0, 0.92, sz);
    cricketGroup.add(bail);
  });

  // Shaded Spectator Pavilion Stand on East edge of Cricket Ground
  const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 2.2, 18.0)), wallStuccoMat);
  standBase.position.set(17.8, 1.15, 0);
  standBase.castShadow = true;
  const standRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.25, 19.2)), terracottaTrimMat);
  standRoof.position.set(17.4, 4.6, 0);
  standRoof.castShadow = true;
  cricketGroup.add(standBase, standRoof);
  [-8.2, 0, 8.2].forEach((pz) => {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 8)), darkIronMat);
    col.position.set(15.8, 3.4, pz);
    cricketGroup.add(col);
  });
  colliders.push({ minX: 121 + 15.4, maxX: 121 + 20.1, minZ: 57 - 9.2, maxZ: 57 + 9.2 });
  buildings.push({ x: 121, z: 57, width: 38, depth: 38, color: '#2f7a44' });

  // =========================================================================
  // 7. STUNT RAMPS (11 Climbable & Launchable Ramps Across the Expanded City!)
  // =========================================================================
  const rampDefs: StuntRampDef[] = [
    // Right outside Sharma Villa on MG Boulevard
    { id: 'boulevard-east', x: 14, z: 28, width: 4.8, length: 9.2, height: 2.55, yaw: Math.PI / 2 },
    { id: 'boulevard-west', x: -20, z: 28, width: 4.8, length: 9.2, height: 2.55, yaw: -Math.PI / 2 },
    // North-South inner avenue stunt jumps
    { id: 'avenue-south', x: 34, z: 54, width: 5.0, length: 10.0, height: 2.9, yaw: 0 },
    { id: 'west-ave-ramp', x: -34, z: 56, width: 4.8, length: 9.5, height: 2.7, yaw: Math.PI },
    // Indra Stunt Plaza (SE open arena block at x: 42..84, z: 36..78)
    { id: 'plaza-big-1', x: 56, z: 50, width: 6.0, length: 11.5, height: 3.4, yaw: Math.PI / 2 },
    { id: 'plaza-big-2', x: 72, z: 64, width: 5.6, length: 10.5, height: 3.1, yaw: Math.PI },
    // Expanded Outer Boulevards & Highway Jumps!
    { id: 'south-market-jump', x: 0, z: 86, width: 5.4, length: 10.6, height: 3.1, yaw: Math.PI / 2 },
    { id: 'north-park-jump', x: 0, z: -36, width: 5.2, length: 10.2, height: 2.85, yaw: -Math.PI / 2 },
    { id: 'outer-east-highway', x: 92, z: 56, width: 5.4, length: 11.2, height: 3.3, yaw: 0 },
    { id: 'outer-west-highway', x: -92, z: -4, width: 5.4, length: 11.2, height: 3.3, yaw: Math.PI },
    { id: 'far-north-express', x: 0, z: -94, width: 5.8, length: 11.8, height: 3.5, yaw: Math.PI / 2 },
  ];

  const buildStuntRampMesh = (def: StuntRampDef) => {
    const rGroup = new THREE.Group();
    rGroup.position.set(def.x, 0.02, def.z);
    rGroup.rotation.y = def.yaw;

    // Sloped deck geometry: climbs from local z = -length/2 (y = 0) to local z = +length/2 (y = height)
    const slopeLen = Math.hypot(def.length, def.height);
    const slopeAngle = Math.atan2(def.height, def.length);

    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(def.width, 0.18, slopeLen)),
      rampDeckMat,
    );
    deck.position.set(0, def.height * 0.5, 0);
    deck.rotation.x = -slopeAngle;
    deck.castShadow = true;
    deck.receiveShadow = true;
    rGroup.add(deck);

    // Side steel triangular truss side panels via ExtrudeGeometry
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-def.length * 0.5, 0);
    sideShape.lineTo(def.length * 0.5, 0);
    sideShape.lineTo(def.length * 0.5, def.height);
    sideShape.closePath();

    const sideGeo = trackGeo(
      new THREE.ExtrudeGeometry(sideShape, {
        depth: 0.2,
        bevelEnabled: false,
      }),
    );
    // ExtrudeGeometry builds in XY plane; rotate +90deg around Y so +X maps to -Z, wait:
    // Rotate -Math.PI/2 around Y maps local +X -> +Z!
    sideGeo.rotateY(-Math.PI / 2);

    const leftWall = new THREE.Mesh(sideGeo, rampSteelMat);
    leftWall.position.set(-def.width * 0.5 + 0.2, 0, 0);
    leftWall.castShadow = true;
    const rightWall = new THREE.Mesh(sideGeo, rampSteelMat);
    rightWall.position.set(def.width * 0.5, 0, 0);
    rightWall.castShadow = true;
    rGroup.add(leftWall, rightWall);

    // Bright amber top lip safety bar + rear support columns
    const lipBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(def.width + 0.25, 0.14, 0.22)),
      terracottaTrimMat,
    );
    lipBar.position.set(0, def.height + 0.04, def.length * 0.5 - 0.08);
    rGroup.add(lipBar);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, def.height, 8));
    const postL = new THREE.Mesh(postGeo, rampSteelMat);
    postL.position.set(-def.width * 0.42, def.height * 0.5, def.length * 0.46);
    const postR = new THREE.Mesh(postGeo, rampSteelMat);
    postR.position.set(def.width * 0.42, def.height * 0.5, def.length * 0.46);
    rGroup.add(postL, postR);

    group.add(rGroup);
    ramps.push(def);
  };

  rampDefs.forEach(buildStuntRampMesh);

  // =========================================================================
  // 8. LUSH INDIAN TREES (Instanced Neem Shade Trees + Royal Palms)
  // =========================================================================
  const treePositions: Array<[number, number, number]> = [];
  // Compound courtyard, Stunt Plaza, Central Park & Ghanta Ghar Royal Palms
  const palmSpots: Array<[number, number]> = [
    [-15.5, 13.5],
    [15.8, -14.5],
    [15.8, 13.5],
    [-15.5, 4.2],
    [45, 39],
    [80, 39],
    [45, 74],
    [80, 74],
    // Indra Central Park corners
    [47, -81],
    [79, -81],
    [47, -49],
    [79, -49],
    // Ghanta Ghar Clock Tower Plaza corners
    [-21, 99],
    [21, 99],
    [-21, 131],
    [21, 131],
  ];

  // Avenue Neem / Ashoka shade trees along inner & expanded sidewalks
  for (let x = -136; x <= 136; x += 20) {
    if (
      Math.abs(x - 34) > 10 &&
      Math.abs(x + 34) > 10 &&
      Math.abs(x - 92) > 10 &&
      Math.abs(x + 92) > 10
    ) {
      if (Math.abs(x + 3) > 9 && (x < -19 || x > 19)) {
        treePositions.push([x, 19.2, 0.95 + randCity() * 0.3]);
      }
      // Keep sidewalk clear in front of Chai Tapri, General Store, Sharma Hotel, and City Café!
      const blocksShopRow = x >= -28 && x <= 26;
      const blocksCafe = x >= -60 && x <= -44;
      if (!blocksShopRow && !blocksCafe) {
        treePositions.push([x, 36.8, 0.9 + randCity() * 0.35]);
      }
      treePositions.push([x, -27.2, 0.95 + randCity() * 0.35]);
      treePositions.push([x, 77.2, 0.95 + randCity() * 0.35]);
      treePositions.push([x, 94.8, 0.92 + randCity() * 0.32]);
      if (x < -74 || x > -54) {
        treePositions.push([x, -85.2, 0.92 + randCity() * 0.32]);
      }
    }
  }
  for (let z = -130; z <= 130; z += 22) {
    if (
      Math.abs(z - 28) > 10 &&
      Math.abs(z + 36) > 10 &&
      Math.abs(z - 86) > 10 &&
      Math.abs(z + 94) > 10
    ) {
      treePositions.push([-42.8, z, 0.9 + randCity() * 0.35]);
      treePositions.push([42.8, z, 0.9 + randCity() * 0.35]);
      treePositions.push([-100.8, z, 0.92 + randCity() * 0.34]);
      treePositions.push([100.8, z, 0.92 + randCity() * 0.34]);
    }
  }
  // Wide outer perimeter tree belt so the massive city horizon blends organically
  for (let i = 0; i < 84; i++) {
    const angle = (i / 84) * Math.PI * 2;
    const dist = 216 + randCity() * 34;
    treePositions.push([Math.cos(angle) * dist, Math.sin(angle) * dist, 1.3 + randCity() * 0.55]);
  }

  // Instanced composite shade trees (1 trunk mesh + 3 canopy cluster meshes per tree!)
  const treeCount = treePositions.length;
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.92 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));

  const trunkInst = new THREE.InstancedMesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 7)),
    trunkMat,
    treeCount,
  );
  const canopy1Inst = new THREE.InstancedMesh(
    trackGeo(new THREE.DodecahedronGeometry(1.75, 1)),
    leafMat,
    treeCount,
  );
  const canopy2Inst = new THREE.InstancedMesh(
    trackGeo(new THREE.DodecahedronGeometry(1.35, 1)),
    leafMat,
    treeCount,
  );
  const canopy3Inst = new THREE.InstancedMesh(
    trackGeo(new THREE.DodecahedronGeometry(1.2, 1)),
    leafMat,
    treeCount,
  );

  trunkInst.castShadow = true;
  canopy1Inst.castShadow = true;
  canopy1Inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const leafColor = new THREE.Color();
  const leafPalette = [0x3d7a38, 0x4b8d3f, 0x2f6932, 0x5d9644, 0x3b7236];

  treePositions.forEach(([tx, tz, sc], idx) => {
    // Trunk grounded flush
    dummy.position.set(tx, 1.55 * sc, tz);
    dummy.rotation.set(0, randCity() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    // Main crown
    dummy.position.set(tx, 3.85 * sc, tz);
    dummy.scale.set(sc * 1.08, sc * 0.82, sc * 1.08);
    dummy.updateMatrix();
    canopy1Inst.setMatrixAt(idx, dummy.matrix);

    // Secondary asymmetrical tufts
    const ang = randCity() * Math.PI * 2;
    dummy.position.set(tx + Math.cos(ang) * 0.95 * sc, 3.45 * sc, tz + Math.sin(ang) * 0.95 * sc);
    dummy.scale.set(sc, sc * 0.85, sc);
    dummy.updateMatrix();
    canopy2Inst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(
      tx + Math.cos(ang + 2.4) * 0.85 * sc,
      4.4 * sc,
      tz + Math.sin(ang + 2.4) * 0.85 * sc,
    );
    dummy.scale.set(sc * 0.9, sc * 0.78, sc * 0.9);
    dummy.updateMatrix();
    canopy3Inst.setMatrixAt(idx, dummy.matrix);

    leafColor.setHex(leafPalette[idx % leafPalette.length]);
    canopy1Inst.setColorAt(idx, leafColor);
    canopy2Inst.setColorAt(idx, leafColor.clone().offsetHSL(0.015, 0.04, 0.04));
    canopy3Inst.setColorAt(idx, leafColor.clone().offsetHSL(-0.01, 0, -0.03));

    if (Math.abs(tx) < 175 && Math.abs(tz) < 175) {
      colliders.push({ minX: tx - 0.55, maxX: tx + 0.55, minZ: tz - 0.55, maxZ: tz + 0.55 });
    }
  });

  [trunkInst, canopy1Inst, canopy2Inst, canopy3Inst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // Composite Royal Palms in courtyard & Stunt Plaza
  const palmFrondMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b843b, roughness: 0.72, side: THREE.DoubleSide }),
  );
  const buildPalm = (px: number, pz: number) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0.02, pz);

    // Terracotta planter base inside compound
    if (Math.abs(px) < 18 && Math.abs(pz) < 18) {
      const pot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.62, 0.45, 0.65, 10)),
        terracottaTrimMat,
      );
      pot.position.y = 0.32;
      pot.castShadow = true;
      pGroup.add(pot);
    }

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, 0),
      new THREE.Vector3(0.15, 2.2, 0.08),
      new THREE.Vector3(0.28, 4.4, -0.05),
      new THREE.Vector3(0.18, 6.2, 0),
    ]);
    const pTrunk = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(trunkCurve, 12, 0.17, 7, false)), trunkMat);
    pTrunk.castShadow = true;
    pGroup.add(pTrunk);

    // 7 arching palm fronds
    const frondGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.04, 2.35));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const frondPivot = new THREE.Group();
      frondPivot.position.set(0.18, 6.15, 0);
      frondPivot.rotation.y = a;
      frondPivot.rotation.x = 0.45 + (i % 2) * 0.16;
      const frond = new THREE.Mesh(frondGeo, palmFrondMat);
      frond.position.z = 1.15;
      frond.castShadow = true;
      frondPivot.add(frond);
      pGroup.add(frondPivot);
    }
    group.add(pGroup);
    colliders.push({ minX: px - 0.5, maxX: px + 0.5, minZ: pz - 0.5, maxZ: pz + 0.5 });
  };
  palmSpots.forEach(([px, pz]) => buildPalm(px, pz));

  // =========================================================================
  // 9. PARKED INDIAN AUTO-RICKSHAWS (Composite 7-Part Street Props!)
  // =========================================================================
  const autoGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x157a4c, roughness: 0.38, metalness: 0.25 }));
  const autoYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5b71a, roughness: 0.4, metalness: 0.15 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.88 }));

  const buildAutoRickshaw = (ax: number, az: number, yaw: number) => {
    const auto = new THREE.Group();
    auto.position.set(ax, 0.04, az);
    auto.rotation.y = yaw;

    // Lower green body tub
    const lowerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.72, 2.45)), autoGreenMat);
    lowerBody.position.set(0, 0.62, 0);
    lowerBody.castShadow = true;
    auto.add(lowerBody);

    // Front tapered cowl
    const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.7, 0.65)), autoGreenMat);
    nose.position.set(0, 0.62, 1.38);
    nose.castShadow = true;
    auto.add(nose);

    // Yellow top canopy roof
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.26, 2.3)), autoYellowMat);
    roof.position.set(0, 1.82, -0.05);
    roof.castShadow = true;
    auto.add(roof);

    // Rear yellow upper cowl
    const rearBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.85, 0.16)), autoYellowMat);
    rearBack.position.set(0, 1.36, -1.16);
    auto.add(rearBack);

    // Windshield frame + tinted glass + round headlight
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.65, 0.08)), tintedGlassMat);
    glass.position.set(0, 1.32, 1.15);
    glass.rotation.x = -0.22;
    auto.add(glass);

    const headlight = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10)), warmLampMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.72, 1.72);
    auto.add(headlight);

    // 3 Wheels (1 front + 2 rear)
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12));
    wheelGeo.rotateZ(Math.PI / 2);
    const wFront = new THREE.Mesh(wheelGeo, tireMat);
    wFront.position.set(0, 0.28, 1.25);
    const wRL = new THREE.Mesh(wheelGeo, tireMat);
    wRL.position.set(-0.62, 0.28, -0.82);
    const wRR = new THREE.Mesh(wheelGeo, tireMat);
    wRR.position.set(0.62, 0.28, -0.82);
    auto.add(wFront, wRL, wRR);

    // Contact shadow
    const shad = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.1, 3.1)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: textures.contactShadow,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      ),
    );
    shad.rotation.x = -Math.PI / 2;
    shad.position.y = 0.01;
    auto.add(shad);

    group.add(auto);
    colliders.push({ minX: ax - 1.2, maxX: ax + 1.2, minZ: az - 1.4, maxZ: az + 1.4 });
  };

  buildAutoRickshaw(-15.5, 22.8, Math.PI / 2);
  buildAutoRickshaw(21.5, 33.2, -Math.PI / 2);
  buildAutoRickshaw(39.0, 12.0, 0);
  buildAutoRickshaw(-39.0, 44.0, Math.PI);
  buildAutoRickshaw(-16.0, 91.5, Math.PI / 2);
  buildAutoRickshaw(46.0, -40.5, -Math.PI / 2);
  buildAutoRickshaw(97.2, 48.0, 0);
  buildAutoRickshaw(-97.2, 16.0, Math.PI);

  // =========================================================================
  // 10. PUNCHABLE INTERACTIVE PROPS (Wooden Crates, Clay Matkas & Cones)
  // =========================================================================
  const crateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb6824d, roughness: 0.85 }));
  const coneOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }));
  const matkaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa84c32, roughness: 0.82 }));

  const spawnPunchProp = (kind: 'crate' | 'cone' | 'matka', x: number, z: number) => {
    const pGroup = new THREE.Group();
    let radius = 0.45;
    let baseY = 0.02;

    if (kind === 'crate') {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.82, 0.82)), crateMat);
      box.position.y = 0.41;
      box.castShadow = true;
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.14, 0.86)), teakWoodMat);
      brace.position.y = 0.41;
      pGroup.add(box, brace);
      radius = 0.52;
    } else if (kind === 'cone') {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.46)), darkIronMat);
      base.position.y = 0.03;
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.65, 10)), coneOrangeMat);
      cone.position.y = 0.36;
      cone.castShadow = true;
      const stripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 10)), marbleCopingMat);
      stripe.position.y = 0.38;
      pGroup.add(base, cone, stripe);
      radius = 0.32;
    } else {
      // Terracotta clay pot (Matka) with white decorative rim band
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 14, 10)), matkaMat);
      body.position.y = 0.32;
      body.castShadow = true;
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.16, 12)), matkaMat);
      neck.position.y = 0.62;
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.285, 0.018, 6, 18)), marbleCopingMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.43;
      pGroup.add(body, neck, band);
      radius = 0.36;
    }

    pGroup.position.set(x, baseY, z);
    group.add(pGroup);
    punchableProps.push({
      kind,
      mesh: pGroup,
      position: pGroup.position,
      velocity: new THREE.Vector3(),
      rotVelocity: new THREE.Vector3(),
      radius,
      baseY,
      bonusCooldown: 0,
    });
  };

  // Courtyard practice crates/pots + roadside cones + Stunt Plaza & Ghanta Ghar props
  spawnPunchProp('crate', -10.5, 4.5);
  spawnPunchProp('crate', -11.5, 5.2);
  spawnPunchProp('matka', -7.8, 6.4);
  spawnPunchProp('matka', -10.0, 5.8);
  spawnPunchProp('matka', 1.8, 12.2);
  spawnPunchProp('cone', 7.5, 22.2);
  spawnPunchProp('cone', 9.2, 22.2);
  spawnPunchProp('crate', 47.0, 46.5);
  spawnPunchProp('crate', 48.2, 46.8);
  spawnPunchProp('cone', 64.5, 52.0);
  spawnPunchProp('cone', 64.5, 55.0);
  spawnPunchProp('matka', -25.0, 38.0);
  spawnPunchProp('crate', -23.5, 38.5);
  spawnPunchProp('matka', -14.0, 102.0);
  spawnPunchProp('matka', 14.0, 102.0);
  spawnPunchProp('crate', 49.0, -52.0);
  spawnPunchProp('cone', 104.0, 42.0);
  spawnPunchProp('cone', 104.0, 45.0);
  spawnPunchProp('crate', -96.0, 22.0);

  const isInsideBuilding = (x: number, z: number): EnterableBuildingBounds | null => {
    for (const b of enterableBuildings) {
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
        return b;
      }
    }
    return null;
  };

  // =========================================================================
  // HEIGHTFIELD & RAMP ELEVATION QUERY
  // =========================================================================
  const getGroundHeight = (
    x: number,
    z: number,
  ): { height: number; onRamp: boolean; rampBoost: number } => {
    // 1. Check climbable stunt ramps first
    for (const r of ramps) {
      const dx = x - r.x;
      const dz = z - r.z;
      // Rotate world offset into ramp local space (inverse of Three.js Y rotation)
      const cos = Math.cos(r.yaw);
      const sin = Math.sin(r.yaw);
      const localX = dx * cos - dz * sin;
      const localZ = dx * sin + dz * cos;

      if (Math.abs(localX) <= r.width * 0.5 + 0.15 && Math.abs(localZ) <= r.length * 0.5 + 0.15) {
        const t = THREE.MathUtils.clamp((localZ + r.length * 0.5) / r.length, 0, 1);
        const h = t * r.height + 0.08;
        // High launch bonus near the lip of the ramp!
        const rampBoost = t > 0.72 ? 5.2 : t > 0.35 ? 2.4 : 0.8;
        return { height: h, onRamp: true, rampBoost };
      }
    }

    // 2. Check recessed swimming pool basin
    if (x > pool.minX + 0.18 && x < pool.maxX - 0.18 && z > pool.minZ + 0.18 && z < pool.maxZ - 0.18) {
      return { height: pool.floorY, onRamp: false, rampBoost: 0 };
    }

    // 3. Check walkable interior floors of Sharma Villa & enterable city houses
    const inside = isInsideBuilding(x, z);
    if (inside) {
      return { height: inside.floorY, onRamp: false, rampBoost: 0 };
    }

    // 4. Flat ground / brick courtyard / city avenues
    return { height: 0.02, onRamp: false, rampBoost: 0 };
  };

  const getZoneName = (x: number, z: number): string => {
    const inside = isInsideBuilding(x, z);
    if (inside) {
      return inside.name;
    }
    if (x >= pool.minX && x <= pool.maxX && z >= pool.minZ && z <= pool.maxZ) {
      return 'Villa Swimming Pool';
    }
    if (
      x >= compoundBounds.minX &&
      x <= compoundBounds.maxX &&
      z >= compoundBounds.minZ &&
      z <= compoundBounds.maxZ
    ) {
      return 'Sharma Villa Courtyard';
    }
    if (Math.hypot(x + 12.5, z - 38.2) <= 7.5) {
      return 'General Store & Outfits';
    }
    if (Math.hypot(x + 23.0, z - 37.8) <= 5.5) {
      return 'Desi Chai Tapri';
    }
    if (Math.hypot(x - 13.0, z - 38.0) <= 8.5) {
      return 'Sharma Hotel & Dhaba';
    }
    if (Math.hypot(x + 52.0, z - 38.2) <= 8.5) {
      return 'City Café Property';
    }
    if (x >= -84 && x <= -42 && z >= -86 && z <= -42) {
      return 'Indra Enclave';
    }
    if (x >= -26 && x <= 26 && z >= 94 && z <= 136) {
      return 'Ghanta Ghar Plaza';
    }
    if (x >= 42 && x <= 84 && z >= -86 && z <= -44) {
      return 'Indra Central Park';
    }
    if (x >= 100 && x <= 142 && z >= 36 && z <= 78) {
      return 'Indra Nagar Cricket Ground';
    }
    if (x >= 42 && x <= 84 && z >= 36 && z <= 78) {
      return 'Indra Stunt Plaza';
    }
    if (Math.abs(z - 28) <= 9) {
      return 'MG Boulevard';
    }
    if (Math.abs(z - 86) <= 9) {
      return 'South Market Avenue';
    }
    if (Math.abs(z - 144) <= 9) {
      return 'South Ring Highway';
    }
    if (Math.abs(z + 36) <= 9) {
      return 'North Park Avenue';
    }
    if (Math.abs(z + 94) <= 9) {
      return 'North Express Road';
    }
    if (Math.abs(z + 152) <= 9) {
      return 'North Bypass Highway';
    }
    if (Math.abs(x - 34) <= 9) {
      return 'East Ring Avenue';
    }
    if (Math.abs(x + 34) <= 9) {
      return 'West Bazaar Road';
    }
    if (Math.abs(x - 92) <= 9 || Math.abs(x - 150) <= 9) {
      return 'East Expressway';
    }
    if (Math.abs(x + 92) <= 9 || Math.abs(x + 150) <= 9) {
      return 'West Expressway';
    }
    return 'Indra Nagar Metro City';
  };

  const setNightMode = (isNight: boolean) => {
    warmLampMat.emissiveIntensity = isNight ? 2.4 : 0.7;
  };

  const setRainMode = (isRaining: boolean) => {
    ewMat.roughness = isRaining ? 0.24 : 0.86;
    nsMat.roughness = isRaining ? 0.24 : 0.86;
    crossMat.roughness = isRaining ? 0.24 : 0.85;
    sidewalkMat.roughness = isRaining ? 0.34 : 0.88;
    brickMat.roughness = isRaining ? 0.36 : 0.85;
  };

  const setDeliveryBeaconVisible = (visible: boolean) => {
    deliveryMarkerGroup.visible = visible;
  };

  const setCheckpointTarget = (active: boolean, x: number, z: number) => {
    raceMarkerGroup.visible = active;
    if (active) {
      raceMarkerGroup.position.set(x, 0.08, z);
    }
  };

  const setChaiBeacons = (targets: Array<{ x: number; z: number; active: boolean }>) => {
    for (let i = 0; i < chaiBeaconGroups.length; i++) {
      const t = targets[i];
      const bg = chaiBeaconGroups[i];
      if (t && t.active) {
        bg.visible = true;
        bg.position.set(t.x, 0.08, t.z);
      } else {
        bg.visible = false;
      }
    }
  };

  const setTiffinBeacon = (active: boolean, x: number, z: number, isPickup: boolean) => {
    tiffinBeaconGroup.visible = active;
    if (active) {
      tiffinBeaconGroup.position.set(x, 0.08, z);
      tiffinArrowMat.color.setHex(isPickup ? 0xfacc15 : 0xf97316);
      tiffinArrowMat.emissive.setHex(isPickup ? 0xeab308 : 0xea580c);
    }
  };

  const setSprintRoute = (active: boolean, activeCpX: number, activeCpZ: number) => {
    sprintRouteGroup.visible = active;
    sprintCpMarker.visible = active;
    if (active) {
      sprintCpMarker.position.set(activeCpX, 0.08, activeCpZ);
    }
  };

  // Animate water shimmer, glowing POI rings & punchable prop physics
  const update = (dt: number, elapsed: number) => {
    textures.poolWaterNormal.offset.x = (elapsed * 0.06) % 1;
    textures.poolWaterNormal.offset.y = (elapsed * 0.045) % 1;
    waterMesh.position.y = pool.waterY + Math.sin(elapsed * 2.2) * 0.015;
    fountainJet.scale.y = 0.88 + Math.sin(elapsed * 5.2) * 0.14;

    const ringScale = 0.96 + Math.sin(elapsed * 3.4) * 0.05;
    for (const r of animatedRings) {
      r.scale.setScalar(ringScale);
    }
    flagBanner.rotation.y = Math.sin(elapsed * 3.5) * 0.18;
    if (deliveryMarkerGroup.visible) {
      deliveryBeacon.rotation.y = elapsed * 1.6;
    }
    if (raceMarkerGroup.visible) {
      raceBeacon.rotation.y = elapsed * 2.2;
    }
    if (tiffinBeaconGroup.visible) {
      tiffinArrow.position.y = 3.6 + Math.sin(elapsed * 4.2) * 0.35;
      tiffinBeam.rotation.y = elapsed * 1.5;
    }
    for (const bg of chaiBeaconGroups) {
      if (bg.visible) {
        bg.rotation.y = elapsed * 1.4;
      }
    }

    for (const p of punchableProps) {
      if (p.bonusCooldown > 0) {
        p.bonusCooldown = Math.max(0, p.bonusCooldown - dt);
      }
      if (p.velocity.lengthSq() > 0.001 || p.position.y > p.baseY + 0.005) {
        p.velocity.y -= 20 * dt;
        p.position.addScaledVector(p.velocity, dt);
        p.mesh.rotation.x += p.rotVelocity.x * dt;
        p.mesh.rotation.y += p.rotVelocity.y * dt;
        p.mesh.rotation.z += p.rotVelocity.z * dt;

        if (p.position.y <= p.baseY) {
          p.position.y = p.baseY;
          p.velocity.y = Math.abs(p.velocity.y) > 1.8 ? -p.velocity.y * 0.35 : 0;
          p.velocity.x *= Math.exp(-6.5 * dt);
          p.velocity.z *= Math.exp(-6.5 * dt);
          p.rotVelocity.multiplyScalar(Math.exp(-5.5 * dt));
        }
      }
    }
  };

  const layout: WorldLayout = {
    worldHalfSize,
    compoundBounds,
    pool,
    roads,
    ramps,
    buildings,
    colliders,
    pois,
  };

  return {
    group,
    layout,
    waterMesh,
    punchableProps,
    enterableBuildings,
    isInsideBuilding,
    getGroundHeight,
    getZoneName,
    setNightMode,
    setRainMode,
    setDeliveryBeaconVisible,
    setCheckpointTarget,
    setChaiBeacons,
    setTiffinBeacon,
    setSprintRoute,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      signTextures.forEach((t) => t.dispose());
    },
  };
}
