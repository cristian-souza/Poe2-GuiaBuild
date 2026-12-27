import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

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
          background: "linear-gradient(135deg, #1b1b2b 0%, #12121f 100%)",
          borderRadius: 36,
        }}
      >
        <svg
          width="148"
          height="148"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M20 4H44L60 20V44L44 60H20L4 44V20L20 4Z"
            fill="#161526"
            stroke="#f2bf43"
            strokeWidth="3.2"
          />
          <path
            d="M22.5 9.2H41.5L54.8 22.5V41.5L41.5 54.8H22.5L9.2 41.5V22.5L22.5 9.2Z"
            stroke="#fc7c00"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <circle cx="32" cy="9.2" r="2.2" fill="#f2bf43" />
          <circle cx="32" cy="54.8" r="2.2" fill="#fc7c00" />
          <circle cx="9.2" cy="32" r="2" fill="#f2bf43" />
          <circle cx="54.8" cy="32" r="2" fill="#f2bf43" />
          <path
            d="M32.4 11.5C33 18.2 27.4 21.8 26.5 27.2C26.1 29.8 27.4 32 28.3 33.2C25 31.4 23.2 27.8 23.5 23.6C18.6 27.5 16.8 33.5 18.2 39.5C19.6 46.3 25.3 51.3 32.1 51.5C39.6 51.7 45.8 46.2 46.4 38.7C47 32.3 43.6 26.7 39.8 23.2C40 26.4 38.7 28.9 36.8 30.3C38.9 24.2 37.4 16.4 32.4 11.5Z"
            fill="#fc7c00"
          />
          <path
            d="M32.2 21.8C34.8 26.3 36.1 29.8 35.4 33.7C37.1 32.5 38.4 30.6 38.8 28.5C41.4 31.8 42.3 36.1 41.3 40.3C40.1 45.2 36.3 48.3 32 48.3C27.5 48.3 23.7 45 22.9 40.2C22.2 36.3 23.7 32.2 26.2 29.6C26 32.1 27.2 34.1 28.9 35.1C28.4 30.4 30.2 25.4 32.2 21.8Z"
            fill="#f2bf43"
          />
          <path
            d="M32 28L38.6 37.8L32 47.6L25.4 37.8L32 28Z"
            fill="#161424"
            stroke="#fff3c4"
            strokeWidth="1.4"
          />
          <path d="M32 29.6L32 37.8L26.9 37.8L32 29.6Z" fill="#fff4bd" />
          <path d="M32 29.6L37.1 37.8L32 37.8L32 29.6Z" fill="#f2bf43" />
          <path d="M26.9 37.8L32 37.8L32 45.8L26.9 37.8Z" fill="#fc7c00" />
          <path d="M32 37.8L37.1 37.8L32 45.8L32 37.8Z" fill="#c92835" />
          <path d="M32 32.6L33.9 37.5L32 41.6L30.1 37.5L32 32.6Z" fill="#fffbe6" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
