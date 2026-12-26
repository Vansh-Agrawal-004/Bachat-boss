export function Mascot({ small = false }: { small?: boolean }) {
  return (
    <svg
      className={small ? "mascot small" : "mascot"}
      viewBox="0 0 180 180"
      fill="none"
      aria-label="Bachat Boss, your saving buddy"
      role="img"
    >
      <ellipse cx="90" cy="164" rx="58" ry="8" fill="#dce9b8" />
      <path
        d="M40 88C40 44 140 44 140 88V125C140 166 40 166 40 125V88Z"
        fill="#b5d46c"
        stroke="#34482b"
        strokeWidth="3"
      />
      <path
        d="M40 102L22 112M140 102L158 94"
        stroke="#34482b"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M66 152L60 164M115 152L121 164"
        stroke="#34482b"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse cx="70" cy="101" rx="4" ry="6" fill="#2a3924" />
      <ellipse cx="108" cy="101" rx="4" ry="6" fill="#2a3924" />
      <path
        d="M80 115Q90 124 100 115"
        stroke="#2a3924"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="59" cy="113" r="7" fill="#e1b794" opacity=".7" />
      <circle cx="121" cy="113" r="7" fill="#e1b794" opacity=".7" />
      <path
        d="M91 62V37M91 49C70 50 66 35 68 28C85 27 94 35 91 49Z"
        fill="#7ca248"
        stroke="#34482b"
        strokeWidth="3"
      />
      <path
        d="M92 42C92 22 109 20 118 22C119 38 105 45 92 42Z"
        fill="#bad976"
        stroke="#34482b"
        strokeWidth="3"
      />
      <rect x="66" y="133" width="47" height="16" rx="8" fill="#eff5da" />
      <text
        x="90"
        y="145"
        textAnchor="middle"
        fill="#425b2b"
        fontSize="12"
        fontWeight="700"
      >
        ₹
      </text>
    </svg>
  );
}
