/**
 * Centralized animation system
 * All motion uses spring physics — no linear easing.
 * Stiffness / damping / mass mirror real-world inertia.
 */

// ── Spring presets ────────────────────────────────────────────────────────────

/** Snappy — UI controls, badges, small state changes */
export const snappy = { type: "spring", stiffness: 500, damping: 30, mass: 0.8 };

/** Responsive — cards, panels, most interactive surfaces */
export const responsive = { type: "spring", stiffness: 380, damping: 28, mass: 1 };

/** Gentle — page sections, large layout shifts */
export const gentle = { type: "spring", stiffness: 260, damping: 32, mass: 1 };

/** Bouncy — achievement pops, badges, celebration moments */
export const bouncy = { type: "spring", stiffness: 520, damping: 18, mass: 0.7 };

/** Sluggish — heavy elements like modals/sheets */
export const sluggish = { type: "spring", stiffness: 200, damping: 40, mass: 1.2 };

// ── Page / section entrance ───────────────────────────────────────────────────

export const fadeUp = {
  hidden:  { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0,  transition: responsive },
};

export const fadeIn = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: gentle },
};

export const scaleIn = {
  hidden:  { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1,    transition: bouncy },
};

// ── Staggered list containers ─────────────────────────────────────────────────

export const staggerContainer = (delayChildren = 0.05, staggerChildren = 0.07) => ({
  hidden:  { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren, delayChildren },
  },
});

export const staggerItem = {
  hidden:  { opacity: 0, y: 18, scale: 0.97 },
  visible: {
    opacity: 1, y: 0, scale: 1,
    transition: { type: "spring", stiffness: 380, damping: 28 },
  },
};

export const staggerItemLeft = {
  hidden:  { opacity: 0, x: -20 },
  visible: {
    opacity: 1, x: 0,
    transition: { type: "spring", stiffness: 380, damping: 28 },
  },
};

// ── Micro-interaction gesture props ──────────────────────────────────────────
// Use by spreading into <motion.X> components

/** Standard card — subtle lift on hover, press feedback */
export const cardGestures = {
  whileHover: { y: -3, scale: 1.01, transition: snappy },
  whileTap:   { scale: 0.97,        transition: snappy },
};

/** Button — quick scale response */
export const btnGestures = {
  whileHover: { scale: 1.03, transition: snappy },
  whileTap:   { scale: 0.95, transition: snappy },
};

/** Icon / small element */
export const iconGestures = {
  whileHover: { scale: 1.15, rotate: 5,  transition: bouncy },
  whileTap:   { scale: 0.85, rotate: -5, transition: snappy },
};

/** Node circle on the learning path */
export const nodeGestures = {
  whileHover: { scale: 1.12, transition: bouncy },
  whileTap:   { scale: 0.92, transition: snappy },
};

// ── Shared layout transition (for layoutId morph) ─────────────────────────────
export const layoutTransition = { type: "spring", stiffness: 350, damping: 30, mass: 1 };
