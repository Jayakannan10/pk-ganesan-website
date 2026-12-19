import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export const dynamic = "force-static";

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
          background: "#10241a",
          borderRadius: 14,
          border: "2px solid #8b5cf6",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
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
