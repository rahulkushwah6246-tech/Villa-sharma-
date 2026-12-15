import * as THREE from 'three';
import type { GameTextureSet } from './textures';
import type { VehicleSummary, VehicleType } from './types';

export interface VehicleConfig {
  type: VehicleType;
  label: string;
  category: 'car' | 'bike' | 'hoverbike';
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brakeDecel: number;
  turnSpeed: number;
  wheelRadius: number;
  collisionRadius: number;
  seatOffset: THREE.Vector3;
  passengerSeatOffset: THREE.Vector3;
  exitOffsetX: number;
  cameraDistance: number;
  cameraHeight: number;
  canFly: boolean;
  baseHoverHeight: number;
}

const VEHICLE_CONFIGS: Record<VehicleType, VehicleConfig> = {
  thar: {
    type: 'thar',
    label: 'Red 4x4 Thar Jeep',
    category: 'car',
    maxSpeed: 21,
    reverseSpeed: 8,
    accel: 14,
    brakeDecel: 22,
    turnSpeed: 2.15,
    wheelRadius: 0.44,
    collisionRadius: 1.45,
    seatOffset: new THREE.Vector3(-0.42, 0.44, -0.16),
    passengerSeatOffset: new THREE.Vector3(0.42, 0.44, -0.16),
    exitOffsetX: -1.85,
    cameraDistance: 7.4,
    cameraHeight: 2.55,
    canFly: false,
    baseHoverHeight: 0,
  },
  blue_moto: {
    type: 'blue_moto',
    label: 'Blue Motorcycle',
    category: 'bike',
    maxSpeed: 28,
    reverseSpeed: 5,
    accel: 19.5,
    brakeDecel: 25,
    turnSpeed: 2.6,
    wheelRadius: 0.34,
    collisionRadius: 0.82,
    seatOffset: new THREE.Vector3(0, 0.34, -0.16),
    passengerSeatOffset: new THREE.Vector3(0, 0.44, -0.62),
    exitOffsetX: -1.35,
    cameraDistance: 5.8,
    cameraHeight: 2.1,
    canFly: false,
    baseHoverHeight: 0,
  },
  yellow_sedan: {
    type: 'yellow_sedan',
    label: 'Yellow Sedan',
    category: 'car',
    maxSpeed: 23,
    reverseSpeed: 8.5,
    accel: 15,
    brakeDecel: 23,
    turnSpeed: 2.25,
    wheelRadius: 0.36,
    collisionRadius: 1.42,
    seatOffset: new THREE.Vector3(-0.4, 0.32, -0.05),
    passengerSeatOffset: new THREE.Vector3(0.4, 0.32, -0.05),
    exitOffsetX: -1.8,
    cameraDistance: 7.2,
    cameraHeight: 2.4,
    canFly: false,
    baseHoverHeight: 0,
  },
  blue_hatchback: {
    type: 'blue_hatchback',
    label: 'Blue Hatchback',
    category: 'car',
    maxSpeed: 22,
    reverseSpeed: 8,
    accel: 14.5,
    brakeDecel: 22,
    turnSpeed: 2.35,
    wheelRadius: 0.34,
    collisionRadius: 1.32,
    seatOffset: new THREE.Vector3(-0.38, 0.32, -0.05),
    passengerSeatOffset: new THREE.Vector3(0.38, 0.32, -0.05),
    exitOffsetX: -1.7,
    cameraDistance: 6.9,
    cameraHeight: 2.35,
    canFly: false,
    baseHoverHeight: 0,
  },
  sports_bike: {
    type: 'sports_bike',
    label: 'Black Sports Bike',
    category: 'bike',
    maxSpeed: 29,
    reverseSpeed: 5,
    accel: 20,
    brakeDecel: 26,
    turnSpeed: 2.55,
    wheelRadius: 0.34,
    collisionRadius: 0.82,
    seatOffset: new THREE.Vector3(0, 0.34, -0.16),
    passengerSeatOffset: new THREE.Vector3(0, 0.44, -0.62),
    exitOffsetX: -1.35,
    cameraDistance: 5.8,
    cameraHeight: 2.1,
    canFly: false,
    baseHoverHeight: 0,
  },
  scorpio: {
    type: 'scorpio',
    label: 'Black Scorpio SUV',
    category: 'car',
    maxSpeed: 24,
    reverseSpeed: 9,
    accel: 15.5,
    brakeDecel: 24,
    turnSpeed: 2.0,
    wheelRadius: 0.43,
    collisionRadius: 1.55,
    seatOffset: new THREE.Vector3(-0.44, 0.48, -0.12),
    passengerSeatOffset: new THREE.Vector3(0.44, 0.48, -0.12),
    exitOffsetX: -1.95,
    cameraDistance: 7.9,
    cameraHeight: 2.75,
    canFly: false,
    baseHoverHeight: 0,
  },
  ghost_bike: {
    type: 'ghost_bike',
    label: 'Ghost Rider Bike',
    category: 'bike',
    maxSpeed: 33,
    reverseSpeed: 6,
    accel: 23,
    brakeDecel: 28,
    turnSpeed: 2.45,
    wheelRadius: 0.37,
    collisionRadius: 0.9,
    seatOffset: new THREE.Vector3(0, 0.3, -0.22),
    passengerSeatOffset: new THREE.Vector3(0, 0.38, -0.68),
    exitOffsetX: -1.45,
    cameraDistance: 6.2,
    cameraHeight: 2.15,
    canFly: false,
    baseHoverHeight: 0,
  },
  hover_bike: {
    type: 'hover_bike',
    label: 'Flying Hover-Bike',
    category: 'hoverbike',
    maxSpeed: 34,
    reverseSpeed: 10,
    accel: 24,
    brakeDecel: 24,
    turnSpeed: 2.5,
    wheelRadius: 0.35,
    collisionRadius: 0.95,
    seatOffset: new THREE.Vector3(0, 0.42, -0.15),
    passengerSeatOffset: new THREE.Vector3(0, 0.5, -0.62),
    exitOffsetX: -1.5,
    cameraDistance: 6.5,
    cameraHeight: 2.25,
    canFly: true,
    baseHoverHeight: 0.65,
  },
  auto_rickshaw: {
    type: 'auto_rickshaw',
    label: 'Desi Auto-Rickshaw',
    category: 'car',
    maxSpeed: 19,
    reverseSpeed: 7,
    accel: 13.5,
    brakeDecel: 21,
    turnSpeed: 2.65,
    wheelRadius: 0.28,
    collisionRadius: 1.15,
    seatOffset: new THREE.Vector3(0, 0.38, 0.32),
    passengerSeatOffset: new THREE.Vector3(0, 0.4, -0.58),
    exitOffsetX: -1.5,
    cameraDistance: 6.4,
    cameraHeight: 2.25,
    canFly: false,
    baseHoverHeight: 0,
  },
  helicopter: {
    type: 'helicopter',
    label: 'City Chopper',
    category: 'hoverbike',
    maxSpeed: 36,
    reverseSpeed: 12,
    accel: 22,
    brakeDecel: 22,
    turnSpeed: 2.1,
    wheelRadius: 0.3,
    collisionRadius: 1.85,
    seatOffset: new THREE.Vector3(-0.38, 0.52, 0.42),
    passengerSeatOffset: new THREE.Vector3(0.38, 0.52, 0.42),
    exitOffsetX: -2.2,
    cameraDistance: 10.5,
    cameraHeight: 3.4,
    canFly: true,
    baseHoverHeight: 0.2,
  },
};

export class DriveableVehicle {
  public readonly id: string;
  public readonly config: VehicleConfig;
  public readonly root: THREE.Group;
  public readonly bodyPivot: THREE.Group;
  public readonly seatMount: THREE.Group;
  public readonly passengerSeatMount: THREE.Group;

  // Dynamic physics state
  public readonly position = new THREE.Vector3();
  public yaw = 0;
  public speed = 0; // Forward/reverse signed speed along heading
  public verticalVelocity = 0;
  public isGrounded = true;
  public steerAngle = 0;
  public hoverAltitude = 0; // Extra vertical altitude for hover-bike
  public pitch = 0;
  public roll = 0;
  public health = 100;
  public readonly maxHealth = 100;
  public damageCooldown = 0;

  // Animated sub-parts & customizable body paint
  private readonly spinWheels: THREE.Object3D[] = [];
  private readonly steerPivots: THREE.Object3D[] = [];
  private readonly glowMeshes: THREE.Mesh[] = [];
  private readonly rotorBlades: THREE.Object3D[] = [];
  private readonly primaryPaintMaterials: THREE.MeshStandardMaterial[] = [];
  private paintColorIdx = 0;
  private readonly shadowMesh: THREE.Mesh;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(
    id: string,
    type: VehicleType,
    x: number,
    y: number,
    z: number,
    yaw: number,
    textures: GameTextureSet,
  ) {
    this.id = id;
    this.config = VEHICLE_CONFIGS[type];
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.seatMount = new THREE.Group();
    this.seatMount.position.copy(this.config.seatOffset);
    this.bodyPivot.add(this.seatMount);

    this.passengerSeatMount = new THREE.Group();
    this.passengerSeatMount.position.copy(this.config.passengerSeatOffset);
    this.bodyPivot.add(this.passengerSeatMount);

    this.position.set(x, y, z);
    this.yaw = yaw;
    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;

    // Grounded soft contact shadow
    const shadowW = this.config.category === 'car' ? 2.55 : 1.35;
    const shadowL = this.config.category === 'car' ? 4.65 : 2.65;
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    );
    this.shadowMesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(shadowW, shadowL)), shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    this.root.add(this.shadowMesh);

    if (type === 'thar') this.buildTharJeep();
    else if (type === 'blue_moto') this.buildSportsBike(0x1d4ed8, 0x38bdf8);
    else if (type === 'yellow_sedan') this.buildSedanOrHatchback('sedan', 0xeab308);
    else if (type === 'blue_hatchback') this.buildSedanOrHatchback('hatchback', 0x2563eb);
    else if (type === 'sports_bike') this.buildSportsBike(0x151921, 0xe11d48);
    else if (type === 'scorpio') this.buildScorpioSuv();
    else if (type === 'ghost_bike') this.buildGhostRiderBike();
    else if (type === 'auto_rickshaw') this.buildAutoRickshawVehicle();
    else if (type === 'helicopter') this.buildHelicopter();
    else this.buildHoverBike();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private createSpokedWheel(
    radius: number,
    width: number,
    rimColor: number,
    fiery = false,
  ): THREE.Group {
    const wheelGroup = new THREE.Group();

    const tireMat = this.trackMat(
      fiery
        ? new THREE.MeshStandardMaterial({
            color: 0x3b1205,
            emissive: 0xff5a00,
            emissiveIntensity: 1.35,
            roughness: 0.35,
          })
        : new THREE.MeshStandardMaterial({
            color: 0x181b20,
            roughness: 0.88,
            metalness: 0.05,
          }),
    );
    const rimMat = this.trackMat(
      fiery
        ? new THREE.MeshStandardMaterial({
            color: 0xffc13b,
            emissive: 0xff7b00,
            emissiveIntensity: 1.6,
            roughness: 0.2,
            metalness: 0.6,
          })
        : new THREE.MeshStandardMaterial({
            color: rimColor,
            roughness: 0.26,
            metalness: 0.85,
          }),
    );

    // Outer tire cylinder oriented along X axis (axle)
    const tireGeo = this.trackGeo(new THREE.CylinderGeometry(radius, radius, width, 20));
    tireGeo.rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    wheelGroup.add(tire);

    // Inner alloy rim drum
    const rimGeo = this.trackGeo(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 16));
    rimGeo.rotateZ(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wheelGroup.add(rim);

    // 5 visible spokes so wheel spin is crystal clear!
    const spokeGeo = this.trackGeo(new THREE.BoxGeometry(width + 0.025, radius * 1.12, 0.048));
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.rotation.x = (i * Math.PI) / 3;
      wheelGroup.add(spoke);
    }

    // Center hubcap
    const hubGeo = this.trackGeo(new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.04, 12));
    hubGeo.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    wheelGroup.add(hub);

    // Glowing fiery outer flame aura ring for Ghost Rider bike
    if (fiery) {
      const flameMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff8c1a,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        }),
      );
      const flameRing = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(radius + 0.045, 0.06, 8, 22)),
        flameMat,
      );
      flameRing.rotation.y = Math.PI / 2;
      wheelGroup.add(flameRing);
      this.glowMeshes.push(flameRing);
    }

    return wheelGroup;
  }

  // =========================================================================
  // 1. RED OPEN-TOP 4x4 THAR-STYLE JEEP
  // =========================================================================
  private buildTharJeep(): void {
    const redPaint = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xcc1d26,
        roughness: 0.24,
        metalness: 0.22,
        clearcoat: 0.92,
        clearcoatRoughness: 0.12,
      }),
    );
    this.primaryPaintMaterials.push(redPaint);
    const matteBlack = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.78, metalness: 0.18 }),
    );
    const leatherMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x26211f, roughness: 0.7, metalness: 0.04 }),
    );
    const glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9ec5e6,
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: 0.45,
        clearcoat: 1.0,
      }),
    );
    const headLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff3c4,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    );
    const tailLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0xef4444,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      }),
    );

    // Lower chassis frame
    const chassis = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.76, 0.24, 3.85)), matteBlack);
    chassis.position.set(0, 0.46, 0);
    chassis.castShadow = true;
    this.bodyPivot.add(chassis);

    // Sculpted front hood (bonnet) + side body tubs (open-top cabin!)
    const hood = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.56, 0.56, 1.48)), redPaint);
    hood.position.set(0, 0.86, 1.18);
    hood.castShadow = true;
    hood.receiveShadow = true;
    this.bodyPivot.add(hood);

    // Left & right body sides flanking the open cabin
    const sideGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.62, 2.38));
    const leftSide = new THREE.Mesh(sideGeo, redPaint);
    leftSide.position.set(-0.84, 0.88, -0.72);
    leftSide.castShadow = true;
    const rightSide = new THREE.Mesh(sideGeo, redPaint);
    rightSide.position.set(0.84, 0.88, -0.72);
    rightSide.castShadow = true;
    this.bodyPivot.add(leftSide, rightSide);

    // Rear tailgate + cabin floor
    const tailgate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.86, 0.64, 0.18)), redPaint);
    tailgate.position.set(0, 0.88, -1.86);
    tailgate.castShadow = true;
    const floorPan = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.66, 0.12, 2.3)), matteBlack);
    floorPan.position.set(0, 0.58, -0.68);
    this.bodyPivot.add(tailgate, floorPan);

    // Iconic 7-slot matte black front grille + twin round LED headlights
    const grilleBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.52, 0.52, 0.12)), redPaint);
    grilleBase.position.set(0, 0.86, 1.92);
    this.bodyPivot.add(grilleBase);
    for (let i = -3; i <= 3; i++) {
      const slot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.08, 0.34, 0.14)), matteBlack);
      slot.position.set(i * 0.135, 0.86, 1.94);
      this.bodyPivot.add(slot);
    }
    const hlGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14));
    hlGeo.rotateX(Math.PI / 2);
    [-0.58, 0.58].forEach((hx) => {
      const hl = new THREE.Mesh(hlGeo, headLightMat);
      hl.position.set(hx, 0.88, 1.96);
      this.bodyPivot.add(hl);
    });

    // Rugged off-road bumpers + flared black wheel fenders
    const frontBumper = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.98, 0.24, 0.34)), matteBlack);
    frontBumper.position.set(0, 0.52, 2.02);
    frontBumper.castShadow = true;
    const rearBumper = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.98, 0.24, 0.28)), matteBlack);
    rearBumper.position.set(0, 0.52, -2.02);
    this.bodyPivot.add(frontBumper, rearBumper);

    const fenderGeo = this.trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.92));
    [
      [-0.92, 1.24],
      [0.92, 1.24],
      [-0.92, -1.24],
      [0.92, -1.24],
    ].forEach(([fx, fz]) => {
      const f = new THREE.Mesh(fenderGeo, matteBlack);
      f.position.set(fx, 0.94, fz);
      f.castShadow = true;
      this.bodyPivot.add(f);
    });

    // Tail lamps
    [-0.78, 0.78].forEach((tx) => {
      const tl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.28, 0.1)), tailLightMat);
      tl.position.set(tx, 0.9, -1.96);
      this.bodyPivot.add(tl);
    });

    // Steep windshield frame + tinted glass + open-top matte black tubular roll-cage
    const wsFrameL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.1, 0.72, 0.1)), redPaint);
    wsFrameL.position.set(-0.82, 1.46, 0.42);
    wsFrameL.rotation.x = -0.22;
    const wsFrameR = wsFrameL.clone();
    wsFrameR.position.x = 0.82;
    const wsTop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.74, 0.1, 0.1)), redPaint);
    wsTop.position.set(0, 1.8, 0.34);
    const wsPane = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.56, 0.62, 0.04)), glassMat);
    wsPane.position.set(0, 1.46, 0.42);
    wsPane.rotation.x = -0.22;
    this.bodyPivot.add(wsFrameL, wsFrameR, wsTop, wsPane);

    // Open-top roll-cage bars
    const barGeo = this.trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 1.95, 8));
    barGeo.rotateX(Math.PI / 2);
    [-0.78, 0.78].forEach((rx) => {
      const topRail = new THREE.Mesh(barGeo, matteBlack);
      topRail.position.set(rx, 1.8, -0.64);
      this.bodyPivot.add(topRail);

      const midPost = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.9, 8)), matteBlack);
      midPost.position.set(rx, 1.36, -0.58);
      this.bodyPivot.add(midPost);

      const rearPost = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.96, 8)), matteBlack);
      rearPost.position.set(rx, 1.36, -1.62);
      rearPost.rotation.x = 0.25;
      this.bodyPivot.add(rearPost);
    });
    const crossBar = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.56, 8)), matteBlack);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, 1.8, -0.58);
    this.bodyPivot.add(crossBar);

    // Interior dashboard, Indian RHD steering wheel (-X), and twin leather seats
    const dash = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.58, 0.34, 0.4)), matteBlack);
    dash.position.set(0, 1.02, 0.36);
    this.bodyPivot.add(dash);

    const steeringWheel = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.18, 0.025, 8, 16)), matteBlack);
    steeringWheel.position.set(-0.42, 1.12, 0.14);
    steeringWheel.rotation.x = 0.45;
    this.bodyPivot.add(steeringWheel);

    [-0.42, 0.42].forEach((sx) => {
      const seatBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.56, 0.16, 0.56)), leatherMat);
      seatBase.position.set(sx, 0.72, -0.18);
      const seatBack = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.56, 0.68, 0.14)), leatherMat);
      seatBack.position.set(sx, 1.08, -0.44);
      seatBack.rotation.x = -0.14;
      this.bodyPivot.add(seatBase, seatBack);
    });

    // Rear tailgate mounted spare off-road wheel!
    const spareWheel = this.createSpokedWheel(0.41, 0.26, 0x3a404a);
    spareWheel.rotation.y = Math.PI / 2;
    spareWheel.position.set(0, 1.02, -2.08);
    this.bodyPivot.add(spareWheel);

    // 4 Oversized Off-Road Rotating Wheels (Front pair have steering pivots)
    const wheelCoords: Array<[number, number, boolean]> = [
      [-0.96, 1.24, true],
      [0.96, 1.24, true],
      [-0.96, -1.24, false],
      [0.96, -1.24, false],
    ];
    wheelCoords.forEach(([wx, wz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(wx, 0.44, wz);
      const wheel = this.createSpokedWheel(0.44, 0.32, 0x3b424d);
      pivot.add(wheel);
      this.bodyPivot.add(pivot);
      this.spinWheels.push(wheel);
      if (isFront) this.steerPivots.push(pivot);
    });
  }

  // =========================================================================
  // 2. SPORTS BIKE / BLUE MOTORCYCLE
  // =========================================================================
  private buildSportsBike(bodyHex = 0x151921, accentHex = 0xe11d48): void {
    const obsidianGloss = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: bodyHex,
        roughness: 0.18,
        metalness: 0.42,
        clearcoat: 0.96,
        clearcoatRoughness: 0.08,
      }),
    );
    this.primaryPaintMaterials.push(obsidianGloss);
    const matteCarbon = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x252b34, roughness: 0.62, metalness: 0.35 }),
    );
    const crimsonAccent = this.trackMat(
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.32, metalness: 0.4 }),
    );
    const chromeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.94 }),
    );
    const headlightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 1.4,
      }),
    );
    const tailMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.1,
      }),
    );

    // Sculpted aerodynamic fairing & engine core
    const engineCore = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.95)), matteCarbon);
    engineCore.position.set(0, 0.56, 0.04);
    engineCore.castShadow = true;
    this.bodyPivot.add(engineCore);

    // Muscular curved fuel tank
    const tank = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.22, 0.42, 8, 14)), obsidianGloss);
    tank.rotation.x = Math.PI / 2 - 0.15;
    tank.scale.set(1.15, 1.0, 0.82);
    tank.position.set(0, 0.86, 0.18);
    tank.castShadow = true;
    this.bodyPivot.add(tank);

    // Crimson racing stripe along side fairings
    const fairingGeo = this.trackGeo(new THREE.BoxGeometry(0.48, 0.38, 0.85));
    const frontFairing = new THREE.Mesh(fairingGeo, obsidianGloss);
    frontFairing.position.set(0, 0.72, 0.45);
    frontFairing.rotation.x = 0.24;
    frontFairing.castShadow = true;
    this.bodyPivot.add(frontFairing);

    const stripe = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.51, 0.06, 0.72)), crimsonAccent);
    stripe.position.set(0, 0.78, 0.36);
    stripe.rotation.x = 0.2;
    this.bodyPivot.add(stripe);

    // Stepped sport saddle + upswept tail cowl + tail LED
    const saddle = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.16, 0.48, 6, 12)), matteCarbon);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.05, 1.0, 0.52);
    saddle.position.set(0, 0.78, -0.32);
    const tailCowl = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.18, 0.65, 10)), obsidianGloss);
    tailCowl.rotation.x = -Math.PI / 2 - 0.25;
    tailCowl.scale.set(1.0, 1.0, 0.65);
    tailCowl.position.set(0, 0.94, -0.78);
    tailCowl.castShadow = true;
    const tailLight = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 0.06, 0.08)), tailMat);
    tailLight.position.set(0, 0.98, -1.06);
    this.bodyPivot.add(saddle, tailCowl, tailLight);

    // Angled silver sports exhaust pipe
    const exhaust = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.055, 0.072, 0.76, 12)), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.28;
    exhaust.position.set(0.24, 0.48, -0.58);
    exhaust.castShadow = true;
    this.bodyPivot.add(exhaust);

    // Rear swingarm + rear wheel
    const swingarm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.75)), matteCarbon);
    swingarm.position.set(0, 0.36, -0.42);
    this.bodyPivot.add(swingarm);

    const rearWheel = this.createSpokedWheel(0.34, 0.22, 0xe11d48);
    rearWheel.position.set(0, 0.34, -0.76);
    this.bodyPivot.add(rearWheel);
    this.spinWheels.push(rearWheel);

    // Steerable Front Fork Assembly (Headlight cowl, windscreen, forks, handlebars, front wheel)
    const frontSteer = new THREE.Group();
    frontSteer.position.set(0, 0.74, 0.64);
    this.bodyPivot.add(frontSteer);
    this.steerPivots.push(frontSteer);

    const forkGeo = this.trackGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.78, 10));
    [-0.12, 0.12].forEach((fx) => {
      const fork = new THREE.Mesh(forkGeo, chromeMat);
      fork.position.set(fx, -0.1, 0.08);
      fork.rotation.x = -0.34;
      frontSteer.add(fork);
    });

    const noseCowl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.34, 0.26, 0.38)), obsidianGloss);
    noseCowl.position.set(0, 0.18, 0.16);
    noseCowl.rotation.x = 0.28;
    const screen = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.28, 0.24, 0.04)),
      this.trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, transparent: true, opacity: 0.7 })),
    );
    screen.position.set(0, 0.36, 0.14);
    screen.rotation.x = -0.58;
    const hl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.26, 0.08, 0.06)), headlightMat);
    hl.position.set(0, 0.15, 0.36);

    const handleBar = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 10)), matteCarbon);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 0.24, -0.02);
    frontSteer.add(noseCowl, screen, hl, handleBar);

    const frontWheel = this.createSpokedWheel(0.34, 0.16, accentHex);
    frontWheel.position.set(0, -0.4, 0.22);
    frontSteer.add(frontWheel);
    this.spinWheels.push(frontWheel);
  }

  // =========================================================================
  // 2B. YELLOW SEDAN & BLUE HATCHBACK
  // =========================================================================
  private buildSedanOrHatchback(variant: 'sedan' | 'hatchback', paintHex: number): void {
    const bodyPaint = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: paintHex,
        roughness: 0.22,
        metalness: 0.28,
        clearcoat: 0.94,
        clearcoatRoughness: 0.1,
      }),
    );
    this.primaryPaintMaterials.push(bodyPaint);
    const trimMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.72, metalness: 0.2 }),
    );
    const chromeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 }),
    );
    const glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        roughness: 0.1,
        metalness: 0.18,
        transparent: true,
        opacity: 0.72,
        clearcoat: 1.0,
      }),
    );
    const headLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 1.3 }),
    );
    const tailLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 1.0 }),
    );

    const isSedan = variant === 'sedan';
    const bodyLen = isSedan ? 4.25 : 3.65;
    const bodyW = isSedan ? 1.82 : 1.74;

    const lowerBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(bodyW, 0.62, bodyLen)), bodyPaint);
    lowerBody.position.set(0, 0.62, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    this.bodyPivot.add(lowerBody);

    const frontBumper = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(bodyW + 0.04, 0.22, 0.22)), trimMat);
    frontBumper.position.set(0, 0.42, bodyLen * 0.5 + 0.02);
    const rearBumper = frontBumper.clone();
    rearBumper.position.z = -bodyLen * 0.5 - 0.02;
    this.bodyPivot.add(frontBumper, rearBumper);

    const cabinLen = isSedan ? 2.15 : 2.18;
    const cabinZ = isSedan ? -0.18 : -0.44;
    const cabin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(bodyW - 0.18, 0.56, cabinLen)), glassMat);
    cabin.position.set(0, 1.2, cabinZ);
    cabin.castShadow = true;
    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(bodyW - 0.22, 0.08, cabinLen - 0.16)), bodyPaint);
    roof.position.set(0, 1.5, cabinZ);
    roof.castShadow = true;
    this.bodyPivot.add(cabin, roof);

    // Front grille + headlights + taillights
    const grille = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.84, 0.2, 0.08)), chromeMat);
    grille.position.set(0, 0.64, bodyLen * 0.5 + 0.02);
    this.bodyPivot.add(grille);

    [-0.64, 0.64].forEach((lx) => {
      const hl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.08)), headLightMat);
      hl.position.set(lx, 0.68, bodyLen * 0.5 + 0.02);
      const tl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.08)), tailLightMat);
      tl.position.set(lx, 0.72, -bodyLen * 0.5 - 0.02);
      this.bodyPivot.add(hl, tl);
    });

    const wheelZ = isSedan ? 1.32 : 1.12;
    const wheelR = isSedan ? 0.36 : 0.34;
    const wheelCoords: Array<[number, number, boolean]> = [
      [-(bodyW * 0.5 - 0.02), wheelZ, true],
      [bodyW * 0.5 - 0.02, wheelZ, true],
      [-(bodyW * 0.5 - 0.02), -wheelZ, false],
      [bodyW * 0.5 - 0.02, -wheelZ, false],
    ];
    wheelCoords.forEach(([wx, wz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wheelR, wz);
      const wheel = this.createSpokedWheel(wheelR, 0.24, 0xdbe3ee);
      pivot.add(wheel);
      this.bodyPivot.add(pivot);
      this.spinWheels.push(wheel);
      if (isFront) this.steerPivots.push(pivot);
    });
  }

  // =========================================================================
  // 3. BLACK SCORPIO SUV (Cheat Code 3333)
  // =========================================================================
  private buildScorpioSuv(): void {
    const blackGloss = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x11151c,
        roughness: 0.16,
        metalness: 0.35,
        clearcoat: 0.98,
        clearcoatRoughness: 0.08,
      }),
    );
    this.primaryPaintMaterials.push(blackGloss);
    const chromeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe5ebf2, roughness: 0.16, metalness: 0.94 }),
    );
    const darkTintGlass = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0.65,
        clearcoat: 1.0,
      }),
    );
    const headLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf0f9ff,
        emissiveIntensity: 1.35,
      }),
    );
    const tailLightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0xef4444,
        emissiveIntensity: 1.0,
      }),
    );

    // Muscular SUV lower body & high hood
    const lowerBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.98, 0.78, 4.45)), blackGloss);
    lowerBody.position.set(0, 0.86, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    this.bodyPivot.add(lowerBody);

    // Signature Scorpio hood power bulge / air scoop
    const hoodScoop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.82)), blackGloss);
    hoodScoop.position.set(0, 1.3, 1.48);
    this.bodyPivot.add(hoodScoop);

    // Tall commanding greenhouse cabin + tinted windows
    const cabin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.86, 0.74, 2.75)), darkTintGlass);
    cabin.position.set(0, 1.6, -0.52);
    cabin.castShadow = true;
    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.88, 0.12, 2.8)), blackGloss);
    roof.position.set(0, 1.98, -0.52);
    roof.castShadow = true;
    this.bodyPivot.add(cabin, roof);

    // Chrome roof rails + chrome side footsteps
    const railGeo = this.trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 2.4, 8));
    railGeo.rotateX(Math.PI / 2);
    [-0.78, 0.78].forEach((rx) => {
      const rail = new THREE.Mesh(railGeo, chromeMat);
      rail.position.set(rx, 2.08, -0.54);
      this.bodyPivot.add(rail);

      const step = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.24, 0.07, 2.15)), chromeMat);
      step.position.set(rx > 0 ? 1.06 : -1.06, 0.42, -0.15);
      this.bodyPivot.add(step);
    });

    // Bold 6-slot chrome front grille + twin wide projector LED headlamps
    for (let i = -2.5; i <= 2.5; i += 1) {
      const slat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.08)), chromeMat);
      slat.position.set(i * 0.16, 0.96, 2.24);
      this.bodyPivot.add(slat);
    }
    [-0.72, 0.72].forEach((hx) => {
      const hl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.36, 0.22, 0.08)), headLightMat);
      hl.position.set(hx, 0.98, 2.24);
      this.bodyPivot.add(hl);
    });

    // Iconic tall vertical Scorpio rear tail-lamp pillars
    [-0.86, 0.86].forEach((tx) => {
      const tl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 0.88, 0.08)), tailLightMat);
      tl.position.set(tx, 1.32, -2.24);
      this.bodyPivot.add(tl);
    });

    // 4 Large Chrome-Alloy Wheels
    const wheelCoords: Array<[number, number, boolean]> = [
      [-1.0, 1.36, true],
      [1.0, 1.36, true],
      [-1.0, -1.36, false],
      [1.0, -1.36, false],
    ];
    wheelCoords.forEach(([wx, wz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(wx, 0.43, wz);
      const wheel = this.createSpokedWheel(0.43, 0.3, 0xdbe3ee);
      pivot.add(wheel);
      this.bodyPivot.add(pivot);
      this.spinWheels.push(wheel);
      if (isFront) this.steerPivots.push(pivot);
    });
  }

  // =========================================================================
  // 4. GLOWING GHOST RIDER HEAVY BIKE (Cheat Code 5555)
  // =========================================================================
  private buildGhostRiderBike(): void {
    const charredIron = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1a1516, roughness: 0.45, metalness: 0.78 }),
    );
    this.primaryPaintMaterials.push(charredIron);
    const fireEmissive = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffa726,
        emissive: 0xff4500,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
    );
    const chromeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd4dbe4, roughness: 0.18, metalness: 0.92 }),
    );

    // Heavy low-slung chopper frame + glowing magma engine core
    const chassis = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.48, 0.46, 1.35)), charredIron);
    chassis.position.set(0, 0.56, -0.05);
    chassis.castShadow = true;
    this.bodyPivot.add(chassis);

    const magmaCore = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.22, 14, 12)), fireEmissive);
    magmaCore.scale.set(1.25, 0.9, 1.4);
    magmaCore.position.set(0, 0.58, 0.08);
    this.bodyPivot.add(magmaCore);
    this.glowMeshes.push(magmaCore);

    // Sculpted cruiser teardrop fuel tank + low saddle
    const tank = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.22, 0.52, 8, 14)), charredIron);
    tank.rotation.x = Math.PI / 2 - 0.12;
    tank.scale.set(1.22, 1.0, 0.84);
    tank.position.set(0, 0.9, 0.24);
    tank.castShadow = true;
    this.bodyPivot.add(tank);

    const saddle = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.18, 0.46, 6, 12)), charredIron);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.12, 1.0, 0.5);
    saddle.position.set(0, 0.72, -0.36);
    this.bodyPivot.add(saddle);

    // Twin heavy chrome exhaust pipes with fiery glowing tips
    [-0.28, 0.28].forEach((ex) => {
      const pipe = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.052, 0.068, 1.25, 10)), chromeMat);
      pipe.rotation.x = Math.PI / 2 - 0.08;
      pipe.position.set(ex, 0.42, -0.45);
      pipe.castShadow = true;
      const flameTip = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.075, 0.28, 8)), fireEmissive);
      flameTip.rotation.x = -Math.PI / 2;
      flameTip.position.set(ex, 0.48, -1.18);
      this.bodyPivot.add(pipe, flameTip);
      this.glowMeshes.push(flameTip);
    });

    // Blazing Rear Heavy Wheel
    const rearWheel = this.createSpokedWheel(0.37, 0.28, 0xff9800, true);
    rearWheel.position.set(0, 0.37, -0.92);
    this.bodyPivot.add(rearWheel);
    this.spinWheels.push(rearWheel);

    // Long Raked Chopper Front Fork + Glowing Fiery Headlight Cowl + Wide Cruiser Handlebars
    const frontSteer = new THREE.Group();
    frontSteer.position.set(0, 0.88, 0.66);
    this.bodyPivot.add(frontSteer);
    this.steerPivots.push(frontSteer);

    const forkGeo = this.trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 1.05, 10));
    [-0.14, 0.14].forEach((fx) => {
      const fork = new THREE.Mesh(forkGeo, chromeMat);
      fork.position.set(fx, -0.18, 0.22);
      fork.rotation.x = -0.52;
      frontSteer.add(fork);
    });

    // Skull-inspired fiery chrome headlight shroud
    const cowl = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.22, 1)), charredIron);
    cowl.scale.set(0.95, 1.1, 1.15);
    cowl.position.set(0, 0.12, 0.28);
    const fireHeadlamp = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), fireEmissive);
    fireHeadlamp.position.set(0, 0.12, 0.44);
    this.glowMeshes.push(fireHeadlamp);

    const cruiserBar = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 10)), chromeMat);
    cruiserBar.rotation.z = Math.PI / 2;
    cruiserBar.position.set(0, 0.28, -0.02);
    frontSteer.add(cowl, fireHeadlamp, cruiserBar);

    const frontWheel = this.createSpokedWheel(0.37, 0.2, 0xff9800, true);
    frontWheel.position.set(0, -0.51, 0.48);
    frontSteer.add(frontWheel);
    this.spinWheels.push(frontWheel);
  }

  // =========================================================================
  // 5. FLYING HOVER-BIKE (Cheat Code 9000)
  // =========================================================================
  private buildHoverBike(): void {
    const pearlShell = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf2f8,
        roughness: 0.18,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
    );
    this.primaryPaintMaterials.push(pearlShell);
    const carbonMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x18202b, roughness: 0.55, metalness: 0.5 }),
    );
    const cyanGlow = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      }),
    );

    // Sleek sculpted hover-cycle fuselage
    const hull = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.28, 1.55, 10, 18)), pearlShell);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.12, 1.0, 0.72);
    hull.position.set(0, 0.62, 0.05);
    hull.castShadow = true;
    this.bodyPivot.add(hull);

    // Swept aerodynamic side winglets with glowing cyan edge rails
    const wingGeo = this.trackGeo(new THREE.BoxGeometry(1.45, 0.07, 0.58));
    const wing = new THREE.Mesh(wingGeo, carbonMat);
    wing.position.set(0, 0.54, 0.12);
    wing.castShadow = true;
    this.bodyPivot.add(wing);

    const cyanTrim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.5, 0.035, 0.08)), cyanGlow);
    cyanTrim.position.set(0, 0.55, 0.42);
    this.bodyPivot.add(cyanTrim);
    this.glowMeshes.push(cyanTrim);

    // Rider saddle + front aero cowl + handlebars
    const saddle = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.18, 0.5, 6, 12)), carbonMat);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.0, 1.0, 0.5);
    saddle.position.set(0, 0.84, -0.2);
    this.bodyPivot.add(saddle);

    const handlePivot = new THREE.Group();
    handlePivot.position.set(0, 0.94, 0.52);
    const bars = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.76, 10)), carbonMat);
    bars.rotation.z = Math.PI / 2;
    handlePivot.add(bars);
    this.bodyPivot.add(handlePivot);
    this.steerPivots.push(handlePivot);

    // Front & Rear Anti-Gravity Plasma Hover Rings (oriented horizontally!)
    const ringGeo = this.trackGeo(new THREE.TorusGeometry(0.32, 0.06, 10, 24));
    const housingGeo = this.trackGeo(new THREE.CylinderGeometry(0.42, 0.36, 0.16, 20));
    [0.88, -0.82].forEach((tz) => {
      const pod = new THREE.Mesh(housingGeo, carbonMat);
      pod.position.set(0, 0.36, tz);
      const plasmaRing = new THREE.Mesh(ringGeo, cyanGlow);
      plasmaRing.rotation.x = Math.PI / 2;
      plasmaRing.position.set(0, 0.28, tz);
      this.bodyPivot.add(pod, plasmaRing);
      this.glowMeshes.push(plasmaRing);
    });

    // Rear plasma jet thruster nozzle
    const rearJet = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.16, 0.38, 14)), cyanGlow);
    rearJet.rotation.x = -Math.PI / 2;
    rearJet.position.set(0, 0.62, -1.12);
    this.bodyPivot.add(rearJet);
    this.glowMeshes.push(rearJet);
  }

  // =========================================================================
  // 6. DRIVEABLE INDIAN AUTO-RICKSHAW (Cheat Code 7777)
  // =========================================================================
  private buildAutoRickshawVehicle(): void {
    const greenMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.28, metalness: 0.22, clearcoat: 0.75 }),
    );
    this.primaryPaintMaterials.push(greenMat);
    const yellowMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.14, clearcoat: 0.7 }),
    );
    const darkMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.75 }));
    const glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45, roughness: 0.1 }),
    );
    const lampMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 1.4 }),
    );

    const floor = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.32, 0.14, 2.35)), darkMat);
    floor.position.set(0, 0.34, -0.05);
    const frontCowl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.26, 0.66, 0.72)), greenMat);
    frontCowl.position.set(0, 0.68, 0.96);
    frontCowl.castShadow = true;
    const rearTub = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.34, 0.62, 1.05)), greenMat);
    rearTub.position.set(0, 0.66, -0.76);
    rearTub.castShadow = true;
    const rearSeat = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.16, 0.18, 0.56)), darkMat);
    rearSeat.position.set(0, 0.68, -0.62);
    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.36, 0.22, 2.28)), yellowMat);
    roof.position.set(0, 1.88, -0.04);
    roof.castShadow = true;
    const rearPanel = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.32, 0.92, 0.14)), yellowMat);
    rearPanel.position.set(0, 1.38, -1.2);
    const windshield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.12, 0.64, 0.06)), glassMat);
    windshield.position.set(0, 1.32, 1.12);
    windshield.rotation.x = -0.18;
    const headlight = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12)), lampMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.72, 1.34);
    this.bodyPivot.add(floor, frontCowl, rearTub, rearSeat, roof, rearPanel, windshield, headlight);

    // 4 Canopy support posts
    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.0, 8));
    [
      [-0.6, 0.98],
      [0.6, 0.98],
      [-0.6, -1.1],
      [0.6, -1.1],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, darkMat);
      p.position.set(px, 1.4, pz);
      this.bodyPivot.add(p);
    });

    // Front steerable wheel + 2 rear wheels
    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, 0.28, 1.08);
    const fw = this.createSpokedWheel(0.28, 0.18, 0xd1d5db);
    frontPivot.add(fw);
    this.bodyPivot.add(frontPivot);
    this.steerPivots.push(frontPivot);
    this.spinWheels.push(fw);

    [-0.62, 0.62].forEach((wx) => {
      const rw = this.createSpokedWheel(0.28, 0.18, 0xd1d5db);
      rw.position.set(wx, 0.28, -0.82);
      this.bodyPivot.add(rw);
      this.spinWheels.push(rw);
    });
  }

  // =========================================================================
  // 7. FLYING HELICOPTER / CHOPPER (Cheat Code 8888)
  // =========================================================================
  private buildHelicopter(): void {
    const cobaltPaint = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.2, metalness: 0.35, clearcoat: 0.95 }),
    );
    this.primaryPaintMaterials.push(cobaltPaint);
    const whiteTrim = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
    const darkMetal = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 }));
    const canopyGlass = this.trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1 }),
    );

    // Sculpted cockpit fuselage
    const hull = new THREE.Mesh(this.trackGeo(new THREE.CapsuleGeometry(0.95, 1.5, 10, 18)), cobaltPaint);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(0.96, 1.0, 0.82);
    hull.position.set(0, 1.18, 0.25);
    hull.castShadow = true;
    const stripe = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.86, 0.18, 1.85)), whiteTrim);
    stripe.position.set(0, 1.02, 0.22);
    const noseGlass = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.88, 16, 12)), canopyGlass);
    noseGlass.scale.set(0.96, 0.78, 1.05);
    noseGlass.position.set(0, 1.32, 1.02);
    this.bodyPivot.add(hull, stripe, noseGlass);

    // Tail boom + vertical tail fin + spinning tail rotor
    const tailBoom = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.16, 0.34, 3.6, 12)), cobaltPaint);
    tailBoom.rotation.x = Math.PI / 2;
    tailBoom.position.set(0, 1.25, -2.55);
    tailBoom.castShadow = true;
    const tailFin = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 1.15, 0.65)), whiteTrim);
    tailFin.position.set(0, 1.55, -4.25);
    this.bodyPivot.add(tailBoom, tailFin);

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.18, 1.58, -4.25);
    const tBlade1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.92, 0.12)), darkMetal);
    const tBlade2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.05, 0.12, 0.92)), darkMetal);
    tailRotor.add(tBlade1, tBlade2);
    this.bodyPivot.add(tailRotor);
    this.rotorBlades.push(tailRotor);

    // Landing skids
    const skidGeo = this.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 8));
    skidGeo.rotateX(Math.PI / 2);
    [-0.95, 0.95].forEach((sx) => {
      const skid = new THREE.Mesh(skidGeo, darkMetal);
      skid.position.set(sx, 0.1, 0.25);
      const strutF = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.68, 6)), darkMetal);
      strutF.position.set(sx * 0.82, 0.42, 0.85);
      strutF.rotation.z = sx > 0 ? 0.32 : -0.32;
      const strutR = strutF.clone();
      strutR.position.z = -0.55;
      this.bodyPivot.add(skid, strutF, strutR);
    });

    // Main rotor mast + huge spinning 4-blade overhead rotor
    const mast = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 10)), darkMetal);
    mast.position.set(0, 2.22, 0.15);
    this.bodyPivot.add(mast);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.52, 0.15);
    const mBlade1 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(6.6, 0.06, 0.26)), darkMetal);
    const mBlade2 = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.26, 0.06, 6.6)), darkMetal);
    const hub = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12)), whiteTrim);
    mainRotor.add(mBlade1, mBlade2, hub);
    this.bodyPivot.add(mainRotor);
    this.rotorBlades.push(mainRotor);
  }

  public updateVisuals(dt: number, elapsed: number, groundHeight: number): void {
    if (this.damageCooldown > 0) {
      this.damageCooldown = Math.max(0, this.damageCooldown - dt);
    }
    // Rotate wheels proportionally to travel distance
    if (this.spinWheels.length > 0 && Math.abs(this.speed) > 0.02) {
      const deltaAngle = (this.speed * dt) / Math.max(this.config.wheelRadius, 0.1);
      for (const w of this.spinWheels) {
        w.rotation.x += deltaAngle;
      }
    }

    // Spin helicopter main & tail rotors
    if (this.rotorBlades.length > 0) {
      this.rotorBlades[0].rotation.x += 22 * dt; // tail rotor
      if (this.rotorBlades[1]) {
        this.rotorBlades[1].rotation.y += 18 * dt; // main rotor
      }
    }

    // Apply front wheel / handlebar steering pivot
    for (const p of this.steerPivots) {
      p.rotation.y = THREE.MathUtils.damp(p.rotation.y, this.steerAngle, 14, dt);
    }

    // Banking lean on bikes & hover-bike + subtle suspension roll on cars
    const targetRoll =
      this.config.category === 'car'
        ? THREE.MathUtils.clamp(this.steerAngle * (this.speed / this.config.maxSpeed) * 0.08, -0.07, 0.07)
        : THREE.MathUtils.clamp(-this.steerAngle * Math.min(1, Math.abs(this.speed) / 14) * 0.48, -0.38, 0.38);
    this.roll = THREE.MathUtils.damp(this.roll, targetRoll, 10, dt);

    // Gentle hover bob on the flying hover-bike
    const hoverBob = this.config.canFly ? Math.sin(elapsed * 3.8) * 0.075 : 0;
    this.bodyPivot.position.y = hoverBob;
    this.bodyPivot.rotation.z = this.roll;
    this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, this.pitch, 10, dt);

    // Pulse fiery Ghost Rider flames or cyan Hover-Bike thrusters
    if (this.glowMeshes.length > 0) {
      const pulse = 0.88 + Math.sin(elapsed * 14) * 0.16;
      for (const gm of this.glowMeshes) {
        gm.scale.setScalar(pulse);
      }
    }

    // Sync world transform + contact shadow altitude
    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;

    const altitudeAboveGround = Math.max(0, this.position.y - groundHeight);
    this.shadowMesh.position.y = -altitudeAboveGround + 0.03;
    const sScale = THREE.MathUtils.clamp(1 - altitudeAboveGround * 0.04, 0.38, 1.0);
    this.shadowMesh.scale.setScalar(sScale);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(
      0.56 - altitudeAboveGround * 0.035,
      0.12,
      0.56,
    );
  }

  public cycleBodyColor(): string {
    const palette: Array<{ name: string; hex: number }> = [
      { name: 'Crimson Red', hex: 0xcc1d26 },
      { name: 'Royal Blue', hex: 0x1d4ed8 },
      { name: 'Saffron Gold', hex: 0xea580c },
      { name: 'Emerald Metallic', hex: 0x059669 },
      { name: 'Pearl White', hex: 0xf1f5f9 },
      { name: 'Rose Pink', hex: 0xdb2777 },
      { name: 'Midnight Black', hex: 0x141820 },
    ];
    this.paintColorIdx = (this.paintColorIdx + 1) % palette.length;
    const choice = palette[this.paintColorIdx];
    for (const mat of this.primaryPaintMaterials) {
      mat.color.setHex(choice.hex);
    }
    return choice.name;
  }

  public applyDamage(amount: number): void {
    if (this.damageCooldown > 0) return;
    this.health = Math.max(0, Math.round(this.health - amount));
    this.damageCooldown = 0.45;
  }

  public repair(): void {
    this.health = this.maxHealth;
    this.damageCooldown = 0;
  }

  public getSummary(): VehicleSummary {
    return {
      id: this.id,
      type: this.config.type,
      label: this.config.label,
      category: this.config.category,
      x: this.position.x,
      z: this.position.z,
      yaw: this.yaw,
      health: this.health,
      maxHealth: this.maxHealth,
    };
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
