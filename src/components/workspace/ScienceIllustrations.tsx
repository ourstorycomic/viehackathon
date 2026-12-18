import React from "react";

export function ChemistryIllustration({ hero = false }: { hero?: boolean }) {
  return (
    <svg
      viewBox={hero ? "0 0 330 220" : "50 35 230 160"}
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="170" cy="185" rx="128" ry="13" fill="#d9e5db" />
      <path d="M43 185H295" stroke="#b3c8b8" strokeWidth="2" />
      <path
        d="M97 65V101L65 160C58 174 65 183 79 183H144C158 183 165 173 157 160L125 101V65"
        fill="#f5faf6"
        stroke="#779f88"
        strokeWidth="2"
      />
      <path
        d="M84 128L70 158C63 171 70 177 82 177H140C153 177 158 170 150 157L135 128Z"
        fill="#b9d8c4"
      />
      <path
        d="M94 64H129M95 75H126M90 146H105M88 157H103"
        stroke="#779f88"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="106" cy="143" r="3" fill="#f5faf6" />
      <circle cx="119" cy="156" r="4" fill="#e5f2e9" />
      <circle cx="113" cy="119" r="2" fill="#a8cbb4" />
      <path
        d="M187 92V170Q187 182 200 182H249Q262 182 262 170V92Z"
        fill="#f8fbf8"
        stroke="#86a590"
        strokeWidth="2"
      />
      <path
        d="M192 130H257V168Q257 176 248 176H201Q192 176 192 168Z"
        fill="#d7dfc3"
      />
      <path
        d="M183 92H266M244 110H256M244 122H256M244 145H256M244 158H256"
        stroke="#86a590"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M210 56L227 125"
        stroke="#93a99b"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M51 53H69M60 44V62M264 54H276M270 48V60"
        stroke="#c0d2c2"
        strokeWidth="2"
      />
      {hero && (
        <>
          <path d="M150 39H234" stroke="#d2dfd3" strokeDasharray="3 4" />
          <circle cx="149" cy="39" r="3" fill="#aac7b1" />
          <text
            x="151"
            y="29"
            fill="#8ba692"
            fontSize="9"
            fontFamily="Segoe UI, sans-serif"
          >
            OBSERVE. EXPERIMENT. UNDERSTAND.
          </text>
          <path
            d="M37 102H65M276 115H301"
            stroke="#d2dfd3"
            strokeDasharray="3 4"
          />
        </>
      )}
    </svg>
  );
}
export function PhysicsIllustration() {
  return (
    <svg viewBox="0 0 240 150" fill="none" aria-hidden="true">
      <ellipse cx="121" cy="131" rx="78" ry="7" fill="#dde6f0" />
      <path
        d="M58 126H183M83 126V24H170M74 25H181"
        stroke="#91a9c4"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M137 26V116" stroke="#c6d4e4" strokeDasharray="4 4" />
      <path d="M137 26L176 102" stroke="#829dbd" strokeWidth="2" />
      <circle
        cx="176"
        cy="103"
        r="13"
        fill="#b0c8df"
        stroke="#7394b9"
        strokeWidth="2"
      />
      <path d="M145 46A24 24 0 0 1 148 50" stroke="#7c9cbe" />
      <path
        d="M103 108C115 115 132 118 147 114"
        stroke="#b1c4db"
        strokeDasharray="3 4"
      />
      <text
        x="100"
        y="68"
        fill="#91a6bf"
        fontSize="10"
        fontFamily="Segoe UI, sans-serif"
      >
        T = 2π√(L/g)
      </text>
      <circle cx="137" cy="26" r="4" fill="#819dbd" />
    </svg>
  );
}
export function BiologyIllustration() {
  return (
    <svg viewBox="0 0 240 150" fill="none" aria-hidden="true">
      <path
        d="M63 41Q46 24 78 22H164Q185 24 183 47V109Q182 128 160 128H78Q58 126 58 108Z"
        fill="#ececd5"
        stroke="#b1b58a"
        strokeWidth="2"
      />
      <path
        d="M72 44Q57 31 82 31H158Q175 32 174 49V104Q173 119 156 119H83Q67 118 67 103Z"
        fill="#f5f4e6"
        stroke="#c8c9a5"
      />
      <path
        d="M84 60Q91 48 113 53L144 59Q159 70 148 92Q137 107 108 102Q80 99 79 82Z"
        fill="#e3e7cb"
        stroke="#c1c8a2"
      />
      <ellipse
        cx="138"
        cy="74"
        rx="17"
        ry="15"
        fill="#ddd8bd"
        stroke="#b2aa86"
      />
      <circle cx="139" cy="73" r="5" fill="#b2aa86" />
      <ellipse
        cx="82"
        cy="43"
        rx="9"
        ry="4"
        fill="#c1caa4"
        transform="rotate(-20 82 43)"
      />
      <ellipse
        cx="157"
        cy="106"
        rx="10"
        ry="4"
        fill="#c1caa4"
        transform="rotate(-35 157 106)"
      />
      <ellipse
        cx="85"
        cy="109"
        rx="8"
        ry="4"
        fill="#c1caa4"
        transform="rotate(15 85 109)"
      />
      <path
        d="M171 45L202 34H221M137 73L204 78H222M64 93H28"
        stroke="#c4c7a8"
        strokeDasharray="2 3"
      />
      <circle cx="172" cy="45" r="2" fill="#aab18a" />
      <circle cx="28" cy="93" r="2" fill="#aab18a" />
    </svg>
  );
}
