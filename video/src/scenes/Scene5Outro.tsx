import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONT_FAMILY, GlowDefs } from "../components/theme";

interface SceneProps {
  durationFrames: number;
}

const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 211) % 1920,
  y: 40 + ((i * 97) % 340),
  r: 1.4 + (i % 3) * 0.9,
  phase: i * 0.7,
}));

export const Scene5Outro: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationFrames - 26, durationFrames - 1],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const titleSpring = spring({
    frame: frame - 18,
    fps,
    config: { damping: 14, stiffness: 95 },
  });
  const tagSpring = spring({
    frame: frame - 42,
    fps,
    config: { damping: 14, stiffness: 95 },
  });

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, fadeOut),
        background:
          "linear-gradient(180deg, #0b132b 0%, #0f2942 46%, #0f4c5c 76%, #0b1120 100%)",
        overflow: "hidden",
      }}
    >
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <GlowDefs />

        {/* Subtle warm dawn glow on horizon */}
        <ellipse cx="960" cy="690" rx="760" ry="210" fill="rgba(45, 212, 191, 0.14)" />

        {/* Twinkling stars in clear sky */}
        {STARS.map((st, i) => (
          <circle
            key={i}
            cx={st.x}
            cy={st.y}
            r={st.r}
            fill="#f8fafc"
            opacity={0.35 + 0.45 * (0.5 + 0.5 * Math.sin(frame * 0.08 + st.phase))}
          />
        ))}

        {/* Calm distant skyline */}
        <g opacity={0.34} fill="#0b1f33">
          <rect x="60" y="420" width="130" height="270" rx="6" />
          <rect x="230" y="380" width="150" height="310" rx="6" />
          <rect x="1500" y="370" width="170" height="320" rx="6" />
          <rect x="1710" y="430" width="145" height="260" rx="6" />
        </g>

        {/* Warm calm houses with glowing golden lights */}
        <g transform="translate(150, 495)">
          <rect x="0" y="55" width="215" height="150" rx="6" fill="#132a42" stroke="#2dd4bf55" strokeWidth="2" />
          <polygon points="-14,58 107,0 228,58" fill="#0d1f33" />
          <rect x="30" y="88" width="46" height="40" rx="5" fill="#fbbf24" filter="url(#glowWarm)" />
          <rect x="138" y="88" width="46" height="40" rx="5" fill="#fbbf24" opacity={0.9} filter="url(#glowWarm)" />
          <rect x="86" y="138" width="44" height="67" rx="4" fill="#0f172a" />
        </g>

        <g transform="translate(1545, 505)">
          <rect x="0" y="50" width="220" height="145" rx="6" fill="#132a42" stroke="#2dd4bf55" strokeWidth="2" />
          <polygon points="-14,53 110,0 234,53" fill="#0d1f33" />
          <rect x="32" y="82" width="48" height="38" rx="5" fill="#fbbf24" filter="url(#glowWarm)" />
          <rect x="142" y="82" width="48" height="38" rx="5" fill="#fbbf24" opacity={0.85} filter="url(#glowWarm)" />
          <rect x="88" y="132" width="44" height="63" rx="4" fill="#0f172a" />
        </g>

        {/* Calm trees */}
        {[460, 1435].map((tx) => (
          <g key={tx} transform={`translate(${tx}, 700)`}>
            <rect x="-7" y="-82" width="14" height="82" rx="4" fill="#334155" />
            <circle cx="0" cy="-102" r="44" fill="#0f766e" />
            <circle cx="20" cy="-94" r="28" fill="#14b8a6" opacity="0.65" />
          </g>
        ))}

        {/* Warm streetlamps */}
        {[610, 1310].map((lx) => (
          <g key={lx} transform={`translate(${lx}, 700)`}>
            <polygon points="-10,-195 10,-195 76,0 -76,0" fill="rgba(251, 191, 36, 0.1)" />
            <rect x="-4" y="-200" width="8" height="200" fill="#334155" />
            <circle cx="0" cy="-196" r="7" fill="#fde047" filter="url(#glowWarm)" />
          </g>
        ))}

        {/* Dry clean asphalt road */}
        <rect x="0" y="700" width="1920" height="54" fill="#1e293b" />
        <line x1="0" y1="727" x2="1920" y2="727" stroke="#64748b" strokeWidth="3.5" strokeDasharray="34 28" />

        {/* Underground safe culvert with smooth cyan/emerald flow */}
        <rect x="0" y="754" width="1920" height="326" fill="#08111f" />
        <rect x="0" y="786" width="1920" height="14" fill="#334155" />
        <rect x="0" y="886" width="1920" height="16" fill="#334155" />
        <rect x="0" y="800" width="1920" height="86" fill="#020617" />
        <rect x="0" y="838" width="1920" height="48" fill="rgba(45, 212, 191, 0.65)" filter="url(#glowCyan)" />
        <line
          x1="0"
          y1="862"
          x2="1920"
          y2="862"
          stroke="#dcfce7"
          strokeWidth="3.5"
          strokeDasharray="22 30"
          strokeDashoffset={-frame * 5.2}
          opacity={0.78}
        />
      </svg>

      {/* Clean minimal closing title */}
      <div
        style={{
          position: "absolute",
          top: 165,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
          padding: "0 120px",
        }}
      >
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 88,
            fontWeight: 900,
            letterSpacing: -2.4,
            textAlign: "center",
            background: `linear-gradient(90deg, #f8fafc 0%, ${COLORS.cyan} 52%, ${COLORS.green} 100%)`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            transform: `translateY(${(1 - titleSpring) * 28}px) scale(${0.94 + titleSpring * 0.06})`,
            opacity: titleSpring,
          }}
        >
          Urban Drainage Flow Graph
        </div>
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 36,
            fontWeight: 600,
            color: "#e2e8f0",
            letterSpacing: -0.4,
            transform: `translateY(${(1 - tagSpring) * 18}px)`,
            opacity: tagSpring,
          }}
        >
          Ubah data jadi pencegahan.
        </div>
        <div
          style={{
            marginTop: 8,
            padding: "10px 26px",
            borderRadius: 999,
            background: "rgba(15, 23, 42, 0.72)",
            border: "1px solid rgba(56, 189, 248, 0.42)",
            fontFamily: FONT_FAMILY,
            fontSize: 19,
            fontWeight: 700,
            letterSpacing: 1.4,
            color: COLORS.cyan,
            opacity: tagSpring,
          }}
        >
          Go • React • TypeScript • Leaflet • Open-Meteo
        </div>
      </div>
    </AbsoluteFill>
  );
};
