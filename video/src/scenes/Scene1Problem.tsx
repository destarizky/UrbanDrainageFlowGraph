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
import { COLORS, FONT_FAMILY, GlowDefs } from "../components/theme";

interface SceneProps {
  durationFrames: number;
}

const RAIN_DROPS = Array.from({ length: 78 }, (_, i) => ({
  x: (i * 193) % 1920,
  yOffset: (i * 277) % 1080,
  speed: 22 + (i % 7) * 3.8,
  len: 26 + (i % 5) * 10,
  opacity: 0.22 + (i % 4) * 0.1,
}));

export const Scene1Problem: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const p1 = Math.round(durationFrames * 0.30);
  const p2 = Math.round(durationFrames * 0.62);
  const stage = frame < p1 ? 0 : frame < p2 ? 1 : 2;
  const stageStart = stage === 0 ? 0 : stage === 1 ? p1 : p2;

  const titleSpring = spring({
    frame: frame - stageStart,
    fps,
    config: { damping: 12, stiffness: 160 },
  });

  // Slight horizontal glitch offset right when stage changes
  const glitchLocal = frame - stageStart;
  const glitchX =
    glitchLocal < 6 ? Math.sin(glitchLocal * 18) * (stage === 2 ? 14 : 7) : 0;

  // Water level inside underground culvert (0 -> 1)
  const culvertFill = interpolate(frame, [0, p1, p2 + 25], [0.22, 0.72, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Surface flood water rising over the asphalt road after blockage
  const floodHeight = interpolate(frame, [p1 + 12, p2 + 55], [0, 74], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const waterColor =
    stage === 0 ? COLORS.green : stage === 1 ? COLORS.yellow : COLORS.red;
  const waterGlow =
    stage === 0
      ? "url(#glowGreen)"
      : stage === 1
      ? "url(#glowYellow)"
      : "url(#glowRed)";

  const blink = 0.7 + 0.3 * Math.sin(frame * 0.38);
  const fadeOut = interpolate(
    frame,
    [durationFrames - 18, durationFrames - 1],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Subtle camera shake right as flood erupts
  const shakeLocal = frame - p2;
  const shakeY =
    shakeLocal >= 0 && shakeLocal < 18
      ? Math.sin(shakeLocal * 3.1) * interpolate(shakeLocal, [0, 18], [8, 0])
      : 0;

  const headline =
    stage === 0 ? "Hujan deras." : stage === 1 ? "Tersumbat." : "Banjir.";
  const headlineColor =
    stage === 0 ? COLORS.cyan : stage === 1 ? COLORS.yellow : COLORS.red;

  const carBob =
    floodHeight > 18 ? Math.sin(frame * 0.22) * ((floodHeight - 18) / 28) : 0;
  const carX = interpolate(frame, [0, p2], [460, 760], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const cloudDrift = Math.sin(frame * 0.015) * 18;
  const lightning =
    frame === p1 + 2 || frame === p2 + 3 || frame === p2 + 7 ? 0.38 : 0;

  // Underground pipe wave path
  const pipeTop = 768;
  const pipeBottom = 886;
  const pipeWaterY = pipeBottom - culvertFill * (pipeBottom - pipeTop);

  const wavePath = (y: number, amp: number, freq: number, phase: number) => {
    let d = `M 0 ${y}`;
    for (let x = 0; x <= 1920; x += 64) {
      const wy = y + Math.sin(x * freq + phase) * amp;
      d += ` L ${x} ${wy}`;
    }
    return d;
  };

  return (
    <AbsoluteFill
      style={{
        opacity: fadeOut,
        background:
          "linear-gradient(180deg, #070d1b 0%, #0f172a 48%, #172554 72%, #0b1120 100%)",
        overflow: "hidden",
      }}
    >
      {/* Subtle alert SFX when blockage starts and flood hits */}
      <Sequence from={p1} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_alert.mp3")} volume={0.32} />
      </Sequence>
      <Sequence from={p2} durationInFrames={30}>
        <Audio src={staticFile("audio/sfx_alert.mp3")} volume={0.38} />
      </Sequence>

      {/* Subtle lightning sky flash */}
      {lightning > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(186, 230, 253, ${lightning})`,
            pointerEvents: "none",
          }}
        />
      )}

      <svg
        width="1920"
        height="1080"
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateY(${shakeY}px)`,
        }}
      >
        <GlowDefs />

        {/* Distant city skyline silhouette */}
        <g opacity={0.38} fill="#0b1329">
          <rect x="40" y="340" width="120" height="340" rx="6" />
          <rect x="190" y="290" width="150" height="390" rx="6" />
          <rect x="370" y="360" width="110" height="320" rx="6" />
          <rect x="650" y="310" width="160" height="370" rx="6" />
          <rect x="1080" y="280" width="170" height="400" rx="6" />
          <rect x="1310" y="340" width="140" height="340" rx="6" />
          <rect x="1520" y="295" width="170" height="385" rx="6" />
          <rect x="1720" y="355" width="160" height="325" rx="6" />
        </g>

        {/* Storm clouds */}
        <g transform={`translate(${cloudDrift}, 0)`} opacity={0.92}>
          <g fill="#1e293b">
            <ellipse cx="280" cy="145" rx="190" ry="62" />
            <ellipse cx="420" cy="120" rx="150" ry="58" />
            <ellipse cx="960" cy="110" rx="260" ry="70" />
            <ellipse cx="1180" cy="135" rx="170" ry="56" />
            <ellipse cx="1580" cy="140" rx="220" ry="64" />
            <ellipse cx="1740" cy="118" rx="140" ry="52" />
          </g>
          <g fill="#0f172a" opacity={0.65}>
            <ellipse cx="320" cy="168" rx="210" ry="38" />
            <ellipse cx="990" cy="142" rx="280" ry="42" />
            <ellipse cx="1620" cy="162" rx="230" ry="40" />
          </g>
        </g>

        {/* Urban houses & apartment buildings (foreground row) */}
        {/* Left House */}
        <g transform="translate(110, 445)">
          <rect x="0" y="65" width="210" height="170" rx="6" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <polygon points="-16,68 105,0 226,68" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          {/* Glowing warm windows */}
          <rect x="28" y="96" width="46" height="44" rx="5" fill="#fbbf24" opacity={0.82} />
          <rect x="134" y="96" width="46" height="44" rx="5" fill="#fbbf24" opacity={0.68} />
          <rect x="82" y="152" width="46" height="83" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        </g>

        {/* Mid-left tall residential building */}
        <g transform="translate(360, 385)">
          <rect x="0" y="0" width="180" height="295" rx="8" fill="#162238" stroke="#334155" strokeWidth="2" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={24 + col * 50}
                y={26 + row * 56}
                width="32"
                height="34"
                rx="4"
                fill={(row + col) % 3 === 0 ? "#fde68a" : "#38bdf8"}
                opacity={(row + col) % 3 === 0 ? 0.72 : 0.2}
              />
            ))
          )}
        </g>

        {/* Right House */}
        <g transform="translate(1320, 460)">
          <rect x="0" y="55" width="205" height="165" rx="6" fill="#1e293b" stroke="#334155" strokeWidth="2" />
          <polygon points="-14,58 102,0 218,58" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <rect x="26" y="88" width="48" height="42" rx="5" fill="#fbbf24" opacity={0.75} />
          <rect x="130" y="88" width="48" height="42" rx="5" fill="#38bdf8" opacity={0.35} />
          <rect x="80" y="142" width="44" height="78" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        </g>

        {/* Far right apartment */}
        <g transform="translate(1575, 405)">
          <rect x="0" y="0" width="210" height="275" rx="8" fill="#162238" stroke="#334155" strokeWidth="2" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={26 + col * 58}
                y={24 + row * 54}
                width="38"
                height="32"
                rx="4"
                fill={(row * 2 + col) % 4 === 0 ? "#fde68a" : "#38bdf8"}
                opacity={(row * 2 + col) % 4 === 0 ? 0.78 : 0.16}
              />
            ))
          )}
        </g>

        {/* Urban Trees swaying slightly in wind */}
        {[610, 1230].map((tx, idx) => (
          <g
            key={tx}
            transform={`translate(${tx}, 680) rotate(${Math.sin(frame * 0.08 + idx) * 2.5})`}
          >
            <rect x="-8" y="-85" width="16" height="85" rx="4" fill="#475569" />
            <circle cx="0" cy="-108" r="46" fill="#0f3d3e" />
            <circle cx="-22" cy="-96" r="28" fill="#115e59" />
            <circle cx="24" cy="-98" r="30" fill="#0d4a46" />
          </g>
        ))}

        {/* Streetlamps with soft warm light cones */}
        {[310, 960, 1545].map((lx) => (
          <g key={lx} transform={`translate(${lx}, 680)`}>
            <polygon
              points="-8,-215 8,-215 74,0 -74,0"
              fill="rgba(253, 224, 71, 0.08)"
            />
            <rect x="-4" y="-220" width="8" height="220" fill="#334155" />
            <path d="M -20 -220 Q 0 -238 20 -220 Z" fill="#475569" />
            <circle
              cx="0"
              cy="-216"
              r="7"
              fill="#fde047"
              filter="url(#glowWarm)"
            />
          </g>
        ))}

        {/* Asphalt road surface */}
        <rect x="0" y="680" width="1920" height="58" fill="#1e293b" />
        <line
          x1="0"
          y1="709"
          x2="1920"
          y2="709"
          stroke="#475569"
          strokeWidth="4"
          strokeDasharray="36 28"
        />

        {/* Small car on the road */}
        <g transform={`translate(${carX}, ${654 - carBob})`}>
          <rect x="0" y="8" width="142" height="36" rx="10" fill="#38bdf8" />
          <path d="M 24 8 L 46 -22 L 106 -22 L 126 8 Z" fill="#0284c7" />
          <rect x="48" y="-16" width="26" height="20" rx="3" fill="#bae6fd" opacity={0.85} />
          <rect x="80" y="-16" width="24" height="20" rx="3" fill="#bae6fd" opacity={0.85} />
          <circle cx="34" cy="44" r="15" fill="#0f172a" stroke="#64748b" strokeWidth="4" />
          <circle cx="110" cy="44" r="15" fill="#0f172a" stroke="#64748b" strokeWidth="4" />
          {/* Headlight beam */}
          <polygon points="142,20 265,2 265,48 142,36" fill="rgba(253,224,71,0.16)" />
        </g>

        {/* Underground soil cross-section */}
        <rect x="0" y="738" width="1920" height="342" fill="#0b1120" />
        <line x1="0" y1="738" x2="1920" y2="738" stroke="#334155" strokeWidth="3" />

        {/* Underground concrete culvert (drainage pipe) */}
        <rect x="0" y={pipeTop - 16} width="1920" height="16" fill="#334155" />
        <rect x="0" y={pipeBottom} width="1920" height="18" fill="#334155" />
        <rect x="0" y={pipeTop} width="1920" height={pipeBottom - pipeTop} fill="#020617" />

        {/* Vertical manhole shaft connecting road to culvert */}
        <rect x="926" y="680" width="68" height={pipeTop - 680 + 6} fill="#020617" stroke="#334155" strokeWidth="4" />
        {/* Water gushing up the manhole when overflowing */}
        {stage >= 1 && (
          <rect
            x="930"
            y={interpolate(frame, [p1 + 4, p2 + 12], [pipeTop, 672], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            width="60"
            height={pipeTop - 664}
            fill={waterColor}
            opacity={0.82 * blink}
          />
        )}

        {/* Animated water inside culvert */}
        <path
          d={`${wavePath(pipeWaterY, stage >= 1 ? 7 : 3, 0.015, -frame * 0.24)} L 1920 ${pipeBottom} L 0 ${pipeBottom} Z`}
          fill={waterColor}
          opacity={stage === 2 ? 0.88 * blink : 0.78}
          filter={waterGlow}
        />

        {/* Flow particles inside culvert */}
        <line
          x1="0"
          y1={(pipeWaterY + pipeBottom) * 0.5}
          x2="900"
          y2={(pipeWaterY + pipeBottom) * 0.5}
          stroke="#f8fafc"
          strokeWidth="3"
          strokeDasharray="16 28"
          strokeDashoffset={-frame * (stage === 0 ? 7 : 2.5)}
          opacity={0.55}
        />

        {/* Trash / debris clogging the culvert */}
        <g
          transform="translate(960, 832)"
          opacity={interpolate(frame, [p1 - 14, p1 + 10], [0.25, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        >
          <polygon points="-44,54 -28,-12 18,-26 48,18 52,54" fill="#475569" stroke="#94a3b8" strokeWidth="2.5" />
          <rect x="-26" y="-8" width="28" height="22" rx="4" transform="rotate(-18)" fill="#64748b" />
          <circle cx="22" cy="8" r="14" fill="#334155" stroke="#cbd5e1" strokeWidth="2" />
          <polygon points="-14,18 8,-14 26,22" fill="#78716c" />
          {/* Red blockage halo */}
          {stage >= 1 && (
            <circle
              cx="0"
              cy="6"
              r={58 + Math.sin(frame * 0.3) * 6}
              fill="none"
              stroke={COLORS.red}
              strokeWidth="4"
              strokeDasharray="12 10"
              opacity={blink}
              filter="url(#glowRed)"
            />
          )}
        </g>

        {/* Surface flood water pooling on road around car & houses */}
        {floodHeight > 1 && (
          <path
            d={`${wavePath(734 - floodHeight, 5, 0.018, frame * 0.16)} L 1920 738 L 0 738 Z`}
            fill="rgba(56, 189, 248, 0.56)"
            stroke={stage === 2 ? "#7dd3fc" : COLORS.cyan}
            strokeWidth="3"
          />
        )}

        {/* Overflow fountain splashes at manhole */}
        {stage === 2 && (
          <g transform="translate(960, 672)">
            {[-1, -0.5, 0.5, 1].map((dir, i) => {
              const local = (frame + i * 7) % 24;
              const px = dir * local * 4.2;
              const py = -local * 3.4 + local * local * 0.16;
              return (
                <circle
                  key={i}
                  cx={px}
                  cy={py}
                  r={7 - local * 0.18}
                  fill="#bae6fd"
                  opacity={1 - local / 24}
                />
              );
            })}
          </g>
        )}

        {/* Heavy diagonal rain streaks */}
        {RAIN_DROPS.map((drop, i) => {
          const y = ((drop.yOffset + frame * drop.speed) % 1160) - 80;
          const x = (drop.x - frame * 3.2 + 3840) % 1920;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x - drop.len * 0.2}
              y2={y + drop.len}
              stroke="#7dd3fc"
              strokeWidth={1.8}
              strokeLinecap="round"
              opacity={drop.opacity}
            />
          );
        })}

        {/* Minimal underground label */}
        <g transform="translate(130, 834)">
          <text
            fill="#cbd5e1"
            fontFamily={FONT_FAMILY}
            fontSize="20"
            fontWeight="700"
            letterSpacing="2"
          >
            SALURAN BAWAH TANAH
          </text>
        </g>
      </svg>

      {/* Punchy short impact headline (2 words max!) */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          transform: `translate(${glitchX}px, ${(1 - titleSpring) * 26}px) scale(${
            0.92 + titleSpring * 0.08
          })`,
          opacity: titleSpring,
        }}
      >
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 108,
            fontWeight: 900,
            letterSpacing: -3,
            color: COLORS.text,
            textShadow: `0 8px 40px rgba(0,0,0,0.65), 0 0 46px ${headlineColor}88`,
          }}
        >
          {headline}
        </div>
      </div>
    </AbsoluteFill>
  );
};
