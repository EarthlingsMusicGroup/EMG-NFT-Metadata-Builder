import { CREW, E_LOGO, HQ_ROOMS } from "@/components/landing/content";

const hangoutCrew = CREW.slice(0, 4);

export function HqPreview() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute -inset-10 bg-[radial-gradient(closest-side,rgba(244,166,58,0.28),transparent)]"
      />
      <div className="relative overflow-hidden rounded-[14px] border border-[#34353B] bg-[#0E0F11] shadow-[0_40px_80px_rgba(0,0,0,0.6)]">
        <div className="flex h-9 items-center gap-[7px] bg-[#202126] px-3.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#44464D]" />
          <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#44464D]" />
          <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#44464D]" />
          <span className="ml-3.5 flex h-[22px] min-w-0 flex-1 items-center truncate rounded-md bg-[#14151A] pl-3 text-[11px] text-[#8D8A84]">
            earthlingsmusic.com/hq
          </span>
        </div>

        <div className="relative bg-[#17140F]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_70%_at_78%_18%,rgba(244,166,58,0.38),transparent_62%),radial-gradient(70%_60%_at_12%_88%,rgba(43,179,168,0.28),transparent_64%),linear-gradient(180deg,#1C1812_0%,#141210_100%)]"
          />

          <div className="relative flex flex-col gap-3 p-3 min-[900px]:gap-3.5 min-[900px]:p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={E_LOGO.src}
                  alt=""
                  width={E_LOGO.width}
                  height={E_LOGO.height}
                  className="h-7 w-auto"
                />
                <div className="min-w-0">
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5EFE6]">
                    Earthlings HQ
                  </p>
                  <p className="truncate text-[11px] text-[#C4BBAE]">
                    Hang out with the crew
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-md border border-[#F4A63A]/40 bg-[#F4A63A]/15 px-2 py-1 font-display text-[9px] font-bold uppercase tracking-[0.12em] text-[#F4A63A]">
                Invite-only beta
              </span>
            </div>

            <div className="grid gap-2.5 min-[640px]:grid-cols-[0.92fr_1.08fr]">
              <div className="flex flex-col rounded-[12px] border border-white/10 bg-[#121315]/80 p-3">
                <p className="mb-2.5 font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4A63A]">
                  Now in the Lounge
                </p>
                <ul className="mb-3 flex items-end gap-1.5" aria-label="Crew in the Lounge">
                  {hangoutCrew.map((character, index) => (
                    <li key={character.src}>
                      <img
                        src={character.src}
                        alt=""
                        width={864}
                        height={1080}
                        className={`rounded-lg border border-white/15 object-cover ${
                          index === 1
                            ? "h-16 w-12 min-[900px]:h-[4.75rem] min-[900px]:w-14"
                            : "h-14 w-11 min-[900px]:h-16 min-[900px]:w-12"
                        }`}
                      />
                    </li>
                  ))}
                </ul>
                <p className="text-[12px] leading-snug text-[#E9E1D4]">
                  Four crew members hanging out, with more dropping in.
                </p>
              </div>

              <ul className="grid grid-cols-2 gap-2">
                {HQ_ROOMS.map((room) => (
                  <li
                    key={room.name}
                    className="flex min-h-[92px] flex-col justify-between rounded-[12px] border border-white/10 bg-[#1C1D21]/90 p-2.5 min-[900px]:min-h-[108px] min-[900px]:p-3"
                  >
                    <span
                      aria-hidden
                      className={`h-2 w-8 rounded-full ${room.swatch}`}
                    />
                    <span>
                      <span className="block font-display text-[12px] font-bold leading-tight text-[#F5EFE6]">
                        {room.name}
                      </span>
                      <span className="mt-1 block text-[11px] leading-snug text-[#C4BBAE]">
                        {room.detail}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
