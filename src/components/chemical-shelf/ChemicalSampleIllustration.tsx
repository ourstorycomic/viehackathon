import type { ShelfChemical } from "./types";

export default function ChemicalSampleIllustration({
  chemical,
}: {
  chemical: ShelfChemical;
}) {
  const liquid = chemical.state === "liquid" || chemical.state === "aqueous";
  const gas = chemical.state === "gas";
  const fill = liquid
    ? chemical.liquidColor
    : chemical.solidColor || chemical.color;

  return (
    <svg
      className="chemical-sample"
      viewBox="0 0 48 64"
      aria-hidden="true"
    >
      <path
        d="M18 6 h12 v8 l8 10 v30 a6 6 0 0 1 -6 6 h-16 a6 6 0 0 1 -6 -6 v-30 l8 -10 z"
        fill="#fbfdfb"
        stroke="#8aa48e"
        strokeWidth="1.4"
      />
      {liquid && (
        <path d="M16 34 h16 v20 a5 5 0 0 1 -5 5 h-6 a5 5 0 0 1 -5 -5 z" fill={fill} />
      )}
      {gas && (
        <ellipse cx="24" cy="42" rx="8" ry="5" fill={fill} opacity="0.9" />
      )}
      {!liquid && !gas && chemical.solidType === "metal" && (
        <rect x="16" y="36" width="16" height="16" rx="2" fill={fill} />
      )}
      {!liquid && !gas && chemical.solidType !== "metal" && (
        <>
          <circle cx="20" cy="44" r="3" fill={fill} />
          <circle cx="28" cy="40" r="2.4" fill={fill} />
          <circle cx="27" cy="48" r="2.2" fill={fill} />
        </>
      )}
      <text
        x="24"
        y="18"
        textAnchor="middle"
        fontSize="5"
        fill="#3d5c48"
      >
        {chemical.formula.length > 8 ? chemical.formula.slice(0, 7) : chemical.formula}
      </text>
    </svg>
  );
}
