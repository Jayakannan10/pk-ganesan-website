import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** PKG mark — copper seal on deep ink. */
export default function Icon() {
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
          borderRadius: 14,
          border: "2px solid #c48a3a",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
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
