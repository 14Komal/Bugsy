"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const XP_PER_LEVEL = 50;

interface XPBarProps {
  label: string;
  value: number;
  accent: "emerald" | "sky";
  compact?: boolean;
  icon?: React.ReactNode;
}

const ACCENT = {
  emerald: {
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-500",
    glow: "shadow-emerald-500/50",
    track: "bg-emerald-100 dark:bg-emerald-950/60",
    ring: "ring-emerald-500/40",
    card: "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40",
    pill: "border-emerald-400 dark:border-emerald-700",
  },
  sky: {
    text: "text-sky-700 dark:text-sky-300",
    bg: "bg-sky-500 dark:bg-sky-400",
    glow: "shadow-sky-400/50",
    track: "bg-sky-100 dark:bg-sky-950/60",
    ring: "ring-sky-400/40",
    card: "border-sky-300 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/40",
    pill: "border-sky-400 dark:border-sky-700",
  },
} as const;

export default function XPBar({ label, value, accent, compact, icon }: XPBarProps) {
  const level = Math.floor(value / XP_PER_LEVEL) + 1;
  const progress = value % XP_PER_LEVEL;
  const pct = (progress / XP_PER_LEVEL) * 100;
  const colors = ACCENT[accent];

  const prevLevel = useRef(level);
  const [leveledUp, setLeveledUp] = useState(false);

  useEffect(() => {
    if (level > prevLevel.current) {
      setLeveledUp(true);
      const t = setTimeout(() => setLeveledUp(false), 900);
      prevLevel.current = level;
      return () => clearTimeout(t);
    }
    prevLevel.current = level;
  }, [level]);

  if (compact) {
    return (
      <motion.div
        className={`flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/80 px-2.5 py-1 text-xs dark:border-neutral-800 dark:bg-neutral-900/80 ${colors.text}`}
        animate={leveledUp ? { scale: [1, 1.12, 1] } : {}}
        transition={{ duration: 0.5 }}
      >
        {icon}
        <span className="font-medium tabular-nums">{value}</span>
        <div className={`h-1 w-10 overflow-hidden rounded-full ${colors.track}`}>
          <motion.div
            className={`h-full rounded-full ${colors.bg}`}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
        <span className="text-[10px] text-neutral-400 dark:text-neutral-500">Lv{level}</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`relative overflow-hidden rounded-lg border p-4 transition-shadow ${colors.card} ${
        leveledUp ? `shadow-lg ${colors.glow}` : ""
      }`}
      animate={leveledUp ? { scale: [1, 1.03, 1] } : {}}
      transition={{ duration: 0.6 }}
    >
      {leveledUp && (
        <motion.div
          className={`pointer-events-none absolute inset-0 ring-2 ${colors.ring}`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
        />
      )}
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${colors.text} opacity-90`}>{label}</p>
        <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${colors.text} ${colors.pill}`}>
          Lv {level}
        </span>
      </div>
      <p className={`mt-1 text-3xl font-semibold tabular-nums ${colors.text}`}>{value}</p>
      <div className={`mt-3 h-1.5 overflow-hidden rounded-full ${colors.track}`}>
        <motion.div
          className={`h-full rounded-full ${colors.bg}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 100, damping: 18 }}
        />
      </div>
      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-500">
        {progress}/{XP_PER_LEVEL} to level {level + 1}
      </p>
    </motion.div>
  );
}
