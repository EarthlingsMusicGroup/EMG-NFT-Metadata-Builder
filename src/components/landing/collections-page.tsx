import {
  AFTERLIFE_BURIED,
  AFTERLIFE_CREDIT,
  AFTERLIFE_INSTRUMENTAL,
  AFTERLIFE_TIERS,
  AFTERLIFE_TOTAL,
  AFTERLIFE_UNEARTHED,
  XRP_CAFE_ART_URL,
  XRP_CAFE_INSTRUMENTAL_URL,
} from "@/components/landing/content";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingNav } from "@/components/landing/landing-nav";
import { RecordFan } from "@/components/landing/record-fan";
import type { ReactNode } from "react";

const wrap = "mx-auto w-full max-w-[1200px] px-5 min-[900px]:px-8";

const numberFormat = new Intl.NumberFormat("en-US");

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 flex items-center gap-3 font-display text-xs font-medium uppercase tracking-[0.16em] text-[#F4A63A] min-[900px]:tracking-[0.3em]">
      <span aria-hidden className="h-0.5 w-6 shrink-0 bg-[#F4A63A] min-[900px]:w-[34px]" />
      {children}
    </p>
  );
}

function CafeLink({
  href,
  variant,
}: {
  href: string;
  variant: "solid" | "ghost";
}) {
  const className =
    variant === "solid"
      ? "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#F4A63A] px-5 text-[15px] font-bold text-[#16120B] shadow-[0_8px_24px_rgba(244,166,58,0.28)] hover:bg-[#FFC15E] active:bg-[#E0942E] min-[900px]:w-auto"
      : "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/30 bg-white/[0.04] px-4 text-sm font-bold text-[#F5EFE6] hover:border-white/60 hover:bg-white/10";
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      View on xrp.cafe
      <span aria-hidden>→</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function CollectionsPage() {
  const unearthedLabel = numberFormat.format(AFTERLIFE_UNEARTHED);
  const buriedLabel = numberFormat.format(AFTERLIFE_BURIED);
  const totalLabel = numberFormat.format(AFTERLIFE_TOTAL);
  const unearthedShare = (AFTERLIFE_UNEARTHED / AFTERLIFE_TOTAL) * 100;

  return (
    <div className="em-landing relative min-h-dvh overflow-x-clip bg-[#121315] font-sans text-[#F5EFE6]">
      <LandingNav />
      <main id="main-content">
        <section
          className="em-collections-hero relative pb-16 pt-[118px] min-[900px]:pb-20 min-[900px]:pt-[148px]"
          aria-labelledby="collections-title"
        >
          <div className={wrap}>
            <Eyebrow>Earthlings Music</Eyebrow>
            <h1
              id="collections-title"
              className="mb-4 font-display text-[42px] font-black leading-[1.02] tracking-[0.01em] min-[900px]:text-[68px]"
            >
              The <span className="text-[#F4A63A]">Collections</span>
            </h1>
            <p className="mb-8 max-w-[560px] text-[16px] leading-relaxed text-[#E4DCD0] min-[900px]:mb-10 min-[900px]:text-[18px]">
              Music and characters from the Earthlings, all in one place.
            </p>

            <article
              aria-labelledby="afterlife-og-title"
              className="rounded-[28px] border border-[#2E3036] bg-[#17181C] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.35)] min-[900px]:p-8 min-[900px]:pt-9"
            >
              <div className="grid items-center gap-8 min-[900px]:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] min-[900px]:gap-6">
                <div>
                  <p className="mb-3 font-display text-[11px] font-medium uppercase tracking-[0.16em] text-[#F4A63A]">
                    Art collection · <span className="tabular-nums">{totalLabel}</span> pieces
                  </p>
                  <h2
                    id="afterlife-og-title"
                    className="mb-3 font-display text-[32px] font-bold leading-none min-[900px]:text-[44px]"
                  >
                    Afterlife OG
                  </h2>
                  <p className="max-w-[460px] text-[15px] leading-relaxed text-[#C4BBAE] min-[900px]:text-[16px]">
                    The Genesis crew, mutated. Hand-inked skeletal characters
                    sworn to play the music, eternally.
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#101114] px-4 py-4 min-[900px]:px-5">
                      <p className="font-display text-[36px] font-bold leading-none tabular-nums text-[#F4A63A] min-[900px]:text-[44px]">
                        {unearthedLabel}
                      </p>
                      <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C958A]">
                        Unearthed
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#101114] px-4 py-4 min-[900px]:px-5">
                      <p className="font-display text-[36px] font-bold leading-none tabular-nums text-[#F5EFE6] min-[900px]:text-[44px]">
                        {buriedLabel}
                      </p>
                      <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C958A]">
                        Still buried
                      </p>
                    </div>
                  </div>
                  <div
                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#2C2D32]"
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={AFTERLIFE_TOTAL}
                    aria-valuenow={AFTERLIFE_UNEARTHED}
                    aria-label={`${unearthedLabel} of ${totalLabel} pieces unearthed`}
                  >
                    <div
                      className="h-full rounded-full bg-[#F4A63A]"
                      style={{ width: `${unearthedShare}%` }}
                    />
                  </div>

                  <div className="mt-5">
                    <CafeLink href={XRP_CAFE_ART_URL} variant="solid" />
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#C4BBAE]">
                    {AFTERLIFE_CREDIT}
                  </p>
                </div>
                <RecordFan priority className="mx-auto w-full max-w-[520px]" />
              </div>

              <div className="mt-8 border-t border-[#2A2B30] pt-6">
                <h3 className="mb-4 font-display text-[15px] font-bold tracking-[0.01em]">
                  Tier breakdown{" "}
                  <span className="font-sans text-sm font-medium tracking-normal text-[#9C958A]">
                    among the unearthed
                  </span>
                </h3>
                <ul className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
                  {AFTERLIFE_TIERS.map((tier) => (
                    <li
                      key={tier.id}
                      className="flex min-w-0 items-center gap-2 rounded-2xl border border-[#2A2B30] bg-[#101114] px-3 py-2.5 min-[900px]:gap-3 min-[900px]:px-3.5 min-[900px]:py-3"
                    >
                      <img
                        src={tier.src}
                        alt=""
                        width={192}
                        height={192}
                        loading="lazy"
                        decoding="async"
                        className="h-8 w-8 shrink-0 rounded-lg object-cover min-[360px]:h-9 min-[360px]:w-9 min-[900px]:h-14 min-[900px]:w-14"
                      />
                      <span className="min-w-0 pr-0.5">
                        <span className="block text-[9px] font-semibold uppercase leading-tight tracking-normal text-[#9C958A] min-[360px]:text-[10px] min-[900px]:text-[11px] min-[900px]:tracking-[0.12em]">
                          {tier.label}
                        </span>
                        <span className="mt-1 block font-display text-[26px] font-bold leading-none tabular-nums text-[#F4A63A] min-[900px]:text-[30px]">
                          {numberFormat.format(tier.count)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            <article
              aria-labelledby="afterlife-instrumental-title"
              className="mt-5 flex flex-col gap-5 rounded-[28px] border border-[#2E3036] bg-[#17181C] p-5 min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-6 min-[900px]:p-6"
            >
              <img
                src={AFTERLIFE_INSTRUMENTAL.src}
                alt=""
                width={AFTERLIFE_INSTRUMENTAL.width}
                height={AFTERLIFE_INSTRUMENTAL.height}
                loading="lazy"
                decoding="async"
                className="h-24 w-24 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="mb-1.5 font-display text-[11px] font-medium uppercase tracking-[0.16em] text-[#F4A63A]">
                  Companion collection
                </p>
                <h2
                  id="afterlife-instrumental-title"
                  className="font-display text-[22px] font-bold leading-tight min-[900px]:text-[26px]"
                >
                  {AFTERLIFE_INSTRUMENTAL.name}
                </h2>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#C4BBAE]">
                  Black-and-white line art of the matching character.
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 min-[900px]:justify-end">
                <p className="text-right">
                  <span className="block font-display text-[36px] font-bold leading-none tabular-nums text-[#F5EFE6] min-[900px]:text-[40px]">
                    {numberFormat.format(AFTERLIFE_INSTRUMENTAL.pieces)}
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C958A]">
                    Pieces
                  </span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-[#8E877C]">
                    of {numberFormat.format(AFTERLIFE_INSTRUMENTAL.total)}
                  </span>
                </p>
                <CafeLink href={XRP_CAFE_INSTRUMENTAL_URL} variant="ghost" />
              </div>
            </article>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
