import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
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

// Strictly unique sequential node IDs: Inlet -> J1 -> J2 -> J3 -> Outlet
const GRAPH_NODES = [
  { id: "I1", label: "Inlet", type: "inlet", x: 1000, y: 400 },
  { id: "I2", label: "Inlet", type: "inlet", x: 1000, y: 670 },
  { id: "J1", label: "J1", type: "junction", x: 1240, y: 535 },
  { id: "J2", label: "J2", type: "junction", x: 1470, y: 405 },
  { id: "J3", label: "J3", type: "junction", x: 1470, y: 665 },
  { id: "O1", label: "Outlet", type: "outlet", x: 1735, y: 535 },
];

const GRAPH_EDGES = [
  { from: 0, to: 2, color: COLORS.cyan },
  { from: 1, to: 2, color: COLORS.cyan },
  { from: 2, to: 3, color: COLORS.cyan },
  { from: 2, to: 4, color: COLORS.yellow },
  { from: 3, to: 5, color: COLORS.green },
  { from: 4, to: 5, color: COLORS.green },
];

export const Scene2Goal: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const zoom = interpolate(frame, [0, 32], [1.38, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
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

  const titleSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 14, stiffness: 105 },
  });
  const isoSpring = spring({
    frame: frame - 14,
    fps,
    config: { damping: 14, stiffness: 95 },
  });

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <Sequence from={0} durationInFrames={25}>
        <Audio src={staticFile("audio/sfx_whoosh.mp3")} volume={0.35} />
      </Sequence>

      <BlueprintBackground accent={COLORS.cyan} gridOpacity={0.42} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: "50% 52%",
        }}
      >
        <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
          <GlowDefs />

          {/* Split-screen divider line */}
          <line
            x1="845"
            y1="255"
            x2="845"
            y2="860"
            stroke="rgba(56,189,248,0.22)"
            strokeWidth="2"
            strokeDasharray="8 10"
          />

          {/* LEFT: Crisp Isometric City Block Miniature */}
          <g
            transform={`translate(430, 560) scale(${isoSpring})`}
          >
            {/* Isometric base slab */}
            <polygon
              points="0,-210 340,-15 0,180 -340,-15"
              fill="#111c33"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeOpacity="0.65"
            />
            <polygon
              points="-340,-15 0,180 0,218 -340,23"
              fill="#0b1222"
              stroke="#334155"
              strokeWidth="1.5"
            />
            <polygon
              points="340,-15 0,180 0,218 340,23"
              fill="#09101f"
              stroke="#334155"
              strokeWidth="1.5"
            />

            {/* Isometric glowing drainage river & roads */}
            <polyline
              points="-210,-85 0,35 230,-80"
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.35"
            />
            <polyline
              points="-210,-85 0,35 230,-80"
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth="5"
              strokeDasharray="16 20"
              strokeDashoffset={-frame * 4.5}
              filter="url(#glowCyan)"
            />
            <polyline
              points="-130,62 0,35 140,86"
              fill="none"
              stroke={COLORS.green}
              strokeWidth="4"
              strokeDasharray="12 18"
              strokeDashoffset={-frame * 4}
              filter="url(#glowGreen)"
            />

            {/* Isometric buildings */}
            {[
              { x: -170, y: -10, h: 120, w: 62, c: "#1e3a5f" },
              { x: -55, y: -95, h: 165, w: 72, c: "#1d4ed8" },
              { x: 95, y: -60, h: 135, w: 66, c: "#0f3d5e" },
              { x: 18, y: 15, h: 95, w: 54, c: "#1e293b" },
              { x: -115, y: 38, h: 78, w: 50, c: "#1e293b" },
            ].map((b, i) => {
              const rise = spring({
                frame: frame - (16 + i * 5),
                fps,
                config: { damping: 14, stiffness: 110 },
              });
              const bh = b.h * rise;
              const hw = b.w / 2;
              const hd = b.w * 0.28;
              return (
                <g key={i} transform={`translate(${b.x}, ${b.y})`}>
                  {/* Left face */}
                  <polygon
                    points={`${-hw},0 0,${hd} 0,${hd - bh} ${-hw},${-bh}`}
                    fill={b.c}
                    stroke="#38bdf844"
                    strokeWidth="1"
                  />
                  {/* Right face */}
                  <polygon
                    points={`${hw},0 0,${hd} 0,${hd - bh} ${hw},${-bh}`}
                    fill="#0b162b"
                    stroke="#38bdf833"
                    strokeWidth="1"
                  />
                  {/* Roof */}
                  <polygon
                    points={`0,${-hd - bh} ${hw},${-bh} 0,${hd - bh} ${-hw},${-bh}`}
                    fill="#38bdf8"
                    opacity={0.38}
                  />
                </g>
              );
            })}

            {/* Label under isometric city */}
            <text
              x="0"
              y="268"
              textAnchor="middle"
              fill={COLORS.textMuted}
              fontFamily={FONT_FAMILY}
              fontSize="20"
              fontWeight="700"
              letterSpacing="2"
            >
              KOTA NYATA
            </text>
          </g>

          {/* Bridging arrow from isometric city -> DAG */}
          <path
            d="M 790 540 L 905 540"
            stroke={COLORS.cyan}
            strokeWidth="4"
            strokeDasharray="10 8"
            strokeDashoffset={-frame * 3}
            markerEnd="url(#arrowCyan)"
            opacity={0.85}
          />

          {/* RIGHT: Luminous Directed Acyclic Graph (Inlet -> J1 -> J2 / J3 -> Outlet) */}
          {GRAPH_EDGES.map((e, idx) => {
            const a = GRAPH_NODES[e.from];
            const b = GRAPH_NODES[e.to];
            const reveal = interpolate(frame, [16 + idx * 6, 36 + idx * 6], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy);
            const ux = dx / len;
            const uy = dy / len;
            const x1 = a.x + ux * 40;
            const y1 = a.y + uy * 40;
            const x2 = b.x - ux * 44;
            const y2 = b.y - uy * 44;
            const pT = (frame * 0.02 + idx * 0.24) % 1;
            const px = x1 + (x2 - x1) * pT;
            const py = y1 + (y2 - y1) * pT;

            return (
              <g key={idx} opacity={reveal}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={e.color}
                  strokeWidth="5"
                  strokeOpacity="0.28"
                  markerEnd={e.color === COLORS.green ? "url(#arrowGreen)" : "url(#arrowCyan)"}
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={e.color}
                  strokeWidth="4"
                  strokeDasharray="14 22"
                  strokeDashoffset={-frame * 4.4}
                  filter={
                    e.color === COLORS.green
                      ? "url(#glowGreen)"
                      : e.color === COLORS.yellow
                      ? "url(#glowYellow)"
                      : "url(#glowCyan)"
                  }
                />
                <circle
                  cx={px}
                  cy={py}
                  r={7}
                  fill="#f8fafc"
                  filter={e.color === COLORS.green ? "url(#glowGreen)" : "url(#glowCyan)"}
                />
              </g>
            );
          })}

          {GRAPH_NODES.map((n, idx) => {
            const ns = spring({
              frame: frame - (12 + idx * 5),
              fps,
              config: { damping: 12, stiffness: 125 },
            });
            const color =
              n.type === "inlet"
                ? COLORS.cyan
                : n.type === "outlet"
                ? COLORS.green
                : COLORS.yellow;
            return (
              <g
                key={n.id}
                transform={`translate(${n.x}, ${n.y}) scale(${ns})`}
              >
                <circle
                  r={38}
                  fill="#0f172a"
                  stroke={color}
                  strokeWidth="4"
                  filter={
                    n.type === "outlet"
                      ? "url(#glowGreen)"
                      : n.type === "inlet"
                      ? "url(#glowCyan)"
                      : "url(#glowYellow)"
                  }
                />
                <text
                  x="0"
                  y="7"
                  textAnchor="middle"
                  fill={color}
                  fontFamily={FONT_FAMILY}
                  fontSize="21"
                  fontWeight="800"
                >
                  {n.id}
                </text>
                <text
                  x="0"
                  y="64"
                  textAnchor="middle"
                  fill={COLORS.textMuted}
                  fontFamily={FONT_FAMILY}
                  fontSize="16"
                  fontWeight="700"
                  letterSpacing="1.2"
                >
                  {n.label.toUpperCase()}
                </text>
              </g>
            );
          })}

          <text
            x="1370"
            y="828"
            textAnchor="middle"
            fill={COLORS.textMuted}
            fontFamily={FONT_FAMILY}
            fontSize="20"
            fontWeight="700"
            letterSpacing="2"
          >
            GRAF BERARAH (DAG)
          </text>
        </svg>
      </div>

      {/* Minimal title header */}
      <div
        style={{
          position: "absolute",
          top: 72,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          transform: `translateY(${(1 - titleSpring) * 24}px)`,
          opacity: titleSpring,
        }}
      >
        <SceneBadge label="Aliran Terpetakan" color={COLORS.cyan} />
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 72,
            fontWeight: 900,
            letterSpacing: -2,
            background: `linear-gradient(90deg, #f8fafc 0%, ${COLORS.cyan} 52%, ${COLORS.green} 100%)`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Urban Drainage Flow Graph
        </div>
      </div>
    </AbsoluteFill>
  );
};
