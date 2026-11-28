"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export const SCRATCH_WIDTH = 292;
export const SCRATCH_HEIGHT = 168;

export function ScratchCard({ children, onReveal }: { children: ReactNode; onReveal: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SCRATCH_WIDTH * dpr;
    canvas.height = SCRATCH_HEIGHT * dpr;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);

    const foil = ctx.createLinearGradient(0, 0, SCRATCH_WIDTH, SCRATCH_HEIGHT);
    foil.addColorStop(0, "#f8f8fa");
    foil.addColorStop(0.22, "#d8d8de");
    foil.addColorStop(0.48, "#efeff3");
    foil.addColorStop(0.72, "#c4c4cc");
    foil.addColorStop(1, "#e8e8ee");
    ctx.fillStyle = foil;
    ctx.beginPath();
    ctx.roundRect(0, 0, SCRATCH_WIDTH, SCRATCH_HEIGHT, 14);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(70, 40, 90, 28, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2a1a55";
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Scratch Here", SCRATCH_WIDTH / 2, SCRATCH_HEIGHT / 2 - 6);
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText("👆", SCRATCH_WIDTH / 2, SCRATCH_HEIGHT / 2 + 28);
  }, []);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || revealed) return;
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d")!;
    const scaleX = SCRATCH_WIDTH / rect.width;
    const scaleY = SCRATCH_HEIGHT / rect.height;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY, 22, 0, Math.PI * 2);
    ctx.fill();
  };

  const checkCleared = () => {
    drawing.current = false;
    const canvas = canvasRef.current!;
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0;
    for (let i = 3; i < data.length; i += 4 * 16) if (data[i] === 0) clear++;
    if (clear / (data.length / (4 * 16)) > 0.4) {
      setRevealed(true);
      onReveal();
    }
  };

  return (
    <div className="relative mx-auto overflow-hidden rounded-[14px]" style={{ width: SCRATCH_WIDTH, height: SCRATCH_HEIGHT }}>
      <div className="h-full w-full">{children}</div>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full cursor-pointer touch-none rounded-[14px] transition-opacity duration-500 ${
          revealed ? "pointer-events-none opacity-0" : ""
        }`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          scratch(e);
        }}
        onPointerMove={scratch}
        onPointerUp={checkCleared}
        onPointerLeave={() => drawing.current && checkCleared()}
      />
    </div>
  );
}