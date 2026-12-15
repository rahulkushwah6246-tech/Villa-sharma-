import * as THREE from 'three';
import type { GameTextureSet } from './textures';
import type { NpcDot, TrafficDot } from './types';

interface WalkingNpc {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  progress: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
}

interface TrafficCar {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  waypoints: Array<[number, number]>;
  segIndex: number;
  segT: number;
  speed: number;
  currentSpeed: number;
  colorHex: string;
  x: number;
  z: number;
  yaw: number;
}

interface MissionNpcVisual {
  group: THREE.Group;
  marker: THREE.Mesh;
  x: number;
  z: number;
  baseYaw: number;
}

export class CityLifeManager {
  public readonly group: THREE.Group;
  private readonly npcs: WalkingNpc[] = [];
  private readonly cars: TrafficCar[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  public readonly chaiWaliPos = { x: -10.8, z: 9.5 };
  public readonly sharmaJiPos = { x: 2.4, z: 14.8 };
  public readonly tiffinCustomerPos = { x: 88.0, z: 24.5 };

  private chaiWaliNpc!: MissionNpcVisual;
  private sharmaJiNpc!: MissionNpcVisual;
  private chaiCustomerNpcs: MissionNpcVisual[] = [];
  private tiffinCustomerNpc!: MissionNpcVisual;

  constructor(textures: GameTextureSet) {
    this.group = new THREE.Group();
    this.buildWalkingNpcs(textures);
    this.buildMissionNpcs(textures);
    this.buildTrafficCars(textures);
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private buildWalkingNpcs(textures: GameTextureSet): void {
    // 16 pedestrians strolling across MG Boulevard, Ghanta Ghar Plaza, Indra Central Park, markets & outer avenues
    const routes: Array<{
      x1: number;
      z1: number;
      x2: number;
      z2: number;
      shirt: number;
      pants: number;
      speed: number;
      startT: number;
    }> = [
      { x1: -24, z1: 37.5, x2: 24, z2: 37.5, shirt: 0xe67e22, pants: 0x2c3e50, speed: 1.45, startT: 0.25 },
      { x1: -22, z1: 19.8, x2: 22, z2: 19.8, shirt: 0x2980b9, pants: 0x1f2937, speed: 1.35, startT: 0.72 },
      { x1: 43.2, z1: -16, x2: 43.2, z2: 18, shirt: 0xc0392b, pants: 0x334155, speed: 1.5, startT: 0.4 },
      { x1: 43.2, z1: 39, x2: 43.2, z2: 74, shirt: 0xf1c40f, pants: 0x2c3e50, speed: 1.4, startT: 0.6 },
      { x1: -43.2, z1: -18, x2: -43.2, z2: 18, shirt: 0x8e44ad, pants: 0x1e293b, speed: 1.3, startT: 0.2 },
      { x1: -43.2, z1: 39, x2: -43.2, z2: 72, shirt: 0x16a085, pants: 0x263238, speed: 1.48, startT: 0.8 },
      { x1: 45, z1: 37.5, x2: 80, z2: 37.5, shirt: 0xd35400, pants: 0x1e293b, speed: 1.4, startT: 0.5 },
      { x1: -78, z1: 19.8, x2: -45, z2: 19.8, shirt: 0xec4899, pants: 0x1e293b, speed: 1.38, startT: 0.35 },
      // Ghanta Ghar Clock Tower Plaza & South Market Avenue
      { x1: -22, z1: 96, x2: 22, z2: 96, shirt: 0x0ea5e9, pants: 0x1e293b, speed: 1.42, startT: 0.18 },
      { x1: -20, z1: 132, x2: 20, z2: 132, shirt: 0x22c55e, pants: 0x334155, speed: 1.36, startT: 0.64 },
      // Indra Central Park & Fountain walkways
      { x1: 46, z1: -47, x2: 80, z2: -47, shirt: 0xf59e0b, pants: 0x1f2937, speed: 1.34, startT: 0.52 },
      { x1: 46, z1: -82, x2: 46, z2: -48, shirt: 0xef4444, pants: 0x27272a, speed: 1.44, startT: 0.28 },
      // Outer East & West commercial avenues + North Express Road
      { x1: 101.2, z1: -20, x2: 101.2, z2: 18, shirt: 0x6366f1, pants: 0x1e293b, speed: 1.46, startT: 0.7 },
      { x1: -101.2, z1: 40, x2: -101.2, z2: 75, shirt: 0x14b8a6, pants: 0x334155, speed: 1.38, startT: 0.32 },
      { x1: -24, z1: -84, x2: 24, z2: -84, shirt: 0xeab308, pants: 0x1f2937, speed: 1.4, startT: 0.45 },
      { x1: 101.2, z1: 40, x2: 101.2, z2: 74, shirt: 0xf97316, pants: 0x1e293b, speed: 1.5, startT: 0.15 },
      // Courtyard & Villa Gate friendly pedestrians
      { x1: -14.2, z1: -2.0, x2: -14.2, z2: 12.0, shirt: 0x22c55e, pants: 0x1e293b, speed: 1.05, startT: 0.3 },
      { x1: -14.0, z1: 21.2, x2: 14.0, z2: 21.2, shirt: 0x38bdf8, pants: 0x334155, speed: 1.25, startT: 0.55 },
    ];

    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 }));
    const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1614, roughness: 0.85 }));
    const shoeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.8 }));
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );

    const headGeo = this.trackGeo(new THREE.SphereGeometry(0.125, 12, 10));
    const hairGeo = this.trackGeo(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
    const torsoGeo = this.trackGeo(new THREE.CapsuleGeometry(0.155, 0.36, 6, 12));
    const limbGeo = this.trackGeo(new THREE.CapsuleGeometry(0.048, 0.36, 5, 8));
    const legGeo = this.trackGeo(new THREE.CapsuleGeometry(0.062, 0.48, 5, 8));
    const shoeGeo = this.trackGeo(new THREE.CapsuleGeometry(0.048, 0.1, 4, 8));
    const shadowGeo = this.trackGeo(new THREE.PlaneGeometry(0.95, 0.95));

    for (const r of routes) {
      const npcGroup = new THREE.Group();
      const shirtMat = this.trackMat(new THREE.MeshStandardMaterial({ color: r.shirt, roughness: 0.78 }));
      const pantsMat = this.trackMat(new THREE.MeshStandardMaterial({ color: r.pants, roughness: 0.86 }));

      const shad = new THREE.Mesh(shadowGeo, shadowMat);
      shad.rotation.x = -Math.PI / 2;
      shad.position.y = 0.08;
      npcGroup.add(shad);

      const torso = new THREE.Mesh(torsoGeo, shirtMat);
      torso.scale.set(1.08, 1.0, 0.72);
      torso.position.y = 1.12;
      torso.castShadow = true;
      npcGroup.add(torso);

      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 1.56;
      head.castShadow = true;
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.y = 1.58;
      npcGroup.add(head, hair);

      const makeArm = (side: -1 | 1) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.21, 1.32, 0);
        const arm = new THREE.Mesh(limbGeo, shirtMat);
        arm.position.y = -0.22;
        const hand = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.045, 8, 6)), skinMat);
        hand.position.y = -0.44;
        pivot.add(arm, hand);
        npcGroup.add(pivot);
        return pivot;
      };

      const makeLeg = (side: -1 | 1) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.09, 0.82, 0);
        const leg = new THREE.Mesh(legGeo, pantsMat);
        leg.position.y = -0.34;
        leg.castShadow = true;
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.rotation.x = Math.PI / 2;
        shoe.position.set(0, -0.71, 0.04);
        pivot.add(leg, shoe);
        npcGroup.add(pivot);
        return pivot;
      };

      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);
      const leftLeg = makeLeg(-1);
      const rightLeg = makeLeg(1);

      const x = THREE.MathUtils.lerp(r.x1, r.x2, r.startT);
      const z = THREE.MathUtils.lerp(r.z1, r.z2, r.startT);
      npcGroup.position.set(x, 0.06, z);
      this.group.add(npcGroup);

      this.npcs.push({
        group: npcGroup,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        x1: r.x1,
        z1: r.z1,
        x2: r.x2,
        z2: r.z2,
        progress: r.startT,
        dir: 1,
        speed: r.speed,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildMissionNpcs(textures: GameTextureSet): void {
    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.58 }));
    const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1614, roughness: 0.85 }));
    const silverHairMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }));
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );

    const makePerson = (
      x: number,
      z: number,
      yaw: number,
      shirtHex: number,
      pantsHex: number,
      markerHex: number,
      elder = false,
      sariOrDupattaHex?: number,
    ): MissionNpcVisual => {
      const g = new THREE.Group();
      g.position.set(x, 0.04, z);
      g.rotation.y = yaw;

      const shad = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(1.1, 1.1)), shadowMat);
      shad.rotation.x = -Math.PI / 2;
      shad.position.y = 0.04;
      g.add(shad);

      const shirtMat = this.trackMat(new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.74 }));
      const pantsMat = this.trackMat(new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.82 }));
      const markerMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: markerHex,
          emissive: markerHex,
          emissiveIntensity: 1.5,
          roughness: 0.25,
        }),
      );

      const legs = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.82, 10)), pantsMat);
      legs.position.y = 0.42;
      legs.castShadow = true;
      const torso = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.18, 0.42, 6, 12)), shirtMat);
      torso.scale.set(1.06, 1.0, 0.74);
      torso.position.y = 1.14;
      torso.castShadow = true;
      const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.14, 14, 10)), skinMat);
      head.position.y = 1.62;
      head.castShadow = true;
      const hair = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        elder ? silverHairMat : hairMat,
      );
      hair.position.y = 1.64;

      const armGeo = this.trackGeo(new THREE.CapsuleGeometry(0.052, 0.38, 5, 8));
      const armL = new THREE.Mesh(armGeo, shirtMat);
      armL.position.set(-0.24, 1.12, 0.04);
      armL.rotation.z = 0.14;
      const armR = new THREE.Mesh(armGeo, shirtMat);
      armR.position.set(0.24, 1.12, 0.04);
      armR.rotation.z = -0.14;
      g.add(legs, torso, head, hair, armL, armR);

      if (sariOrDupattaHex) {
        const scarf = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.12, 0.62, 0.06)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: sariOrDupattaHex, roughness: 0.7 })),
        );
        scarf.position.set(0.12, 1.12, 0.14);
        scarf.rotation.z = 0.2;
        g.add(scarf);
      }

      const marker = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.18, 0)), markerMat);
      marker.position.y = 2.25;
      g.add(marker);

      this.group.add(g);
      return { group: g, marker, x, z, baseYaw: yaw };
    };

    // 1. Chai Wali near Courtyard Bench (-10.8, 9.5)
    this.chaiWaliNpc = makePerson(
      this.chaiWaliPos.x,
      this.chaiWaliPos.z,
      Math.PI * 0.35,
      0xf97316,
      0x7c2d12,
      0x22c55e,
      false,
      0xfacc15,
    );
    this.chaiWaliNpc.group.visible = false;

    // 2. Sharma Ji near Main Gate (2.4, 14.8)
    this.sharmaJiNpc = makePerson(
      this.sharmaJiPos.x,
      this.sharmaJiPos.z,
      -Math.PI * 0.25,
      0xf8fafc,
      0xe2e8f0,
      0xf97316,
      true,
      0xd97706,
    );
    this.sharmaJiNpc.group.visible = false;

    // 3. Chai Delivery Customers (Shop, Hotel, City Cafe)
    this.chaiCustomerNpcs = [
      makePerson(-10.8, 38.2, Math.PI, 0x3b82f6, 0x1e293b, 0x22c55e),
      makePerson(14.8, 38.0, Math.PI, 0x10b981, 0x1e293b, 0x22c55e),
      makePerson(-50.2, 38.2, Math.PI, 0xa855f7, 0x1e293b, 0x22c55e),
    ];
    this.chaiCustomerNpcs.forEach((c) => {
      c.group.visible = false;
    });

    // 4. Tiffin Service Far Street Customer (88.0, 24.5)
    this.tiffinCustomerNpc = makePerson(
      this.tiffinCustomerPos.x,
      this.tiffinCustomerPos.z,
      -Math.PI * 0.5,
      0xeab308,
      0x1e293b,
      0xf97316,
    );
    this.tiffinCustomerNpc.group.visible = false;
  }

  public setMissionNpcVisibility(opts: {
    chaiWali: boolean;
    sharmaJi: boolean;
    chaiCustomers: boolean[];
    tiffinCustomer: boolean;
  }): void {
    this.chaiWaliNpc.group.visible = opts.chaiWali;
    this.sharmaJiNpc.group.visible = opts.sharmaJi;
    for (let i = 0; i < this.chaiCustomerNpcs.length; i++) {
      this.chaiCustomerNpcs[i].group.visible = Boolean(opts.chaiCustomers[i]);
    }
    this.tiffinCustomerNpc.group.visible = opts.tiffinCustomer;
  }

  private buildTrafficCars(textures: GameTextureSet): void {
    // 4 clean rectangular traffic loops across the expanded Indian city road network!
    const innerNorthLoop: Array<[number, number]> = [
      [-30.5, 31.4],
      [30.5, 31.4],
      [30.5, -32.6],
      [-30.5, -32.6],
    ];
    const innerSouthLoop: Array<[number, number]> = [
      [37.4, 24.6],
      [-37.4, 24.6],
      [-37.4, 82.6],
      [37.4, 82.6],
    ];
    const grandOuterLoop: Array<[number, number]> = [
      [-88.5, 89.4],
      [88.5, 89.4],
      [88.5, -90.6],
      [-88.5, -90.6],
    ];
    const outerReverseLoop: Array<[number, number]> = [
      [95.4, -39.4],
      [-95.4, -39.4],
      [-95.4, 140.6],
      [95.4, 140.6],
    ];

    const specs: Array<{
      waypoints: Array<[number, number]>;
      segIndex: number;
      segT: number;
      color: number;
      colorHex: string;
      speed: number;
    }> = [
      { waypoints: innerNorthLoop, segIndex: 0, segT: 0.22, color: 0xf1f5f9, colorHex: '#f1f5f9', speed: 6.0 },
      { waypoints: innerNorthLoop, segIndex: 2, segT: 0.55, color: 0x3b82f6, colorHex: '#3b82f6', speed: 6.4 },
      { waypoints: innerSouthLoop, segIndex: 0, segT: 0.45, color: 0x94a3b8, colorHex: '#94a3b8', speed: 5.8 },
      { waypoints: grandOuterLoop, segIndex: 0, segT: 0.3, color: 0xeab308, colorHex: '#eab308', speed: 7.4 },
      { waypoints: grandOuterLoop, segIndex: 2, segT: 0.6, color: 0xef4444, colorHex: '#ef4444', speed: 7.0 },
      { waypoints: outerReverseLoop, segIndex: 1, segT: 0.25, color: 0x10b981, colorHex: '#10b981', speed: 7.6 },
      { waypoints: outerReverseLoop, segIndex: 3, segT: 0.55, color: 0xe2e8f0, colorHex: '#e2e8f0', speed: 6.8 },
    ];

    const glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.2, clearcoat: 1 }),
    );
    const tireMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.88 }));
    const rimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.8 }));
    const headLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4cc, emissiveIntensity: 1.0 }),
    );
    const tailLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.9 }),
    );
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );

    const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14));
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = this.trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 10));
    rimGeo.rotateZ(Math.PI / 2);

    for (const spec of specs) {
      const car = new THREE.Group();
      const paintMat = this.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: spec.color,
          roughness: 0.24,
          metalness: 0.3,
          clearcoat: 0.9,
        }),
      );

      const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.78, 0.62, 3.85)), paintMat);
      body.position.y = 0.66;
      body.castShadow = true;
      body.receiveShadow = true;
      car.add(body);

      const cabin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.58, 0.56, 2.05)), glassMat);
      cabin.position.set(0, 1.22, -0.18);
      cabin.castShadow = true;
      const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.54, 0.08, 1.9)), paintMat);
      roof.position.set(0, 1.52, -0.18);
      car.add(cabin, roof);

      // Headlights & taillights
      [-0.64, 0.64].forEach((lx) => {
        const hl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.3, 0.16, 0.08)), headLightMat);
        hl.position.set(lx, 0.72, 1.94);
        const tl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.3, 0.16, 0.08)), tailLightMat);
        tl.position.set(lx, 0.74, -1.94);
        car.add(hl, tl);
      });

      const wheels: THREE.Object3D[] = [];
      [
        [-0.86, 1.18],
        [0.86, 1.18],
        [-0.86, -1.18],
        [0.86, -1.18],
      ].forEach(([wx, wz]) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(wx, 0.34, wz);
        wGroup.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
        car.add(wGroup);
        wheels.push(wGroup);
      });

      const shad = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(2.3, 4.3)), shadowMat);
      shad.rotation.x = -Math.PI / 2;
      shad.position.y = 0.03;
      car.add(shad);

      const [ax, az] = spec.waypoints[spec.segIndex];
      const [bx, bz] = spec.waypoints[(spec.segIndex + 1) % spec.waypoints.length];
      const x = THREE.MathUtils.lerp(ax, bx, spec.segT);
      const z = THREE.MathUtils.lerp(az, bz, spec.segT);
      const yaw = Math.atan2(bx - ax, bz - az);

      car.position.set(x, 0.02, z);
      car.rotation.y = yaw;
      this.group.add(car);

      this.cars.push({
        group: car,
        wheels,
        waypoints: spec.waypoints,
        segIndex: spec.segIndex,
        segT: spec.segT,
        speed: spec.speed,
        currentSpeed: spec.speed,
        colorHex: spec.colorHex,
        x,
        z,
        yaw,
      });
    }
  }

  public update(dt: number, playerX: number, playerZ: number): void {
    // 1. Update walking NPCs on footpaths
    for (const npc of this.npcs) {
      const dx = npc.x2 - npc.x1;
      const dz = npc.z2 - npc.z1;
      const len = Math.max(Math.hypot(dx, dz), 0.1);

      // Pause politely if player/vehicle is right beside them
      const curX = THREE.MathUtils.lerp(npc.x1, npc.x2, npc.progress);
      const curZ = THREE.MathUtils.lerp(npc.z1, npc.z2, npc.progress);
      const distPlayer = Math.hypot(playerX - curX, playerZ - curZ);
      const moveFactor = distPlayer < 2.2 ? 0 : 1;

      npc.progress += (npc.dir * npc.speed * moveFactor * dt) / len;
      if (npc.progress >= 1) {
        npc.progress = 1;
        npc.dir = -1;
      } else if (npc.progress <= 0) {
        npc.progress = 0;
        npc.dir = 1;
      }

      const nx = THREE.MathUtils.lerp(npc.x1, npc.x2, npc.progress);
      const nz = THREE.MathUtils.lerp(npc.z1, npc.z2, npc.progress);
      const facingYaw = Math.atan2(dx * npc.dir, dz * npc.dir);

      npc.group.position.set(nx, 0.06, nz);
      npc.group.rotation.y = facingYaw;

      if (moveFactor > 0) {
        npc.phase += dt * 6.5;
        const swing = Math.sin(npc.phase) * 0.52;
        npc.leftLeg.rotation.x = swing;
        npc.rightLeg.rotation.x = -swing;
        npc.leftArm.rotation.x = -swing * 0.7;
        npc.rightArm.rotation.x = swing * 0.7;
      } else {
        npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 10, dt);
        npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 10, dt);
        npc.leftArm.rotation.x = THREE.MathUtils.damp(npc.leftArm.rotation.x, 0, 10, dt);
        npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, 0, 10, dt);
      }
    }

    // 2. Update slow-cruising AI traffic cars on the main city roads
    for (const car of this.cars) {
      const a = car.waypoints[car.segIndex];
      const b = car.waypoints[(car.segIndex + 1) % car.waypoints.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const segLen = Math.max(Math.hypot(dx, dz), 0.1);
      const dirX = dx / segLen;
      const dirZ = dz / segLen;

      // Yield gently if player or player's vehicle is directly ahead in lane
      const toPlayerX = playerX - car.x;
      const toPlayerZ = playerZ - car.z;
      const aheadDot = toPlayerX * dirX + toPlayerZ * dirZ;
      const lateralDist = Math.abs(toPlayerX * -dirZ + toPlayerZ * dirX);
      const blocked = aheadDot > 0.5 && aheadDot < 7.5 && lateralDist < 2.8;

      const targetSpeed = blocked ? 0 : car.speed;
      car.currentSpeed = THREE.MathUtils.damp(car.currentSpeed, targetSpeed, 6, dt);

      car.segT += (car.currentSpeed * dt) / segLen;
      if (car.segT >= 1) {
        car.segT -= 1;
        car.segIndex = (car.segIndex + 1) % car.waypoints.length;
      }

      const na = car.waypoints[car.segIndex];
      const nb = car.waypoints[(car.segIndex + 1) % car.waypoints.length];
      car.x = THREE.MathUtils.lerp(na[0], nb[0], car.segT);
      car.z = THREE.MathUtils.lerp(na[1], nb[1], car.segT);
      const targetYaw = Math.atan2(nb[0] - na[0], nb[1] - na[1]);

      let diff = (targetYaw - car.yaw) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      car.yaw += diff * (1 - Math.exp(-8 * dt));

      car.group.position.set(car.x, 0.02, car.z);
      car.group.rotation.y = car.yaw;

      const spinDelta = (car.currentSpeed * dt) / 0.34;
      for (const w of car.wheels) {
        w.rotation.x += spinDelta;
      }
    }

    // 3. Animate Mission Giver & Customer markers + gentle look toward player
    const nowSec = performance.now() * 0.001;
    const missionVisuals = [
      this.chaiWaliNpc,
      this.sharmaJiNpc,
      this.tiffinCustomerNpc,
      ...this.chaiCustomerNpcs,
    ];
    for (const mv of missionVisuals) {
      if (!mv.group.visible) continue;
      mv.marker.rotation.y += 2.6 * dt;
      mv.marker.position.y = 2.25 + Math.sin(nowSec * 3.8) * 0.12;
      const dist = Math.hypot(playerX - mv.x, playerZ - mv.z);
      if (dist < 10) {
        mv.group.rotation.y = Math.atan2(playerX - mv.x, playerZ - mv.z);
      } else {
        mv.group.rotation.y = mv.baseYaw;
      }
    }
  }

  public getTrafficDots(): TrafficDot[] {
    return this.cars.map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, color: c.colorHex }));
  }

  public getNpcDots(): NpcDot[] {
    const dots: NpcDot[] = this.npcs.map((n) => ({
      x: n.group.position.x,
      z: n.group.position.z,
      color: '#e2e8f0',
    }));
    if (this.chaiWaliNpc.group.visible) {
      dots.push({ x: this.chaiWaliPos.x, z: this.chaiWaliPos.z, color: '#22c55e' });
    }
    if (this.sharmaJiNpc.group.visible) {
      dots.push({ x: this.sharmaJiPos.x, z: this.sharmaJiPos.z, color: '#f97316' });
    }
    return dots;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
