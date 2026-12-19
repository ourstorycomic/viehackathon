import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const alt = "VieHackathon | Chemistry workbook";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function OpenGraphImage() {
  const font = await readFile(
    join(
      process.cwd(),
      "node_modules/next/dist/compiled/@vercel/og/noto-sans-v27-latin-regular.ttf",
    ),
  );
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "55px 70px",
        background: "#faf9f5",
        color: "#282622",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 25,
          borderBottom: "1px solid #d6d0c5",
        }}
      >
        <span style={{ fontSize: 38, letterSpacing: -1 }}>VieHackathon</span>
        <span style={{ fontSize: 17, color: "#6b665e" }}>
          A chemistry workbook, in your browser
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flex: 1,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 60,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 75, letterSpacing: -3, lineHeight: 1.15 }}>
            Chemistry,
          </span>
          <span style={{ fontSize: 75, letterSpacing: -3, lineHeight: 1.15 }}>
            within reach.
          </span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "35px 30px",
            borderLeft: "2px solid #833d32",
            width: 360,
          }}
        >
          <span style={{ fontSize: 24, color: "#833d32" }}>Zn + 2HCl</span>
          <span style={{ fontSize: 24, marginTop: 12 }}>ZnCl2 + H2</span>
          <span
            style={{
              fontSize: 15,
              lineHeight: 1.6,
              color: "#6b665e",
              marginTop: 25,
            }}
          >
            Guided lessons, a virtual lab, and a notebook for your observations.
          </span>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid #d6d0c5",
          paddingTop: 23,
          fontSize: 16,
          color: "#6b665e",
        }}
      >
        <span>Predict / Observe / Explain / Apply</span>
        <span>English / Vietnamese</span>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "Noto Sans",
          data: new Uint8Array(font).buffer,
          weight: 400,
          style: "normal",
        },
      ],
    },
  );
}
