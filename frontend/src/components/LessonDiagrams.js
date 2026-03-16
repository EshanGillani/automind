"use client";
/**
 * LessonDiagrams — Interactive, animated SVG/Canvas diagrams
 * injected into ContentCard at specific lesson + step combinations.
 *
 * Each diagram is a self-contained React component using only
 * useState/useEffect/useRef — no extra dependencies.
 */
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ─────────────────────────────────────────────────────────────────────────────
// Shared shell
// ─────────────────────────────────────────────────────────────────────────────
function DiagramShell({ title, color = "#6366f1", label, children }) {
  return (
    <motion.div
      className="rounded-2xl overflow-hidden border"
      style={{ borderColor: color + "30", background: "#06060f" }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 28, delay: 0.15 }}
    >
      <div
        className="flex items-center gap-2.5 px-4 py-2 border-b"
        style={{ borderColor: color + "20", background: color + "0a" }}
      >
        <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: color }} />
        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: color + "cc" }}>
          {title}
        </span>
      </div>
      {children}
      {label && (
        <div
          className="px-4 py-2 text-[11px] text-center border-t"
          style={{ color: "rgba(255,255,255,0.28)", borderColor: color + "15" }}
        >
          {label}
        </div>
      )}
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. LiDAR 360° Sweep — intro-lidar, step 1
// ─────────────────────────────────────────────────────────────────────────────
function LiDARDiagram() {
  const canvasRef = useRef(null);
  const stateRef  = useRef({ angle: 0, points: [] });
  const rafRef    = useRef(null);

  const OBSTACLES = useMemo(() => [
    { x: 72, y: 48,  w: 34, h: 22 },
    { x: 210, y: 40, w: 30, h: 26 },
    { x: 42,  y: 148, w: 22, h: 34 },
    { x: 232, y: 150, w: 30, h: 22 },
    { x: 138, y: 20, w: 24, h: 18 },
  ], []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = 300, H = 220, cx = 150, cy = 115;

    function inObstacle(x, y) {
      return OBSTACLES.some(o => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h);
    }

    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y);
      ctx.quadraticCurveTo(x+w,y,x+w,y+r);
      ctx.lineTo(x+w,y+h-r);
      ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
      ctx.lineTo(x+r,y+h);
      ctx.quadraticCurveTo(x,y+h,x,y+h-r);
      ctx.lineTo(x,y+r);
      ctx.quadraticCurveTo(x,y,x+r,y);
      ctx.closePath();
    }

    function draw() {
      const { angle, points } = stateRef.current;
      ctx.clearRect(0,0,W,H);
      ctx.fillStyle = "#06060f"; ctx.fillRect(0,0,W,H);

      // Subtle grid
      ctx.strokeStyle = "rgba(255,255,255,0.025)"; ctx.lineWidth = 1;
      for (let x=0;x<W;x+=20){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for (let y=0;y<H;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

      // Obstacles
      OBSTACLES.forEach(o => {
        ctx.fillStyle = "rgba(255,255,255,0.05)"; rrect(o.x,o.y,o.w,o.h,3); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.1)"; ctx.lineWidth = 1; ctx.stroke();
      });

      // Range rings
      [40,80,120].forEach((r,i) => {
        ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2);
        ctx.strokeStyle = `rgba(249,115,22,${0.06+i*0.02})`;
        ctx.lineWidth = 0.8; ctx.setLineDash([3,6]); ctx.stroke(); ctx.setLineDash([]);
      });
      ctx.fillStyle="rgba(249,115,22,0.2)"; ctx.font="7px monospace";
      ctx.fillText("20m",cx+43,cy-3); ctx.fillText("40m",cx+83,cy-3);

      // Fan sweep
      const rad  = (angle * Math.PI) / 180;
      const fan0 = ((angle-45) * Math.PI) / 180;
      ctx.beginPath(); ctx.moveTo(cx,cy);
      ctx.arc(cx,cy,125,fan0,rad,false); ctx.closePath();
      const g = ctx.createRadialGradient(cx,cy,0,cx,cy,125);
      g.addColorStop(0,"rgba(249,115,22,0.18)"); g.addColorStop(1,"rgba(249,115,22,0)");
      ctx.fillStyle=g; ctx.fill();

      // Beam
      const bx=cx+Math.cos(rad)*125, by=cy+Math.sin(rad)*125;
      const bg=ctx.createLinearGradient(cx,cy,bx,by);
      bg.addColorStop(0,"rgba(249,115,22,0.95)"); bg.addColorStop(1,"rgba(249,115,22,0.0)");
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(bx,by);
      ctx.strokeStyle=bg; ctx.lineWidth=1.8; ctx.stroke();

      // Points
      points.forEach(p => {
        const a = Math.max(0, 1 - p.age/180);
        ctx.beginPath(); ctx.arc(p.x,p.y,2.2,0,Math.PI*2);
        ctx.fillStyle=`rgba(249,115,22,${a})`; ctx.fill();
      });

      // Car
      ctx.fillStyle="#0c0c1e"; rrect(cx-9,cy-13,18,26,3); ctx.fill();
      ctx.strokeStyle="rgba(249,115,22,0.85)"; ctx.lineWidth=1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx,cy,3.5,0,Math.PI*2);
      ctx.fillStyle="rgba(249,115,22,0.95)"; ctx.fill();

      // N indicator
      ctx.fillStyle="rgba(255,255,255,0.22)"; ctx.font="9px system-ui";
      ctx.textAlign="center"; ctx.fillText("N",150,12); ctx.textAlign="left";
    }

    function tick() {
      const s = stateRef.current;
      s.angle = (s.angle + 2.2) % 360;
      const rad = (s.angle * Math.PI) / 180;
      let hit = null;
      for (let d=22; d<=122; d+=1.5) {
        const x=150+Math.cos(rad)*d, y=115+Math.sin(rad)*d;
        if (inObstacle(x,y)) { hit={x,y,age:0}; break; }
      }
      if (hit) s.points.push(hit);
      s.points = s.points.map(p=>({...p,age:p.age+1})).filter(p=>p.age<200);
      draw();
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [OBSTACLES]);

  return (
    <DiagramShell title="LiDAR 360° Sweep" color="#f97316" label="Rotating beam accumulates a real-time point cloud map of the environment">
      <canvas ref={canvasRef} width={300} height={220} className="w-full" />
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Sensor Coverage Zones — radar-ultrasonic, step 1
// ─────────────────────────────────────────────────────────────────────────────
const SENSORS = {
  radar:     { label: "Radar",      color: "#22d3ee", range: 140, angle: 30,  desc: "Long-range, works in rain/fog, detects speed" },
  camera:    { label: "Camera",     color: "#a855f7", range: 90,  angle: 45,  desc: "Rich visual detail, needs good lighting" },
  ultrasonic:{ label: "Ultrasonic", color: "#10b981", range: 30,  angle: 90,  desc: "Short-range proximity, low cost, all-around" },
  lidar:     { label: "LiDAR",      color: "#f97316", range: 120, angle: 180, desc: "360° 3D point cloud, highly accurate" },
};

function SensorZonesDiagram() {
  const [active, setActive] = useState("radar");
  const s = SENSORS[active];
  const cx=150, cy=155;
  const radHalf = (s.angle * Math.PI) / 180 / 2;
  const x1 = cx + Math.cos(-Math.PI/2 - radHalf) * s.range;
  const y1 = cy + Math.sin(-Math.PI/2 - radHalf) * s.range;
  const x2 = cx + Math.cos(-Math.PI/2 + radHalf) * s.range;
  const y2 = cy + Math.sin(-Math.PI/2 + radHalf) * s.range;
  const large = s.angle > 180 ? 1 : 0;

  return (
    <DiagramShell title="Sensor Coverage Zones" color={s.color} label={s.desc}>
      {/* Sensor toggle buttons */}
      <div className="flex gap-2 px-4 pt-3 pb-1 flex-wrap">
        {Object.entries(SENSORS).map(([key, cfg]) => (
          <motion.button
            key={key}
            onClick={() => setActive(key)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors"
            style={{
              borderColor: active === key ? cfg.color : cfg.color + "35",
              color:       active === key ? cfg.color : "rgba(255,255,255,0.35)",
              background:  active === key ? cfg.color + "18" : "transparent",
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            {cfg.label}
          </motion.button>
        ))}
      </div>

      <svg viewBox="0 0 300 200" className="w-full">
        {/* Road surface */}
        <rect x="0" y="0" width="300" height="200" fill="#06060f" />
        <rect x="0" y="160" width="300" height="40" fill="rgba(255,255,255,0.02)" />
        <line x1="0" y1="160" x2="300" y2="160" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="8 6" />

        {/* Coverage zone */}
        <AnimatePresence mode="wait">
          <motion.path
            key={active}
            d={s.angle >= 360
              ? `M ${cx} ${cy} m -${s.range} 0 a ${s.range} ${s.range} 0 1 0 ${s.range*2} 0 a ${s.range} ${s.range} 0 1 0 -${s.range*2} 0`
              : `M ${cx} ${cy} L ${x1} ${y1} A ${s.range} ${s.range} 0 ${large} 1 ${x2} ${y2} Z`
            }
            fill={s.color + "14"}
            stroke={s.color + "60"}
            strokeWidth="1.5"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            style={{ originX: `${cx}px`, originY: `${cy}px` }}
          />
        </AnimatePresence>

        {/* Range label */}
        <text x={cx + 6} y={cy - s.range/2} fill={s.color + "80"} fontSize="9" fontFamily="monospace">
          {s.range < 50 ? `${s.range*0.5}m` : `${Math.round(s.range*1.5)}m`}
        </text>

        {/* Car body */}
        <rect x="134" y="148" width="32" height="22" rx="4" fill="#111125" stroke={s.color + "90"} strokeWidth="1.5" />
        <rect x="139" y="150" width="8" height="5" rx="1" fill={s.color + "60"} /> {/* headlight L */}
        <rect x="153" y="150" width="8" height="5" rx="1" fill={s.color + "60"} /> {/* headlight R */}
        {/* Wheels */}
        {[[130,152],[166,152],[130,163],[166,163]].map(([x,y],i)=>(
          <rect key={i} x={x-3} y={y-3} width="6" height="6" rx="2" fill="rgba(255,255,255,0.15)" />
        ))}
        {/* Sensor dot */}
        <circle cx={cx} cy={cy} r="3" fill={s.color} />

        {/* Distance arcs */}
        {[s.range*0.5, s.range].map((r,i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={s.color + "20"} strokeWidth="0.7" strokeDasharray="3 5" />
        ))}
      </svg>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Sensor Fusion Architecture — sensor-fusion, step 2
// ─────────────────────────────────────────────────────────────────────────────
function SensorFusionDiagram() {
  const inputs = [
    { label: "LiDAR",      icon: "◉", color: "#f97316", desc: "3D point cloud" },
    { label: "Camera",     icon: "⊡", color: "#a855f7", desc: "RGB frames" },
    { label: "Radar",      icon: "◈", color: "#22d3ee", desc: "Velocity + range" },
    { label: "GPS/IMU",    icon: "⊕", color: "#10b981", desc: "Pose estimation" },
  ];
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPulse(p => (p + 1) % 4), 600);
    return () => clearInterval(t);
  }, []);

  return (
    <DiagramShell title="Sensor Fusion Pipeline" color="#6366f1" label="Multiple sensors combine for a robust, redundant perception layer">
      <div className="p-4 space-y-3">
        {/* Inputs → Fusion → Output */}
        <div className="flex items-center gap-3">
          {/* Input column */}
          <div className="flex flex-col gap-2 flex-1">
            {inputs.map((inp, i) => (
              <motion.div
                key={inp.label}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium"
                style={{ borderColor: inp.color + "35", color: inp.color, background: inp.color + "0e" }}
                animate={{ opacity: pulse === i ? 1 : 0.55, x: pulse === i ? 2 : 0 }}
                transition={{ duration: 0.25 }}
              >
                <span className="text-base leading-none">{inp.icon}</span>
                <div>
                  <div className="font-bold text-[11px]">{inp.label}</div>
                  <div style={{ color: "rgba(255,255,255,0.35)", fontSize: "10px" }}>{inp.desc}</div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Arrow + pulse */}
          <div className="flex flex-col items-center gap-1 w-10 shrink-0">
            {[0,1,2,3].map(i => (
              <motion.div
                key={i}
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: inputs[i].color }}
                animate={{
                  x: pulse === i ? [0, 18, 18] : 0,
                  opacity: pulse === i ? [0, 1, 0] : 0.15,
                }}
                transition={{ duration: 0.55 }}
              />
            ))}
          </div>

          {/* Fusion box */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <motion.div
              className="w-[72px] h-[72px] rounded-2xl border flex flex-col items-center justify-center"
              style={{ borderColor: "#6366f150", background: "#6366f115" }}
              animate={{ boxShadow: [`0 0 12px #6366f130`,`0 0 24px #6366f155`,`0 0 12px #6366f130`] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            >
              <span className="text-2xl">🧠</span>
              <span className="text-[9px] font-bold text-indigo-300 mt-0.5">FUSE</span>
            </motion.div>
          </div>

          {/* Arrow out */}
          <div className="shrink-0 text-indigo-400 text-lg">›</div>

          {/* Output */}
          <div
            className="flex-1 rounded-xl border px-3 py-2 text-center"
            style={{ borderColor: "#10b98135", background: "#10b98110" }}
          >
            <div className="text-emerald-400 text-xl mb-0.5">🌐</div>
            <div className="text-[10px] font-bold text-emerald-300">Unified 3D Scene</div>
            <div className="text-[9px] text-white/30 mt-0.5">Position · Velocity · Class</div>
          </div>
        </div>

        {/* Key benefit row */}
        <div className="flex gap-2 pt-1">
          {[
            { label: "Redundancy",  icon: "⬡", color: "#22d3ee" },
            { label: "All-Weather", icon: "⛅", color: "#f97316" },
            { label: "High Accuracy",icon: "✦", color: "#a855f7" },
          ].map(b => (
            <div key={b.label} className="flex-1 text-center rounded-xl py-1.5 border"
              style={{ borderColor: b.color + "25", background: b.color + "0a" }}>
              <div className="text-base">{b.icon}</div>
              <div className="text-[9px] font-bold mt-0.5" style={{ color: b.color + "cc" }}>{b.label}</div>
            </div>
          ))}
        </div>
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Path Planning Grid (A* / BFS) — path-planning, step 2
// ─────────────────────────────────────────────────────────────────────────────
const COLS = 13, ROWS = 8;
const WALLS = new Set(["2,1","2,2","2,3","2,4","6,1","6,2","6,3","6,4","6,5","9,3","9,4","9,5","9,6","4,6","5,6"]);
const GSTART = [0,3], GEND = [12,4];

function bfs() {
  const queue = [[...GSTART]];
  const visited = new Set([`${GSTART[0]},${GSTART[1]}`]);
  const parent = {};
  while (queue.length) {
    const [x,y] = queue.shift();
    if (x===GEND[0] && y===GEND[1]) break;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx=x+dx, ny=y+dy, key=`${nx},${ny}`;
      if (nx>=0&&nx<COLS&&ny>=0&&ny<ROWS&&!WALLS.has(key)&&!visited.has(key)) {
        visited.add(key); parent[key]=[x,y]; queue.push([nx,ny]);
      }
    }
  }
  const path=[]; let cur=GEND;
  while(cur) { path.unshift(cur); const k=`${cur[0]},${cur[1]}`; cur=parent[k]; }
  return path;
}

const PATH = bfs();

function PathPlanningDiagram() {
  const [revealed, setRevealed] = useState(0);
  const [running, setRunning] = useState(false);
  const timerRef = useRef(null);

  const runAnimation = useCallback(() => {
    if (running) return;
    setRevealed(0); setRunning(true);
    let i = 0;
    timerRef.current = setInterval(() => {
      i++;
      setRevealed(i);
      if (i >= PATH.length) { clearInterval(timerRef.current); setRunning(false); }
    }, 80);
  }, [running]);

  useEffect(() => {
    const t = setTimeout(runAnimation, 600);
    return () => { clearTimeout(t); clearInterval(timerRef.current); };
  }, []);

  const CELL = 26;
  const W = COLS * CELL, H = ROWS * CELL;

  return (
    <DiagramShell title="Path Planning (BFS / A*)" color="#22d3ee" label="Algorithm finds the optimal collision-free route from start to goal">
      <div className="p-4 space-y-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl overflow-hidden" style={{ background: "#09091a" }}>
          {/* Grid cells */}
          {Array.from({length:ROWS},(_,y) => Array.from({length:COLS},(_,x) => {
            const key=`${x},${y}`, wall=WALLS.has(key);
            const isStart=x===GSTART[0]&&y===GSTART[1], isEnd=x===GEND[0]&&y===GEND[1];
            const pathIdx = PATH.findIndex(([px,py])=>px===x&&py===y);
            const onPath  = pathIdx >= 0 && pathIdx < revealed;
            return (
              <g key={key}>
                <rect x={x*CELL+1} y={y*CELL+1} width={CELL-2} height={CELL-2} rx="3"
                  fill={
                    wall    ? "rgba(255,255,255,0.08)" :
                    isStart ? "#10b98140" :
                    isEnd   ? "#6366f140" :
                    onPath  ? "#22d3ee15" : "transparent"
                  }
                  stroke={
                    wall    ? "rgba(255,255,255,0.12)" :
                    onPath  ? "#22d3ee50" : "rgba(255,255,255,0.04)"
                  }
                  strokeWidth="1"
                />
                {wall && <text x={x*CELL+CELL/2} y={y*CELL+CELL/2+4} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.2)">▪</text>}
                {isStart && <text x={x*CELL+CELL/2} y={y*CELL+CELL/2+4} textAnchor="middle" fontSize="11" fill="#10b981">S</text>}
                {isEnd   && <text x={x*CELL+CELL/2} y={y*CELL+CELL/2+4} textAnchor="middle" fontSize="11" fill="#6366f1">G</text>}
              </g>
            );
          }))}

          {/* Animated path dots */}
          {PATH.slice(1, revealed - 1).map(([x,y], i) => (
            <motion.circle key={`${x},${y}-dot`}
              cx={x*CELL + CELL/2} cy={y*CELL + CELL/2} r="4"
              fill="#22d3ee"
              initial={{ scale:0, opacity:0 }}
              animate={{ scale:1, opacity:1 }}
              transition={{ duration:0.15 }}
            />
          ))}

          {/* Car icon at path head */}
          {revealed > 0 && revealed < PATH.length && (() => {
            const [x,y] = PATH[Math.min(revealed-1, PATH.length-1)];
            return (
              <motion.text x={x*CELL+CELL/2} y={y*CELL+CELL/2+5}
                textAnchor="middle" fontSize="12"
                animate={{ x: x*CELL+CELL/2, y: y*CELL+CELL/2+5 }}
                transition={{ type:"spring", stiffness:400, damping:30 }}
              >🚗</motion.text>
            );
          })()}
        </svg>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-[11px] text-white/40">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400/50 inline-block" /> Start</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-500/40 border border-indigo-400/50 inline-block" /> Goal</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" /> Path</span>
          </div>
          <motion.button
            onClick={runAnimation}
            className="text-xs font-bold px-3 py-1.5 rounded-xl border"
            style={{ borderColor: "#22d3ee40", color: "#22d3ee", background: "#22d3ee10" }}
            whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            ▶ Run Again
          </motion.button>
        </div>
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. V2X Communication Network — v2x-communication, step 1
// ─────────────────────────────────────────────────────────────────────────────
function V2XDiagram() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 1400);
    return () => clearInterval(t);
  }, []);

  const vehicles = [
    { x: 60,  y: 130, label: "EV-1", color: "#22d3ee" },
    { x: 240, y: 130, label: "AV-2", color: "#6366f1" },
    { x: 150, y: 180, label: "BUS",  color: "#f97316" },
  ];
  const rsu = { x: 150, y: 60 };

  return (
    <DiagramShell title="V2X Communication Network" color="#22d3ee" label="Vehicles share speed, position and hazard data with each other and infrastructure">
      <svg viewBox="0 0 300 230" className="w-full" style={{ background: "#06060f" }}>
        {/* Road */}
        <rect x="0" y="115" width="300" height="70" fill="rgba(255,255,255,0.015)" />
        <line x1="0" y1="115" x2="300" y2="115" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="0" y1="185" x2="300" y2="185" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        <line x1="150" y1="115" x2="150" y2="185" stroke="rgba(255,255,255,0.04)" strokeWidth="1" strokeDasharray="6 6" />

        {/* RSU tower */}
        <rect x="145" y="40" width="10" height="30" fill="rgba(255,255,255,0.12)" rx="2" />
        <polygon points="150,20 140,42 160,42" fill="rgba(34,211,238,0.4)" />
        <text x="150" y="72" textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.35)">RSU</text>

        {/* Signal rings from RSU */}
        {[18, 36, 54].map((r, i) => (
          <motion.circle key={i} cx={rsu.x} cy={rsu.y} r={r}
            fill="none" stroke={`rgba(34,211,238,${0.18 - i*0.04})`} strokeWidth="1"
            animate={{ r: [r, r+10, r], opacity: [0.4, 0.1, 0.4] }}
            transition={{ duration: 2.1, repeat: Infinity, delay: i * 0.45 }}
          />
        ))}

        {/* V2V signal between vehicles */}
        {[[0,1],[0,2],[1,2]].map(([a,b], i) => {
          const va=vehicles[a], vb=vehicles[b];
          return (
            <motion.line key={i}
              x1={va.x} y1={va.y} x2={vb.x} y2={vb.y}
              stroke={va.color + "50"} strokeWidth="1" strokeDasharray="4 4"
              animate={{ strokeOpacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.4 }}
            />
          );
        })}

        {/* V2I lines (vehicle to RSU) */}
        {vehicles.map((v, i) => (
          <motion.line key={`rsu-${i}`}
            x1={v.x} y1={v.y} x2={rsu.x} y2={rsu.y}
            stroke={v.color + "30"} strokeWidth="1" strokeDasharray="3 5"
            animate={{ strokeOpacity: tick % 3 === i ? [0.2, 0.7, 0.2] : 0.15 }}
            transition={{ duration: 1.4 }}
          />
        ))}

        {/* Vehicle icons */}
        {vehicles.map((v) => (
          <g key={v.label}>
            <rect x={v.x-14} y={v.y-9} width="28" height="18" rx="4"
              fill="#0f0f20" stroke={v.color + "80"} strokeWidth="1.5" />
            <text x={v.x} y={v.y+4} textAnchor="middle" fontSize="8" fill={v.color + "cc"} fontWeight="bold">
              {v.label}
            </text>
          </g>
        ))}

        {/* Labels */}
        <text x="50" y="108" fontSize="8" fill="rgba(255,255,255,0.25)" textAnchor="middle">V2V</text>
        <text x="250" y="108" fontSize="8" fill="rgba(255,255,255,0.25)" textAnchor="middle">V2I</text>
      </svg>

      <div className="flex justify-around px-4 pb-3 pt-1">
        {[
          { label: "V2V", desc: "Vehicle-to-Vehicle",        color: "#22d3ee" },
          { label: "V2I", desc: "Vehicle-to-Infrastructure", color: "#6366f1" },
          { label: "V2P", desc: "Vehicle-to-Pedestrian",     color: "#f97316" },
        ].map(b => (
          <div key={b.label} className="text-center">
            <div className="text-[11px] font-bold" style={{ color: b.color }}>{b.label}</div>
            <div className="text-[9px] text-white/30">{b.desc}</div>
          </div>
        ))}
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Trolley Problem Interactive — av-ethics-intro, step 2
// ─────────────────────────────────────────────────────────────────────────────
const SCENARIOS = [
  {
    id: "protect-passenger",
    label: "Protect Passenger",
    color: "#6366f1",
    desc: "The vehicle swerves to protect its occupant, impacting 3 pedestrians.",
    track: "main",
    icon: "🧑",
    lives: { saved: 1, lost: 3 },
  },
  {
    id: "protect-pedestrians",
    label: "Protect Pedestrians",
    color: "#f97316",
    desc: "The vehicle sacrifices the passenger to avoid hitting 3 pedestrians.",
    track: "alt",
    icon: "🚶‍♀️",
    lives: { saved: 3, lost: 1 },
  },
];

function TrolleyProblemDiagram() {
  const [active, setActive] = useState(0);
  const s = SCENARIOS[active];

  return (
    <DiagramShell title="AV Trolley Problem" color="#a855f7" label="A foundational ethical dilemma: who should the AV prioritise in unavoidable accidents?">
      <div className="p-4 space-y-4">
        {/* Track diagram */}
        <svg viewBox="0 0 280 100" className="w-full rounded-xl overflow-hidden" style={{ background: "#09091a" }}>
          {/* Main track */}
          <line x1="20" y1="50" x2="260" y2="50" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
          {/* Alt track */}
          <motion.path
            d="M 80 50 Q 120 50 140 80 L 260 80"
            fill="none" strokeWidth="3"
            animate={{ stroke: active === 1 ? "#f9731680" : "rgba(255,255,255,0.06)" }}
            transition={{ duration: 0.3 }}
          />
          {/* Switch */}
          <motion.line
            x1="80" y1="50" x2="95" y2="50"
            stroke="#a855f7" strokeWidth="3" strokeLinecap="round"
            animate={{ y2: active === 1 ? 58 : 50 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
          />

          {/* Car */}
          <motion.g animate={{ x: active === 1 ? 0 : 0 }}>
            <rect x="24" y="42" width="28" height="16" rx="3" fill="#111128" stroke="#a855f7" strokeWidth="1.5" />
            <text x="38" y="54" textAnchor="middle" fontSize="10">🚗</text>
          </motion.g>

          {/* Main track - pedestrian group */}
          <motion.g animate={{ opacity: active === 0 ? 1 : 0.25 }}>
            <text x="220" y="48" fontSize="14" textAnchor="middle">🚶🚶🚶</text>
          </motion.g>

          {/* Alt track - single person */}
          <motion.g animate={{ opacity: active === 1 ? 1 : 0.25 }}>
            <text x="210" y="82" fontSize="14" textAnchor="middle">🧑</text>
          </motion.g>

          {/* Passenger */}
          <text x="38" y="36" fontSize="8" fill="rgba(255,255,255,0.5)" textAnchor="middle">Passenger</text>
        </svg>

        {/* Toggle buttons */}
        <div className="flex gap-2">
          {SCENARIOS.map((sc, i) => (
            <motion.button
              key={sc.id}
              onClick={() => setActive(i)}
              className="flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold"
              style={{
                borderColor: active === i ? sc.color + "70" : "rgba(255,255,255,0.08)",
                color:       active === i ? sc.color : "rgba(255,255,255,0.4)",
                background:  active === i ? sc.color + "15" : "transparent",
              }}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
              {sc.label}
            </motion.button>
          ))}
        </div>

        {/* Outcome */}
        <AnimatePresence mode="wait">
          <motion.div
            key={s.id}
            className="rounded-xl border p-3 text-xs leading-relaxed"
            style={{ borderColor: s.color + "30", background: s.color + "0c", color: "rgba(255,255,255,0.7)" }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-bold" style={{ color: s.color }}>{s.icon} {s.label}</span>
            </div>
            <p>{s.desc}</p>
            <div className="flex gap-4 mt-2 pt-2 border-t" style={{ borderColor: s.color + "20" }}>
              <span className="text-emerald-400">✓ {s.lives.saved} saved</span>
              <span className="text-red-400">✗ {s.lives.lost} lost</span>
            </div>
          </motion.div>
        </AnimatePresence>

        <p className="text-[10px] text-white/25 text-center italic">
          No universally accepted answer exists — different ethical frameworks lead to different conclusions.
        </p>
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. AV Compute Stack — av-compute-architecture, step 1
// ─────────────────────────────────────────────────────────────────────────────
const STACK_LAYERS = [
  { label: "Application Layer",   sub: "Perception · Planning · Control", color: "#22d3ee", icon: "🧠" },
  { label: "Middleware",          sub: "ROS 2 / DDS / Autoware",          color: "#a855f7", icon: "⚙️" },
  { label: "RTOS / OS",           sub: "QNX · Linux RT · AUTOSAR",        color: "#6366f1", icon: "💾" },
  { label: "Compute Hardware",    sub: "GPU · CPU · FPGA · ASIC",         color: "#f97316", icon: "🔲" },
  { label: "Sensor Interfaces",   sub: "LiDAR · Camera · Radar · IMU",    color: "#10b981", icon: "📡" },
];

function AVComputeStackDiagram() {
  const [hovered, setHovered] = useState(null);

  return (
    <DiagramShell title="AV Compute Architecture" color="#22d3ee" label="Hover each layer to understand its role in the AV software stack">
      <div className="p-4 space-y-1.5">
        {STACK_LAYERS.map((layer, i) => (
          <motion.div
            key={layer.label}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl border cursor-pointer"
            style={{
              borderColor: hovered === i ? layer.color + "60" : layer.color + "22",
              background:  hovered === i ? layer.color + "18" : layer.color + "08",
            }}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 350, damping: 28, delay: i * 0.07 }}
            onHoverStart={() => setHovered(i)}
            onHoverEnd={() => setHovered(null)}
            whileHover={{ x: 4 }}
          >
            <span className="text-xl shrink-0">{layer.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold" style={{ color: layer.color }}>{layer.label}</div>
              <div className="text-[10px] text-white/35 truncate">{layer.sub}</div>
            </div>
            {/* Height indicator */}
            <div className="text-[9px] text-white/20 font-mono shrink-0">
              L{STACK_LAYERS.length - i}
            </div>
          </motion.div>
        ))}
        <div className="pt-1 flex items-center gap-1.5 text-[10px] text-white/25">
          <span>↑ Higher abstraction</span>
          <div className="flex-1 border-t border-white/10" />
          <span>↑ Runs on top of lower layers</span>
        </div>
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Neural Network Data Flow — ml-av-perception, step 2
// ─────────────────────────────────────────────────────────────────────────────
function NeuralNetDiagram() {
  const [step, setStep] = useState(0);
  const stepsRef = useRef(null);

  const layers = [
    { label: "Input",   nodes: 4, color: "#22d3ee", desc: "Raw camera/LiDAR pixels" },
    { label: "Conv 1",  nodes: 5, color: "#6366f1", desc: "Edge & texture detection" },
    { label: "Conv 2",  nodes: 5, color: "#6366f1", desc: "Shape & pattern detection" },
    { label: "FC",      nodes: 4, color: "#a855f7", desc: "Feature classification" },
    { label: "Output",  nodes: 3, color: "#10b981", desc: "Car / Person / Sign" },
  ];

  useEffect(() => {
    stepsRef.current = setInterval(() => setStep(s => (s + 1) % layers.length), 900);
    return () => clearInterval(stepsRef.current);
  }, []);

  const W = 280, H = 140, gap = W / (layers.length + 0.5);

  return (
    <DiagramShell title="Neural Network — Object Detection" color="#6366f1" label="Data flows left-to-right through convolutional layers, extracting features">
      <div className="p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {/* Connections */}
          {layers.slice(0,-1).map((la, li) => {
            const xA = (li+1)*gap, xB = (li+2)*gap;
            const yOff = (H - la.nodes * 18) / 2;
            const yOffB = (H - layers[li+1].nodes * 18) / 2;
            return la.nodes > 0 && Array.from({length:la.nodes},(_,na) =>
              Array.from({length:layers[li+1].nodes},(_,nb) => (
                <line key={`${li}-${na}-${nb}`}
                  x1={xA} y1={yOff + na*18 + 9}
                  x2={xB} y2={yOffB + nb*18 + 9}
                  stroke={step===li ? la.color+"55" : "rgba(255,255,255,0.04)"}
                  strokeWidth="0.8"
                />
              ))
            );
          })}

          {/* Nodes */}
          {layers.map((layer, li) => {
            const x = (li+1)*gap;
            const yOff = (H - layer.nodes * 18) / 2;
            return (
              <g key={layer.label}>
                {Array.from({length:layer.nodes},(_,ni) => (
                  <motion.circle key={ni} cx={x} cy={yOff + ni*18 + 9} r="7"
                    fill={step===li ? layer.color+"40" : layer.color+"18"}
                    stroke={step===li ? layer.color : layer.color+"50"}
                    strokeWidth="1.5"
                    animate={{ r: step===li ? [7,9,7] : 7 }}
                    transition={{ duration:0.5 }}
                  />
                ))}
                <text x={x} y={H-2} textAnchor="middle" fontSize="8"
                  fill={step===li ? layer.color+"cc" : "rgba(255,255,255,0.25)"}>
                  {layer.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Current step description */}
        <AnimatePresence mode="wait">
          <motion.div key={step}
            className="text-center text-[11px] text-white/50 mt-1 h-4"
            initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
            transition={{ duration:0.2 }}
          >
            <span style={{ color: layers[step].color + "cc" }}>
              {layers[step].label}:
            </span>{" "}
            {layers[step].desc}
          </motion.div>
        </AnimatePresence>
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. HD Map Layers — hd-maps-digital-twins, step 1
// ─────────────────────────────────────────────────────────────────────────────
const MAP_LAYERS = [
  { label: "Live Traffic Data",  color: "#ef4444", icon: "🔴" },
  { label: "Semantic Features",  color: "#f59e0b", icon: "🏷️" },
  { label: "Traffic Signs",      color: "#22d3ee", icon: "🚦" },
  { label: "Lane Markings",      color: "#a855f7", icon: "⬛" },
  { label: "Road Geometry",      color: "#10b981", icon: "🗺️" },
];

function HDMapDiagram() {
  const [visibleLayers, setVisibleLayers] = useState(new Set([0,1,2,3,4]));

  const toggle = (i) => setVisibleLayers(prev => {
    const next = new Set(prev);
    next.has(i) ? next.delete(i) : next.add(i);
    return next;
  });

  return (
    <DiagramShell title="HD Map — Layer Architecture" color="#10b981" label="Toggle layers to see how HD maps stack contextual data on road geometry">
      <div className="p-4 flex gap-4">
        {/* Stacked layers visual */}
        <div className="relative flex-1 h-44">
          {MAP_LAYERS.map((layer, i) => {
            const visible = visibleLayers.has(i);
            const offset = (MAP_LAYERS.length - 1 - i) * 7;
            return (
              <motion.div
                key={layer.label}
                className="absolute left-0 right-0 h-9 rounded-xl border"
                style={{
                  top: offset,
                  borderColor: layer.color + (visible ? "50" : "15"),
                  background: visible ? layer.color + "14" : "transparent",
                  zIndex: i,
                  opacity: visible ? 1 : 0.25,
                }}
                animate={{ y: visible ? 0 : 4, opacity: visible ? 1 : 0.2 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
              >
                <div className="flex items-center gap-1.5 px-3 h-full">
                  <span className="text-sm">{layer.icon}</span>
                  <span className="text-[10px] font-semibold" style={{ color: layer.color + "cc" }}>
                    {layer.label}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Toggle controls */}
        <div className="flex flex-col gap-2 justify-center">
          {MAP_LAYERS.map((layer, i) => (
            <motion.button
              key={layer.label}
              onClick={() => toggle(i)}
              className="w-8 h-8 rounded-xl border flex items-center justify-center text-sm"
              style={{
                borderColor: visibleLayers.has(i) ? layer.color + "70" : "rgba(255,255,255,0.1)",
                background: visibleLayers.has(i) ? layer.color + "20" : "transparent",
              }}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
              {visibleLayers.has(i) ? layer.icon : "○"}
            </motion.button>
          ))}
        </div>
      </div>
    </DiagramShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Registry — maps { slug: { stepNum: Component } }
// ─────────────────────────────────────────────────────────────────────────────
const DIAGRAM_REGISTRY = {
  "intro-lidar":               { 1: LiDARDiagram },
  "radar-ultrasonic":          { 1: SensorZonesDiagram },
  "sensor-fusion":             { 2: SensorFusionDiagram },
  "path-planning":             { 2: PathPlanningDiagram },
  "v2x-communication":         { 1: V2XDiagram },
  "av-ethics-intro":           { 2: TrolleyProblemDiagram },
  "av-compute-architecture":   { 1: AVComputeStackDiagram },
  "ml-av-perception":          { 2: NeuralNetDiagram },
  "hd-maps-digital-twins":     { 1: HDMapDiagram },
};

/**
 * Returns a diagram component for a given lesson slug + step number,
 * or null if no diagram is defined for that combination.
 */
export function getDiagram(slug, stepNum) {
  return DIAGRAM_REGISTRY[slug]?.[stepNum] ?? null;
}
