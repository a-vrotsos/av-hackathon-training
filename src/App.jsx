import { useState, useEffect, useRef } from "react";

const RISK_TIERS = [
  {
    max: 20,
    label: "All Clear",
    emoji: "✅",
    verdict: "Ship it!",
    sub: "Green light. You were born for this moment.",
    gradient: "from-emerald-500 to-teal-400",
    barColor: "bg-gradient-to-r from-emerald-500 to-teal-400",
    glow: "shadow-emerald-500/40",
    textColor: "text-emerald-400",
    bg: "from-emerald-950/60 to-teal-950/60",
    border: "border-emerald-500/30",
  },
  {
    max: 45,
    label: "Low Risk",
    emoji: "🟢",
    verdict: "Probably fine.",
    sub: "A little spicy, but nothing production can't handle.",
    gradient: "from-lime-500 to-green-400",
    barColor: "bg-gradient-to-r from-lime-500 to-green-400",
    glow: "shadow-lime-500/40",
    textColor: "text-lime-400",
    bg: "from-lime-950/60 to-green-950/60",
    border: "border-lime-500/30",
  },
  {
    max: 65,
    label: "Moderate Risk",
    emoji: "⚠️",
    verdict: "Proceed with caution.",
    sub: "Your on-call engineer is side-eyeing you right now.",
    gradient: "from-yellow-500 to-amber-400",
    barColor: "bg-gradient-to-r from-yellow-500 to-amber-400",
    glow: "shadow-yellow-500/40",
    textColor: "text-yellow-400",
    bg: "from-yellow-950/60 to-amber-950/60",
    border: "border-yellow-500/30",
  },
  {
    max: 80,
    label: "High Risk",
    emoji: "🔴",
    verdict: "Brave or reckless?",
    sub: "Fingers crossed, Slack open, coffee hot.",
    gradient: "from-orange-500 to-red-400",
    barColor: "bg-gradient-to-r from-orange-500 to-red-400",
    glow: "shadow-orange-500/40",
    textColor: "text-orange-400",
    bg: "from-orange-950/60 to-red-950/60",
    border: "border-orange-500/30",
  },
  {
    max: 100,
    label: "Danger Zone",
    emoji: "💀",
    verdict: "Please. Don't.",
    sub: "Future you is already drafting the incident report.",
    gradient: "from-red-600 to-rose-500",
    barColor: "bg-gradient-to-r from-red-600 to-rose-500",
    glow: "shadow-red-600/50",
    textColor: "text-red-400",
    bg: "from-red-950/60 to-rose-950/60",
    border: "border-red-500/30",
  },
];

const FRIDAY_TIER = {
  label: "It's Friday...",
  emoji: "🎲",
  verdict: "It's Friday... but hey, YOLO! 🚀",
  sub: "The weekend is your incident response window. Bold move.",
  gradient: "from-purple-600 to-pink-500",
  barColor: "bg-gradient-to-r from-purple-600 to-pink-500",
  glow: "shadow-purple-600/50",
  textColor: "text-purple-400",
  bg: "from-purple-950/60 to-pink-950/60",
  border: "border-purple-500/30",
};

function calcScore({ filesChanged, linesAdded, hoursSinceLastDeploy, isFridayAfternoon }) {
  if (isFridayAfternoon) return 97;

  // Files changed (0–40 pts)
  const filesScore = Math.min(40, Math.round((Math.log1p(filesChanged) / Math.log1p(50)) * 40));

  // Lines added (0–35 pts)
  const linesScore = Math.min(35, Math.round((Math.log1p(linesAdded) / Math.log1p(2000)) * 35));

  // Time since last deploy (0–25 pts)
  // < 1h = risky (hot off the press), ideal is 24–72h, > 2 weeks = stale/risky again
  let timeScore;
  const h = hoursSinceLastDeploy;
  if (h < 1) timeScore = 22;
  else if (h < 4) timeScore = 10;
  else if (h < 72) timeScore = Math.round(5 + (h / 72) * 5);
  else if (h < 168) timeScore = 15;
  else timeScore = Math.round(15 + Math.min(10, ((h - 168) / 336) * 10));

  return Math.min(100, filesScore + linesScore + timeScore);
}

function getTier(score, isFridayAfternoon) {
  if (isFridayAfternoon) return FRIDAY_TIER;
  return RISK_TIERS.find((t) => score <= t.max) ?? RISK_TIERS[RISK_TIERS.length - 1];
}

function RiskBar({ score, tier, animate }) {
  const pct = `${score}%`;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-mono text-gray-500">
        <span>Safe</span>
        <span>Danger</span>
      </div>
      <div className="relative h-5 rounded-full bg-gray-800 overflow-hidden border border-gray-700">
        {/* track glow */}
        <div
          className={`absolute inset-0 rounded-full blur-sm opacity-20 ${tier.barColor}`}
          style={{ width: pct }}
        />
        {/* bar */}
        <div
          className={`h-full rounded-full ${tier.barColor} transition-all duration-700 ease-out relative`}
          style={{ width: animate ? pct : "0%" }}
        >
          {/* shimmer */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse-slow rounded-full" />
        </div>
        {/* score bubble */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-700 ease-out"
          style={{ left: animate ? `clamp(12px, ${pct}, calc(100% - 12px))` : "12px" }}
        >
          <span
            className={`text-[10px] font-black px-1.5 py-0.5 rounded-full bg-gray-900 border ${tier.border} ${tier.textColor} tabular-nums`}
          >
            {score}
          </span>
        </div>
      </div>
      <div className="flex justify-between text-[10px] text-gray-600 font-mono">
        {[0, 20, 40, 60, 80, 100].map((v) => (
          <span key={v}>{v}</span>
        ))}
      </div>
    </div>
  );
}

function NumberInput({ label, value, onChange, min, max, unit, icon }) {
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
        <span className="text-lg">{icon}</span>
        {label}
      </label>
      <div className="relative group">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Math.max(min ?? 0, Number(e.target.value)))}
          className="w-full bg-gray-800/80 border border-gray-700 rounded-xl px-4 py-3 pr-16 text-white font-mono text-lg
                     focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
                     transition-all duration-200 group-hover:border-gray-600 appearance-none"
        />
        {unit && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500 font-mono pointer-events-none">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [filesChanged, setFilesChanged] = useState(5);
  const [linesAdded, setLinesAdded] = useState(120);
  const [hoursSinceLastDeploy, setHoursSinceLastDeploy] = useState(24);
  const [isFridayAfternoon, setIsFridayAfternoon] = useState(false);
  const [animateBar, setAnimateBar] = useState(false);
  const [resultKey, setResultKey] = useState(0);
  const prevScore = useRef(null);

  const score = calcScore({ filesChanged, linesAdded, hoursSinceLastDeploy, isFridayAfternoon });
  const tier = getTier(score, isFridayAfternoon);

  // Auto-detect Friday afternoon
  useEffect(() => {
    const now = new Date();
    const day = now.getDay(); // 5 = Friday
    const hour = now.getHours();
    if (day === 5 && hour >= 15) {
      setIsFridayAfternoon(true);
    }
  }, []);

  // Trigger animations on score change
  useEffect(() => {
    if (prevScore.current !== score) {
      setAnimateBar(false);
      setResultKey((k) => k + 1);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimateBar(true));
      });
      prevScore.current = score;
    }
  }, [score]);

  useEffect(() => {
    setAnimateBar(true);
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: "1.5s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-900/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="text-4xl animate-bounce-slow">🚀</span>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
              <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Should I Deploy?
              </span>
            </h1>
            <span className="text-4xl animate-bounce-slow" style={{ animationDelay: "0.3s" }}>
              💀
            </span>
          </div>
          <p className="text-gray-500 text-sm">The only deploy risk calculator you never asked for.</p>
        </div>

        {/* Main card */}
        <div className="bg-gray-900/80 backdrop-blur-xl border border-gray-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <NumberInput
              label="Files Changed"
              value={filesChanged}
              onChange={setFilesChanged}
              min={0}
              icon="📁"
              unit="files"
            />
            <NumberInput
              label="Lines Added"
              value={linesAdded}
              onChange={setLinesAdded}
              min={0}
              icon="📝"
              unit="lines"
            />
          </div>

          <NumberInput
            label="Hours Since Last Deploy"
            value={hoursSinceLastDeploy}
            onChange={setHoursSinceLastDeploy}
            min={0}
            icon="⏱️"
            unit="hours"
          />

          {/* Friday checkbox */}
          <label
            className={`flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all duration-300
              ${isFridayAfternoon
                ? "border-purple-500/50 bg-purple-950/40 shadow-lg shadow-purple-900/20"
                : "border-gray-700 bg-gray-800/40 hover:border-gray-600"
              }`}
          >
            <div className="relative flex-shrink-0">
              <input
                type="checkbox"
                className="sr-only"
                checked={isFridayAfternoon}
                onChange={(e) => setIsFridayAfternoon(e.target.checked)}
              />
              <div
                className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all duration-200
                  ${isFridayAfternoon ? "border-purple-500 bg-purple-500" : "border-gray-600 bg-gray-800"}`}
              >
                {isFridayAfternoon && (
                  <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span className={`font-semibold text-sm ${isFridayAfternoon ? "text-purple-300" : "text-gray-300"}`}>
                Is it Friday after 3pm?
              </span>
              <p className={`text-xs mt-0.5 ${isFridayAfternoon ? "text-purple-400/70" : "text-gray-600"}`}>
                {isFridayAfternoon ? "Oh no. Oh no no no." : "Check this if you enjoy chaos"}
              </p>
            </div>
            <span className={`text-2xl transition-all duration-300 ${isFridayAfternoon ? "animate-wiggle" : ""}`}>
              {isFridayAfternoon ? "😬" : "📅"}
            </span>
          </label>

          {/* Divider */}
          <div className="border-t border-gray-800" />

          {/* Result */}
          <div
            key={resultKey}
            className={`rounded-2xl border p-5 bg-gradient-to-br ${tier.bg} ${tier.border} animate-fade-in space-y-4 shadow-lg ${tier.glow}`}
          >
            {/* Score headline */}
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-bold uppercase tracking-widest ${tier.textColor}`}>
                    Risk Level
                  </span>
                  <span className="text-lg">{tier.emoji}</span>
                </div>
                <h2 className={`text-3xl font-black ${tier.textColor}`}>
                  {tier.label}
                </h2>
              </div>
              <div className={`text-6xl font-black tabular-nums ${tier.textColor} drop-shadow-lg`}>
                {score}
              </div>
            </div>

            {/* Bar */}
            <RiskBar score={score} tier={tier} animate={animateBar} />

            {/* Verdict */}
            <div className={`rounded-xl border ${tier.border} bg-gray-900/60 p-4 space-y-1`}>
              <p className={`text-base font-bold ${tier.textColor}`}>{tier.verdict}</p>
              <p className="text-gray-400 text-sm">{tier.sub}</p>
            </div>
          </div>

          {/* Score breakdown */}
          <ScoreBreakdown
            filesChanged={filesChanged}
            linesAdded={linesAdded}
            hoursSinceLastDeploy={hoursSinceLastDeploy}
            isFridayAfternoon={isFridayAfternoon}
          />
        </div>

        <p className="text-center text-gray-700 text-xs mt-6 font-mono">
          Not responsible for production incidents. Ship responsibly.
        </p>
      </div>
    </div>
  );
}

function ScoreBreakdown({ filesChanged, linesAdded, hoursSinceLastDeploy, isFridayAfternoon }) {
  const filesScore = Math.min(40, Math.round((Math.log1p(filesChanged) / Math.log1p(50)) * 40));
  const linesScore = Math.min(35, Math.round((Math.log1p(linesAdded) / Math.log1p(2000)) * 35));
  const h = hoursSinceLastDeploy;
  let timeScore;
  if (h < 1) timeScore = 22;
  else if (h < 4) timeScore = 10;
  else if (h < 72) timeScore = Math.round(5 + (h / 72) * 5);
  else if (h < 168) timeScore = 15;
  else timeScore = Math.round(15 + Math.min(10, ((h - 168) / 336) * 10));

  const rows = [
    { label: "Files changed", pts: isFridayAfternoon ? "—" : filesScore, max: 40, icon: "📁" },
    { label: "Lines added", pts: isFridayAfternoon ? "—" : linesScore, max: 35, icon: "📝" },
    { label: "Deploy recency", pts: isFridayAfternoon ? "—" : timeScore, max: 25, icon: "⏱️" },
    { label: "It's Friday 😬", pts: isFridayAfternoon ? "+CURSED" : "0", max: null, icon: "🗓️", friday: true },
  ];

  return (
    <details className="group">
      <summary className="cursor-pointer text-xs text-gray-600 hover:text-gray-400 transition-colors font-mono flex items-center gap-1 select-none">
        <span className="group-open:rotate-90 transition-transform inline-block">›</span>
        Score breakdown
      </summary>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 text-xs font-mono">
            <span className="w-4 text-center">{r.icon}</span>
            <span className="flex-1 text-gray-500">{r.label}</span>
            <div className="flex items-center gap-2">
              {r.max && !isFridayAfternoon && (
                <div className="w-20 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500/60 rounded-full transition-all duration-500"
                    style={{ width: `${(r.pts / r.max) * 100}%` }}
                  />
                </div>
              )}
              <span className={`w-16 text-right ${r.friday && isFridayAfternoon ? "text-purple-400" : "text-gray-400"}`}>
                {typeof r.pts === "number" ? `${r.pts} / ${r.max}` : r.pts}
              </span>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
