import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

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
          background: "#07090d",
          borderRadius: 36,
          border: "5px solid #c48a3a",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 58,
            fontWeight: 700,
            letterSpacing: "-0.04em",
            color: "#f4efe6",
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
