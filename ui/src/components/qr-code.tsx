"use client";

import { QRCodeSVG } from "qrcode.react";

export function QrCode({
  value,
  size = 160,
  fgColor = "#111111",
  bgColor = "#ffffff",
  level = "M",
}: {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  level?: "L" | "M" | "Q" | "H";
}) {
  return (
    <QRCodeSVG
      value={value}
      size={size}
      fgColor={fgColor}
      bgColor={bgColor}
      level={level}
      marginSize={1}
    />
  );
}
