import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export const COLORS = {
  bg: "#0f172a",
  bgDarker: "#090f1d",
  teal: "#0d9488",
  panel: "rgba(15, 23, 42, 0.86)",
  panelSolid: "#111c33",
  border: "rgba(148, 163, 184, 0.2)",
  text: "#f8fafc",
  textMuted: "#94a3b8",
  cyan: "#38bdf8",
  cyanDim: "rgba(56, 189, 248, 0.2)",
  green: "#22c55e",
  greenDim: "rgba(34, 197, 94, 0.2)",
  yellow: "#eab308",
  yellowDim: "rgba(234, 179, 8, 0.2)",
  red: "#ef4444",
  redDim: "rgba(239, 68, 68, 0.24)",
  warm: "#fbbf24",
};

export const FONT_FAMILY =
  "'Inter', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif";

export const BlueprintBackground: React.FC<{
  accent?: string;
  opacity?: number;
  skyGradient?: string;
  gridOpacity?: number;
}> = ({
  accent = COLORS.cyan,
  opacity = 1,
  skyGradient,
  gridOpacity = 0.34,
}) => {
  return (
    <AbsoluteFill
      style={{
        background: skyGradient ?? COLORS.bg,
        overflow: "hidden",
        opacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 50% 38%, ${accent}24 0%, rgba(15, 23, 42, 0) 60%), radial-gradient(circle at 18% 85%, #0ea5e916 0%, transparent 45%), radial-gradient(circle at 82% 15%, #22c55e12 0%, transparent 42%)`,
        }}
      />
      <svg
        width="1920"
        height="1080"
        style={{ position: "absolute", inset: 0, opacity: gridOpacity }}
      >
        <defs>
          <pattern
            id="minorGrid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="rgba(148,163,184,0.08)"
              strokeWidth="1"
            />
          </pattern>
          <pattern
            id="majorGrid"
            width="160"
            height="160"
            patternUnits="userSpaceOnUse"
          >
            <rect width="160" height="160" fill="url(#minorGrid)" />
            <path
              d="M 160 0 L 0 0 0 160"
              fill="none"
              stroke="rgba(56,189,248,0.12)"
              strokeWidth="1.2"
            />
          </pattern>
          <radialGradient id="vignette" cx="50%" cy="50%" r="72%">
            <stop offset="52%" stopColor="#0f172a" stopOpacity="0" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.68" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#majorGrid)" />
        <rect width="1920" height="1080" fill="url(#vignette)" />
      </svg>
    </AbsoluteFill>
  );
};

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pct = Math.min(100, Math.max(0, (frame / Math.max(1, durationInFrames - 1)) * 100));

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 5,
        backgroundColor: "rgba(15, 23, 42, 0.72)",
        zIndex: 60,
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${COLORS.cyan} 0%, ${COLORS.green} 100%)`,
          boxShadow: `0 0 12px ${COLORS.cyan}aa`,
        }}
      />
    </div>
  );
};

export const SceneBadge: React.FC<{
  label: string;
  color?: string;
  opacity?: number;
}> = ({ label, color = COLORS.cyan, opacity = 1 }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 9,
      padding: "7px 16px",
      borderRadius: 999,
      background: "rgba(15, 23, 42, 0.76)",
      border: `1px solid ${color}66`,
      boxShadow: `0 0 22px ${color}24`,
      fontFamily: FONT_FAMILY,
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 1.8,
      textTransform: "uppercase",
      color,
      opacity,
    }}
  >
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: 999,
        backgroundColor: color,
        boxShadow: `0 0 10px ${color}`,
      }}
    />
    {label}
  </div>
);

export const GlowDefs: React.FC = () => (
  <defs>
    <filter id="glowCyan" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="glowRed" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="7" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="glowGreen" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="glowYellow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="glowWarm" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <marker
      id="arrowCyan"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={COLORS.cyan} />
    </marker>
    <marker
      id="arrowGreen"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={COLORS.green} />
    </marker>
    <marker
      id="arrowRed"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6"
      markerHeight="6"
      orient="auto-start-reverse"
    >
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={COLORS.red} />
    </marker>
  </defs>
);
