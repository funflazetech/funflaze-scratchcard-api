import Image from "next/image";
import { FUNFLAZE_GAMES } from "@/lib/games";

export function WelcomeHero() {
  return (
    <section className="relative mx-3 h-[11.25rem] shrink-0 overflow-hidden rounded-2xl bg-linear-to-br from-portal via-portal-deep to-[#2a1060] text-white shadow-md shadow-portal/20">
      <div className="absolute inset-x-0 bottom-0 top-[3.35rem] flex items-end justify-center px-1 pb-1">
        {FUNFLAZE_GAMES.map((game, i) => (
          <div
            key={game.slug}
            className="relative h-full shrink-0 origin-bottom"
            style={{
              width: game.w,
              marginLeft: i === 0 ? 0 : i === 1 ? "-8%" : "-6%",
              zIndex: game.z,
              transform: `rotate(${game.tilt}deg) scale(${game.scale})`,
            }}
          >
            <Image
              src={game.image}
              alt={game.name}
              fill
              sizes="140px"
              priority
              className="object-contain object-bottom drop-shadow-[0_10px_12px_rgba(0,0,0,0.45)]"
            />
          </div>
        ))}
      </div>

      <div className="relative z-10 px-2.5 pt-2.5">
        <span className="inline-flex rounded-full bg-portal-yellow px-2.5 py-0.5 text-[9px] font-extrabold tracking-wide text-portal-ink">
          WELCOME TO FUNFLAZE
        </span>
        <h1 className="mt-1 text-[1.35rem] font-extrabold leading-none tracking-tight">
          Let&apos;s Play &amp; <span className="text-portal-yellow">Win!</span>
        </h1>
        <p className="mt-1 max-w-[88%] text-[10px] leading-snug text-white/85">
          Discover exciting games, watch how to play and unlock exclusive rewards.
        </p>
      </div>
    </section>
  );
}
