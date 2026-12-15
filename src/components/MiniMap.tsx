import { useEffect, useRef } from 'react';
import type { HudSnapshot, WorldLayout } from '../game/types';

interface MiniMapProps {
  layout: WorldLayout | null;
  hud: HudSnapshot;
}

const MAP_SIZE = 138;
const RADAR_RADIUS_WORLD = 94;

export function MiniMap({ layout, hud }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !layout) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== MAP_SIZE * dpr || canvas.height !== MAP_SIZE * dpr) {
      canvas.width = MAP_SIZE * dpr;
      canvas.height = MAP_SIZE * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const half = MAP_SIZE * 0.5;
    const scale = half / RADAR_RADIUS_WORLD;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Clip to circular radar dish
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    // Urban backdrop (slightly deeper at night)
    ctx.fillStyle = hud.isNight ? '#101822' : '#1b2622';
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    const toScreenX = (wx: number) => half + (wx - hud.playerX) * scale;
    const toScreenY = (wz: number) => half + (wz - hud.playerZ) * scale;

    const clampToRim = (wx: number, wz: number): [number, number] => {
      const dx = (wx - hud.playerX) * scale;
      const dy = (wz - hud.playerZ) * scale;
      const dist = Math.hypot(dx, dy);
      const maxR = half - 11;
      if (dist > maxR && dist > 0.001) {
        return [half + (dx / dist) * maxR, half + (dy / dist) * maxR];
      }
      return [half + dx, half + dy];
    };

    const drawBadge = (sx: number, sy: number, bg: string, fg: string, glyph: string, r = 7.5) => {
      ctx.save();
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#090d12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = fg;
      ctx.font = 'bold 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, sx, sy + 0.5);
      ctx.restore();
    };

    // 1. Wide City Roads
    ctx.fillStyle = '#38414e';
    for (const r of layout.roads) {
      const w = r.orientation === 'ew' ? r.length : r.width;
      const d = r.orientation === 'ew' ? r.width : r.length;
      ctx.fillRect(toScreenX(r.x - w * 0.5), toScreenY(r.z - d * 0.5), w * scale, d * scale);
    }

    // Center dashed lane guides
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (const r of layout.roads) {
      ctx.beginPath();
      if (r.orientation === 'ew') {
        const y = toScreenY(r.z);
        ctx.moveTo(toScreenX(r.x - r.length * 0.5), y);
        ctx.lineTo(toScreenX(r.x + r.length * 0.5), y);
      } else {
        const x = toScreenX(r.x);
        ctx.moveTo(x, toScreenY(r.z - r.length * 0.5));
        ctx.lineTo(x, toScreenY(r.z + r.length * 0.5));
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 2. Sharma Villa Courtyard
    const cb = layout.compoundBounds;
    const cX = toScreenX(cb.minX);
    const cY = toScreenY(cb.minZ);
    const cW = (cb.maxX - cb.minX) * scale;
    const cH = (cb.maxZ - cb.minZ) * scale;
    ctx.fillStyle = '#8f4c36';
    ctx.fillRect(cX, cY, cW, cH);
    ctx.strokeStyle = '#efe5d4';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cX, cY, cW, cH);

    // 3. Swimming Pool
    const pl = layout.pool;
    ctx.fillStyle = '#25b8ec';
    ctx.fillRect(
      toScreenX(pl.minX),
      toScreenY(pl.minZ),
      (pl.maxX - pl.minX) * scale,
      (pl.maxZ - pl.minZ) * scale,
    );

    // 4. City Buildings
    for (const b of layout.buildings) {
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(
        toScreenX(b.x - b.width * 0.5),
        toScreenY(b.z - b.depth * 0.5),
        b.width * scale,
        b.depth * scale,
      );
    }
    ctx.globalAlpha = 1;

    // 5. Stunt Ramps
    for (const ramp of layout.ramps) {
      ctx.save();
      ctx.translate(toScreenX(ramp.x), toScreenY(ramp.z));
      ctx.rotate(-ramp.yaw);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect((-ramp.width * scale) * 0.5, (-ramp.length * scale) * 0.5, ramp.width * scale, ramp.length * scale);
      ctx.restore();
    }

    // 6. Road Coin Pickups (Golden Dots)
    for (const coin of hud.coinDots) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(toScreenX(coin.x), toScreenY(coin.z), 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Traffic Cars
    for (const car of hud.trafficCars) {
      ctx.save();
      ctx.translate(toScreenX(car.x), toScreenY(car.z));
      ctx.rotate(-car.yaw);
      ctx.fillStyle = car.color;
      ctx.fillRect(-1.7, -2.8, 3.4, 5.6);
      ctx.restore();
    }

    // 8. Driveable Vehicles
    for (const v of hud.vehicles) {
      if (hud.activeVehicle && hud.activeVehicle.id === v.id) continue;
      ctx.save();
      ctx.translate(toScreenX(v.x), toScreenY(v.z));
      ctx.rotate(-v.yaw);
      const fill =
        v.type === 'thar'
          ? '#ef4444'
          : v.type === 'blue_moto'
            ? '#38bdf8'
            : v.type === 'yellow_sedan'
              ? '#eab308'
              : v.type === 'blue_hatchback'
                ? '#2563eb'
                : v.type === 'ghost_bike'
                  ? '#fb923c'
                  : v.type === 'hover_bike' || v.type === 'helicopter'
                    ? '#22d3ee'
                    : v.type === 'auto_rickshaw'
                      ? '#22c55e'
                      : '#e2e8f0';
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#090d12';
      ctx.lineWidth = 1;
      const w = v.category === 'car' ? 4.8 : 3.2;
      const l = v.category === 'car' ? 7.4 : 5.4;
      ctx.fillRect(-w * 0.5, -l * 0.5, w, l);
      ctx.strokeRect(-w * 0.5, -l * 0.5, w, l);
      ctx.restore();
    }

    // 8b. Interactive & Roaming City NPCs
    for (const npc of hud.npcs) {
      const sx = toScreenX(npc.x);
      const sy = toScreenY(npc.z);
      ctx.fillStyle = npc.color ?? '#f1f5f9';
      ctx.strokeStyle = '#090d12';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, npc.color ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      if (npc.color) {
        ctx.stroke();
      }
    }

    // 9. Pet Dog Tomy Dot
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#090d12';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(toScreenX(hud.dogX), toScreenY(hud.dogZ), 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 10. City POIs: Shop (S), Hotel (H), Chai Tapri (T), City Café (P), Delivery (D)
    for (const poi of layout.pois) {
      if (poi.id === 'delivery_drop' && hud.deliveryStage !== 'dropoff') continue;
      const shouldClamp =
        (poi.id === 'delivery_drop' && hud.deliveryStage === 'dropoff') ||
        poi.id === 'shop' ||
        poi.id === 'hotel';

      const [sx, sy] = shouldClamp ? clampToRim(poi.x, poi.z) : [toScreenX(poi.x), toScreenY(poi.z)];
      const fg = poi.id === 'shop' || poi.id === 'tapri' ? '#0f172a' : '#ffffff';
      drawBadge(sx, sy, poi.color, fg, poi.letter, 7.2);
    }

    // 11. Active Cash Mission Waypoints (Green arrows for Chai, Orange for Tiffin, Gold Flag for Sprint)
    for (const wp of hud.mission.waypoints) {
      const [wx, wy] = clampToRim(wp.x, wp.z);
      const fg = wp.kind === 'sprint' || wp.kind === 'pickup' ? '#0f172a' : '#ffffff';
      drawBadge(wx, wy, wp.color, fg, wp.glyph, 8.2);
    }

    // 12. Timed Race / Checkpoint Star Marker (Always clamped to rim while active!)
    if (hud.checkpointActive) {
      const [rx, ry] = clampToRim(hud.checkpointX, hud.checkpointZ);
      drawBadge(rx, ry, '#facc15', '#0f172a', '★', 8.5);
    }

    // 13. Camera View Cone & Live Directional Player Arrow (Villa Sharma) at Center
    ctx.save();
    ctx.translate(half, half);

    ctx.save();
    ctx.rotate(-hud.cameraYaw + Math.PI);
    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 28, -Math.PI * 0.5 - 0.45, -Math.PI * 0.5 + 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = hud.activeVehicle ? '#fbbf24' : '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7.2);
    ctx.lineTo(5.4, 5.4);
    ctx.lineTo(0, 2.6);
    ctx.lineTo(-5.4, 5.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Crisp rim border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }, [layout, hud]);

  return (
    <div className="pointer-events-none flex flex-col items-start gap-1">
      {/* Player Nameplate Badge: Villa Sharma + Pet Dog Tomy Status */}
      <div className="flex flex-wrap items-center gap-1.5 max-w-[155px] sm:max-w-[235px]">
        <div className="rounded-lg border border-amber-400/50 bg-[#0f161d]/92 px-2.5 py-0.5 font-display text-[11px] font-extrabold tracking-wide text-amber-300 shadow-md">
          Villa Sharma
        </div>
        {hud.dogJoined && (
          <div
            aria-label="Tomy status: following"
            className="rounded-lg border border-amber-300/60 bg-[#241b0c]/92 px-2 py-0.5 font-display text-[10px] font-bold text-amber-200 shadow-md whitespace-nowrap"
          >
            🐕 Tomy Following
          </div>
        )}
      </div>

      {/* Circular City Radar */}
      <div className="relative h-[106px] w-[106px] sm:h-[138px] sm:w-[138px] rounded-full bg-[#0f161c]/92 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.48)] border border-white/20">
        <canvas
          ref={canvasRef}
          className="block h-full w-full rounded-full"
          aria-label="Sharma Villa city mini-map showing Shop S, Hotel H, Chai Tapri T, City Cafe P, Tomy, NPCs, mission waypoints, and vehicles"
        />
        <span className="font-display absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1.5 rounded bg-[#0f161c] px-1.5 py-0.2 text-[9px] sm:text-[10px] font-bold tracking-wider text-amber-400 border border-white/20">
          N
        </span>
      </div>

      {/* Location + Vehicle Speed Readout */}
      <div className="pl-0.5 max-w-[160px] sm:max-w-[205px]">
        <div className="truncate font-display text-[11px] sm:text-xs font-semibold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          {hud.activeVehicle ? hud.activeVehicle.label : hud.zoneName}
        </div>
        <div className="font-mono-tabular text-[10px] sm:text-[11px] text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          {hud.activeVehicle
            ? `${Math.round(hud.speed * 3.6)} km/h${hud.nitroActive ? ' · NITRO!' : ''}`
            : hud.propertyOwned
              ? 'City Cafe Owned · +₹50/20s'
              : 'S Shop · H Hotel · T Chai · P Cafe'}
        </div>
      </div>
    </div>
  );
}
