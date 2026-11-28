"use client";

import { useEffect, useState } from "react";
import {
  ChevronRight,
  Clapperboard,
  Clock,
  Gift,
  Play,
  Search,
} from "lucide-react";
import Image from "next/image";
import { ClaimScreen } from "@/components/portal/claim-screen";
import { ScratchScreen } from "@/components/portal/scratch-screen";
import { HowVoucherPanel } from "@/components/portal/how-voucher-panel";
import { PortalBottomNav } from "@/components/portal/portal-bottom-nav";
import { PortalHeader } from "@/components/portal/portal-header";
import { PortalToast } from "@/components/portal/portal-toast";
import { StepBanner } from "@/components/portal/step-banner";
import { StepFooter, StepMain, StepShell } from "@/components/portal/step-shell";
import { WelcomeFooterArt } from "@/components/portal/welcome-footer-art";
import { WelcomeHero } from "@/components/portal/welcome-hero";
import { WonScreen } from "@/components/portal/won-screen";
import { gameThumbFor } from "@/lib/games";
import {
  drawCard,
  findHowToPlay,
  productVideos,
  type CardBatch,
  type CardPool,
  type ProductVideo,
  type Retailer,
} from "@/lib/data";
import { maskPhone } from "@/lib/format";

type Step = "welcome" | "how" | "video" | "scratch" | "phone" | "otp" | "won" | "already";

const itemCodes = productVideos.filter((v) => !v.hidden && v.category === "How to play");

const portalOutline =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-portal/20 bg-white px-3 py-2.5 text-xs font-bold text-portal transition hover:bg-portal-soft";
const portalInput =
  "w-full rounded-xl border border-portal/15 bg-white px-3 py-2 text-xs text-portal-ink outline-none placeholder:text-slate-400 focus:border-portal";
const noteChip = "rounded-xl bg-portal-soft px-2.5 py-1.5 text-[10px] text-portal-ink/80";

export function ScanFlow({ retailer }: { retailer: Retailer }) {
  const [step, setStep] = useState<Step>("welcome");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [result, setResult] = useState<{ batch: CardBatch | null; from: CardPool | null; code: string } | null>(null);
  const [query, setQuery] = useState("");
  const [video, setVideo] = useState<ProductVideo | null>(null);
  const [views, setViews] = useState(retailer.howToPlayViews);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const startReward = () => {
    const drawn = drawCard(retailer);
    const code = `FZ-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setResult({ batch: drawn?.batch ?? null, from: drawn?.from ?? null, code });
    setPhone("");
    setOtp("");
    setOtpError("");
    setStep("scratch");
  };

  const openHow = () => {
    setQuery("");
    setStep("how");
  };

  const filteredGames = (() => {
    const q = query.trim().toLowerCase();
    if (!q) return itemCodes;
    return itemCodes.filter(
      (v) => v.product.toLowerCase().includes(q) || v.itemCode.toLowerCase().includes(q) || v.title.toLowerCase().includes(q),
    );
  })();

  const openProduct = (value: string) => {
    const found = findHowToPlay(value);
    if (!found) return;
    setVideo(found);
    setViews((n) => n + 1);
    setStep("video");
  };

  const verifyOtp = () => {
    if (otp !== "123456") return setOtpError("Wrong OTP. Use 123456 in this demo.");
    setOtpError("");
    setStep(phone.endsWith("0000") ? "already" : "won");
  };

  return (
    <div className="portal relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <PortalHeader shopName={retailer.shopName} />
      <PortalToast message={toast} />

      {step === "scratch" && result ? (
        <ScratchScreen batch={result.batch} onReveal={() => setStep("phone")} />
      ) : step === "won" && result ? (
        <WonScreen
          batch={result.batch}
          code={result.code}
          retailer={retailer}
          onWatch={() => setStep("how")}
          onExplore={() => setStep("welcome")}
        />
      ) : (step === "phone" || step === "otp") && result ? (
        <ClaimScreen
          mode={step}
          batch={result.batch}
          phone={phone}
          otp={otp}
          otpError={otpError}
          onPhone={setPhone}
          onOtp={setOtp}
          onSendOtp={() => {
            setOtp("");
            setOtpError("");
            setStep("otp");
          }}
          onVerify={verifyOtp}
        />
      ) : step === "welcome" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-0 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="flex shrink-0 flex-col gap-2 pt-0.5">
            <WelcomeHero />

            <div className="space-y-2 px-3">
              <button
                type="button"
                onClick={openHow}
                className="flex w-full items-center gap-3 rounded-2xl bg-portal-soft px-3 py-3 text-left transition hover:brightness-[0.98]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-portal shadow-sm">
                  <Clapperboard size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold text-portal">How to Play</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-slate-600">
                    Watch easy step-by-step videos for all FunFlaze games.
                  </span>
                </span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-portal text-white shadow-sm">
                  <ChevronRight size={16} />
                </span>
              </button>

              <button
                type="button"
                onClick={startReward}
                className="flex w-full items-center gap-3 rounded-2xl bg-portal-cream px-3 py-3 text-left transition hover:brightness-[0.98]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-portal shadow-sm">
                  <Gift size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold text-portal">Get Discount Voucher</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-slate-600">
                    Scratch &amp; unlock your exclusive discount now!
                  </span>
                </span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-portal text-white shadow-sm">
                  <ChevronRight size={16} />
                </span>
              </button>
            </div>
          </div>

          <WelcomeFooterArt />

          <div className="shrink-0 px-3 pt-1.5">
            <PortalBottomNav
              onWatch={openHow}
              onDiscount={startReward}
              onBuy={() => setToast("Coming soon")}
            />
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pb-3 pt-0.5">
          {step === "how" && (
            <StepShell>
              <StepBanner
                badge="HOW TO PLAY"
                title={
                  <>
                    Pick a game &amp; <span className="text-portal-yellow">watch</span>
                  </>
                }
                subtitle="Type to filter, then tap a game."
              />

              <div className="relative shrink-0">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className={`${portalInput} pl-7`}
                  placeholder="Search games…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                />
              </div>

              <StepMain>
                <div className="grid grid-cols-2 content-start gap-2">
                  {filteredGames.map((v) => {
                    const thumb = gameThumbFor(v.product);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => openProduct(v.itemCode)}
                        className="overflow-hidden rounded-xl bg-portal-soft p-1.5 text-left transition hover:brightness-[0.98]"
                      >
                        <span className="relative block aspect-video overflow-hidden rounded-lg bg-portal/10">
                          {thumb ? (
                            <Image src={thumb} alt={v.product} fill sizes="160px" className="object-cover" />
                          ) : (
                            <span className="grid h-full place-items-center text-xl">🎮</span>
                          )}
                        </span>
                        <span className="mt-1 block truncate px-0.5 text-[11px] font-extrabold text-portal">{v.product}</span>
                        <span className="mt-1 inline-flex items-center gap-0.5 rounded-md bg-portal px-1.5 py-0.5 text-[9px] font-bold text-white">
                          <Play size={8} fill="white" /> Watch
                        </span>
                      </button>
                    );
                  })}
                </div>
                {filteredGames.length === 0 && (
                  <p className="mt-2 text-center text-[11px] font-medium text-portal/70">No games match “{query.trim()}”.</p>
                )}
              </StepMain>

              <HowVoucherPanel onGet={startReward} onBack={() => setStep("welcome")} />
            </StepShell>
          )}

          {step === "video" && video && (
            <StepShell>
              <StepBanner badge="WATCH & LEARN" title={video.product} subtitle={video.itemCode} />
              <StepMain>
                <div className="relative mx-auto aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-md">
                  {gameThumbFor(video.product) ? (
                    <Image src={gameThumbFor(video.product)!} alt={video.product} fill sizes="340px" className="object-cover" />
                  ) : (
                    <span className="grid h-full place-items-center text-white">
                      <Play size={28} fill="white" />
                    </span>
                  )}
                </div>
                <p className={`${noteChip} mt-2`}>
                  Opening on YouTube. Counted for {retailer.shopName} ({views} views).
                </p>
              </StepMain>
              <StepFooter>
                <button type="button" className={portalOutline} onClick={() => setStep("how")}>
                  Look up another game
                </button>
              </StepFooter>
            </StepShell>
          )}

          {step === "already" && (
            <StepShell>
              <StepBanner
                tone="cream"
                badge="ALREADY CLAIMED"
                title="Come back tomorrow"
                subtitle={`+91 ${maskPhone(phone)} already has today's reward.`}
              />
              <StepMain>
                <div className="flex flex-col items-center py-2">
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-portal-soft text-portal">
                    <Clock size={22} />
                  </div>
                  <p className="mt-2 text-center text-xs text-slate-500">This card was not allotted.</p>
                </div>
              </StepMain>
              <StepFooter>
                <button type="button" className={portalOutline} onClick={() => setStep("welcome")}>
                  Back to the shop
                </button>
              </StepFooter>
            </StepShell>
          )}
        </div>
      )}
    </div>
  );
}
