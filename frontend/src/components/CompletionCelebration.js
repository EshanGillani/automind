"use client";
/**
 * CompletionCelebration
 * Grand full-screen celebration when a domain (or the entire curriculum) is completed.
 *
 * Features
 * ─────────
 * • 140-particle confetti burst with physics arc trajectories
 * • Ambient pulsing glow + corner ornament card
 * • Staggered spring-reveal certificate layout
 * • Canvas-rendered 1200×800 PNG certificate for one-click download
 * • "All-domains mastery" variant with gold accent
 */
import {
  useEffect, useRef, useState, useMemo, useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  XMarkIcon,
  ArrowDownTrayIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/solid";
import { bouncy, gentle, snappy, responsive } from "@/lib/animations";

// ─────────────────────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────────────────────
const DOMAIN_LABELS = {
  hardware:     "Hardware",
  software:     "Software",
  ethics:       "Ethics",
  connectivity: "Connectivity",
  hmi:          "HMI",
  operations:   "Operations",
};

const DOMAIN_COLORS = {
  hardware:     "#f97316",
  software:     "#22d3ee",
  ethics:       "#a855f7",
  connectivity: "#14b8a6",
  hmi:          "#f472b6",
  operations:   "#60a5fa",
};

const DOMAIN_EMOJIS = {
  hardware:     "⚙️",
  software:     "💻",
  ethics:       "⚖️",
  connectivity: "📡",
  hmi:          "🖥️",
  operations:   "🚦",
};

const SHAPES = ["●", "■", "▲", "✦", "◆", "★", "✸", "❋"];

// ─────────────────────────────────────────────────────────────────────────────
// Confetti
// ─────────────────────────────────────────────────────────────────────────────
function Particle({ color, angle, distance, size, delay, duration, shape }) {
  const rad = (angle * Math.PI) / 180;
  const tx  = Math.cos(rad) * distance;
  const ty  = Math.sin(rad) * distance;

  return (
    <motion.div
      className="fixed pointer-events-none select-none"
      style={{ left: "50vw", top: "50vh", fontSize: size, color, zIndex: 9995 }}
      initial={{ x: 0, y: 0, opacity: 0, scale: 0, rotate: 0 }}
      animate={{
        x: [0, tx * 0.55, tx * 0.9, tx],
        y: [0, ty * 0.4, ty, ty + 320],
        opacity: [0, 1, 1, 1, 0],
        scale:   [0, 1.5, 1.1, 0.7],
        rotate:  angle % 2 === 0 ? [0, 360, 720] : [0, -260, -520],
      }}
      transition={{ duration, delay, ease: [0.15, 0, 0.6, 1] }}
    >
      {shape}
    </motion.div>
  );
}

function ParticleBurst({ colorHex }) {
  const particles = useMemo(() =>
    Array.from({ length: 140 }, (_, i) => ({
      id: i,
      color:
        i % 6 === 0 ? colorHex :
        i % 6 === 1 ? "#f59e0b" :
        i % 6 === 2 ? "#ffffff" :
        i % 6 === 3 ? "#a5f3fc" :
        i % 6 === 4 ? colorHex + "bb" :
                      "#fde68a",
      angle:    (i / 140) * 360 + (Math.random() * 18 - 9),
      distance: 180 + Math.random() * 520,
      size:     `${10 + Math.random() * 18}px`,
      delay:    Math.random() * 0.35,
      duration: 2.2 + Math.random() * 1.8,
      shape:    SHAPES[i % SHAPES.length],
    })),
  [colorHex]);

  return (
    <>
      {particles.map((p) => <Particle key={p.id} {...p} />)}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Canvas certificate generator (downloads as PNG)
// ─────────────────────────────────────────────────────────────────────────────
function hDivider(ctx, y, W, color) {
  const g = ctx.createLinearGradient(W * 0.12, 0, W * 0.88, 0);
  g.addColorStop(0,   "transparent");
  g.addColorStop(0.5, color + "80");
  g.addColorStop(1,   "transparent");
  ctx.strokeStyle = g;
  ctx.lineWidth   = 1;
  ctx.beginPath();
  ctx.moveTo(W * 0.12, y);
  ctx.lineTo(W * 0.88, y);
  ctx.stroke();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y,     x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x,     y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x,     y,     x + r, y);
  ctx.closePath();
}

function buildCertificateCanvas({ username, domainLabel, domainColor, isMaster, date }) {
  const canvas  = document.createElement("canvas");
  canvas.width  = 1200;
  canvas.height = 820;
  const ctx = canvas.getContext("2d");
  const W   = canvas.width;
  const H   = canvas.height;

  // ── Background ────────────────────────────────────────────────────────────
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0,   "#070710");
  bg.addColorStop(0.5, "#0f0f1c");
  bg.addColorStop(1,   "#070710");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // ── Domain colour glows ───────────────────────────────────────────────────
  const addGlow = (cx, cy, r, hex) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, hex + "2a");
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  addGlow(0,     0,     W * 0.7, domainColor);
  addGlow(W,     H,     W * 0.6, domainColor);
  addGlow(W / 2, H / 2, W * 0.4, isMaster ? "#f59e0b" : "#ffffff");

  // ── Outer border ─────────────────────────────────────────────────────────
  ctx.strokeStyle = domainColor + "70";
  ctx.lineWidth   = 3;
  roundRectPath(ctx, 22, 22, W - 44, H - 44, 22);
  ctx.stroke();

  // ── Inner border ─────────────────────────────────────────────────────────
  ctx.strokeStyle = domainColor + "28";
  ctx.lineWidth   = 1;
  roundRectPath(ctx, 38, 38, W - 76, H - 76, 16);
  ctx.stroke();

  // ── Corner diamonds ───────────────────────────────────────────────────────
  [[64, 64], [W - 64, 64], [64, H - 64], [W - 64, H - 64]].forEach(([cx, cy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle   = domainColor;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.strokeStyle = domainColor + "40";
    ctx.lineWidth   = 1;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
  });

  // ── AVLEARN wordmark ─────────────────────────────────────────────────────
  ctx.textAlign = "center";
  ctx.font      = "bold 30px system-ui, sans-serif";
  ctx.fillStyle = domainColor;
  ctx.fillText("AVLEARN", W / 2, 112);

  ctx.font      = "14px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillText("Autonomous Vehicle Learning Platform", W / 2, 144);

  hDivider(ctx, 178, W, domainColor);

  // ── Certificate heading ───────────────────────────────────────────────────
  ctx.font      = `bold ${isMaster ? 46 : 40}px system-ui, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.93)";
  ctx.fillText(isMaster ? "Certificate of Mastery" : "Certificate of Completion", W / 2, 264);

  // ── "This certifies that" ─────────────────────────────────────────────────
  ctx.font      = "italic 20px Georgia, serif";
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.fillText("This certifies that", W / 2, 322);

  // ── Username — auto-size ──────────────────────────────────────────────────
  let nameSz = 72;
  ctx.font = `bold ${nameSz}px system-ui, sans-serif`;
  while (ctx.measureText(username).width > W * 0.76 && nameSz > 32) {
    nameSz -= 2;
    ctx.font = `bold ${nameSz}px system-ui, sans-serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(username, W / 2, 414);

  // Underline
  const nw = ctx.measureText(username).width;
  const ug = ctx.createLinearGradient((W - nw) / 2, 0, (W + nw) / 2, 0);
  ug.addColorStop(0,   "transparent");
  ug.addColorStop(0.5, domainColor);
  ug.addColorStop(1,   "transparent");
  ctx.strokeStyle = ug;
  ctx.lineWidth   = 2.5;
  ctx.beginPath();
  ctx.moveTo((W - nw) / 2, 428);
  ctx.lineTo((W + nw) / 2, 428);
  ctx.stroke();

  // ── "has successfully completed" ─────────────────────────────────────────
  ctx.font      = "italic 20px Georgia, serif";
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.fillText("has successfully completed", W / 2, 486);

  // ── Domain / track name ───────────────────────────────────────────────────
  ctx.font      = `bold 44px system-ui, sans-serif`;
  ctx.fillStyle = domainColor;
  ctx.fillText(
    isMaster ? "The Complete AV Curriculum" : `${domainLabel} Mastery`,
    W / 2, 548
  );

  hDivider(ctx, 592, W, domainColor);

  // ── Date + issuer ─────────────────────────────────────────────────────────
  ctx.font      = "15px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillText(`Issued ${date}  ·  automind.io`, W / 2, 638);

  // ── Decorative stars ─────────────────────────────────────────────────────
  ["✦", "★", "✦"].forEach((s, i) => {
    ctx.font      = "24px sans-serif";
    ctx.fillStyle = domainColor + "55";
    ctx.fillText(s, W / 2 + (i - 1) * 46, 690);
  });

  // ── Verified footer ───────────────────────────────────────────────────────
  ctx.font      = "bold 12px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.letterSpacing = "3px";
  ctx.fillText(
    `VERIFIED  ·  ${(isMaster ? "FULL CURRICULUM" : domainLabel.toUpperCase() + " TRACK")}  ·  AUTOMIND.IO`,
    W / 2, 764
  );

  return canvas;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function CompletionCelebration({
  domain,
  username,
  isMaster = false,
  onClose,
}) {
  const colorHex    = isMaster ? "#f59e0b" : (DOMAIN_COLORS[domain] ?? "#6366f1");
  const domainLabel = isMaster ? "All Domains" : (DOMAIN_LABELS[domain] ?? domain);
  const emoji       = isMaster ? "🏆" : (DOMAIN_EMOJIS[domain] ?? "🎓");
  const today       = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  // Block body scroll while open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const handleDownload = useCallback(() => {
    const canvas = buildCertificateCanvas({
      username,
      domainLabel,
      domainColor: colorHex,
      isMaster,
      date: today,
    });
    const a = document.createElement("a");
    a.download = `automind-${isMaster ? "mastery" : domain}-certificate.png`;
    a.href     = canvas.toDataURL("image/png");
    a.click();
  }, [username, domainLabel, colorHex, isMaster, today, domain]);

  // ── Variants ────────────────────────────────────────────────────────────
  const overlayV = {
    hidden:  { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.45 } },
    exit:    { opacity: 0, transition: { duration: 0.35 } },
  };

  const cardV = {
    hidden:  { opacity: 0, y: 100, scale: 0.88, rotateX: 6 },
    visible: {
      opacity: 1, y: 0, scale: 1, rotateX: 0,
      transition: { ...bouncy, delay: 0.5 },
    },
    exit: { opacity: 0, y: 60, scale: 0.92, transition: gentle },
  };

  const stagger = {
    hidden:  {},
    visible: { transition: { staggerChildren: 0.1, delayChildren: 0.75 } },
  };

  const item = {
    hidden:  { opacity: 0, y: 22 },
    visible: { opacity: 1, y: 0, transition: responsive },
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[9990] flex items-center justify-center p-4"
        style={{ background: "rgba(5,5,14,0.94)", backdropFilter: "blur(14px)" }}
        variants={overlayV}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {/* ── Confetti burst ──────────────────────────────────────────── */}
        <ParticleBurst colorHex={colorHex} />

        {/* ── Background pulse glow ───────────────────────────────────── */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          style={{
            background: `radial-gradient(ellipse 55% 45% at 50% 50%, ${colorHex}14, transparent 70%)`,
          }}
        />

        {/* ── Certificate card ────────────────────────────────────────── */}
        <motion.div
          className="relative w-full max-w-xl rounded-[2rem] border overflow-hidden"
          style={{
            background: "linear-gradient(160deg, #0c0c1b 0%, #111122 100%)",
            borderColor: colorHex + "45",
            boxShadow: [
              `0 0 0 1px ${colorHex}20`,
              `0 0 80px ${colorHex}28`,
              `0 0 200px ${colorHex}0e`,
              "0 32px 80px rgba(0,0,0,0.7)",
              "inset 0 1px 0 rgba(255,255,255,0.06)",
            ].join(", "),
          }}
          variants={cardV}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* Top edge glow line */}
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-3/5 h-px"
            style={{
              background: `linear-gradient(90deg, transparent, ${colorHex}, transparent)`,
            }}
          />

          {/* Corner ornaments */}
          {["top-5 left-5", "top-5 right-5", "bottom-5 left-5", "bottom-5 right-5"].map((cls, i) => (
            <div
              key={i}
              className={`absolute ${cls} w-4 h-4 border-2 rotate-45`}
              style={{ borderColor: colorHex + "55" }}
            />
          ))}

          {/* Close */}
          <motion.button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] flex items-center justify-center text-white/40 hover:text-white transition-all"
            whileHover={{ scale: 1.1, transition: snappy }}
            whileTap={{ scale: 0.9, transition: snappy }}
          >
            <XMarkIcon className="w-3.5 h-3.5" />
          </motion.button>

          {/* Content */}
          <motion.div
            className="px-8 pt-10 pb-10 flex flex-col items-center gap-5 text-center"
            variants={stagger}
            initial="hidden"
            animate="visible"
          >

            {/* ── Pulsing badge icon ── */}
            <motion.div variants={item}>
              <motion.div
                className="w-24 h-24 rounded-full flex items-center justify-center border-2 mx-auto"
                style={{
                  borderColor: colorHex + "55",
                  background: `radial-gradient(circle at 40% 35%, ${colorHex}28 0%, transparent 65%)`,
                  boxShadow: `0 0 0 8px ${colorHex}0c, 0 0 40px ${colorHex}38`,
                }}
                animate={{
                  boxShadow: [
                    `0 0 0 8px ${colorHex}0c, 0 0 40px ${colorHex}38`,
                    `0 0 0 14px ${colorHex}06, 0 0 70px ${colorHex}50`,
                    `0 0 0 8px ${colorHex}0c, 0 0 40px ${colorHex}38`,
                  ],
                }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              >
                <motion.span
                  className="text-4xl"
                  animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.12, 1] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                >
                  {emoji}
                </motion.span>
              </motion.div>
            </motion.div>

            {/* ── Track label + heading ── */}
            <motion.div variants={item} className="space-y-1.5">
              <p
                className="text-[10px] font-bold tracking-[0.28em] uppercase"
                style={{ color: colorHex }}
              >
                {isMaster ? "✦  Full AV Curriculum Mastered  ✦" : `✦  ${domainLabel} Track Complete  ✦`}
              </p>
              <h2 className="text-[length:var(--text-2xl)] font-bold text-white tracking-tight">
                {isMaster ? "Certificate of Mastery" : "Certificate of Completion"}
              </h2>
            </motion.div>

            {/* ── Divider ── */}
            <motion.div
              variants={item}
              className="w-40 h-px"
              style={{ background: `linear-gradient(90deg, transparent, ${colorHex}65, transparent)` }}
            />

            {/* ── Certificate text ── */}
            <motion.div variants={item} className="space-y-2.5">
              <p className="text-white/40 text-sm italic">This certifies that</p>
              <p
                className="font-bold text-white tracking-tight leading-none"
                style={{ fontSize: "clamp(1.6rem, 5vw, 2.5rem)" }}
              >
                {username}
              </p>
              <p className="text-white/40 text-sm italic">has successfully completed</p>
              <p
                className="font-bold text-[length:var(--text-xl)]"
                style={{ color: colorHex }}
              >
                {isMaster ? "The Complete AV Curriculum" : `${domainLabel} Mastery`}
              </p>
            </motion.div>

            {/* ── Date ── */}
            <motion.p variants={item} className="text-white/20 text-xs tracking-wide">
              {today}
            </motion.p>

            {/* ── Divider ── */}
            <motion.div
              variants={item}
              className="w-28 h-px"
              style={{ background: `linear-gradient(90deg, transparent, ${colorHex}35, transparent)` }}
            />

            {/* ── Actions ── */}
            <motion.div variants={item} className="flex items-center gap-3 w-full">
              <motion.button
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-2.5 py-3.5 rounded-2xl font-bold text-sm text-black"
                style={{ background: colorHex }}
                whileHover={{
                  scale: 1.03,
                  boxShadow: `0 0 32px ${colorHex}90`,
                  transition: snappy,
                }}
                whileTap={{ scale: 0.96, transition: snappy }}
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                Download Certificate
              </motion.button>

              <motion.button
                onClick={onClose}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm border text-white/55 hover:text-white transition-colors"
                style={{ borderColor: "rgba(255,255,255,0.09)", background: "rgba(255,255,255,0.03)" }}
                whileHover={{ scale: 1.02, borderColor: "rgba(255,255,255,0.2)", transition: snappy }}
                whileTap={{ scale: 0.97, transition: snappy }}
              >
                Continue
              </motion.button>
            </motion.div>

            {/* ── AutoMind brand ── */}
            <motion.p variants={item} className="text-white/12 text-[10px] tracking-[0.22em] uppercase">
              AutoMind · automind.io
            </motion.p>

          </motion.div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
