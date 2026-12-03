import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Box,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Power,
  Zap,
  Sparkles,
  Eye,
  Compass,
  ShieldAlert,
} from 'lucide-react';
import { SmartDevice } from '../types';
import { soundFx } from '../utils/soundEffects';

interface RoomEnergy3DMapProps {
  devices: SmartDevice[];
  onToggleDevice: (deviceId: string) => void;
  onSimulateRoomAnomaly?: (roomName: string) => void;
  onResetAnomaly?: () => void;
}

interface RoomZoneLayout {
  room: string;
  shortName: string;
  gx: number;
  gy: number;
  gw: number;
  gd: number;
  baselineWatts: number;
  anomalyThresholdWatts: number;
  description: string;
}

interface RoomSummary extends RoomZoneLayout {
  devices: SmartDevice[];
  loadDevices: SmartDevice[];
  actualWatts: number;
  solarGenerationWatts: number;
  dailyKwh: number;
  status: 'normal' | 'elevated' | 'anomaly' | 'standby';
  anomalyReason?: string;
}

const ROOM_LAYOUTS: RoomZoneLayout[] = [
  {
    room: 'Dapur Bersih',
    shortName: 'Dapur',
    gx: -1.85,
    gy: -1.45,
    gw: 1.55,
    gd: 1.25,
    baselineWatts: 550,
    anomalyThresholdWatts: 950,
    description: 'Kulkas, rice cooker & peralatan masak listrik',
  },
  {
    room: 'Kamar Mandi Utama',
    shortName: 'K. Mandi',
    gx: -0.15,
    gy: -1.45,
    gw: 1.35,
    gd: 1.25,
    baselineWatts: 900,
    anomalyThresholdWatts: 1350,
    description: 'Pompa kalor pemanas air otomatis (Heat Pump)',
  },
  {
    room: 'Ruang Utilitas',
    shortName: 'Utilitas',
    gx: 1.35,
    gy: -1.45,
    gw: 1.45,
    gd: 1.25,
    baselineWatts: 950,
    anomalyThresholdWatts: 1500,
    description: 'Pusat baterai ESS LiFePO4 & Inverter Surya 5kW',
  },
  {
    room: 'Ruang Keluarga',
    shortName: 'R. Keluarga',
    gx: -1.85,
    gy: -0.05,
    gw: 1.95,
    gd: 1.45,
    baselineWatts: 750,
    anomalyThresholdWatts: 1150,
    description: 'Pendingin ruangan Dual Inverter AC & hiburan',
  },
  {
    room: 'Musholla',
    shortName: 'Musholla',
    gx: 0.25,
    gy: -0.05,
    gw: 1.1,
    gd: 1.45,
    baselineWatts: 90,
    anomalyThresholdWatts: 180,
    description: 'Penerangan PIR otomatis sesuai waktu shalat',
  },
  {
    room: 'Garasi Mobil',
    shortName: 'Garasi EV',
    gx: 1.5,
    gy: -0.05,
    gw: 1.3,
    gd: 1.45,
    baselineWatts: 1400,
    anomalyThresholdWatts: 2100,
    description: 'Wallbox pengisian daya kendaraan listrik 7.4kW',
  },
  {
    room: 'Taman & Fasad',
    shortName: 'Taman',
    gx: -1.85,
    gy: 1.55,
    gw: 4.65,
    gd: 0.72,
    baselineWatts: 150,
    anomalyThresholdWatts: 280,
    description: 'Penerangan luar perimeter Maghrib–Subuh',
  },
];

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const RoomEnergy3DMap: React.FC<RoomEnergy3DMapProps> = ({
  devices,
  onToggleDevice,
  onSimulateRoomAnomaly,
  onResetAnomaly,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [azimuthDeg, setAzimuthDeg] = useState<number>(38);
  const [tiltDeg, setTiltDeg] = useState<number>(34);
  const [selectedRoom, setSelectedRoom] = useState<string>('Ruang Keluarga');
  const [hoveredRoom, setHoveredRoom] = useState<string | null>(null);

  // Aggregate real-time device telemetry per architectural room
  const roomsData: RoomSummary[] = useMemo(() => {
    const knownNames = new Set(ROOM_LAYOUTS.map((r) => r.room));
    const extraRooms = Array.from(
      new Set(devices.map((d) => d.room).filter((r) => !knownNames.has(r)))
    );

    const dynamicLayouts: RoomZoneLayout[] = [
      ...ROOM_LAYOUTS,
      ...extraRooms.map((roomName, idx) => ({
        room: roomName,
        shortName: roomName.slice(0, 11),
        gx: -1.85 + (idx % 3) * 1.55,
        gy: 2.45 + Math.floor(idx / 3) * 1.1,
        gw: 1.35,
        gd: 0.9,
        baselineWatts: 600,
        anomalyThresholdWatts: 1000,
        description: 'Zona perangkat tambahan terhubung AES-256-GCM',
      })),
    ];

    return dynamicLayouts.map((layout) => {
      const roomDevices = devices.filter((d) => d.room === layout.room);
      const loadDevices = roomDevices.filter((d) => d.category !== 'solar');
      const solarDevices = roomDevices.filter((d) => d.category === 'solar');

      const actualWatts = loadDevices
        .filter((d) => d.isOn)
        .reduce((sum, d) => sum + d.currentWatts, 0);

      const solarGenerationWatts = solarDevices
        .filter((d) => d.isOn)
        .reduce((sum, d) => sum + d.currentWatts, 0);

      const dailyKwh = Number(
        loadDevices.reduce((sum, d) => sum + d.dailyKwh, 0).toFixed(1)
      );

      const hasSuspiciousDevice = loadDevices.some((d) => d.isSuspicious);

      let status: RoomSummary['status'] = 'normal';
      let anomalyReason: string | undefined;

      if (hasSuspiciousDevice || actualWatts > layout.anomalyThresholdWatts) {
        status = 'anomaly';
        anomalyReason = hasSuspiciousDevice
          ? 'Terdeteksi perangkat dengan pola konsumsi mencurigakan.'
          : `Beban (${actualWatts.toLocaleString('id-ID')} W) melampaui ambang batas wajar ruangan (${layout.anomalyThresholdWatts.toLocaleString('id-ID')} W).`;
      } else if (actualWatts === 0) {
        status = 'standby';
      } else if (actualWatts > layout.baselineWatts) {
        status = 'elevated';
      }

      return {
        ...layout,
        devices: roomDevices,
        loadDevices,
        actualWatts,
        solarGenerationWatts,
        dailyKwh,
        status,
        anomalyReason,
      };
    });
  }, [devices]);

  const anomalousRooms = useMemo(
    () => roomsData.filter((r) => r.status === 'anomaly'),
    [roomsData]
  );

  const totalRoomLoadWatts = useMemo(
    () => roomsData.reduce((sum, r) => sum + r.actualWatts, 0),
    [roomsData]
  );

  const activeRoomDetail = useMemo(
    () => roomsData.find((r) => r.room === selectedRoom) || roomsData[0],
    [roomsData, selectedRoom]
  );

  // D3 Isometric 3D Rendering Pipeline
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 680;
    const height = 430;
    const centerX = width / 2;
    const centerY = height / 2 + 42;
    const unitScale = 76;

    const azimuthRad = (azimuthDeg * Math.PI) / 180;
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const cosA = Math.cos(azimuthRad);
    const sinA = Math.sin(azimuthRad);
    const sinT = Math.sin(tiltRad);
    const cosT = Math.cos(tiltRad);

    const rotateXY = (x: number, y: number) => ({
      rx: x * cosA - y * sinA,
      ry: x * sinA + y * cosA,
    });

    const project = (pt: Vec3): [number, number] => {
      const { rx, ry } = rotateXY(pt.x, pt.y);
      const sx = centerX + rx * unitScale;
      const sy = centerY + ry * sinT * unitScale - pt.z * cosT;
      return [sx, sy];
    };

    const toPointsAttr = (pts: [number, number][]) =>
      pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');

    const maxWattsObserved = Math.max(
      1800,
      d3.max(roomsData, (r) => r.actualWatts) || 1800
    );

    const heightScale = d3
      .scaleLinear()
      .domain([0, maxWattsObserved])
      .range([14, 152])
      .clamp(true);

    const getBaseColor = (room: RoomSummary) => {
      if (room.status === 'anomaly') return '#f43f5e';
      if (room.status === 'elevated') return '#f59e0b';
      if (room.status === 'standby') return '#cbd5e1';
      return '#10b981';
    };

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const defs = svg.append('defs');

    // Subtle shadow filter
    const filter = defs
      .append('filter')
      .attr('id', 'room-shadow-3d')
      .attr('x', '-25%')
      .attr('y', '-25%')
      .attr('width', '150%')
      .attr('height', '150%');
    filter
      .append('feDropShadow')
      .attr('dx', 0)
      .attr('dy', 8)
      .attr('stdDeviation', 6)
      .attr('flood-color', '#0f172a')
      .attr('flood-opacity', 0.12);

    // Draw Architectural Base Floor Slab & Grid
    const floorGroup = svg.append('g').attr('class', 'floor-grid');
    const padCorners: Vec3[] = [
      { x: -2.15, y: -1.75, z: -8 },
      { x: 3.1, y: -1.75, z: -8 },
      { x: 3.1, y: 2.55, z: -8 },
      { x: -2.15, y: 2.55, z: -8 },
    ];
    const padTopCorners: Vec3[] = padCorners.map((p) => ({ ...p, z: 0 }));

    // Base plinth shadow/thickness
    floorGroup
      .append('polygon')
      .attr('points', toPointsAttr(padTopCorners.map(project)))
      .attr('fill', '#f1f5f9')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 1.5);

    // Grid lines across the house floor
    for (let gx = -2; gx <= 3; gx += 0.5) {
      const p1 = project({ x: gx, y: -1.75, z: 0.2 });
      const p2 = project({ x: gx, y: 2.55, z: 0.2 });
      floorGroup
        .append('line')
        .attr('x1', p1[0])
        .attr('y1', p1[1])
        .attr('x2', p2[0])
        .attr('y2', p2[1])
        .attr('stroke', '#e2e8f0')
        .attr('stroke-width', 0.9);
    }
    for (let gy = -1.5; gy <= 2.5; gy += 0.5) {
      const p1 = project({ x: -2.15, y: gy, z: 0.2 });
      const p2 = project({ x: 3.1, y: gy, z: 0.2 });
      floorGroup
        .append('line')
        .attr('x1', p1[0])
        .attr('y1', p1[1])
        .attr('x2', p2[0])
        .attr('y2', p2[1])
        .attr('stroke', '#e2e8f0')
        .attr('stroke-width', 0.9);
    }

    // Painter's algorithm sort: farther rooms first (smaller rotated ry)
    const sortedRooms = [...roomsData].sort((a, b) => {
      const ca = rotateXY(a.gx + a.gw / 2, a.gy + a.gd / 2).ry;
      const cb = rotateXY(b.gx + b.gw / 2, b.gy + b.gd / 2).ry;
      return ca - cb;
    });

    const roomsGroup = svg.append('g').attr('class', 'rooms-3d');

    sortedRooms.forEach((room) => {
      const h = heightScale(room.actualWatts);
      const baseHex = getBaseColor(room);
      const col = d3.color(baseHex) || d3.rgb('#10b981');
      const isSelected = room.room === selectedRoom;
      const isHovered = room.room === hoveredRoom;

      const x0 = room.gx;
      const x1 = room.gx + room.gw;
      const y0 = room.gy;
      const y1 = room.gy + room.gd;

      const b00: Vec3 = { x: x0, y: y0, z: 0 };
      const b10: Vec3 = { x: x1, y: y0, z: 0 };
      const b11: Vec3 = { x: x1, y: y1, z: 0 };
      const b01: Vec3 = { x: x0, y: y1, z: 0 };

      const t00: Vec3 = { x: x0, y: y0, z: h };
      const t10: Vec3 = { x: x1, y: y0, z: h };
      const t11: Vec3 = { x: x1, y: y1, z: h };
      const t01: Vec3 = { x: x0, y: y1, z: h };

      const roomG = roomsGroup
        .append('g')
        .style('cursor', 'pointer')
        .on('click', () => {
          setSelectedRoom(room.room);
          soundFx.playSuccessChime();
        })
        .on('mouseenter', () => setHoveredRoom(room.room))
        .on('mouseleave', () => setHoveredRoom(null));

      // Floor anomaly highlight halo
      if (room.status === 'anomaly' || isSelected) {
        const haloPts = [
          { x: x0 - 0.06, y: y0 - 0.06, z: 0.4 },
          { x: x1 + 0.06, y: y0 - 0.06, z: 0.4 },
          { x: x1 + 0.06, y: y1 + 0.06, z: 0.4 },
          { x: x0 - 0.06, y: y1 + 0.06, z: 0.4 },
        ].map(project);

        roomG
          .append('polygon')
          .attr('points', toPointsAttr(haloPts))
          .attr('fill', 'none')
          .attr('stroke', room.status === 'anomaly' ? '#e11d48' : '#0f766e')
          .attr('stroke-width', isSelected ? 2.6 : 2)
          .attr('stroke-dasharray', room.status === 'anomaly' ? '4 3' : 'none');
      }

      // 4 side faces with normal-based visibility check (camera looks from +ry toward -ry)
      const sideFaces: {
        verts: Vec3[];
        normal: [number, number];
        shadeFactor: number;
      }[] = [
        { verts: [b01, b11, t11, t01], normal: [0, 1], shadeFactor: 0.15 }, // South
        { verts: [b10, b11, t11, t10], normal: [1, 0], shadeFactor: 0.48 }, // East
        { verts: [b00, b01, t01, t00], normal: [-1, 0], shadeFactor: 0.35 }, // West
        { verts: [b00, b10, t10, t00], normal: [0, -1], shadeFactor: 0.55 }, // North
      ];

      // Draw only faces whose rotated Y normal points toward the viewer (> 0)
      sideFaces
        .map((face) => ({
          ...face,
          viewDepth: rotateXY(face.normal[0], face.normal[1]).ry,
        }))
        .filter((f) => f.viewDepth > 0.01)
        .sort((a, b) => a.viewDepth - b.viewDepth)
        .forEach((face) => {
          const fillShade = col.darker(face.shadeFactor).formatHex();
          roomG
            .append('polygon')
            .attr('points', toPointsAttr(face.verts.map(project)))
            .attr('fill', fillShade)
            .attr('fill-opacity', isHovered || isSelected ? 0.98 : 0.9)
            .attr('stroke', isSelected ? '#0f172a' : col.darker(0.9).formatHex())
            .attr('stroke-width', isSelected ? 1.5 : 0.8);
        });

      // Top face (always visible)
      const topFill =
        isHovered || isSelected
          ? col.brighter(0.45).formatHex()
          : col.brighter(0.25).formatHex();

      roomG
        .append('polygon')
        .attr('points', toPointsAttr([t00, t10, t11, t01].map(project)))
        .attr('fill', topFill)
        .attr('stroke', isSelected ? '#0f172a' : '#ffffff')
        .attr('stroke-width', isSelected ? 1.8 : 1.1)
        .attr('filter', 'url(#room-shadow-3d)');

      // Floating Label & Wattage Badge above each 3D room prism
      const labelPos = project({
        x: (x0 + x1) / 2,
        y: (y0 + y1) / 2,
        z: h + 14,
      });

      const badgeG = roomG
        .append('g')
        .attr('transform', `translate(${labelPos[0].toFixed(1)}, ${labelPos[1].toFixed(1)})`);

      const pillText =
        room.status === 'anomaly'
          ? `! ${room.shortName} • ${room.actualWatts}W`
          : `${room.shortName} • ${room.actualWatts}W`;

      const pillWidth = Math.max(76, pillText.length * 5.6 + 14);

      badgeG
        .append('rect')
        .attr('x', -pillWidth / 2)
        .attr('y', -13)
        .attr('width', pillWidth)
        .attr('height', 19)
        .attr('rx', 6)
        .attr(
          'fill',
          room.status === 'anomaly'
            ? '#be123c'
            : isSelected
            ? '#0f172a'
            : 'rgba(255,255,255,0.94)'
        )
        .attr(
          'stroke',
          room.status === 'anomaly'
            ? '#fecdd3'
            : isSelected
            ? '#334155'
            : '#cbd5e1'
        )
        .attr('stroke-width', 1);

      badgeG
        .append('text')
        .attr('x', 0)
        .attr('y', 0)
        .attr('text-anchor', 'middle')
        .attr('font-size', '9.5px')
        .attr('font-weight', '700')
        .attr(
          'fill',
          room.status === 'anomaly' || isSelected ? '#ffffff' : '#1e293b'
        )
        .text(pillText);
    });
  }, [roomsData, azimuthDeg, tiltDeg, selectedRoom, hoveredRoom]);

  const hasKitchenAnomaly = roomsData.some(
    (r) => r.room === 'Dapur Bersih' && r.status === 'anomaly'
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 lg:p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-800 via-emerald-800 to-teal-700 text-white shadow-md shadow-emerald-900/15">
            <Box className="w-6 h-6 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Peta 3D Sebaran Konsumsi Energi Ruangan (D3 Isometric)
              </h2>
              {anomalousRooms.length > 0 ? (
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1 animate-pulse">
                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                  {anomalousRooms.length} Ruangan Konsumsi Tidak Wajar
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Semua Ruangan Normal
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Visualisasi tinggi kolom 3D berbasis D3 menunjukkan intensitas watt real-time tiap ruangan untuk mendeteksi pemakaian listrik tidak wajar.
            </p>
          </div>
        </div>

        {/* Anomaly Test Trigger & Camera Reset */}
        <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
          {onSimulateRoomAnomaly && !hasKitchenAnomaly && (
            <button
              onClick={() => {
                onSimulateRoomAnomaly('Dapur Bersih');
                setSelectedRoom('Dapur Bersih');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors active:scale-95"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Simulasi Anomali Dapur</span>
            </button>
          )}
          {onResetAnomaly && hasKitchenAnomaly && (
            <button
              onClick={() => onResetAnomaly()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors active:scale-95 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Pulihkan Beban Normal</span>
            </button>
          )}
          <button
            onClick={() => {
              setAzimuthDeg(38);
              setTiltDeg(34);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            title="Kembalikan sudut kamera 3D bawaan"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sudut</span>
          </button>
        </div>
      </div>

      {/* Main 3D Map + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: D3 3D Isometric SVG Canvas */}
        <div className="lg:col-span-8 bg-gradient-to-b from-slate-50 to-emerald-50/30 rounded-2xl border border-slate-200/80 p-3 sm:p-4 flex flex-col justify-between">
          {/* Interactive Camera Sliders + Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/70">
            <div className="flex items-center gap-4 flex-wrap text-[11px] font-semibold text-slate-600">
              <label className="flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-emerald-700" />
                <span>Rotasi ({azimuthDeg}°)</span>
                <input
                  type="range"
                  min={15}
                  max={75}
                  value={azimuthDeg}
                  onChange={(e) => setAzimuthDeg(Number(e.target.value))}
                  className="w-20 accent-emerald-700 cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-teal-700" />
                <span>Kemiringan ({tiltDeg}°)</span>
                <input
                  type="range"
                  min={20}
                  max={52}
                  value={tiltDeg}
                  onChange={(e) => setTiltDeg(Number(e.target.value))}
                  className="w-20 accent-teal-700 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Normal
              </span>
              <span className="flex items-center gap-1 text-amber-700">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" /> Tinggi
              </span>
              <span className="flex items-center gap-1 text-rose-700">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" /> Tidak Wajar
              </span>
              <span className="flex items-center gap-1 text-slate-500">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" /> Standby
              </span>
            </div>
          </div>

          {/* D3 3D SVG Surface */}
          <div className="w-full overflow-hidden flex items-center justify-center py-1">
            <svg
              ref={svgRef}
              className="w-full h-auto max-h-[410px] select-none"
              role="img"
              aria-label="Peta 3D Sebaran Konsumsi Energi Ruangan"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200/70">
            <span>
              Klik blok ruangan 3D mana saja untuk memeriksa perangkat & memutus beban berlebih.
            </span>
            <span className="font-bold text-slate-700">
              Total Beban Terpetakan: {totalRoomLoadWatts.toLocaleString('id-ID')} W
            </span>
          </div>
        </div>

        {/* Right: Selected Room Inspector */}
        <div className="lg:col-span-4 bg-slate-50/80 rounded-2xl border border-slate-200/90 p-4 flex flex-col justify-between space-y-4">
          {activeRoomDetail && (
            <>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Inspektur Zona Ruangan
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {activeRoomDetail.room}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {activeRoomDetail.description}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-1 rounded-full whitespace-nowrap ${
                      activeRoomDetail.status === 'anomaly'
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : activeRoomDetail.status === 'elevated'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : activeRoomDetail.status === 'standby'
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {activeRoomDetail.status === 'anomaly'
                      ? 'Tidak Wajar'
                      : activeRoomDetail.status === 'elevated'
                      ? 'Beban Tinggi'
                      : activeRoomDetail.status === 'standby'
                      ? 'Standby'
                      : 'Normal'}
                  </span>
                </div>

                {/* Anomaly Alert Box */}
                {activeRoomDetail.status === 'anomaly' && activeRoomDetail.anomalyReason && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
                    <p className="leading-relaxed font-medium">
                      {activeRoomDetail.anomalyReason}
                    </p>
                  </div>
                )}

                {/* Wattage vs Baseline Ratio */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Konsumsi Saat Ini</span>
                    <span
                      className={`font-black text-sm ${
                        activeRoomDetail.status === 'anomaly'
                          ? 'text-rose-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {activeRoomDetail.actualWatts.toLocaleString('id-ID')} W
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        activeRoomDetail.status === 'anomaly'
                          ? 'bg-rose-500'
                          : activeRoomDetail.status === 'elevated'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (activeRoomDetail.actualWatts /
                              Math.max(1, activeRoomDetail.anomalyThresholdWatts)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>
                      Normal: {activeRoomDetail.baselineWatts.toLocaleString('id-ID')} W
                    </span>
                    <span>
                      Batas Wajar: {activeRoomDetail.anomalyThresholdWatts.toLocaleString('id-ID')} W
                    </span>
                  </div>

                  {activeRoomDetail.solarGenerationWatts > 0 && (
                    <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-700 font-bold">
                      <span>Produksi Inverter Surya:</span>
                      <span>+{activeRoomDetail.solarGenerationWatts.toLocaleString('id-ID')} W</span>
                    </div>
                  )}
                </div>

                {/* Devices in Room */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-700 block">
                    Perangkat di Ruangan Ini ({activeRoomDetail.devices.length})
                  </span>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {activeRoomDetail.devices.map((dev) => (
                      <div
                        key={dev.id}
                        className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {dev.name}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                            <span className="flex items-center gap-0.5 font-semibold text-slate-700">
                              <Zap className="w-3 h-3 text-amber-500" />
                              {dev.isOn ? `${dev.currentWatts} W` : '0 W (Standby)'}
                            </span>
                            <span>•</span>
                            <span>{dev.dailyKwh} kWh/hr</span>
                          </div>
                        </div>

                        {dev.category !== 'solar' && (
                          <button
                            onClick={() => onToggleDevice(dev.id)}
                            className={`p-2 rounded-lg text-xs font-bold transition-colors flex-shrink-0 ${
                              dev.isOn
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}
                            title={dev.isOn ? 'Matikan perangkat' : 'Nyalakan perangkat'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick Room Selector Chips */}
              <div className="pt-3 border-t border-slate-200/80">
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">
                  Pilih Cepat Zona
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {roomsData.map((r) => (
                    <button
                      key={r.room}
                      onClick={() => setSelectedRoom(r.room)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        selectedRoom === r.room
                          ? 'bg-slate-900 text-white border-slate-900'
                          : r.status === 'anomaly'
                          ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {r.shortName}
                      {r.status === 'anomaly' ? ' (!)' : ''}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
