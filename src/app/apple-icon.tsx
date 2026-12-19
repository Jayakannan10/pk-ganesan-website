import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#10241a",
          borderRadius: 36,
          border: "5px solid #8b5cf6",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 58,
            fontWeight: 700,
            letterSpacing: "-0.04em",
            color: "#e8dcc4",
            fontFamily: "Georgia, serif",
          }}
        >
          PKG
        </div>
      </div>
    ),
    { ...size },
  );
}
