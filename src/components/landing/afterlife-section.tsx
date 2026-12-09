import {
  AFTERLIFE_CREDIT,
  AFTERLIFE_THUMBS,
} from "@/components/landing/content";
import { RecordFan } from "@/components/landing/record-fan";
import Link from "next/link";
import type { ReactNode } from "react";

const wrap = "mx-auto w-full max-w-[1200px] px-5 min-[900px]:px-8";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3.5 flex items-center gap-3 font-display text-xs font-medium uppercase tracking-[0.16em] text-[#F4A63A] min-[900px]:tracking-[0.3em]">
      <span aria-hidden className="h-0.5 w-6 shrink-0 bg-[#F4A63A] min-[900px]:w-[34px]" />
      {children}
    </p>
  );
}

export function AfterlifeSection() {
  return (
    <section
      id="afterlife"
      className="scroll-mt-6 border-b border-[#2A2B30] bg-[#121315] py-[62px] min-[900px]:flex min-[900px]:min-h-[580px] min-[900px]:items-center min-[900px]:py-8"
      aria-labelledby="afterlife-title"
    >
      <div
        className={`${wrap} grid items-center gap-8 min-[900px]:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] min-[900px]:gap-8`}
      >
        <div>
          <Eyebrow>The Afterlife</Eyebrow>
          <h2
            id="afterlife-title"
            className="mb-3.5 font-display text-[34px] font-black leading-[1.02] tracking-[0.01em] min-[900px]:text-[48px]"
          >
            Same crew.
            <span className="mt-1 block text-[#F4A63A]">Mutated.</span>
          </h2>
          <p className="max-w-[520px] text-[15.5px] leading-relaxed text-[#C4BBAE] min-[900px]:text-[17px]">
            The Afterlife OGs are hand-inked skeletal takes on the Earthlings,
            each one sworn to play the music, eternally.
          </p>
          <Link
            href="/collections"
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#F4A63A] px-6 text-[15px] font-bold text-[#16120B] shadow-[0_8px_24px_rgba(244,166,58,0.3)] hover:bg-[#FFC15E] active:bg-[#E0942E] min-[900px]:w-auto"
          >
            View the collection
            <span aria-hidden>→</span>
          </Link>
          <p className="mt-4 max-w-[520px] text-sm leading-relaxed text-[#C4BBAE]">
            {AFTERLIFE_CREDIT}
          </p>
          <Link
            href="/collections"
            aria-label="View more Afterlife OG pieces"
            className="mt-4 inline-flex max-w-full items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F4A63A]"
          >
            <span className="flex gap-1.5 min-[900px]:gap-2">
              {AFTERLIFE_THUMBS.map((piece) => (
                <img
                  key={piece.token}
                  src={piece.src}
                  alt=""
                  width={192}
                  height={192}
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-11 rounded-md object-cover min-[900px]:h-14 min-[900px]:w-14"
                />
              ))}
            </span>
            <span className="shrink-0 text-sm text-[#A39C92]">+ more</span>
          </Link>
        </div>
        <RecordFan className="mx-auto max-w-[640px]" />
      </div>
    </section>
  );
}
