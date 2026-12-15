import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import { PlayerCharacter } from './character';
import { CityLifeManager } from './cityLife';
import { CoinPickupManager, PetDogCompanion } from './companion';
import { createGameTextures, type GameTextureSet } from './textures';
import type {
  CameraViewMode,
  CheatExecutionResult,
  DeliveryStage,
  FoodItemId,
  HudSnapshot,
  InputState,
  MissionId,
  MissionWaypointDot,
  NearbyInteractable,
  NpcBubble,
  PurchaseResult,
  ShopItemId,
  TapriItemId,
  VehicleType,
  WorldLayout,
} from './types';
import { DriveableVehicle } from './vehicles';
import { buildIndianCityWorld, type BuiltWorld } from './world';

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 128;

// Pre-allocated scratch math objects to prevent GC in the render loop
const _camTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _punchOrigin = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function normalizeAngleDelta(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class CityGameEngine {
  private readonly container: HTMLElement;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: GameTextureSet;
  private readonly world: BuiltWorld;
  private readonly player: PlayerCharacter;
  private readonly cityLife: CityLifeManager;
  private readonly petDog: PetDogCompanion;
  private readonly coinPickups: CoinPickupManager;
  private readonly audio: GameAudio;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly skyGeo: THREE.SphereGeometry;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly rainGeo: THREE.BufferGeometry;
  private readonly rainMat: THREE.PointsMaterial;
  private readonly rainPoints: THREE.Points;

  // Driveable vehicles + active/nearby tracking
  private readonly vehicles: DriveableVehicle[] = [];
  private activeVehicle: DriveableVehicle | null = null;
  private nearbyVehicle: DriveableVehicle | null = null;
  private nextVehicleSeq = 1;
  private superJumpActive = false;

  // Day/Night & Rain weather state
  private isNight = false;
  private isRaining = false;

  // Economy, Health, Shop, Hotel, Chai Tapri & Property state
  private static readonly SAVE_KEY = 'villa_sharma_cash_v1';
  private coins = 1250;
  private cashAnimSeq = 0;
  private lastCashDelta = 0;
  private lastCashReason = '';
  private hp = 100;
  private readonly maxHp = 100;
  private hpTarget = 100;
  private medkits = 1;
  private eatingTimer = 0;
  private propertyOwned = false;
  private propertyIncomeTimer = 0;
  private nearbyPoi: 'shop' | 'hotel' | 'tapri' | 'property' | null = null;
  private stuntBonusCooldown = 0;

  // Cash Earning System: Tutorial, Steps, Mission Givers, Bubbles & 3 Missions
  private tutorialDone = false;
  private stepCount = 0;
  private lastStepPosX = -2.4;
  private lastStepPosZ = 5.2;
  private chaiWaliSpawned = false;
  private sharmaJiSpawned = false;
  private sprintFirstDone = false;
  private nearbyInteractable: NearbyInteractable = null;
  private npcBubble: NpcBubble | null = null;
  private npcBubbleTimer = 0;

  private activeMissionId: MissionId | null = null;
  private missionTimer = 0;
  private chaiStage: 'board_bike' | 'deliver' = 'board_bike';
  private chaiStops: Array<{ name: string; x: number; z: number; done: boolean }> = [
    { name: 'General Store', x: -12.5, z: 38.2, done: false },
    { name: 'Sharma Hotel', x: 13.0, z: 38.0, done: false },
    { name: 'City Café', x: -52.0, z: 38.2, done: false },
  ];
  private tiffinStage: 'board_sedan' | 'pickup_villa' | 'deliver' = 'board_sedan';
  private sprintStage: 'board_jeep' | 'racing' = 'board_jeep';
  private sprintCpIndex = 0;
  private readonly sprintCheckpoints: Array<{ label: string; x: number; z: number }> = [
    { label: 'East MG Blvd', x: 34, z: 28 },
    { label: 'North-East Park', x: 34, z: -36 },
    { label: 'North Park Ave', x: 0, z: -36 },
    { label: 'North-West Corner', x: -34, z: -36 },
    { label: 'West Bazaar Rd', x: -34, z: 28 },
    { label: 'Villa Gate Finish', x: -3.0, z: 18.5 },
  ];

  // Pet Dog ("Tomy") state
  private nearbyDog = false;

  // Food Delivery side job
  private deliveryStage: DeliveryStage = 'none';
  private readonly deliveryTarget = { x: 55, z: 16.5 };

  // Timed Checkpoint / Speed Challenge
  private checkpointActive = false;
  private checkpointX = 0;
  private checkpointZ = 86;
  private checkpointTimeLeft = 0;
  private readonly raceSpots: Array<[number, number]> = [
    [0, 86],
    [62, 54],
    [-64, 28],
    [34, -36],
    [0, -94],
    [92, 28],
    [-34, 86],
    [63, -44],
    [-92, 28],
    [0, 134],
  ];

  // Vehicle Nitro Boost state
  private nitroTimer = 0;
  private nitroCooldown = 0;

  // Pooled particle system
  private readonly particleMesh: THREE.InstancedMesh;
  private readonly particles: Particle[] = [];

  // Input state
  public readonly input: InputState = {
    moveX: 0,
    moveY: 0,
    runToggle: false,
    runHeld: false,
    jumpQueued: false,
    punchQueued: false,
    steerLeft: false,
    steerRight: false,
    accelerate: false,
    brakeReverse: false,
    flyUp: false,
    flyDown: false,
  };
  private readonly keysDown = new Set<string>();
  private phoneOpen = false;

  // Player physics state
  private readonly playerPos = new THREE.Vector3(-2.4, 0.02, 5.2);
  private readonly playerVel = new THREE.Vector3();
  private playerYaw = 0.25;
  private isGrounded = true;
  private inWater = false;
  private wasOnRamp = false;
  private lastRampBoost = 0;
  private vehicleWasOnRamp = false;
  private vehicleLastRampBoost = 0;

  // Punch combo state
  private punchTimer = 0;
  private readonly punchDuration = 0.36;
  private punchSide: 1 | -1 = 1;
  private punchHitChecked = false;

  // Third-person camera orbit & 3 smooth view modes (Follow, High, Close)
  private cameraYaw = 0.34;
  private cameraPitch = 0.31;
  private cameraDistanceMode = 0;
  private readonly cameraViewLabels: CameraViewMode[] = ['Follow', 'High', 'Close'];
  private readonly cameraDistances = [6.4, 10.8, 4.1];
  private readonly cameraModePitches = [0.31, 0.62, 0.22];
  private smoothedCamDist = 6.4;
  private currentCamPos = new THREE.Vector3(-5.0, 3.6, -1.2);
  private currentLookAt = new THREE.Vector3(-2.4, 1.35, 5.2);
  private isOrbitDragging = false;
  private orbitPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop & timing
  private disposed = false;
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private dustTimer = 0;
  private trailTimer = 0;

  private readonly onHudUpdate: (snapshot: HudSnapshot) => void;
  private readonly onLayoutReady: (layout: WorldLayout) => void;
  private readonly onEventToast?: (ok: boolean, text: string) => void;

  constructor(
    container: HTMLElement,
    onLayoutReady: (layout: WorldLayout) => void,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onEventToast?: (ok: boolean, text: string) => void,
  ) {
    this.container = container;
    this.onLayoutReady = onLayoutReady;
    this.onHudUpdate = onHudUpdate;
    this.onEventToast = onEventToast;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.audio = new GameAudio();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Scene, warm horizon fog & expansive procedural sky dome
    this.scene = new THREE.Scene();
    const horizonHex = 0xcde4f7;
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.FogExp2(horizonHex, 0.0028);

    this.skyGeo = new THREE.SphereGeometry(420, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x2e7bd6) },
        horizonColor: { value: new THREE.Color(0xd5ebfc) },
        sunColor: { value: new THREE.Color(0xfff1cc) },
        sunDir: { value: new THREE.Vector3(0.55, 0.62, 0.45).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunColor;
        uniform vec3 sunDir;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 1.45, 0.0, 1.0);
          vec3 sky = mix(horizonColor, topColor, pow(h, 0.68));
          float sunDot = max(dot(dir, sunDir), 0.0);
          sky += sunColor * (pow(sunDot, 36.0) * 0.42 + pow(sunDot, 6.0) * 0.14);
          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.scene.add(skyDome);

    // Camera tuned for the expanded metro city skyline
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.15, 540);

    // Studio PBR Environment Map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Warm/cool studio + sunlight lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd0ff, 0x997352, 0.78);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d2, 2.15);
    this.sunLight.position.set(28, 38, 22);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0xa8d4ff, 0.45);
    rimLight.position.set(-24, 16, -28);
    this.scene.add(rimLight);

    // Monsoon Rain Particles System (900 crisp droplets cycling around Villa Sharma)
    const rainCount = 900;
    this.rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 76;
      rainPos[i * 3 + 1] = Math.random() * 28;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 76;
    }
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.PointsMaterial({
      color: 0xc8e8ff,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(this.rainGeo, this.rainMat);
    this.rainPoints.visible = false;
    this.rainPoints.frustumCulled = false;
    this.scene.add(this.rainPoints);

    // Build textures, expanded Indian city world, city life, Tomy & road coins
    this.textures = createGameTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildIndianCityWorld(this.textures);
    this.scene.add(this.world.group);

    this.cityLife = new CityLifeManager(this.textures);
    this.scene.add(this.cityLife.group);

    this.petDog = new PetDogCompanion(this.textures);
    this.scene.add(this.petDog.root);

    this.coinPickups = new CoinPickupManager();
    this.scene.add(this.coinPickups.group);

    this.loadPersistentSave();

    // Spawn Courtyard & Road Vehicles: Red Thar Jeep, Blue Motorcycle, Yellow Sedan, Blue Hatchback
    this.spawnVehicle('thar', -3.0, 0.02, 11.0, 0);
    this.spawnVehicle('blue_moto', 1.6, 0.02, 5.6, 0.25);
    this.spawnVehicle('yellow_sedan', 6.4, 0.02, 21.8, Math.PI / 2);
    this.spawnVehicle('blue_hatchback', -18.5, 0.02, 21.8, -Math.PI / 2);

    this.player = new PlayerCharacter(this.textures);
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.player.onFootstep = (inWater, running) => this.audio.playFootstep(inWater, running);
    this.scene.add(this.player.root);

    // Pooled InstancedMesh particles (dust, water splashes, bullet sparks, fire/plasma trails)
    const pGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      transparent: true,
      opacity: 0.9,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 0.4,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 1,
        color: new THREE.Color(0xffffff),
      });
      this.particleMesh.setMatrixAt(i, _zeroMatrix);
      this.particleMesh.setColorAt(i, this.particles[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.syncCameraInstant();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onLayoutReady(this.world.layout);
    this.emitHudSnapshot();

    this.bindEvents();
    this.lastTimeMs = performance.now();
    this.startLoop();
  }

  private spawnVehicle(
    type: VehicleType,
    x: number,
    y: number,
    z: number,
    yaw: number,
  ): DriveableVehicle {
    const id = `veh-${type}-${this.nextVehicleSeq++}`;
    const v = new DriveableVehicle(id, type, x, y, z, yaw, this.textures);
    this.vehicles.push(v);
    this.scene.add(v.root);
    return v;
  }

  // =========================================================================
  // PUBLIC CONTROLS API (UI & KEYBOARD)
  // =========================================================================
  public setPhoneOpen(open: boolean): void {
    this.phoneOpen = open;
    if (open) {
      this.input.accelerate = false;
      this.input.brakeReverse = false;
      this.input.steerLeft = false;
      this.input.steerRight = false;
      this.input.flyUp = false;
      this.input.flyDown = false;
      this.keysDown.clear();
    }
  }

  public playKeypadTone(digit: string): void {
    this.audio.playKeypadTone(digit);
  }

  public executeCheatCode(rawCode: string): CheatExecutionResult {
    const code = rawCode.trim();
    const spawnDist = 5.2;
    const facingYaw = this.activeVehicle ? this.activeVehicle.yaw : this.playerYaw;
    const baseX = this.activeVehicle ? this.activeVehicle.position.x : this.playerPos.x;
    const baseZ = this.activeVehicle ? this.activeVehicle.position.z : this.playerPos.z;

    const spawnCheatVehicle = (type: VehicleType, burstHex: number, label: string): CheatExecutionResult => {
      const desiredX = baseX + Math.sin(facingYaw) * spawnDist;
      const desiredZ = baseZ + Math.cos(facingYaw) * spawnDist;
      const [sx, sz] = this.resolveHorizontalCollisions(desiredX, desiredZ, 0.2, 1.5);
      const ground = this.world.getGroundHeight(sx, sz);
      const baseY = Math.max(0.02, ground.height) + (type === 'hover_bike' ? 0.65 : 0);

      if (this.vehicles.length >= 12) {
        const coreIds = new Set([
          'veh-thar-1',
          'veh-blue_moto-2',
          'veh-yellow_sedan-3',
          'veh-blue_hatchback-4',
        ]);
        const removableIdx = this.vehicles.findIndex(
          (veh) => veh !== this.activeVehicle && !coreIds.has(veh.id),
        );
        if (removableIdx >= 0) {
          const [old] = this.vehicles.splice(removableIdx, 1);
          this.scene.remove(old.root);
          old.dispose();
        }
      }

      const spawned = this.spawnVehicle(type, sx, baseY, sz, facingYaw);
      this.spawnParticles(spawned.position.x, spawned.position.y + 0.8, spawned.position.z, 22, burstHex, 5.2, 1.35);
      this.audio.playCheatChime(true);
      this.emitHudSnapshot();
      return { ok: true, code, message: `${label} spawned ahead!` };
    };

    if (code === '3333') {
      return spawnCheatVehicle('scorpio', 0xfbbf24, 'Black Scorpio SUV');
    }
    if (code === '5555') {
      return spawnCheatVehicle('ghost_bike', 0xff6b00, 'Ghost Rider Bike');
    }
    if (code === '7777') {
      return spawnCheatVehicle('auto_rickshaw', 0x22c55e, 'Desi Auto-Rickshaw');
    }
    if (code === '8888') {
      return spawnCheatVehicle('helicopter', 0x38bdf8, 'City Chopper Helicopter');
    }
    if (code === '9000') {
      return spawnCheatVehicle('hover_bike', 0x22d3ee, 'Flying Hover-Bike');
    }
    if (code === '9129') {
      this.superJumpActive = true;
      this.spawnParticles(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, 24, 0xfacc15, 5.6, 1.3);
      this.audio.playCheatChime(true);
      this.emitHudSnapshot();
      return { ok: true, code, message: 'Super Jump Mode Activated!' };
    }

    this.audio.playCheatChime(false);
    return { ok: false, code, message: 'Unknown code. Try 3333, 5555, 7777, 8888, 9000, or 9129.' };
  }

  private loadPersistentSave(): void {
    try {
      const raw = window.localStorage.getItem(CityGameEngine.SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{
        coins: number;
        propertyOwned: boolean;
        sprintFirstDone: boolean;
        stepCount: number;
      }>;
      if (typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0) {
        this.coins = Math.round(parsed.coins);
      }
      if (typeof parsed.propertyOwned === 'boolean') {
        this.propertyOwned = parsed.propertyOwned;
      }
      if (typeof parsed.sprintFirstDone === 'boolean') {
        this.sprintFirstDone = parsed.sprintFirstDone;
      }
      if (typeof parsed.stepCount === 'number' && parsed.stepCount >= 0) {
        this.stepCount = Math.round(parsed.stepCount);
        if (this.stepCount >= 5000) {
          this.sharmaJiSpawned = true;
        }
      }
    } catch {
      // Ignore unavailable storage
    }
  }

  private savePersistentState(): void {
    try {
      window.localStorage.setItem(
        CityGameEngine.SAVE_KEY,
        JSON.stringify({
          coins: this.coins,
          propertyOwned: this.propertyOwned,
          sprintFirstDone: this.sprintFirstDone,
          stepCount: this.stepCount,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  private earnCash(amount: number, reason: string): void {
    if (amount <= 0) return;
    this.coins += amount;
    this.cashAnimSeq += 1;
    this.lastCashDelta = amount;
    this.lastCashReason = reason;
    this.savePersistentState();
    this.audio.playCoinChime();
    this.emitHudSnapshot();
  }

  private showNpcBubble(speaker: string, text: string, tone: NpcBubble['tone'], duration = 5.5): void {
    this.npcBubble = { speaker, text, tone };
    this.npcBubbleTimer = duration;
    this.emitHudSnapshot();
  }

  private isDeliverActionReady(): { ready: boolean; label: string; stopIdx?: number } {
    if (this.activeMissionId === 'chai_delivery' && this.chaiStage === 'deliver') {
      const speedOk = !this.activeVehicle || Math.abs(this.activeVehicle.speed) < 5.5;
      if (!speedOk) return { ready: false, label: '' };
      for (let i = 0; i < this.chaiStops.length; i++) {
        const st = this.chaiStops[i];
        if (!st.done && Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) <= 6.5) {
          return { ready: true, label: `Deliver Chai (${st.name})`, stopIdx: i };
        }
      }
    }
    if (this.activeMissionId === 'tiffin_service' && this.tiffinStage === 'deliver') {
      const speedOk = !this.activeVehicle || Math.abs(this.activeVehicle.speed) < 4.5;
      const dist = Math.hypot(
        this.playerPos.x - this.cityLife.tiffinCustomerPos.x,
        this.playerPos.z - this.cityLife.tiffinCustomerPos.z,
      );
      if (speedOk && dist <= 6.8) {
        return { ready: true, label: 'Deliver Tiffin' };
      }
    }
    return { ready: false, label: '' };
  }

  public completeMissionDelivery(): boolean {
    const check = this.isDeliverActionReady();
    if (!check.ready) return false;

    if (this.activeMissionId === 'chai_delivery' && check.stopIdx !== undefined) {
      const st = this.chaiStops[check.stopIdx];
      st.done = true;
      this.syncMissionWorldBeacons();
      this.spawnParticles(st.x, 1.2, st.z, 20, 0x22c55e, 4.6, 1.15);
      const remaining = this.chaiStops.filter((s) => !s.done).length;
      if (remaining === 0) {
        const elapsedSec = 120 - this.missionTimer;
        const speedBonus = elapsedSec < 60 ? 50 : 0;
        const totalReward = 150 + speedBonus;
        this.activeMissionId = null;
        this.syncMissionWorldBeacons();
        this.earnCash(totalReward, speedBonus > 0 ? 'Chai Delivery + Speed Bonus' : 'Chai Delivery');
        this.audio.playCheatChime(true);
        const msg =
          speedBonus > 0
            ? `Chai Delivery Complete under 60s! +₹150 + ₹50 Bonus!`
            : `Chai Delivery Complete! +₹150 Earned!`;
        this.onEventToast?.(true, msg);
        this.showNpcBubble(
          'Chai Wali',
          `Wah beta! Teeno jagah garam chai pahunch gayi! Ye lo ₹${totalReward}!`,
          'chai',
          6.0,
        );
      } else {
        this.audio.playCoinChime();
        this.onEventToast?.(true, `Chai Delivered at ${st.name}! ${remaining} left.`);
        this.showNpcBubble('Customer', 'Shukriya! Ekdum kadak chai hai!', 'chai', 3.5);
      }
      this.emitHudSnapshot();
      return true;
    }

    if (this.activeMissionId === 'tiffin_service') {
      const sedan = this.vehicles.find((v) => v.config.type === 'yellow_sedan');
      const noDamage = sedan ? sedan.health >= sedan.maxHealth : true;
      const bonus = noDamage ? 100 : 0;
      const totalReward = 250 + bonus;
      this.activeMissionId = null;
      this.syncMissionWorldBeacons();
      this.spawnParticles(
        this.cityLife.tiffinCustomerPos.x,
        1.3,
        this.cityLife.tiffinCustomerPos.z,
        28,
        0xf97316,
        5.2,
        1.25,
      );
      this.earnCash(totalReward, noDamage ? 'Tiffin Service + Zero Damage' : 'Tiffin Service');
      this.audio.playCheatChime(true);
      this.onEventToast?.(
        true,
        noDamage
          ? 'Hot Tiffin Delivered with Zero Damage! +₹250 + ₹100 Bonus!'
          : 'Tiffin Delivered! +₹250 Earned!',
      );
      this.showNpcBubble(
        'Sharma Ji',
        noDamage
          ? 'Shabash! Garam tiffin aur gaadi par ek kharoch bhi nahi! +₹350!'
          : 'Badhiya! Tiffin time pe pahunch gaya! +₹250!',
        'tiffin',
        6.0,
      );
      this.emitHudSnapshot();
      return true;
    }
    return false;
  }

  public startChaiDeliveryMission(fromPhone = false): PurchaseResult {
    this.tutorialDone = true;
    this.chaiWaliSpawned = true;
    this.activeMissionId = 'chai_delivery';
    this.chaiStops.forEach((s) => {
      s.done = false;
    });
    const ridingBlueBike = this.activeVehicle?.config.type === 'blue_moto';
    this.chaiStage = ridingBlueBike ? 'deliver' : 'board_bike';
    this.missionTimer = 120;
    const bike = this.vehicles.find((v) => v.config.type === 'blue_moto');
    bike?.repair();
    this.syncMissionWorldBeacons();
    this.audio.playCheatChime(true);
    this.showNpcBubble(
      'Chai Wali',
      'Garma-garam chai ready hai! Blue Motorcycle lo aur Shop, Hotel, Cafe pe 3 chai pahunchao!',
      'chai',
      6.0,
    );
    const msg = ridingBlueBike
      ? 'Chai Delivery Started! Deliver 3 hot chais in 120s!'
      : fromPhone
        ? 'Called Chai Wali! Hop on the Blue Motorcycle in courtyard!'
        : 'Mission Accepted! Board the Blue Motorcycle to start 120s timer!';
    this.onEventToast?.(true, msg);
    this.emitHudSnapshot();
    return { ok: true, message: msg };
  }

  public startTiffinServiceMission(fromPhone = false): PurchaseResult {
    this.tutorialDone = true;
    this.sharmaJiSpawned = true;
    this.activeMissionId = 'tiffin_service';
    const drivingSedan = this.activeVehicle?.config.type === 'yellow_sedan';
    this.tiffinStage = drivingSedan ? 'pickup_villa' : 'board_sedan';
    this.missionTimer = 180;
    const sedan = this.vehicles.find((v) => v.config.type === 'yellow_sedan');
    sedan?.repair();
    this.syncMissionWorldBeacons();
    this.audio.playCheatChime(true);
    this.showNpcBubble(
      'Sharma Ji',
      'Beta, Yellow Sedan lo, Villa front door se tiffin uthao aur far street pe deliver karo!',
      'tiffin',
      6.0,
    );
    const msg = drivingSedan
      ? 'Drive to Villa Front Door to pick up the hot tiffin!'
      : fromPhone
        ? 'Called Sharma Ji! Enter the Yellow Sedan outside the gate!'
        : 'Mission Accepted! Enter the Yellow Sedan outside the gate!';
    this.onEventToast?.(true, msg);
    this.emitHudSnapshot();
    return { ok: true, message: msg };
  }

  public startVillaSprintMission(): PurchaseResult {
    this.tutorialDone = true;
    this.activeMissionId = 'villa_sprint';
    this.sprintCpIndex = 0;
    const drivingJeep = this.activeVehicle?.config.type === 'thar';
    this.sprintStage = drivingJeep ? 'racing' : 'board_jeep';
    this.missionTimer = 90;
    const jeep = this.vehicles.find((v) => v.config.type === 'thar');
    jeep?.repair();
    this.syncMissionWorldBeacons();
    this.audio.playCheatChime(true);
    this.showNpcBubble(
      'Sprint Flag',
      'Red 4x4 Thar Jeep me outer road loop 90 seconds me complete karo!',
      'sprint',
      5.5,
    );
    const msg = drivingJeep
      ? 'Sharma Villa Sprint Started! Complete the loop in 90s!'
      : 'Sprint Armed! Enter the Red Jeep to start the 90s timer!';
    this.onEventToast?.(true, msg);
    this.emitHudSnapshot();
    return { ok: true, message: msg };
  }

  public interactWithNearbyMission(): boolean {
    if (this.nearbyInteractable === 'chai_wali') {
      this.startChaiDeliveryMission(false);
      return true;
    }
    if (this.nearbyInteractable === 'sharma_ji') {
      this.startTiffinServiceMission(false);
      return true;
    }
    if (this.nearbyInteractable === 'sprint_flag') {
      this.startVillaSprintMission();
      return true;
    }
    return false;
  }

  private syncMissionWorldBeacons(): void {
    const isChaiDeliver = this.activeMissionId === 'chai_delivery' && this.chaiStage === 'deliver';
    this.world.setChaiBeacons(
      this.chaiStops.map((s) => ({ x: s.x, z: s.z, active: isChaiDeliver && !s.done })),
    );

    if (this.activeMissionId === 'tiffin_service') {
      if (this.tiffinStage === 'pickup_villa') {
        this.world.setTiffinBeacon(true, -5.7, -4.5, true);
      } else if (this.tiffinStage === 'deliver') {
        this.world.setTiffinBeacon(
          true,
          this.cityLife.tiffinCustomerPos.x,
          this.cityLife.tiffinCustomerPos.z,
          false,
        );
      } else {
        this.world.setTiffinBeacon(false, 0, 0, true);
      }
    } else {
      this.world.setTiffinBeacon(false, 0, 0, true);
    }

    if (this.activeMissionId === 'villa_sprint' && this.sprintStage === 'racing') {
      const cp = this.sprintCheckpoints[this.sprintCpIndex] ?? this.sprintCheckpoints[0];
      this.world.setSprintRoute(true, cp.x, cp.z);
    } else {
      this.world.setSprintRoute(false, 0, 0);
    }

    this.cityLife.setMissionNpcVisibility({
      chaiWali: this.chaiWaliSpawned,
      sharmaJi: this.sharmaJiSpawned,
      chaiCustomers: this.chaiStops.map((s) => isChaiDeliver && !s.done),
      tiffinCustomer: this.activeMissionId === 'tiffin_service' && this.tiffinStage === 'deliver',
    });
  }

  private failActiveMission(reason: string): void {
    this.activeMissionId = null;
    this.syncMissionWorldBeacons();
    this.audio.playCheatChime(false);
    this.onEventToast?.(false, reason);
    this.emitHudSnapshot();
  }

  public enterOrExitVehicle(): void {
    if (this.completeMissionDelivery()) {
      return;
    }
    if (!this.activeVehicle && this.nearbyInteractable && !this.nearbyVehicle) {
      this.interactWithNearbyMission();
      return;
    }

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const offsetX = v.config.exitOffsetX;
      const tryX = v.position.x + Math.cos(v.yaw) * offsetX;
      const tryZ = v.position.z - Math.sin(v.yaw) * offsetX;
      const ground = this.world.getGroundHeight(tryX, tryZ);
      const [exitX, exitZ] = this.resolveHorizontalCollisions(tryX, tryZ, ground.height, 0.45);

      this.scene.add(this.player.root);
      this.playerPos.set(exitX, Math.max(ground.height, v.position.y), exitZ);
      this.playerVel.set(0, 0, 0);
      this.playerYaw = v.yaw;
      this.player.root.position.copy(this.playerPos);
      this.player.root.rotation.set(0, this.playerYaw, 0);
      this.player.shadowMesh.visible = true;

      this.activeVehicle = null;
      this.nitroTimer = 0;
      this.input.steerLeft = false;
      this.input.steerRight = false;
      this.input.accelerate = false;
      this.input.brakeReverse = false;
      this.input.flyUp = false;
      this.input.flyDown = false;
      this.audio.stopEngine();
      this.audio.playDoorClunk();
      this.emitHudSnapshot();
      return;
    }

    if (this.nearbyVehicle) {
      const v = this.nearbyVehicle;
      this.activeVehicle = v;
      this.punchTimer = 0;
      this.eatingTimer = 0;
      this.inWater = false;
      this.playerVel.set(0, 0, 0);

      v.seatMount.add(this.player.root);
      this.player.root.position.set(0, 0, 0);
      this.player.root.rotation.set(0, 0, 0);
      this.player.shadowMesh.visible = false;

      // Trigger mission stages automatically when boarding the required vehicle!
      if (this.activeMissionId === 'chai_delivery' && this.chaiStage === 'board_bike' && v.config.type === 'blue_moto') {
        v.repair();
        this.chaiStage = 'deliver';
        this.missionTimer = 120;
        this.syncMissionWorldBeacons();
        this.onEventToast?.(true, 'Timer Started (120s)! Deliver 3 hot chais to green waypoints!');
      } else if (
        this.activeMissionId === 'tiffin_service' &&
        this.tiffinStage === 'board_sedan' &&
        v.config.type === 'yellow_sedan'
      ) {
        v.repair();
        this.tiffinStage = 'pickup_villa';
        this.missionTimer = 180;
        this.syncMissionWorldBeacons();
        this.onEventToast?.(true, 'Drive Yellow Sedan to Villa Front Door for tiffin pickup!');
      } else if (
        this.activeMissionId === 'villa_sprint' &&
        this.sprintStage === 'board_jeep' &&
        v.config.type === 'thar'
      ) {
        v.repair();
        this.sprintStage = 'racing';
        this.sprintCpIndex = 0;
        this.missionTimer = 90;
        this.syncMissionWorldBeacons();
        this.onEventToast?.(true, 'GO! Complete the outer loop & return to Villa Gate in 90s!');
      }

      this.cameraYaw = v.yaw;
      this.audio.playDoorClunk();
      this.emitHudSnapshot();
      return;
    }

    this.onEventToast?.(false, 'Walk closer to a vehicle to enter!');
  }

  public setDrivingControl(
    control: 'steerLeft' | 'steerRight' | 'accelerate' | 'brakeReverse' | 'flyUp' | 'flyDown',
    active: boolean,
  ): void {
    this.input[control] = active;
  }

  public toggleAudio(): boolean {
    const next = !this.audio.isEnabled();
    this.audio.setEnabled(next);
    return next;
  }

  public toggleDayNight(): boolean {
    this.isNight = !this.isNight;
    this.world.setNightMode(this.isNight);
    this.onEventToast?.(true, this.isNight ? 'Night Mode Activated 🌙' : 'Sunny Day Mode ☀️');
    this.emitHudSnapshot();
    return this.isNight;
  }

  public toggleRain(): boolean {
    this.isRaining = !this.isRaining;
    this.rainPoints.visible = this.isRaining;
    this.world.setRainMode(this.isRaining);
    this.onEventToast?.(true, this.isRaining ? 'Monsoon Rain Started 🌧️' : 'Clear Weather Restored ☀️');
    this.emitHudSnapshot();
    return this.isRaining;
  }

  public cycleCameraDistance(): CameraViewMode {
    this.cameraDistanceMode = (this.cameraDistanceMode + 1) % this.cameraDistances.length;
    const label = this.cameraViewLabels[this.cameraDistanceMode];
    this.onEventToast?.(true, `Camera: ${label} View`);
    this.emitHudSnapshot();
    return label;
  }

  public triggerHeal(): void {
    if (this.medkits <= 0) {
      this.onEventToast?.(false, 'No Medkits! Visit General Store to buy one.');
      return;
    }
    if (this.hpTarget >= this.maxHp) {
      this.onEventToast?.(true, 'HP is already full!');
      return;
    }
    this.medkits -= 1;
    this.hpTarget = Math.min(this.maxHp, this.hpTarget + 50);
    this.eatingTimer = 1.25;
    this.audio.playCoinChime();
    this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z, 16, 0x34d399, 4.0, 1.1);
    this.onEventToast?.(true, 'Medkit Used • HP Restored!');
    this.emitHudSnapshot();
  }

  public buyShopItem(item: ShopItemId): PurchaseResult {
    const prices: Record<ShopItemId, number> = {
      medkit: 100,
      energy_drink: 80,
      outfit: 100,
    };
    const cost = prices[item];
    if (this.coins < cost) {
      this.audio.playCheatChime(false);
      return { ok: false, message: `Need ₹${cost} coins! Collect road coins or complete missions.` };
    }
    this.coins -= cost;
    this.savePersistentState();
    this.audio.playCoinChime();

    if (item === 'medkit') {
      this.medkits += 1;
      this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z, 12, 0x34d399, 3.6, 1.0);
      this.emitHudSnapshot();
      return { ok: true, message: 'Bought Medkit (+1)!' };
    }
    if (item === 'energy_drink') {
      this.hpTarget = Math.min(this.maxHp, this.hpTarget + 50);
      this.eatingTimer = 1.3;
      this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z, 14, 0x38bdf8, 3.8, 1.0);
      this.emitHudSnapshot();
      return { ok: true, message: 'Energy Drink • HP Restored!' };
    }
    const outfitName = this.player.cycleOutfitColors();
    this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, 20, 0xfacc15, 4.6, 1.2);
    this.emitHudSnapshot();
    return { ok: true, message: `Equipped: ${outfitName}!` };
  }

  public buyFoodItem(item: FoodItemId): PurchaseResult {
    const menu: Record<FoodItemId, { cost: number; heal: number; label: string }> = {
      samosa_chai: { cost: 30, heal: 20, label: 'Samosa & Chai' },
      thali: { cost: 80, heal: 50, label: 'Royal Indian Thali' },
      feast: { cost: 150, heal: 100, label: 'Full Sharma Feast' },
    };
    const entry = menu[item];
    if (this.coins < entry.cost) {
      this.audio.playCheatChime(false);
      return { ok: false, message: `Need ₹${entry.cost} coins for ${entry.label}!` };
    }
    this.coins -= entry.cost;
    this.savePersistentState();
    this.hpTarget = Math.min(this.maxHp, this.hpTarget + entry.heal);
    this.eatingTimer = 1.65;
    this.audio.playCoinChime();
    this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, 16, 0x4ade80, 3.8, 1.1);
    this.onEventToast?.(true, `${entry.label} • HP Restored!`);
    this.emitHudSnapshot();
    return { ok: true, message: `${entry.label} eaten — HP Restored!` };
  }

  public buyTapriItem(item: TapriItemId): PurchaseResult {
    const menu: Record<TapriItemId, { cost: number; heal: number; label: string }> = {
      cutting_chai: { cost: 15, heal: 15, label: 'Cutting Chai' },
      bun_maska: { cost: 35, heal: 30, label: 'Bun Maska & Chai' },
      kulhad_chai: { cost: 50, heal: 45, label: 'Kulhad Masala Chai' },
    };
    const entry = menu[item];
    if (this.coins < entry.cost) {
      this.audio.playCheatChime(false);
      return { ok: false, message: `Need ₹${entry.cost} coins!` };
    }
    this.coins -= entry.cost;
    this.savePersistentState();
    this.hpTarget = Math.min(this.maxHp, this.hpTarget + entry.heal);
    this.eatingTimer = 1.4;
    this.audio.playCoinChime();
    this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, 14, 0xfb923c, 3.6, 1.0);
    this.onEventToast?.(true, `${entry.label} • Chai Refreshed!`);
    this.emitHudSnapshot();
    return { ok: true, message: `${entry.label} served — HP Restored!` };
  }

  public buyCityCafeProperty(): PurchaseResult {
    if (this.propertyOwned) {
      return { ok: true, message: 'You already own City Café (+₹50 every 20s)!' };
    }
    const cost = 800;
    if (this.coins < cost) {
      this.audio.playCheatChime(false);
      return { ok: false, message: `Need ₹${cost} coins to buy City Café Property!` };
    }
    this.coins -= cost;
    this.propertyOwned = true;
    this.propertyIncomeTimer = 0;
    this.savePersistentState();
    this.audio.playCheatChime(true);
    this.spawnParticles(this.playerPos.x, this.playerPos.y + 1.3, this.playerPos.z, 26, 0xc084fc, 5.2, 1.3);
    this.onEventToast?.(true, 'City Café Purchased! Earning +₹50 every 20s!');
    this.emitHudSnapshot();
    return { ok: true, message: 'City Café is now yours! +₹50 passive income every 20s!' };
  }

  public startFoodDelivery(): PurchaseResult {
    if (this.deliveryStage === 'dropoff') {
      return { ok: true, message: 'Tiffin Delivery already active! Head to the cyan D marker.' };
    }
    this.deliveryStage = 'dropoff';
    this.world.setDeliveryBeaconVisible(true);
    this.audio.playCoinChime();
    this.onEventToast?.(true, 'Tiffin Picked Up! Deliver to Cyan D House for +₹200!');
    this.emitHudSnapshot();
    return { ok: true, message: 'Tiffin Delivery started! Follow the cyan D icon.' };
  }

  public petTomy(): void {
    if (!this.petDog.joined) {
      this.petDog.joinPlayer();
      this.audio.playCoinChime();
      this.spawnParticles(
        this.petDog.position.x,
        this.petDog.position.y + 0.7,
        this.petDog.position.z,
        18,
        0xfbbf24,
        4.0,
        1.0,
      );
      this.onEventToast?.(true, 'Tomy is now following Villa Sharma! 🐕');
      this.emitHudSnapshot();
    }
  }

  public startCheckpointRace(): void {
    // Pick a city checkpoint at least 75m away so it's a fun speed run
    const candidates = this.raceSpots.filter(
      ([rx, rz]) => Math.hypot(rx - this.playerPos.x, rz - this.playerPos.z) >= 70,
    );
    const pool = candidates.length > 0 ? candidates : this.raceSpots;
    const [tx, tz] = pool[Math.floor(Math.random() * pool.length)];

    this.checkpointActive = true;
    this.checkpointX = tx;
    this.checkpointZ = tz;
    this.checkpointTimeLeft = 35;
    this.world.setCheckpointTarget(true, tx, tz);
    this.audio.playCheatChime(true);
    this.onEventToast?.(true, 'Speed Challenge Started! Reach ★ Ring in 35s for +₹250!');
    this.emitHudSnapshot();
  }

  public triggerNitro(): void {
    if (!this.activeVehicle) return;
    if (this.nitroTimer > 0 || this.nitroCooldown > 0) return;
    this.nitroTimer = 2.6;
    this.nitroCooldown = 6.0;
    this.audio.playNitroBoost();
    this.spawnParticles(
      this.activeVehicle.position.x,
      this.activeVehicle.position.y + 0.5,
      this.activeVehicle.position.z,
      20,
      0x22d3ee,
      5.5,
      1.25,
    );
    this.onEventToast?.(true, 'NITRO BOOST ACTIVATED! 🔥');
    this.emitHudSnapshot();
  }

  public cycleVehiclePaint(): void {
    if (!this.activeVehicle) return;
    if (Math.abs(this.activeVehicle.speed) > 1.2) {
      this.onEventToast?.(false, 'Stop vehicle first to switch paint color!');
      return;
    }
    const colorName = this.activeVehicle.cycleBodyColor();
    this.audio.playCoinChime();
    this.spawnParticles(
      this.activeVehicle.position.x,
      this.activeVehicle.position.y + 1.1,
      this.activeVehicle.position.z,
      18,
      0xfacc15,
      4.2,
      1.1,
    );
    this.onEventToast?.(true, `Vehicle Paint: ${colorName}`);
    this.emitHudSnapshot();
  }

  public resetToCompound(): void {
    if (this.activeVehicle) {
      this.enterOrExitVehicle();
    }
    this.playerPos.set(-2.4, 0.02, 5.2);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = 0.25;
    this.cameraYaw = 0.34;
    this.isGrounded = true;
    this.inWater = false;
    this.syncCameraInstant();
  }

  public setJoystick(x: number, y: number): void {
    this.input.moveX = THREE.MathUtils.clamp(x, -1, 1);
    this.input.moveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setRunToggle(next: boolean): void {
    this.input.runToggle = next;
  }

  public setRunHeld(held: boolean): void {
    this.input.runHeld = held;
  }

  public triggerJump(): void {
    this.input.jumpQueued = true;
  }

  public triggerPunch(): void {
    if (this.nearbyInteractable && !this.activeMissionId) {
      this.interactWithNearbyMission();
    }
    this.input.punchQueued = true;
  }

  private syncCameraInstant(): void {
    const dist = this.cameraDistances[this.cameraDistanceMode];
    const horiz = Math.cos(this.cameraPitch) * dist;
    const vert = Math.sin(this.cameraPitch) * dist + 1.55;
    this.currentCamPos.set(
      this.playerPos.x - Math.sin(this.cameraYaw) * horiz,
      this.playerPos.y + vert,
      this.playerPos.z - Math.cos(this.cameraYaw) * horiz,
    );
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.32, this.playerPos.z);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    speed: number,
    scale = 1,
  ): void {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.26 + Math.random() * 0.24;
        p.x = x + (Math.random() - 0.5) * 0.22;
        p.y = y + Math.random() * 0.14;
        p.z = z + (Math.random() - 0.5) * 0.22;
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.38 + Math.random() * 0.8);
        p.vx = Math.cos(ang) * spd;
        p.vy = speed * (0.42 + Math.random() * 0.72);
        p.vz = Math.sin(ang) * spd;
        p.scale = scale * (0.65 + Math.random() * 0.65);
        p.color.setHex(hexColor);
        this.particleMesh.setColorAt(i, p.color);
        spawned++;
      }
    }
    if (spawned > 0 && this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.particleMesh.setMatrixAt(i, _zeroMatrix);
        continue;
      }
      p.vy -= 11.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const fade = 1 - p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(p.scale * fade);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private resolveHorizontalCollisions(
    nextX: number,
    nextZ: number,
    entityY: number,
    rad = 0.42,
  ): [number, number] {
    let x = THREE.MathUtils.clamp(nextX, -this.world.layout.worldHalfSize, this.world.layout.worldHalfSize);
    let z = THREE.MathUtils.clamp(nextZ, -this.world.layout.worldHalfSize, this.world.layout.worldHalfSize);

    for (const c of this.world.layout.colliders) {
      if (c.maxY !== undefined && entityY > c.maxY) continue;
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < rad * rad) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = rad - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          const dLeft = Math.abs(x - c.minX);
          const dRight = Math.abs(c.maxX - x);
          const dTop = Math.abs(z - c.minZ);
          const dBot = Math.abs(c.maxZ - z);
          const minD = Math.min(dLeft, dRight, dTop, dBot);
          if (minD === dLeft) x = c.minX - rad;
          else if (minD === dRight) x = c.maxX + rad;
          else if (minD === dTop) z = c.minZ - rad;
          else z = c.maxZ + rad;
        }
      }
    }
    return [x, z];
  }

  private performPunchHitCheck(): void {
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    _punchOrigin.set(this.playerPos.x + sinY * 1.1, this.playerPos.y + 0.9, this.playerPos.z + cosY * 1.1);

    let hitAny = false;
    for (const prop of this.world.punchableProps) {
      const dx = prop.position.x - _punchOrigin.x;
      const dz = prop.position.z - _punchOrigin.z;
      const dist = Math.hypot(dx, dz);
      if (dist < prop.radius + 1.25) {
        hitAny = true;
        const nx = dist > 0.05 ? dx / dist : sinY;
        const nz = dist > 0.05 ? dz / dist : cosY;
        prop.velocity.set(nx * 10.5 + sinY * 4.0, 5.8 + Math.random() * 2.2, nz * 10.5 + cosY * 4.0);
        prop.rotVelocity.set(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
        );
        this.spawnParticles(prop.position.x, prop.position.y + 0.5, prop.position.z, 12, 0xfbbf24, 4.4, 1.1);

        if (prop.kind === 'matka' && prop.bonusCooldown <= 0) {
          prop.bonusCooldown = 4.0;
          this.earnCash(50, 'Matka Bonus');
          this.spawnParticles(prop.position.x, prop.position.y + 0.8, prop.position.z, 18, 0xfacc15, 5.2, 1.2);
          this.onEventToast?.(true, 'Matka Smashed! +₹50 Cash Bonus!');
        }
      }
    }
    this.audio.playPunch(hitAny);
    if (!hitAny) {
      this.spawnParticles(_punchOrigin.x, _punchOrigin.y + 0.15, _punchOrigin.z, 4, 0xf8fafc, 2.2, 0.7);
    }
  }

  private findNearestVehicle(): DriveableVehicle | null {
    let best: DriveableVehicle | null = null;
    let bestDist = 4.35;
    for (const v of this.vehicles) {
      const dist = Math.hypot(v.position.x - this.playerPos.x, v.position.z - this.playerPos.z);
      if (dist < bestDist) {
        bestDist = dist;
        best = v;
      }
    }
    return best;
  }

  private stepVehicleDriving(dt: number): void {
    const v = this.activeVehicle!;
    const cfg = v.config;

    const kbLeft = !this.phoneOpen && (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft'));
    const kbRight = !this.phoneOpen && (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight'));
    const kbGas = !this.phoneOpen && (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp'));
    const kbBrake = !this.phoneOpen && (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown'));
    const kbFlyUp = !this.phoneOpen && this.keysDown.has('Space');
    const kbFlyDown =
      !this.phoneOpen &&
      (this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight') || this.keysDown.has('KeyQ'));

    const gasPressed = this.input.accelerate || kbGas;
    const brakePressed = this.input.brakeReverse || kbBrake;
    const leftPressed = this.input.steerLeft || kbLeft;
    const rightPressed = this.input.steerRight || kbRight;

    const steerDir = (leftPressed ? 1 : 0) - (rightPressed ? 1 : 0);
    const targetSteerAngle = steerDir * 0.44;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, targetSteerAngle, 12, dt);

    const nitroBoostMult = this.nitroTimer > 0 ? 1.55 : 1.0;
    const effectiveMaxSpeed = cfg.maxSpeed * nitroBoostMult;
    const effectiveAccel = cfg.accel * (this.nitroTimer > 0 ? 1.9 : 1.0);

    if (gasPressed && !brakePressed) {
      if (v.speed < 0) v.speed = Math.min(0, v.speed + cfg.brakeDecel * dt);
      else v.speed = Math.min(effectiveMaxSpeed, v.speed + effectiveAccel * dt);
    } else if (this.nitroTimer > 0 && !brakePressed) {
      v.speed = Math.min(effectiveMaxSpeed, v.speed + effectiveAccel * 0.85 * dt);
    } else if (brakePressed && !gasPressed) {
      if (v.speed > 0.25) v.speed = Math.max(0, v.speed - cfg.brakeDecel * dt);
      else v.speed = Math.max(-cfg.reverseSpeed, v.speed - cfg.accel * 0.65 * dt);
    } else {
      const drag = cfg.canFly ? 4.2 : 5.4;
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * drag * dt;
    }
    if (this.nitroTimer <= 0 && v.speed > cfg.maxSpeed) {
      v.speed = THREE.MathUtils.damp(v.speed, cfg.maxSpeed, 3.2, dt);
    }

    const speedMag = Math.abs(v.speed);
    if (cfg.canFly) {
      const turnFactor = 0.55 + 0.45 * Math.min(1, speedMag / 10);
      v.yaw += steerDir * cfg.turnSpeed * turnFactor * dt;
    } else if (speedMag > 0.25) {
      const turnFactor = Math.min(1, speedMag / 5.5) * (v.speed >= 0 ? 1 : -1);
      v.yaw += steerDir * cfg.turnSpeed * turnFactor * dt;
    }

    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const desiredX = v.position.x + fwdX * v.speed * dt;
    const desiredZ = v.position.z + fwdZ * v.speed * dt;
    const [resolvedX, resolvedZ] = this.resolveHorizontalCollisions(
      desiredX,
      desiredZ,
      v.position.y + 0.4,
      cfg.collisionRadius,
    );

    if (Math.hypot(resolvedX - desiredX, resolvedZ - desiredZ) > 0.03) {
      if (speedMag > 5.2 && v.damageCooldown <= 0) {
        const dmg = Math.min(28, Math.max(8, Math.round((speedMag - 4.2) * 1.8)));
        v.applyDamage(dmg);
        this.audio.playDoorClunk();
        this.spawnParticles(v.position.x, v.position.y + 0.8, v.position.z, 10, 0xf97316, 4.2, 1.0);
      }
      v.speed *= 0.45;
    }
    v.position.x = resolvedX;
    v.position.z = resolvedZ;

    // Gentle separation from other parked vehicles
    for (const other of this.vehicles) {
      if (other === v) continue;
      const dx = v.position.x - other.position.x;
      const dz = v.position.z - other.position.z;
      const minDist = cfg.collisionRadius + other.config.collisionRadius;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist && dist > 0.01 && Math.abs(v.position.y - other.position.y) < 1.8) {
        if (speedMag > 6.5 && v.damageCooldown <= 0) {
          v.applyDamage(Math.min(18, Math.round((speedMag - 5) * 1.4)));
        }
        const push = (minDist - dist) * 0.65;
        v.position.x += (dx / dist) * push;
        v.position.z += (dz / dist) * push;
        v.speed *= 0.72;
      }
    }

    // Check traffic car bumps
    if (speedMag > 5.0 && v.damageCooldown <= 0) {
      for (const tc of this.cityLife.getTrafficDots()) {
        if (Math.hypot(v.position.x - tc.x, v.position.z - tc.z) < cfg.collisionRadius + 1.45 && v.position.y < 1.6) {
          v.applyDamage(Math.min(22, Math.max(8, Math.round((speedMag - 4) * 1.5))));
          v.speed *= 0.4;
          this.audio.playDoorClunk();
          this.spawnParticles(v.position.x, v.position.y + 0.8, v.position.z, 10, 0xef4444, 4.0, 1.0);
          break;
        }
      }
    }

    const groundCenter = this.world.getGroundHeight(v.position.x, v.position.z);

    if (cfg.canFly) {
      const flyUpPressed = this.input.flyUp || kbFlyUp;
      const flyDownPressed = this.input.flyDown || kbFlyDown;
      const climbInput = (flyUpPressed ? 1 : 0) - (flyDownPressed ? 1 : 0);
      v.hoverAltitude = THREE.MathUtils.clamp(v.hoverAltitude + climbInput * 10.5 * dt, 0, 28);
      const targetY = Math.max(0.02, groundCenter.height) + cfg.baseHoverHeight + v.hoverAltitude;
      v.position.y = THREE.MathUtils.damp(v.position.y, targetY, 8, dt);
      v.verticalVelocity = 0;
      v.isGrounded = v.hoverAltitude < 0.2;
      v.pitch = THREE.MathUtils.clamp((v.speed / cfg.maxSpeed) * 0.14 - climbInput * 0.22, -0.32, 0.28);
    } else {
      v.verticalVelocity -= 24.5 * dt;
      v.position.y += v.verticalVelocity * dt;

      if (
        this.vehicleWasOnRamp &&
        !groundCenter.onRamp &&
        v.isGrounded &&
        v.speed > 9.5 &&
        this.vehicleLastRampBoost > 2.2
      ) {
        v.verticalVelocity = 6.8 + v.speed * 0.32;
        v.isGrounded = false;
        this.audio.playJump(true);
        this.spawnParticles(v.position.x, v.position.y + 0.3, v.position.z, 12, 0xfbbf24, 4.4, 1.1);
        if (this.stuntBonusCooldown <= 0) {
          this.stuntBonusCooldown = 5.0;
          this.earnCash(100, 'Stunt Jump');
          this.onEventToast?.(true, 'Awesome Stunt Jump! +₹100 Coins!');
        }
      }

      const floorY = Math.max(groundCenter.height, -0.8);
      if (v.position.y <= floorY + 0.05 && v.verticalVelocity <= 0) {
        v.position.y = floorY;
        v.verticalVelocity = 0;
        v.isGrounded = true;
      } else if (groundCenter.onRamp && v.isGrounded && Math.abs(v.position.y - floorY) < 0.85) {
        v.position.y = floorY;
        v.verticalVelocity = 0;
      } else if (v.position.y > floorY + 0.18) {
        v.isGrounded = false;
      }

      const frontG = this.world.getGroundHeight(v.position.x + fwdX * 1.2, v.position.z + fwdZ * 1.2);
      const rearG = this.world.getGroundHeight(v.position.x - fwdX * 1.2, v.position.z - fwdZ * 1.2);
      if (v.isGrounded) {
        v.pitch = THREE.MathUtils.clamp(-Math.atan2(frontG.height - rearG.height, 2.4), -0.45, 0.45);
      } else {
        v.pitch = THREE.MathUtils.clamp(-v.verticalVelocity * 0.032, -0.38, 0.38);
      }

      this.vehicleWasOnRamp = groundCenter.onRamp;
      this.vehicleLastRampBoost = groundCenter.rampBoost;
    }

    if (speedMag > 2.5) {
      for (const prop of this.world.punchableProps) {
        const dx = prop.position.x - v.position.x;
        const dz = prop.position.z - v.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < cfg.collisionRadius + prop.radius + 0.25 && Math.abs(prop.position.y - v.position.y) < 1.5) {
          const nx = dist > 0.05 ? dx / dist : fwdX;
          const nz = dist > 0.05 ? dz / dist : fwdZ;
          prop.velocity.set(nx * (6 + speedMag * 0.65), 4.5 + speedMag * 0.2, nz * (6 + speedMag * 0.65));
          prop.rotVelocity.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
        }
      }
    }

    this.trailTimer += dt;
    if (this.nitroTimer > 0 && this.trailTimer > 0.035) {
      this.trailTimer = 0;
      this.spawnParticles(
        v.position.x - fwdX * 1.35,
        v.position.y + 0.32,
        v.position.z - fwdZ * 1.35,
        3,
        Math.random() > 0.4 ? 0x22d3ee : 0xff6b00,
        2.6 + speedMag * 0.1,
        1.15,
      );
    } else if (cfg.type === 'ghost_bike' && this.trailTimer > 0.05) {
      this.trailTimer = 0;
      this.spawnParticles(
        v.position.x - fwdX * 0.95,
        v.position.y + 0.22,
        v.position.z - fwdZ * 0.95,
        speedMag > 4 ? 3 : 1,
        0xff6d00,
        1.6 + speedMag * 0.08,
        0.95,
      );
    } else if (cfg.type === 'hover_bike' && this.trailTimer > 0.06) {
      this.trailTimer = 0;
      this.spawnParticles(v.position.x - fwdX * 1.15, v.position.y + 0.52, v.position.z - fwdZ * 1.15, 2, 0x22d3ee, 1.4, 0.85);
    } else if (v.isGrounded && speedMag > 8.5 && this.trailTimer > 0.11) {
      this.trailTimer = 0;
      this.spawnParticles(v.position.x - fwdX * 1.35, v.position.y + 0.12, v.position.z - fwdZ * 1.35, 2, 0xd6c7b2, 1.6, 0.85);
    }

    this.audio.updateEngine(true, cfg.type, speedMag / cfg.maxSpeed, gasPressed || this.nitroTimer > 0);

    this.playerPos.copy(v.position);
    this.playerYaw = v.yaw;
    this.playerVel.set(fwdX * v.speed, v.verticalVelocity, fwdZ * v.speed);
    this.isGrounded = v.isGrounded;
    this.inWater = false;

    this.player.update({
      dt,
      elapsed: this.elapsed,
      moveSpeed: speedMag,
      maxRunSpeed: cfg.maxSpeed,
      isRunning: false,
      isGrounded: true,
      verticalVelocity: 0,
      inWater: false,
      punchTimer: 0,
      punchDuration: this.punchDuration,
      punchSide: 1,
      seatedMode: cfg.category === 'car' ? 'car' : 'bike',
      steerAngle: v.steerAngle,
    });

    if (!this.isOrbitDragging) {
      const yawDiff = normalizeAngleDelta(this.cameraYaw, v.yaw);
      this.cameraYaw += yawDiff * (1 - Math.exp(-5.2 * dt));
      const targetPitch = this.cameraModePitches[this.cameraDistanceMode] * 0.92;
      this.cameraPitch = THREE.MathUtils.damp(this.cameraPitch, targetPitch, 5.5, dt);
    }

    const nitroFovBoost = this.nitroTimer > 0 ? 9 : 0;
    const targetFov = 56 + THREE.MathUtils.clamp((speedMag / cfg.maxSpeed) * 13, 0, 14) + nitroFovBoost;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    const targetCamDist =
      cfg.cameraDistance + (this.cameraDistanceMode === 1 ? 4.4 : this.cameraDistanceMode === 2 ? -1.6 : 0);
    this.smoothedCamDist = THREE.MathUtils.damp(this.smoothedCamDist, targetCamDist, 7, dt);
    const horizDist = Math.cos(this.cameraPitch) * this.smoothedCamDist;
    const vertOffset = Math.sin(this.cameraPitch) * this.smoothedCamDist + cfg.cameraHeight * 0.62;

    _camGoal.set(
      v.position.x - Math.sin(this.cameraYaw) * horizDist,
      Math.max(1.1, v.position.y + vertOffset),
      v.position.z - Math.cos(this.cameraYaw) * horizDist,
    );
    _camTarget.set(v.position.x, v.position.y + 1.35, v.position.z);

    this.currentCamPos.lerp(_camGoal, 1 - Math.exp(-10 * dt));
    this.currentLookAt.lerp(_camTarget, 1 - Math.exp(-15 * dt));
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  private stepOnFoot(dt: number): void {
    this.audio.updateEngine(false, null, 0, false);

    let kbX = 0;
    let kbY = 0;
    if (!this.phoneOpen) {
      if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) kbX -= 1;
      if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) kbX += 1;
      if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) kbY += 1;
      if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) kbY -= 1;
    }

    const rawX = Math.abs(this.input.moveX) > 0.05 ? this.input.moveX : kbX;
    const rawY = Math.abs(this.input.moveY) > 0.05 ? this.input.moveY : kbY;
    const rawMag = Math.min(1, Math.hypot(rawX, rawY));

    const kbShift = !this.phoneOpen && (this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight'));
    const wantRun = this.input.runToggle || this.input.runHeld || kbShift;

    const fwdX = Math.sin(this.cameraYaw);
    const fwdZ = Math.cos(this.cameraYaw);
    const rightX = -Math.cos(this.cameraYaw);
    const rightZ = Math.sin(this.cameraYaw);

    _moveDir.set(fwdX * rawY + rightX * rawX, 0, fwdZ * rawY + rightZ * rawX);
    if (_moveDir.lengthSq() > 0.0001) {
      _moveDir.normalize();
    }

    // 2-Hit Punch Combo
    if (this.input.punchQueued) {
      this.input.punchQueued = false;
      if (this.punchTimer <= 0.08) {
        this.punchTimer = this.punchDuration;
        this.punchSide = this.punchSide === 1 ? -1 : 1;
        this.punchHitChecked = false;
        this.playerVel.x += Math.sin(this.playerYaw) * 2.4;
        this.playerVel.z += Math.cos(this.playerYaw) * 2.4;
      }
    }

    if (this.punchTimer > 0) {
      this.punchTimer = Math.max(0, this.punchTimer - dt);
      const progress = 1 - this.punchTimer / this.punchDuration;
      if (!this.punchHitChecked && progress >= 0.28) {
        this.punchHitChecked = true;
        this.performPunchHitCheck();
      }
    }

    const maxRunSpeed = 9.4;
    const maxWalkSpeed = 4.8;
    const targetMaxSpeed = this.inWater ? 3.2 : wantRun ? maxRunSpeed : maxWalkSpeed;
    const targetVx = _moveDir.x * targetMaxSpeed * rawMag;
    const targetVz = _moveDir.z * targetMaxSpeed * rawMag;

    const accelRate = this.isGrounded ? 11.5 : 4.2;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accelRate, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accelRate, dt);

    if (rawMag > 0.08) {
      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      const deltaYaw = normalizeAngleDelta(this.playerYaw, targetYaw);
      this.playerYaw += deltaYaw * (1 - Math.exp(-13 * dt));

      if (!this.isOrbitDragging && Math.abs(rawX) > 0.2 && rawY > -0.2) {
        this.cameraYaw -= rawX * dt * 0.65;
      }
    }

    const groundBefore = this.world.getGroundHeight(this.playerPos.x, this.playerPos.z);

    if (this.input.jumpQueued) {
      this.input.jumpQueued = false;
      if (this.isGrounded || this.inWater) {
        const rampExtra = groundBefore.onRamp ? groundBefore.rampBoost : 0;
        const speedBonus = Math.hypot(this.playerVel.x, this.playerVel.z) * 0.22;
        const baseJump = this.superJumpActive ? 16.4 : this.inWater ? 8.6 : 8.2;
        this.playerVel.y = baseJump + rampExtra + (groundBefore.onRamp ? speedBonus : 0);
        this.isGrounded = false;
        this.audio.playJump(this.superJumpActive || rampExtra > 1.5);
        this.spawnParticles(
          this.playerPos.x,
          this.playerPos.y + 0.1,
          this.playerPos.z,
          this.superJumpActive ? 14 : rampExtra > 1.5 ? 10 : 6,
          this.superJumpActive ? 0xfacc15 : this.inWater ? 0x67e8f9 : 0xe7dcc8,
          this.superJumpActive ? 4.8 : rampExtra > 1.5 ? 3.8 : 2.2,
          this.superJumpActive ? 1.25 : 1.0,
        );
      }
    }

    const gravity = this.inWater && this.playerVel.y < 0 ? 11.0 : 22.5;
    this.playerVel.y -= gravity * dt;

    const nextX = this.playerPos.x + this.playerVel.x * dt;
    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    const [resolvedX, resolvedZ] = this.resolveHorizontalCollisions(nextX, nextZ, this.playerPos.y, 0.42);
    this.playerPos.x = resolvedX;
    this.playerPos.z = resolvedZ;
    this.playerPos.y += this.playerVel.y * dt;

    for (const v of this.vehicles) {
      const dx = this.playerPos.x - v.position.x;
      const dz = this.playerPos.z - v.position.z;
      const minDist = v.config.collisionRadius + 0.35;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist && dist > 0.01 && Math.abs(this.playerPos.y - v.position.y) < 1.5) {
        const push = minDist - dist;
        this.playerPos.x += (dx / dist) * push;
        this.playerPos.z += (dz / dist) * push;
      }
    }

    const groundAfter = this.world.getGroundHeight(this.playerPos.x, this.playerPos.z);

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.wasOnRamp && !groundAfter.onRamp && this.isGrounded && horizSpeed > 5.5 && this.lastRampBoost > 2.5) {
      this.playerVel.y = (this.superJumpActive ? 11.0 : 6.2) + horizSpeed * 0.42;
      this.isGrounded = false;
      this.audio.playJump(true);
      this.spawnParticles(this.playerPos.x, this.playerPos.y, this.playerPos.z, 10, 0xfbbf24, 3.6, 1.0);
    }

    if (this.playerPos.y <= groundAfter.height + 0.04 && this.playerVel.y <= 0) {
      this.playerPos.y = groundAfter.height;
      this.playerVel.y = 0;
      this.isGrounded = true;
    } else if (groundAfter.onRamp && this.isGrounded && Math.abs(this.playerPos.y - groundAfter.height) < 0.7) {
      this.playerPos.y = groundAfter.height;
      this.playerVel.y = 0;
    } else if (this.playerPos.y > groundAfter.height + 0.14) {
      this.isGrounded = false;
    }

    this.wasOnRamp = groundAfter.onRamp;
    this.lastRampBoost = groundAfter.rampBoost;

    const pool = this.world.layout.pool;
    const nowInWater =
      this.playerPos.x > pool.minX + 0.1 &&
      this.playerPos.x < pool.maxX - 0.1 &&
      this.playerPos.z > pool.minZ + 0.1 &&
      this.playerPos.z < pool.maxZ - 0.1 &&
      this.playerPos.y < pool.waterY + 0.08;

    if (nowInWater && !this.inWater) {
      this.audio.playSplash();
      this.spawnParticles(this.playerPos.x, pool.waterY + 0.1, this.playerPos.z, 14, 0x7dd3fc, 4.2, 1.2);
    }
    this.inWater = nowInWater;

    if (this.isGrounded && horizSpeed > 5.8 && !this.inWater) {
      this.dustTimer += dt;
      if (this.dustTimer > 0.14) {
        this.dustTimer = 0;
        this.spawnParticles(this.playerPos.x, this.playerPos.y + 0.06, this.playerPos.z, 2, 0xd6c7b2, 1.4, 0.75);
      }
    } else if (this.inWater && horizSpeed > 1.2) {
      this.dustTimer += dt;
      if (this.dustTimer > 0.18) {
        this.dustTimer = 0;
        this.spawnParticles(this.playerPos.x, pool.waterY + 0.05, this.playerPos.z, 3, 0xa5f3fc, 1.8, 0.85);
      }
    }

    // Update character transform & procedural animation rig
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.set(0, this.playerYaw, 0);
    this.player.update({
      dt,
      elapsed: this.elapsed,
      moveSpeed: horizSpeed,
      maxRunSpeed,
      isRunning: wantRun && horizSpeed > 5.0 && !this.inWater,
      isGrounded: this.isGrounded,
      verticalVelocity: this.playerVel.y,
      inWater: this.inWater,
      punchTimer: this.punchTimer,
      punchDuration: this.punchDuration,
      punchSide: this.punchSide,
      seatedMode: 'none',
      isEating: this.eatingTimer > 0,
    });
    this.player.updateContactShadow(this.playerPos.y - groundAfter.height, this.inWater);

    // Smooth third-person camera with 3 selectable views (Follow, High, Close) & indoor ceiling pull-in
    const targetFov = wantRun && horizSpeed > 5.2 ? 65 : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    if (!this.isOrbitDragging) {
      this.cameraPitch = THREE.MathUtils.damp(
        this.cameraPitch,
        this.cameraModePitches[this.cameraDistanceMode],
        5.5,
        dt,
      );
    }

    const insideBuilding = this.world.isInsideBuilding(this.playerPos.x, this.playerPos.z);
    const targetDist = this.cameraDistances[this.cameraDistanceMode];
    this.smoothedCamDist = THREE.MathUtils.damp(this.smoothedCamDist, targetDist, 7.5, dt);
    const effectiveDist = insideBuilding ? Math.min(this.smoothedCamDist, 3.05) : this.smoothedCamDist;
    const effectivePitch = insideBuilding ? Math.min(this.cameraPitch, 0.38) : this.cameraPitch;
    const horizDist = Math.cos(effectivePitch) * effectiveDist;
    const vertOffset = Math.sin(effectivePitch) * effectiveDist + (insideBuilding ? 1.38 : 1.55);

    let camY = Math.max(0.85, this.playerPos.y + vertOffset);
    if (insideBuilding) {
      camY = Math.min(camY, insideBuilding.ceilingY - 0.38);
    }

    _camGoal.set(
      this.playerPos.x - Math.sin(this.cameraYaw) * horizDist,
      camY,
      this.playerPos.z - Math.cos(this.cameraYaw) * horizDist,
    );
    _camTarget.set(this.playerPos.x, this.playerPos.y + 1.38, this.playerPos.z);

    // Wall-clipping guard
    const dx = _camGoal.x - _camTarget.x;
    const dy = _camGoal.y - _camTarget.y;
    const dz = _camGoal.z - _camTarget.z;
    const segLen = Math.hypot(dx, dy, dz);
    if (segLen > 0.6) {
      const steps = 12;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const px = _camTarget.x + dx * t;
        const py = _camTarget.y + dy * t;
        const pz = _camTarget.z + dz * t;
        let blocked = false;
        for (const c of this.world.layout.colliders) {
          if (c.maxY !== undefined && py > c.maxY) continue;
          if (px >= c.minX - 0.16 && px <= c.maxX + 0.16 && pz >= c.minZ - 0.16 && pz <= c.maxZ + 0.16) {
            const safeT = Math.max(0.24, (s - 1.35) / steps);
            _camGoal.set(_camTarget.x + dx * safeT, _camTarget.y + dy * safeT, _camTarget.z + dz * safeT);
            blocked = true;
            break;
          }
        }
        if (blocked) break;
      }
    }

    this.currentCamPos.lerp(_camGoal, 1 - Math.exp(-12 * dt));
    this.currentLookAt.lerp(_camTarget, 1 - Math.exp(-14 * dt));
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  private updateWeatherAndAtmosphere(dt: number): void {
    const targetTopHex = this.isNight ? 0x050b18 : this.isRaining ? 0x2c3e52 : 0x2e7bd6;
    const targetHorHex = this.isNight ? 0x132038 : this.isRaining ? 0x627488 : 0xd5ebfc;
    const targetSunHex = this.isNight ? 0x6488cc : this.isRaining ? 0x94a3b8 : 0xfff1cc;

    const topCol = this.skyMat.uniforms.topColor.value as THREE.Color;
    const horCol = this.skyMat.uniforms.horizonColor.value as THREE.Color;
    const sunCol = this.skyMat.uniforms.sunColor.value as THREE.Color;
    const rate = 1 - Math.exp(-3.5 * dt);

    topCol.lerp(new THREE.Color(targetTopHex), rate);
    horCol.lerp(new THREE.Color(targetHorHex), rate);
    sunCol.lerp(new THREE.Color(targetSunHex), rate);
    (this.scene.background as THREE.Color).copy(horCol);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(horCol);
      this.scene.fog.density = THREE.MathUtils.damp(
        this.scene.fog.density,
        this.isRaining ? 0.0052 : this.isNight ? 0.0038 : 0.0028,
        3,
        dt,
      );
    }

    const targetHemi = this.isNight ? 0.34 : this.isRaining ? 0.56 : 0.78;
    const targetSun = this.isNight ? 0.42 : this.isRaining ? 0.92 : 2.15;
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, targetHemi, 3.5, dt);
    this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, targetSun, 3.5, dt);

    // Rain streak simulation centered smoothly around Villa Sharma
    if (this.isRaining) {
      const posAttr = this.rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = arr.length / 3;
      const fallSpeed = 28 * dt;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        arr[idx + 1] -= fallSpeed;
        arr[idx] += 2.2 * dt; // slight monsoon wind slant
        if (
          arr[idx + 1] < 0.1 ||
          Math.abs(arr[idx] - this.playerPos.x) > 42 ||
          Math.abs(arr[idx + 2] - this.playerPos.z) > 42
        ) {
          arr[idx] = this.playerPos.x + (Math.random() - 0.5) * 74;
          arr[idx + 1] = 20 + Math.random() * 10;
          arr[idx + 2] = this.playerPos.z + (Math.random() - 0.5) * 74;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Timers: Eating, Nitro, Stunt Cooldown, Smooth HP refill, City Café passive income
    if (this.eatingTimer > 0) this.eatingTimer = Math.max(0, this.eatingTimer - dt);
    if (this.nitroTimer > 0) this.nitroTimer = Math.max(0, this.nitroTimer - dt);
    if (this.nitroCooldown > 0) this.nitroCooldown = Math.max(0, this.nitroCooldown - dt);
    if (this.stuntBonusCooldown > 0) this.stuntBonusCooldown = Math.max(0, this.stuntBonusCooldown - dt);
    if (this.hp < this.hpTarget) {
      this.hp = Math.min(this.hpTarget, this.hp + 52 * dt);
    }

    if (this.npcBubbleTimer > 0) {
      this.npcBubbleTimer = Math.max(0, this.npcBubbleTimer - dt);
      if (this.npcBubbleTimer <= 0) {
        this.npcBubble = null;
      }
    }

    if (this.propertyOwned) {
      this.propertyIncomeTimer += dt;
      if (this.propertyIncomeTimer >= 20) {
        this.propertyIncomeTimer -= 20;
        this.earnCash(50, 'City Café Income');
        this.onEventToast?.(true, 'City Café Income: +₹50 added to your wallet!');
      }
    }

    if (this.activeVehicle) {
      this.stepVehicleDriving(dt);
      this.nearbyVehicle = null;
    } else {
      this.stepOnFoot(dt);
      this.nearbyVehicle = this.findNearestVehicle();
    }

    // Track Tutorial Completion & Step Counter (spawns Chai Wali after tutorial, Sharma Ji at 5000 steps)
    const stepDelta = Math.hypot(this.playerPos.x - this.lastStepPosX, this.playerPos.z - this.lastStepPosZ);
    if (stepDelta > 0.02) {
      this.stepCount += Math.max(1, Math.round(stepDelta * 22));
      this.lastStepPosX = this.playerPos.x;
      this.lastStepPosZ = this.playerPos.z;
    }
    if (!this.tutorialDone && (this.elapsed > 3.0 || this.stepCount >= 25)) {
      this.tutorialDone = true;
      if (!this.chaiWaliSpawned) {
        this.chaiWaliSpawned = true;
        this.syncMissionWorldBeacons();
        this.onEventToast?.(true, 'Chai Wali arrived near Courtyard Bench! Talk to earn cash!');
      }
    }
    if (!this.sharmaJiSpawned && this.stepCount >= 5000) {
      this.sharmaJiSpawned = true;
      this.syncMissionWorldBeacons();
      this.savePersistentState();
      this.onEventToast?.(true, '5000 Steps! Sharma Ji arrived near the Main Gate!');
      this.showNpcBubble('Sharma Ji', 'Beta 5000 kadam poore! Main Gate pe aao, Tiffin Service ka kaam hai!', 'tiffin', 5.5);
    }

    // Update all vehicles' visuals & parked roll-out
    for (const v of this.vehicles) {
      if (v !== this.activeVehicle && Math.abs(v.speed) > 0.02) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 4.5, dt);
        const [rx, rz] = this.resolveHorizontalCollisions(
          v.position.x + Math.sin(v.yaw) * v.speed * dt,
          v.position.z + Math.cos(v.yaw) * v.speed * dt,
          v.position.y + 0.3,
          v.config.collisionRadius,
        );
        v.position.x = rx;
        v.position.z = rz;
      }
      const g = this.world.getGroundHeight(v.position.x, v.position.z);
      if (v !== this.activeVehicle && v.config.canFly) {
        v.hoverAltitude = THREE.MathUtils.damp(v.hoverAltitude, 0, 2.2, dt);
        v.position.y = THREE.MathUtils.damp(
          v.position.y,
          Math.max(0.02, g.height) + v.config.baseHoverHeight + v.hoverAltitude,
          4,
          dt,
        );
      }
      v.updateVisuals(dt, this.elapsed, g.height);
    }

    // Update Tomy (Pet Dog)
    this.petDog.update(
      dt,
      this.elapsed,
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.playerYaw,
      Boolean(this.activeVehicle),
      (nx, nz, y, rad) => this.resolveHorizontalCollisions(nx, nz, y, rad),
      (x, z) => this.world.getGroundHeight(x, z),
    );

    // Collect spinning 3D road coins (+₹100 each!)
    const pickedCoins = this.coinPickups.update(
      dt,
      this.elapsed,
      this.playerPos.x,
      this.playerPos.z,
      Boolean(this.activeVehicle),
    );
    for (const c of pickedCoins) {
      this.earnCash(100, 'Road Coin');
      this.spawnParticles(c.x, 0.9, c.z, 14, 0xfacc15, 4.2, 1.0);
      this.onEventToast?.(true, '+₹100 Coin Collected!');
    }

    // Check nearby interactive POIs (Shop, Hotel, Chai Tapri, City Café Property), Mission Givers & Tomy
    this.nearbyPoi = null;
    this.nearbyInteractable = null;
    if (!this.activeVehicle) {
      for (const poi of this.world.layout.pois) {
        if (poi.id === 'shop' || poi.id === 'hotel' || poi.id === 'tapri' || poi.id === 'property') {
          if (Math.hypot(this.playerPos.x - poi.x, this.playerPos.z - poi.z) <= poi.radius) {
            this.nearbyPoi = poi.id;
            break;
          }
        }
      }
      if (!this.activeMissionId) {
        if (
          this.chaiWaliSpawned &&
          Math.hypot(this.playerPos.x - this.cityLife.chaiWaliPos.x, this.playerPos.z - this.cityLife.chaiWaliPos.z) <=
            3.3
        ) {
          this.nearbyInteractable = 'chai_wali';
        } else if (
          this.sharmaJiSpawned &&
          Math.hypot(this.playerPos.x - this.cityLife.sharmaJiPos.x, this.playerPos.z - this.cityLife.sharmaJiPos.z) <=
            3.3
        ) {
          this.nearbyInteractable = 'sharma_ji';
        } else if (Math.hypot(this.playerPos.x + 5.6, this.playerPos.z - 11.2) <= 2.9) {
          this.nearbyInteractable = 'sprint_flag';
        }
      }
    }
    this.nearbyDog =
      !this.activeVehicle &&
      !this.petDog.joined &&
      Math.hypot(this.playerPos.x - this.petDog.position.x, this.playerPos.z - this.petDog.position.z) <= 3.0;

    // Step Active Cash Earning Mission Logic (Chai Delivery, Tiffin Service, Sharma Villa Sprint)
    if (this.activeMissionId === 'chai_delivery') {
      const bike = this.vehicles.find((v) => v.config.type === 'blue_moto');
      if (bike && bike.health <= 0) {
        if (this.activeVehicle === bike) this.enterOrExitVehicle();
        bike.repair();
        this.failActiveMission('Blue Motorcycle Destroyed! Chai Delivery Failed.');
      } else if (this.chaiStage === 'deliver') {
        this.missionTimer = Math.max(0, this.missionTimer - dt);
        if (this.missionTimer <= 0) {
          this.failActiveMission('Time Up (120s)! Chai got cold!');
        }
      }
    } else if (this.activeMissionId === 'tiffin_service') {
      const sedan = this.vehicles.find((v) => v.config.type === 'yellow_sedan');
      if (sedan && sedan.health <= 0) {
        if (this.activeVehicle === sedan) this.enterOrExitVehicle();
        sedan.repair();
        this.failActiveMission('Yellow Sedan Destroyed! Tiffin Service Failed.');
      } else if (this.tiffinStage === 'pickup_villa') {
        const distDoor = Math.hypot(this.playerPos.x + 5.7, this.playerPos.z + 4.5);
        if (this.activeVehicle?.config.type === 'yellow_sedan' && distDoor <= 6.5) {
          this.tiffinStage = 'deliver';
          this.missionTimer = 180;
          this.syncMissionWorldBeacons();
          this.audio.playCoinChime();
          this.spawnParticles(-5.7, 1.2, -4.5, 20, 0xf97316, 4.4, 1.1);
          this.onEventToast?.(true, 'Hot Tiffin Loaded! Follow orange waypoint on far street (180s)!');
          this.emitHudSnapshot();
        }
      } else if (this.tiffinStage === 'deliver') {
        this.missionTimer = Math.max(0, this.missionTimer - dt);
        if (this.missionTimer <= 0) {
          this.failActiveMission('Tiffin got cold (180s)! Mission Failed.');
        }
      }
    } else if (this.activeMissionId === 'villa_sprint' && this.sprintStage === 'racing') {
      this.missionTimer = Math.max(0, this.missionTimer - dt);
      const cp = this.sprintCheckpoints[this.sprintCpIndex];
      if (cp && Math.hypot(this.playerPos.x - cp.x, this.playerPos.z - cp.z) <= 6.8) {
        this.spawnParticles(cp.x, 1.4, cp.z, 22, 0xfacc15, 5.2, 1.25);
        if (this.sprintCpIndex + 1 >= this.sprintCheckpoints.length) {
          const reward = this.sprintFirstDone ? 50 : 200;
          this.sprintFirstDone = true;
          this.activeMissionId = null;
          this.syncMissionWorldBeacons();
          this.earnCash(reward, 'Sharma Villa Sprint');
          this.audio.playCheatChime(true);
          this.onEventToast?.(true, `Sharma Villa Sprint Complete! +₹${reward} Earned!`);
          this.showNpcBubble('Sprint Flag', `Amazing lap! You earned ₹${reward} at the Finish Line!`, 'sprint', 5.5);
        } else {
          this.sprintCpIndex += 1;
          this.audio.playCoinChime();
          this.syncMissionWorldBeacons();
          this.onEventToast?.(
            true,
            `Checkpoint ${this.sprintCpIndex}/${this.sprintCheckpoints.length} cleared!`,
          );
        }
        this.emitHudSnapshot();
      } else if (this.missionTimer <= 0) {
        this.failActiveMission('Sprint Time Up (90s)! Try again at the Race Flag.');
      }
    }

    // Check Legacy Hotel Tiffin Delivery Drop-Off completion!
    if (this.deliveryStage === 'dropoff') {
      const distDel = Math.hypot(
        this.playerPos.x - this.deliveryTarget.x,
        this.playerPos.z - this.deliveryTarget.z,
      );
      if (distDel <= 4.8) {
        this.deliveryStage = 'none';
        this.world.setDeliveryBeaconVisible(false);
        this.earnCash(200, 'Hotel Tiffin');
        this.audio.playCheatChime(true);
        this.spawnParticles(this.deliveryTarget.x, 1.3, this.deliveryTarget.z, 24, 0x38bdf8, 5.0, 1.2);
        this.onEventToast?.(true, 'Tiffin Delivered! +₹200 Bonus Earned!');
        this.emitHudSnapshot();
      }
    }

    // Check Timed Checkpoint / Speed Challenge!
    if (this.checkpointActive) {
      this.checkpointTimeLeft = Math.max(0, this.checkpointTimeLeft - dt);
      const distCp = Math.hypot(this.playerPos.x - this.checkpointX, this.playerPos.z - this.checkpointZ);
      if (distCp <= 5.6) {
        this.checkpointActive = false;
        this.world.setCheckpointTarget(false, 0, 0);
        this.earnCash(250, 'Race Checkpoint');
        this.audio.playCheatChime(true);
        this.spawnParticles(this.checkpointX, 1.4, this.checkpointZ, 28, 0xfacc15, 5.8, 1.35);
        this.onEventToast?.(true, 'Checkpoint Reached! +₹250 Speed Bonus!');
        this.emitHudSnapshot();
      } else if (this.checkpointTimeLeft <= 0) {
        this.checkpointActive = false;
        this.world.setCheckpointTarget(false, 0, 0);
        this.audio.playCheatChime(false);
        this.onEventToast?.(false, 'Time Up! Tap RACE to try another checkpoint.');
        this.emitHudSnapshot();
      }
    }

    // Update walking NPCs, cruising AI traffic cars, weather & sun shadow frustum
    this.cityLife.update(dt, this.playerPos.x, this.playerPos.z);
    this.updateWeatherAndAtmosphere(dt);

    this.sunLight.position.set(this.playerPos.x + 26, 38, this.playerPos.z + 20);
    this.sunLight.target.position.set(this.playerPos.x, 0, this.playerPos.z);

    this.world.update(dt, this.elapsed);
    this.updateParticles(dt);

    // Emit HUD snapshot at ~20Hz
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private buildMissionHudState(): HudSnapshot['mission'] {
    const waypoints: MissionWaypointDot[] = [];
    let title = '';
    let objective = '';
    const targetText = this.chaiWaliSpawned
      ? '🎯 Target: Find Work in Courtyard'
      : '🎯 Target: Move in Courtyard to unlock Work';

    if (this.activeMissionId === 'chai_delivery') {
      title = 'Chai Delivery';
      if (this.chaiStage === 'board_bike') {
        objective = 'Enter Blue Motorcycle in Courtyard';
        const bike = this.vehicles.find((v) => v.config.type === 'blue_moto');
        if (bike) {
          waypoints.push({ x: bike.position.x, z: bike.position.z, color: '#22c55e', glyph: 'M', kind: 'pickup' });
        }
      } else {
        const doneCount = this.chaiStops.filter((s) => s.done).length;
        const nextStop = this.chaiStops.find((s) => !s.done);
        objective = `Deliver ${doneCount}/3 Chais (${nextStop?.name ?? 'Done'}) / ${Math.ceil(this.missionTimer)}s`;
        for (const st of this.chaiStops) {
          if (!st.done) {
            waypoints.push({ x: st.x, z: st.z, color: '#22c55e', glyph: '▼', kind: 'chai' });
          }
        }
      }
    } else if (this.activeMissionId === 'tiffin_service') {
      title = 'Tiffin Service';
      if (this.tiffinStage === 'board_sedan') {
        objective = 'Enter Yellow Sedan outside Gate';
        const sedan = this.vehicles.find((v) => v.config.type === 'yellow_sedan');
        if (sedan) {
          waypoints.push({ x: sedan.position.x, z: sedan.position.z, color: '#facc15', glyph: 'S', kind: 'pickup' });
        }
      } else if (this.tiffinStage === 'pickup_villa') {
        objective = 'Drive to Villa Front Door (Pickup)';
        waypoints.push({ x: -5.7, z: -4.5, color: '#facc15', glyph: 'V', kind: 'pickup' });
      } else {
        const dist = Math.round(
          Math.hypot(
            this.playerPos.x - this.cityLife.tiffinCustomerPos.x,
            this.playerPos.z - this.cityLife.tiffinCustomerPos.z,
          ),
        );
        objective = `Deliver Hot Tiffin (${dist}m East) / ${Math.ceil(this.missionTimer)}s`;
        waypoints.push({
          x: this.cityLife.tiffinCustomerPos.x,
          z: this.cityLife.tiffinCustomerPos.z,
          color: '#f97316',
          glyph: 'T',
          kind: 'tiffin',
        });
      }
    } else if (this.activeMissionId === 'villa_sprint') {
      title = 'Sharma Villa Sprint';
      if (this.sprintStage === 'board_jeep') {
        objective = 'Enter Red Jeep near Race Flag';
        const jeep = this.vehicles.find((v) => v.config.type === 'thar');
        if (jeep) {
          waypoints.push({ x: jeep.position.x, z: jeep.position.z, color: '#facc15', glyph: 'J', kind: 'pickup' });
        }
      } else {
        const cp = this.sprintCheckpoints[this.sprintCpIndex] ?? this.sprintCheckpoints[0];
        objective = `CP ${this.sprintCpIndex + 1}/${this.sprintCheckpoints.length} (${cp.label}) / ${Math.ceil(this.missionTimer)}s`;
        waypoints.push({ x: cp.x, z: cp.z, color: '#facc15', glyph: '⚑', kind: 'sprint' });
      }
    }

    const deliverCheck = this.isDeliverActionReady();

    return {
      activeId: this.activeMissionId,
      title,
      objective,
      timeLeft: Math.ceil(this.missionTimer),
      targetText,
      stepCount: this.stepCount,
      chaiWaliSpawned: this.chaiWaliSpawned,
      sharmaJiSpawned: this.sharmaJiSpawned,
      sprintFirstDone: this.sprintFirstDone,
      waypoints,
      activeVehicleHealth: this.activeVehicle ? this.activeVehicle.health : null,
      canDeliverNow: deliverCheck.ready,
      deliverLabel: deliverCheck.label,
    };
  }

  private emitHudSnapshot(): void {
    const speed = this.activeVehicle
      ? Math.abs(this.activeVehicle.speed)
      : Math.hypot(this.playerVel.x, this.playerVel.z);

    let actionState: HudSnapshot['actionState'] = 'idle';
    if (this.activeVehicle) actionState = 'drive';
    else if (this.eatingTimer > 0) actionState = 'eat';
    else if (this.punchTimer > 0) actionState = 'punch';
    else if (!this.isGrounded && !this.inWater) actionState = 'jump';
    else if (this.inWater) actionState = 'swim';
    else if (speed > 5.2) actionState = 'run';
    else if (speed > 0.4) actionState = 'walk';

    const distDelivery = Math.round(
      Math.hypot(this.playerPos.x - this.deliveryTarget.x, this.playerPos.z - this.deliveryTarget.z),
    );
    const distCheckpoint = Math.round(
      Math.hypot(this.playerPos.x - this.checkpointX, this.playerPos.z - this.checkpointZ),
    );

    this.onHudUpdate({
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      cameraYaw: this.cameraYaw,
      speed,
      zoneName: this.world.getZoneName(this.playerPos.x, this.playerPos.z),
      actionState,
      inWater: this.inWater,
      superJumpActive: this.superJumpActive,
      isNight: this.isNight,
      isRaining: this.isRaining,
      cameraViewMode: this.cameraViewLabels[this.cameraDistanceMode],
      nearbyVehicle: this.nearbyVehicle ? this.nearbyVehicle.getSummary() : null,
      activeVehicle: this.activeVehicle ? this.activeVehicle.getSummary() : null,
      vehicles: this.vehicles.map((v) => v.getSummary()),
      trafficCars: this.cityLife.getTrafficDots(),
      npcs: this.cityLife.getNpcDots(),
      coinDots: this.coinPickups.getDots(),
      nitroActive: this.nitroTimer > 0,
      nitroCooldown: Math.ceil(this.nitroCooldown),
      canPaintVehicle: Boolean(this.activeVehicle && Math.abs(this.activeVehicle.speed) <= 1.2),
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      medkits: this.medkits,
      coins: this.coins,
      cashAnimSeq: this.cashAnimSeq,
      lastCashDelta: this.lastCashDelta,
      lastCashReason: this.lastCashReason,
      outfitName: this.player.getOutfitName(),
      isEating: this.eatingTimer > 0,
      propertyOwned: this.propertyOwned,
      nearbyPoi: this.nearbyPoi,
      dogJoined: this.petDog.joined,
      dogX: this.petDog.position.x,
      dogZ: this.petDog.position.z,
      nearbyDog: this.nearbyDog,
      deliveryStage: this.deliveryStage,
      distanceToDelivery: distDelivery,
      checkpointActive: this.checkpointActive,
      checkpointX: this.checkpointX,
      checkpointZ: this.checkpointZ,
      checkpointTimeLeft: Math.ceil(this.checkpointTimeLeft),
      distanceToCheckpoint: distCheckpoint,
      mission: this.buildMissionHudState(),
      npcBubble: this.npcBubble,
      nearbyInteractable: this.nearbyInteractable,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTimeMs) / 1000, 0.05);
      this.lastTimeMs = now;

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  // =========================================================================
  // EVENT BINDING
  // =========================================================================
  private readonly handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (this.phoneOpen) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
    if (e.code === 'Space' && !e.repeat && !this.activeVehicle) {
      this.triggerJump();
    }
    if (e.code === 'KeyF' && !e.repeat) {
      if (this.isDeliverActionReady().ready) {
        this.completeMissionDelivery();
      } else if (this.activeVehicle || this.nearbyVehicle) {
        this.enterOrExitVehicle();
      } else {
        this.triggerPunch();
      }
    }
    if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
      this.enterOrExitVehicle();
    }
    if (e.code === 'KeyN' && !e.repeat && this.activeVehicle) {
      this.triggerNitro();
    }
    if (e.code === 'KeyH' && !e.repeat && !this.activeVehicle) {
      this.triggerHeal();
    }
    if (e.code === 'KeyC' && !e.repeat) {
      this.cycleCameraDistance();
    }
    if (e.code === 'KeyT' && !e.repeat && this.nearbyDog) {
      this.petTomy();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private readonly handlePointerDown = (e: PointerEvent): void => {
    if (this.orbitPointerId !== null) return;
    this.orbitPointerId = e.pointerId;
    this.isOrbitDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (!this.isOrbitDragging || e.pointerId !== this.orbitPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const sens = 0.0068;
    this.cameraYaw -= dx * sens;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * (sens * 0.78), 0.04, 0.92);
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.orbitPointerId) return;
    this.isOrbitDragging = false;
    this.orbitPointerId = null;
    try {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
  };

  private readonly handleContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.vehicles.forEach((v) => v.dispose());
    this.cityLife.dispose();
    this.petDog.dispose();
    this.coinPickups.dispose();
    this.player.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
