export default function Logo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Shield background */}
      <path
        d="M32 4L8 16v16c0 14.4 10.24 27.84 24 32 13.76-4.16 24-17.6 24-32V16L32 4z"
        fill="url(#shield-grad)"
        stroke="#92400e"
        strokeWidth="1.5"
      />
      {/* Inner shield highlight */}
      <path
        d="M32 8L12 18v14c0 12.4 8.64 24.04 20 27.6 11.36-3.56 20-15.2 20-27.6V18L32 8z"
        fill="url(#inner-grad)"
        opacity="0.9"
      />
      {/* Balance scale */}
      <g fill="#fff" stroke="#fff" strokeWidth="0.5">
        {/* Center pillar */}
        <rect x="31" y="20" width="2" height="22" rx="1" />
        {/* Base */}
        <rect x="26" y="40" width="12" height="2.5" rx="1.25" />
        {/* Top triangle */}
        <path d="M32 17l-3 4h6l-3-4z" />
        {/* Beam */}
        <rect x="18" y="22" width="28" height="1.8" rx="0.9" />
        {/* Left pan chain */}
        <line x1="20" y1="23.8" x2="20" y2="29" strokeWidth="1.2" />
        {/* Right pan chain */}
        <line x1="44" y1="23.8" x2="44" y2="29" strokeWidth="1.2" />
        {/* Left pan */}
        <path d="M14 29.5q6 0 12 0q-1 5-6 5q-5 0-6-5z" fill="#fbbf24" stroke="none" opacity="0.85" />
        {/* Right pan */}
        <path d="M38 29.5q6 0 12 0q-1 5-6 5q-5 0-6-5z" fill="#fbbf24" stroke="none" opacity="0.85" />
      </g>
      {/* Ashoka Chakra small hint at top */}
      <circle cx="32" cy="14" r="2" fill="#fbbf24" opacity="0.7" />
      <defs>
        <linearGradient id="shield-grad" x1="8" y1="4" x2="56" y2="60">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id="inner-grad" x1="12" y1="8" x2="52" y2="56">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
    </svg>
  )
}
