import type { ReactNode } from "react";
import { Clock, Gamepad2, Phone, Tag } from "lucide-react";
import { VoucherTicket } from "@/components/portal/voucher-ticket";
import { voucherCopy, type CardBatch } from "@/lib/data";

export function ClaimScreen({
  mode,
  batch,
  phone,
  otp,
  otpError,
  onPhone,
  onOtp,
  onSendOtp,
  onVerify,
}: {
  mode: "phone" | "otp";
  batch: CardBatch | null;
  phone: string;
  otp: string;
  otpError: string;
  onPhone: (value: string) => void;
  onOtp: (value: string) => void;
  onSendOtp: () => void;
  onVerify: () => void;
}) {
  const { isPrize, headline, subtitle, prizeLabel, perk } = voucherCopy(batch);

  return (
    <form
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-linear-to-b from-[#5b2fa8] via-portal to-[#2a1060] text-white"
      onSubmit={(e) => {
        e.preventDefault();
        if (mode === "phone") onSendOtp();
        else onVerify();
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col px-3.5 pb-2 pt-1">
        <div className="shrink-0 px-1 pb-3 pt-1 text-center">
          <h1 className="font-extrabold leading-none tracking-tight" style={{ fontSize: "1.7rem" }}>
            <span className="mr-1.5 inline-block origin-bottom -rotate-12 text-[1.35rem]">🎉</span>
            {isPrize ? "Congratulations!" : "Nice try!"}
          </h1>
          <p className="mt-1.5 text-[15px] font-extrabold italic leading-tight text-portal-yellow">
            {isPrize ? (
              <>
                You&apos;ve unlocked a
                <br />
                {prizeLabel}
              </>
            ) : (
              prizeLabel
            )}
          </p>
        </div>

        <div className="shrink-0 pb-4">
          <VoucherTicket headline={headline} subtitle={subtitle} />
        </div>

        <div className="relative z-10 shrink-0 rounded-2xl bg-white px-3.5 py-3.5 text-portal-ink shadow-lg">
          {mode === "phone" ? (
            <>
              <h2 className="text-center text-[15px] font-extrabold text-portal-ink">Verify Your Mobile Number</h2>
              <p className="mt-0.5 text-center text-[11px] leading-snug text-slate-500">
                Enter your mobile number to claim and save this voucher.
              </p>
              <label className="mt-3 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2.5">
                <Phone size={15} className="shrink-0 text-portal" />
                <input
                  className="min-w-0 flex-1 bg-transparent text-sm tracking-wide text-portal-ink outline-none placeholder:text-slate-400"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  placeholder="Enter 10-digit mobile number"
                  value={phone}
                  onChange={(e) => onPhone(e.target.value.replace(/\D/g, ""))}
                  required
                  autoFocus
                />
              </label>
              <button
                type="submit"
                className="mt-3 w-full rounded-full bg-portal py-2.5 text-sm font-extrabold text-white shadow-md shadow-portal/30 transition hover:bg-portal-deep"
              >
                Send OTP
              </button>
            </>
          ) : (
            <>
              <h2 className="text-center text-[15px] font-extrabold text-portal-ink">Enter OTP</h2>
              <p className="mt-0.5 text-center text-[11px] leading-snug text-slate-500">Sent to +91 {phone}</p>
              <input
                className="mt-3 w-full rounded-full border border-slate-200 bg-white py-2.5 text-center text-xl font-extrabold tracking-[0.4em] text-portal-ink outline-none"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => onOtp(e.target.value.replace(/\D/g, ""))}
                autoFocus
                required
              />
              {otpError && <p className="mt-1.5 text-center text-xs font-medium text-red-600">{otpError}</p>}
              <p className="mt-2 text-center text-[10px] text-slate-400">Demo OTP: 123456</p>
              <button
                type="submit"
                className="mt-3 w-full rounded-full bg-portal py-2.5 text-sm font-extrabold text-white shadow-md shadow-portal/30 transition hover:bg-portal-deep"
              >
                Verify and allot
              </button>
            </>
          )}
        </div>

        <div className="mt-auto grid grid-cols-3 gap-1 px-1 pb-1 pt-3 text-center">
          <Perk icon={<Tag size={18} />} label={"Use at\nthis store"} />
          <Perk icon={<Clock size={18} />} label={"Valid for\n48 hrs only"} />
          <Perk icon={<Gamepad2 size={18} />} label={perk} />
        </div>
      </div>

      <svg className="block h-7 w-full shrink-0" viewBox="0 0 375 28" preserveAspectRatio="none" aria-hidden>
        <path d="M0,14 C60,28 120,4 190,16 C260,28 320,8 375,18 L375,28 L0,28 Z" className="fill-portal-yellow" />
        <path d="M0,18 C80,8 160,24 240,12 C300,4 340,16 375,10 L375,28 L0,28 Z" className="fill-[#f4d35e]" />
      </svg>
    </form>
  );
}

function Perk({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-white">{icon}</span>
      <span className="whitespace-pre-line text-[10px] font-semibold leading-tight text-white/90">{label}</span>
    </div>
  );
}
