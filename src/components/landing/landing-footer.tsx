"use client";

import { E_LOGO, INSTAGRAM_URL, SPACEBAR_LOGO, SPACEBAR_URL, X_URL } from "@/components/landing/content";
import { usePathname } from "next/navigation";

function isMetadataBuilderPath(pathname: string) {
  return pathname === "/builder" || pathname.startsWith("/builder/");
}

function XLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932 5.064-6.933Zm-1.291 19.49h2.039L6.486 3.24H4.298l13.312 17.403Z"
      />
    </svg>
  );
}

function InstagramLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"
      />
    </svg>
  );
}

export function SocialNav({ label, className = "" }: { label: string; className?: string }) {
  const linkClass =
    "inline-flex h-12 w-12 items-center justify-center rounded-xl text-[#F4A63A] hover:bg-[#F4A63A]/15 hover:text-[#FFC15E] focus-visible:outline-none";
  return (
    <nav aria-label={label} className={`flex flex-wrap items-center gap-3 ${className}`}>
      <a
        href={X_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Earthlings on X"
        className={linkClass}
      >
        <XLogo />
      </a>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Earthlings on Instagram"
        className={linkClass}
      >
        <InstagramLogo />
      </a>
    </nav>
  );
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 min-[900px]:px-8";

export function LandingFooter() {
  const pathname = usePathname();
  const showBuiltWith = isMetadataBuilderPath(pathname);

  return (
    <footer className="border-t border-[#4B4A54] bg-black px-0 pb-28 pt-[46px] min-[900px]:pb-[54px]">
      <div className={`${wrap} flex flex-col items-start justify-between gap-8 min-[900px]:flex-row min-[900px]:items-center`}>
        <div className="flex items-center gap-4">
          <img
            src={E_LOGO.src}
            alt=""
            width={E_LOGO.width}
            height={E_LOGO.height}
            className="h-16 w-auto min-[900px]:h-[72px]"
          />
          <div>
            <p className="font-display text-[13px] font-bold tracking-[0.12em]">
              EARTHLINGS MUSIC GROUP
            </p>
            <p className="text-[13px] text-[#C4BBAE]">
              A Music community driven by artists
            </p>
          </div>
        </div>
        <div className="text-left text-[13px] text-[#82A0AA] min-[900px]:text-right">
          <a
            href={SPACEBAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-2 inline-flex min-h-11 items-center gap-3.5 py-1 text-[13px] font-medium text-white hover:text-[#F5EFE6]"
          >
            <span>Powered by</span>
            <img
              src={SPACEBAR_LOGO.src}
              alt="SpaceBar"
              width={SPACEBAR_LOGO.width}
              height={SPACEBAR_LOGO.height}
              className="h-[30px] w-auto"
            />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          {showBuiltWith ? (
            <p>Built with Next.js · stored locally in your browser</p>
          ) : null}
          <SocialNav
            label="Footer social"
            className="min-[900px]:justify-end"
          />
          <p className="mt-1">© 2026 Earthlings Music Group</p>
        </div>
      </div>
    </footer>
  );
}
