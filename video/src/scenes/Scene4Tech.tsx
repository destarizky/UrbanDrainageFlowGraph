import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BlueprintBackground,
  COLORS,
  FONT_FAMILY,
  GlowDefs,
  SceneBadge,
} from "../components/theme";

interface SceneProps {
  durationFrames: number;
}

export const Scene4Tech: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationFrames - 18, durationFrames - 1],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const sTitle = spring({ frame, fps, config: { damping: 14, stiffness: 110 } });
  const sGo = spring({ frame: frame - 10, fps, config: { damping: 13, stiffness: 105 } });
  const sReact = spring({ frame: frame - 26, fps, config: { damping: 13, stiffness: 105 } });
  const sData = spring({ frame: frame - 42, fps, config: { damping: 13, stiffness: 105 } });

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <BlueprintBackground accent={COLORS.cyan} />

      {/* Header */}
      <div
        style={{
          position: "absolute",
          top: 76,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          opacity: sTitle,
          transform: `translateY(${(1 - sTitle) * 20}px)`,
        }}
      >
        <SceneBadge label="Teknologi" color={COLORS.cyan} />
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 68,
            fontWeight: 900,
            color: COLORS.text,
            letterSpacing: -1.8,
          }}
        >
          Arsitektur Modern
        </div>
      </div>

      {/* Modern Asymmetric Bento Grid */}
      <div
        style={{
          position: "absolute",
          top: 265,
          left: 140,
          right: 140,
          bottom: 135,
          display: "flex",
          gap: 32,
        }}
      >
        {/* HERO LEFT TILE: Go + Kahn's Algorithm */}
        <div
          style={{
            flex: 1.08,
            background: "linear-gradient(160deg, #0b2540 0%, #0f172a 100%)",
            border: `2px solid ${COLORS.cyan}77`,
            borderRadius: 34,
            padding: "46px 44px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: `0 24px 60px rgba(0,0,0,0.45), 0 0 42px ${COLORS.cyan}20`,
            transform: `translateY(${(1 - sGo) * 50}px) scale(${0.94 + sGo * 0.06})`,
            opacity: sGo,
          }}
        >
          <svg width="260" height="190" viewBox="0 0 260 190">
            <GlowDefs />
            {/* Animated topological DAG icon */}
            <line x1="48" y1="50" x2="130" y2="95" stroke={COLORS.cyan} strokeWidth="5" strokeDasharray="10 10" strokeDashoffset={-frame * 3} />
            <line x1="48" y1="140" x2="130" y2="95" stroke={COLORS.cyan} strokeWidth="5" strokeDasharray="10 10" strokeDashoffset={-frame * 3} />
            <line x1="130" y1="95" x2="215" y2="95" stroke={COLORS.green} strokeWidth="5" strokeDasharray="10 10" strokeDashoffset={-frame * 3} />
            <circle cx="48" cy="50" r="18" fill="#0f172a" stroke={COLORS.cyan} strokeWidth="4" />
            <circle cx="48" cy="140" r="18" fill="#0f172a" stroke={COLORS.cyan} strokeWidth="4" />
            <circle cx="130" cy="95" r="22" fill="#0f172a" stroke={COLORS.yellow} strokeWidth="4" />
            <circle cx="215" cy="95" r="22" fill="#0f172a" stroke={COLORS.green} strokeWidth="4" filter="url(#glowGreen)" />
          </svg>

          <div>
            <div style={{ fontFamily: FONT_FAMILY, fontSize: 18, fontWeight: 800, color: COLORS.cyan, letterSpacing: 2, marginBottom: 14 }}>
              BACKEND ENGINE
            </div>
            <div style={{ fontFamily: FONT_FAMILY, fontSize: 52, fontWeight: 900, color: COLORS.text, lineHeight: 1.08, marginBottom: 18 }}>
              Go + Kahn’s
            </div>
            <div style={{ fontFamily: FONT_FAMILY, fontSize: 24, color: COLORS.textMuted, lineHeight: 1.45 }}>
              Topological Sort cepat & anti-siklus
            </div>
          </div>
        </div>

        {/* RIGHT STACKED COLUMN */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 32 }}>
          {/* TOP RIGHT: React + Leaflet */}
          <div
            style={{
              flex: 1,
              background: COLORS.panel,
              border: `2px solid ${COLORS.green}66`,
              borderRadius: 34,
              padding: "36px 42px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 28,
              boxShadow: `0 20px 48px rgba(0,0,0,0.4), 0 0 32px ${COLORS.green}1a`,
              transform: `translateX(${(1 - sReact) * 56}px)`,
              opacity: sReact,
            }}
          >
            <div>
              <div style={{ fontFamily: FONT_FAMILY, fontSize: 17, fontWeight: 800, color: COLORS.green, letterSpacing: 2, marginBottom: 10 }}>
                FRONTEND MAP
              </div>
              <div style={{ fontFamily: FONT_FAMILY, fontSize: 40, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
                React + Leaflet
              </div>
              <div style={{ fontFamily: FONT_FAMILY, fontSize: 22, color: COLORS.textMuted }}>
                Peta & timeline interaktif
              </div>
            </div>

            {/* Pulsing radar map pin */}
            <svg width="150" height="150" viewBox="0 0 150 150">
              <GlowDefs />
              <circle
                cx="75"
                cy="75"
                r={26 + ((frame * 1.4) % 42)}
                fill="none"
                stroke={COLORS.green}
                strokeWidth="3"
                opacity={interpolate((frame * 1.4) % 42, [0, 42], [0.85, 0])}
              />
              <circle cx="75" cy="75" r="22" fill="rgba(34,197,94,0.2)" stroke={COLORS.green} strokeWidth="3.5" filter="url(#glowGreen)" />
              <circle cx="75" cy="75" r="8" fill={COLORS.green} />
            </svg>
          </div>

          {/* BOTTOM RIGHT: Open-Meteo + Export */}
          <div
            style={{
              flex: 1,
              background: COLORS.panel,
              border: `2px solid ${COLORS.yellow}66`,
              borderRadius: 34,
              padding: "36px 42px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 28,
              boxShadow: `0 20px 48px rgba(0,0,0,0.4), 0 0 32px ${COLORS.yellow}18`,
              transform: `translateX(${(1 - sData) * 56}px)`,
              opacity: sData,
            }}
          >
            <div>
              <div style={{ fontFamily: FONT_FAMILY, fontSize: 17, fontWeight: 800, color: COLORS.yellow, letterSpacing: 2, marginBottom: 10 }}>
                DATA & REPORT
              </div>
              <div style={{ fontFamily: FONT_FAMILY, fontSize: 40, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
                Open-Meteo & Export
              </div>
              <div style={{ fontFamily: FONT_FAMILY, fontSize: 22, color: COLORS.textMuted }}>
                Cuaca live • JSON / CSV / PDF
              </div>
            </div>

            {/* Animated weather + export icon */}
            <svg width="150" height="150" viewBox="0 0 150 150">
              <GlowDefs />
              <rect x="28" y="34" width="94" height="82" rx="18" fill="rgba(234,179,8,0.12)" stroke={COLORS.yellow} strokeWidth="3" />
              <g transform={`translate(75, ${64 + Math.sin(frame * 0.16) * 5})`}>
                <line x1="0" y1="-16" x2="0" y2="18" stroke={COLORS.yellow} strokeWidth="5" strokeLinecap="round" />
                <polyline points="-14,4 0,20 14,4" fill="none" stroke={COLORS.yellow} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <line x1="48" y1="98" x2="102" y2="98" stroke={COLORS.yellow} strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
