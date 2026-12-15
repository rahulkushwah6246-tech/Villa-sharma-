import * as THREE from 'three';
import type { GameTextureSet } from './textures';
import type { CoinDot } from './types';

interface RoadCoinItem {
  group: THREE.Group;
  coinMesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

/**
 * Spinning 3D Golden ₹ Coin Pickups scattered along city avenues (+₹100 each!).
 */
export class CoinPickupManager {
  public readonly group = new THREE.Group();
  private readonly items: RoadCoinItem[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor() {
    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20);
    coinGeo.rotateX(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.43, 0.045, 8, 20);
    const ringGeo = new THREE.RingGeometry(0.55, 0.82, 22);
    ringGeo.rotateX(-Math.PI / 2);
    this.geometries.push(coinGeo, rimGeo, ringGeo);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.85,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.9,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });
    this.materials.push(goldMat, rimMat, ringMat);

    const coinCoords: Array<[number, number]> = [
      // Along MG Boulevard outside Sharma Villa, Shop & Hotel
      [-3, 24.5],
      [-28, 28],
      [26, 28],
      [48, 28],
      [-52, 28],
      // East & West Ring Avenues
      [34, 4],
      [34, 64],
      [-34, 4],
      [-34, 62],
      // North Park Avenue & Indra Enclave route
      [0, -36],
      [-34, -36],
      [-52, -36],
      [58, -36],
      // South Market & Ghanta Ghar Plaza
      [0, 86],
      [-20, 96],
      [20, 96],
      // Indra Stunt Plaza & Central Park
      [62, 58],
      [63, -52],
    ];

    coinCoords.forEach(([x, z]) => {
      const g = new THREE.Group();
      g.position.set(x, 0.02, z);

      const coinMesh = new THREE.Mesh(coinGeo, goldMat);
      coinMesh.position.y = 0.85;
      coinMesh.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      coinMesh.add(rim);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.05;

      g.add(coinMesh, ring);
      this.group.add(g);
      this.items.push({ group: g, coinMesh, x, z, collected: false, respawnTimer: 0 });
    });
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    inVehicle: boolean,
  ): Array<{ x: number; z: number }> {
    const collectedNow: Array<{ x: number; z: number }> = [];
    const radius = inVehicle ? 3.4 : 2.3;

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.collected) {
        item.respawnTimer -= dt;
        if (item.respawnTimer <= 0) {
          item.collected = false;
          item.group.visible = true;
        }
        continue;
      }

      item.coinMesh.rotation.y = elapsed * 2.6 + i * 0.7;
      item.coinMesh.position.y = 0.85 + Math.sin(elapsed * 3.4 + i) * 0.14;

      if (Math.hypot(playerX - item.x, playerZ - item.z) <= radius) {
        item.collected = true;
        item.respawnTimer = 40;
        item.group.visible = false;
        collectedNow.push({ x: item.x, z: item.z });
      }
    }

    return collectedNow;
  }

  public getDots(): CoinDot[] {
    const out: CoinDot[] = [];
    for (const item of this.items) {
      if (!item.collected) out.push({ x: item.x, z: item.z });
    }
    return out;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}

/**
 * Cute, smooth-shaded 3D Pet Dog Companion ("Tomy") waiting in Sharma Villa courtyard.
 * Features warm golden-amber fur, floppy brown ears, red collar with gold tag,
 * wagging tail, 4 animated legs, and eager following behavior around the city!
 */
export class PetDogCompanion {
  public readonly root: THREE.Group;
  public readonly position = new THREE.Vector3(-6.2, 0.02, 3.6);
  public yaw = 0.65;
  public joined = false;

  private readonly bodyGroup: THREE.Group;
  private readonly headGroup: THREE.Group;
  private readonly tailPivot: THREE.Group;
  private readonly legs: THREE.Group[] = [];
  private readonly waitRing: THREE.Mesh;

  private runPhase = 0;
  private moveSpeed = 0;
  private happyJumpTimer = 0;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(textures: GameTextureSet) {
    this.root = new THREE.Group();
    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      this.materials.push(m);
      return m;
    };

    const furMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd98a2b, roughness: 0.78 }));
    const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4cfa0, roughness: 0.82 }));
    const earMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c3e14, roughness: 0.76 }));
    const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.28 }));
    const collarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
    const tagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 }));

    // Contact shadow
    const shadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.95, 1.15)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: textures.contactShadow,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      ),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    this.root.add(shadow);

    // Waiting amber glow ring
    this.waitRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.85, 1.12, 28)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
        }),
      ),
    );
    this.waitRing.rotation.x = -Math.PI / 2;
    this.waitRing.position.y = 0.05;
    this.root.add(this.waitRing);

    this.bodyGroup = new THREE.Group();
    this.bodyGroup.position.y = 0.44;
    this.root.add(this.bodyGroup);

    // Rounded capsule torso & soft cream chest
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.19, 0.44, 8, 16)), furMat);
    torso.rotation.x = Math.PI / 2;
    torso.castShadow = true;
    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), bellyMat);
    chest.position.set(0, -0.02, 0.24);
    this.bodyGroup.add(torso, chest);

    // Red collar + shiny gold bone tag
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.032, 8, 18)), collarMat);
    collar.position.set(0, 0.08, 0.28);
    collar.rotation.x = 0.48;
    const tag = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), tagMat);
    tag.position.set(0, -0.04, 0.38);
    this.bodyGroup.add(collar, tag);

    // Cute sculpted head with snout, shiny eyes, and floppy ears
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.2, 0.34);
    this.bodyGroup.add(this.headGroup);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.185, 16, 14)), furMat);
    skull.scale.set(0.96, 0.92, 1.05);
    skull.castShadow = true;
    const snout = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.085, 0.1, 6, 12)), bellyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.17);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 10, 8)), noseMat);
    nose.position.set(0, -0.015, 0.265);
    this.headGroup.add(skull, snout, nose);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), noseMat);
      eye.position.set(side * 0.078, 0.04, 0.155);
      const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.046, 0.13, 6, 10)), earMat);
      ear.position.set(side * 0.165, 0.02, -0.01);
      ear.rotation.z = side * 0.28;
      ear.rotation.x = 0.12;
      ear.castShadow = true;
      this.headGroup.add(eye, ear);
    });

    // Wagging upright tail
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.08, -0.34);
    this.bodyGroup.add(this.tailPivot);
    const tailMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.042, 0.24, 6, 10)), earMat);
    tailMesh.position.set(0, 0.12, -0.08);
    tailMesh.rotation.x = -0.58;
    tailMesh.castShadow = true;
    this.tailPivot.add(tailMesh);

    // 4 Animated legs with light paws
    const legOffsets: Array<[number, number]> = [
      [-0.12, 0.22],
      [0.12, 0.22],
      [-0.12, -0.22],
      [0.12, -0.22],
    ];
    legOffsets.forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, -0.08, lz);
      const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.046, 0.22, 6, 10)), furMat);
      leg.position.y = -0.15;
      leg.castShadow = true;
      const paw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 8, 8)), bellyMat);
      paw.scale.set(1.0, 0.68, 1.2);
      paw.position.set(0, -0.3, 0.025);
      hip.add(leg, paw);
      this.bodyGroup.add(hip);
      this.legs.push(hip);
    });
  }

  public joinPlayer(): void {
    this.joined = true;
    this.happyJumpTimer = 0.85;
    this.waitRing.visible = false;
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerYaw: number,
    inVehicle: boolean,
    resolveCollision: (nx: number, nz: number, y: number, rad: number) => [number, number],
    getGroundHeight: (x: number, z: number) => { height: number },
  ): void {
    this.moveSpeed = 0;

    if (this.happyJumpTimer > 0) {
      this.happyJumpTimer = Math.max(0, this.happyJumpTimer - dt);
    }

    if (!this.joined) {
      this.waitRing.visible = true;
      this.waitRing.scale.setScalar(0.95 + Math.sin(elapsed * 4.2) * 0.07);
      const dx = playerX - this.position.x;
      const dz = playerZ - this.position.z;
      if (Math.hypot(dx, dz) < 11) {
        const targetYaw = Math.atan2(dx, dz);
        let diff = (targetYaw - this.yaw) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * (1 - Math.exp(-6 * dt));
      }
      this.root.position.copy(this.position);
      this.root.rotation.set(0, this.yaw, 0);
    } else {
      this.waitRing.visible = false;
      // Follow smoothly slightly to Villa Sharma's left-behind side
      const sideDist = inVehicle ? 2.8 : 1.5;
      const backDist = inVehicle ? 2.4 : 1.15;
      const targetX = playerX - Math.sin(playerYaw) * backDist - Math.cos(playerYaw) * sideDist;
      const targetZ = playerZ - Math.cos(playerYaw) * backDist + Math.sin(playerYaw) * sideDist;
      const dx = targetX - this.position.x;
      const dz = targetZ - this.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 34) {
        const [rx, rz] = resolveCollision(targetX, targetZ, Math.max(0.02, playerY), 0.3);
        const g = getGroundHeight(rx, rz);
        this.position.set(rx, Math.max(0.02, g.height), rz);
      } else if (dist > 0.7) {
        const desiredSpeed = dist > 9 ? 16.5 : dist > 3.5 ? 9.8 : 4.6;
        this.moveSpeed = desiredSpeed;
        const step = Math.min(dist, desiredSpeed * dt);
        const nx = this.position.x + (dx / dist) * step;
        const nz = this.position.z + (dz / dist) * step;
        const [rx, rz] = resolveCollision(nx, nz, this.position.y, 0.3);
        const g = getGroundHeight(rx, rz);
        this.position.set(rx, THREE.MathUtils.damp(this.position.y, Math.max(0.02, g.height), 14, dt), rz);

        const targetYaw = Math.atan2(dx, dz);
        let diff = (targetYaw - this.yaw) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * (1 - Math.exp(-12 * dt));
      } else {
        const targetYaw = Math.atan2(playerX - this.position.x, playerZ - this.position.z);
        let diff = (targetYaw - this.yaw) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * (1 - Math.exp(-5 * dt));
      }

      this.root.position.copy(this.position);
      this.root.rotation.set(0, this.yaw, 0);
    }

    // Tail wag (faster when happy or following!)
    const wagFreq = this.happyJumpTimer > 0 ? 18 : this.joined ? 11.5 : 7.5;
    this.tailPivot.rotation.z = Math.sin(elapsed * wagFreq) * 0.45;

    // Animated gallop / trot & happy bounce
    const happyHop = this.happyJumpTimer > 0 ? Math.abs(Math.sin(this.happyJumpTimer * Math.PI * 3)) * 0.24 : 0;
    if (this.moveSpeed > 0.35) {
      this.runPhase += dt * (this.moveSpeed > 7 ? 16 : 11);
      const s = Math.sin(this.runPhase);
      this.bodyGroup.position.y = 0.44 + Math.abs(s) * 0.06 + happyHop;
      this.bodyGroup.rotation.x = Math.cos(this.runPhase) * 0.08;
      this.legs[0].rotation.x = s * 0.72;
      this.legs[1].rotation.x = -s * 0.72;
      this.legs[2].rotation.x = -s * 0.72;
      this.legs[3].rotation.x = s * 0.72;
    } else {
      this.bodyGroup.position.y = 0.44 + Math.sin(elapsed * 3.5) * 0.012 + happyHop;
      this.bodyGroup.rotation.x = THREE.MathUtils.damp(this.bodyGroup.rotation.x, 0, 10, dt);
      for (const leg of this.legs) {
        leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 10, dt);
      }
    }

    this.headGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.06;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
