import Image from "next/image";

/** Fills space above bottom nav like the reference mockup (wave + mascots). */
export function WelcomeFooterArt() {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden" aria-hidden>
      <div className="relative mt-auto w-full">
        <svg className="block h-[4.5rem] w-full" viewBox="0 0 375 72" preserveAspectRatio="none" role="presentation">
          <path d="M0,28 C70,52 140,8 210,32 C280,56 320,20 375,36 L375,72 L0,72 Z" className="fill-portal-cream" />
          <path d="M0,40 C80,58 150,22 230,44 C300,62 340,34 375,48 L375,72 L0,72 Z" className="fill-portal-yellow/75" />
        </svg>
        <div className="pointer-events-none absolute bottom-1 left-3 flex items-end gap-2">
          <span className="text-2xl drop-shadow-sm">🎲</span>
          <Image
            src="/images/flaze-mascot.png"
            alt=""
            width={44}
            height={44}
            className="h-11 w-11 object-contain drop-shadow-md"
          />
        </div>
      </div>
    </div>
  );
}