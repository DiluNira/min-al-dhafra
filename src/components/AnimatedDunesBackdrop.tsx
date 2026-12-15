export function AnimatedDunesBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Subtle warm zenith desert glow */}
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_90%_45%_at_50%_0%,rgba(200,138,46,0.085),transparent_72%)] dark:bg-[radial-gradient(ellipse_90%_45%_at_50%_0%,rgba(224,164,68,0.10),transparent_72%)]"
      />

      {/* Layer 1: Distant Liwa horizon dunes (slowest parallax: 36s) */}
      <div className="dune-layer dune-drift-slow absolute inset-x-0 top-[14%] h-[38vh] w-[200%]">
        <svg
          viewBox="0 0 2880 320"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <path
            d="M0 190 C 240 120, 480 120, 720 190 C 960 260, 1200 260, 1440 190 C 1680 120, 1920 120, 2160 190 C 2400 260, 2640 260, 2880 190 L2880 320 L0 320 Z"
            className="fill-[#C88A2E]/[0.035] dark:fill-[#E0A444]/[0.04]"
          />
          <path
            d="M0 190 C 240 120, 480 120, 720 190 C 960 260, 1200 260, 1440 190 C 1680 120, 1920 120, 2160 190 C 2400 260, 2640 260, 2880 190"
            className="stroke-[#8C2D19]/[0.09] dark:stroke-[#B8432A]/[0.13]"
            strokeWidth="1.5"
          />
          <path
            d="M0 218 C 240 152, 480 152, 720 218 C 960 284, 1200 284, 1440 218 C 1680 152, 1920 152, 2160 218 C 2400 284, 2640 284, 2880 218"
            className="stroke-[#C88A2E]/[0.08] dark:stroke-[#E0A444]/[0.10]"
            strokeWidth="1.1"
          />
        </svg>
      </div>

      {/* Layer 2: Mid-desert terracotta & sand ridge (medium parallax: 26s) */}
      <div className="dune-layer dune-drift-mid absolute inset-x-0 top-[42%] h-[42vh] w-[200%]">
        <svg
          viewBox="0 0 2880 360"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <path
            d="M0 165 C 240 235, 480 235, 720 165 C 960 95, 1200 95, 1440 165 C 1680 235, 1920 235, 2160 165 C 2400 95, 2640 95, 2880 165 L2880 360 L0 360 Z"
            className="fill-[#8C2D19]/[0.028] dark:fill-[#B8432A]/[0.045]"
          />
          <path
            d="M0 165 C 240 235, 480 235, 720 165 C 960 95, 1200 95, 1440 165 C 1680 235, 1920 235, 2160 165 C 2400 95, 2640 95, 2880 165"
            className="stroke-[#C88A2E]/[0.11] dark:stroke-[#E0A444]/[0.13]"
            strokeWidth="1.6"
          />
          <path
            d="M0 202 C 240 270, 480 270, 720 202 C 960 134, 1200 134, 1440 202 C 1680 270, 1920 270, 2160 202 C 2400 134, 2640 134, 2880 202"
            className="stroke-[#8C2D19]/[0.08] dark:stroke-[#B8432A]/[0.11]"
            strokeWidth="1.15"
          />
        </svg>
      </div>

      {/* Layer 3: Foreground sweeping Rub' al Khali dune crest (18s parallax) */}
      <div className="dune-layer dune-drift-fast absolute inset-x-0 bottom-0 h-[36vh] w-[200%]">
        <svg
          viewBox="0 0 2880 320"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <path
            d="M0 150 C 180 90, 360 90, 540 150 C 720 210, 900 210, 1080 150 C 1260 90, 1350 110, 1440 150 C 1620 90, 1800 90, 1980 150 C 2160 210, 2340 210, 2520 150 C 2700 90, 2790 110, 2880 150 L2880 320 L0 320 Z"
            className="fill-[#D6C2A3]/[0.10] dark:fill-[#2B231C]/[0.35]"
          />
          <path
            d="M0 150 C 180 90, 360 90, 540 150 C 720 210, 900 210, 1080 150 C 1260 90, 1350 110, 1440 150 C 1620 90, 1800 90, 1980 150 C 2160 210, 2340 210, 2520 150 C 2700 90, 2790 110, 2880 150"
            className="stroke-[#C88A2E]/[0.14] dark:stroke-[#E0A444]/[0.15]"
            strokeWidth="1.7"
          />
        </svg>
      </div>

      {/* Layer 4: Subtle wind-blown golden sand-drift shimmer lines */}
      <div className="dune-layer dune-shimmer absolute inset-x-0 top-[24%] h-[56vh] w-[200%]">
        <svg
          viewBox="0 0 2880 420"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <path
            d="M60 88 Q 360 66, 680 92 T 1340 88 M1500 88 Q 1800 66, 2120 92 T 2780 88"
            className="stroke-[#C88A2E]/[0.14] dark:stroke-[#E0A444]/[0.16]"
            strokeWidth="1.1"
            strokeDasharray="12 24 44 18"
            strokeLinecap="round"
          />
          <path
            d="M140 216 Q 480 186, 840 218 T 1420 212 M1580 216 Q 1920 186, 2280 218 T 2860 212"
            className="stroke-[#8C2D19]/[0.10] dark:stroke-[#B8432A]/[0.14]"
            strokeWidth="1"
            strokeDasharray="18 28 56 22"
            strokeLinecap="round"
          />
          <path
            d="M40 342 Q 400 318, 760 346 T 1380 340 M1480 342 Q 1840 318, 2200 346 T 2820 340"
            className="stroke-[#C88A2E]/[0.12] dark:stroke-[#E0A444]/[0.14]"
            strokeWidth="1.15"
            strokeDasharray="24 30 36 20"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
