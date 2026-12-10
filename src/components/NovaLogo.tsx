interface NovaLogoProps {
  size?: "sm" | "md" | "lg";
}

export function NovaLogo({ size = "md" }: NovaLogoProps) {
  const dimensions =
    size === "sm"
      ? "w-8 h-8"
      : size === "lg"
        ? "w-16 h-16"
        : "w-10 h-10";

  const coreSize =
    size === "sm"
      ? "w-2.5 h-2.5"
      : size === "lg"
        ? "w-5 h-5"
        : "w-3 h-3";

  return (
    <div
      aria-hidden="true"
      className={`relative ${dimensions} rounded-full flex items-center justify-center shrink-0 select-none`}
    >
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-violet-600 via-blue-500 to-cyan-400 opacity-30 blur-md animate-nova-breathe" />
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full animate-nova-orbit relative z-10"
        fill="none"
      >
        <defs>
          <linearGradient id="novaRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle
          cx="32"
          cy="32"
          r="27"
          stroke="url(#novaRingGrad)"
          strokeWidth="2.5"
          strokeDasharray="115 48"
          strokeLinecap="round"
        />
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke="#22d3ee"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="40 80"
          strokeLinecap="round"
        />
      </svg>
      <div
        className={`absolute z-20 ${coreSize} rounded-full bg-gradient-to-br from-cyan-300 via-blue-400 to-violet-500 shadow-[0_0_16px_rgba(34,211,238,0.8)] animate-nova-breathe`}
      />
    </div>
  );
}
