export interface RectBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number;
}

export interface RoadSegment {
  x: number;
  z: number;
  width: number;
  length: number;
  orientation: 'ns' | 'ew';
}

export interface StuntRampDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  /** Direction the ramp ascends toward (radians, 0 = +Z, Math.PI/2 = +X) */
  yaw: number;
}

export interface BuildingMapRect {
  x: number;
  z: number;
  width: number;
  depth: number;
  color: string;
}

export interface PoolBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  waterY: number;
  floorY: number;
}

export interface PoiMarker {
  id: 'shop' | 'hotel' | 'tapri' | 'property' | 'delivery_drop';
  label: string;
  letter: 'S' | 'H' | 'T' | 'P' | 'D';
  x: number;
  z: number;
  radius: number;
  color: string;
}

export interface WorldLayout {
  worldHalfSize: number;
  compoundBounds: RectBox;
  pool: PoolBounds;
  roads: RoadSegment[];
  ramps: StuntRampDef[];
  buildings: BuildingMapRect[];
  colliders: RectBox[];
  pois: PoiMarker[];
}

export type VehicleType =
  | 'thar'
  | 'blue_moto'
  | 'yellow_sedan'
  | 'blue_hatchback'
  | 'sports_bike'
  | 'scorpio'
  | 'ghost_bike'
  | 'auto_rickshaw'
  | 'helicopter'
  | 'hover_bike';

export interface VehicleSummary {
  id: string;
  type: VehicleType;
  label: string;
  category: 'car' | 'bike' | 'hoverbike';
  x: number;
  z: number;
  yaw: number;
  health: number;
  maxHealth: number;
}

export interface TrafficDot {
  x: number;
  z: number;
  yaw: number;
  color: string;
}

export interface NpcDot {
  x: number;
  z: number;
  color?: string;
}

export interface CoinDot {
  x: number;
  z: number;
}

export type ShopItemId = 'medkit' | 'energy_drink' | 'outfit';
export type FoodItemId = 'thali' | 'samosa_chai' | 'feast';
export type TapriItemId = 'cutting_chai' | 'bun_maska' | 'kulhad_chai';
export type DeliveryStage = 'none' | 'dropoff';
export type CameraViewMode = 'Follow' | 'High' | 'Close';

export type MissionId = 'chai_delivery' | 'tiffin_service' | 'villa_sprint';
export type NearbyInteractable = 'chai_wali' | 'sharma_ji' | 'sprint_flag' | null;

export interface MissionWaypointDot {
  x: number;
  z: number;
  color: string;
  glyph: string;
  kind: 'chai' | 'tiffin' | 'sprint' | 'pickup';
}

export interface MissionHudState {
  activeId: MissionId | null;
  title: string;
  objective: string;
  timeLeft: number;
  targetText: string;
  stepCount: number;
  chaiWaliSpawned: boolean;
  sharmaJiSpawned: boolean;
  sprintFirstDone: boolean;
  waypoints: MissionWaypointDot[];
  activeVehicleHealth: number | null;
  canDeliverNow: boolean;
  deliverLabel: string;
}

export interface NpcBubble {
  speaker: string;
  text: string;
  tone: 'chai' | 'tiffin' | 'sprint' | 'info';
}

export interface InputState {
  /** Analog joystick X: -1 (left) to +1 (right) */
  moveX: number;
  /** Analog joystick Y: -1 (backward/down) to +1 (forward/up) */
  moveY: number;
  runToggle: boolean;
  runHeld: boolean;
  jumpQueued: boolean;
  punchQueued: boolean;
  // Driving touch controls
  steerLeft: boolean;
  steerRight: boolean;
  accelerate: boolean;
  brakeReverse: boolean;
  flyUp: boolean;
  flyDown: boolean;
}

export interface CheatExecutionResult {
  ok: boolean;
  code: string;
  message: string;
}

export interface PurchaseResult {
  ok: boolean;
  message: string;
}

export interface HudSnapshot {
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  speed: number;
  zoneName: string;
  actionState: 'idle' | 'walk' | 'run' | 'jump' | 'punch' | 'swim' | 'drive' | 'eat';
  inWater: boolean;
  superJumpActive: boolean;
  isNight: boolean;
  isRaining: boolean;
  cameraViewMode: CameraViewMode;
  nearbyVehicle: VehicleSummary | null;
  activeVehicle: VehicleSummary | null;
  vehicles: VehicleSummary[];
  trafficCars: TrafficDot[];
  npcs: NpcDot[];
  coinDots: CoinDot[];
  // Vehicle Nitro & Paint state
  nitroActive: boolean;
  nitroCooldown: number;
  canPaintVehicle: boolean;
  // Economy, Shop, Hotel, Chai Tapri & Property state
  hp: number;
  maxHp: number;
  medkits: number;
  coins: number;
  cashAnimSeq: number;
  lastCashDelta: number;
  lastCashReason: string;
  outfitName: string;
  isEating: boolean;
  propertyOwned: boolean;
  nearbyPoi: 'shop' | 'hotel' | 'tapri' | 'property' | null;
  // Pet Dog ("Tomy") companion state
  dogJoined: boolean;
  dogX: number;
  dogZ: number;
  nearbyDog: boolean;
  // Food Delivery side job
  deliveryStage: DeliveryStage;
  distanceToDelivery: number;
  // Timed Race / Checkpoint Speed Challenge
  checkpointActive: boolean;
  checkpointX: number;
  checkpointZ: number;
  checkpointTimeLeft: number;
  distanceToCheckpoint: number;
  // Cash Earning System: Active Missions, Interactive NPCs & Waypoints
  mission: MissionHudState;
  npcBubble: NpcBubble | null;
  nearbyInteractable: NearbyInteractable;
}
