export const LANDING_TITLE = "Earthlings Music";

export const LANDING_DESCRIPTION =
  "Artists, fans and collectors making music together, with tools built around the people who make it.";

export const DISCORD_URL = "https://discord.gg/earthlingsmusicgroup";
export const GITHUB_URL = "https://github.com/EarthlingsMusicGroup";
export const HQ_URL = "/hq";
export const SPACEBAR_URL = "https://www.spacebar.music";
export const X_URL = "https://x.com/musicearthlings";
export const INSTAGRAM_URL = "https://www.instagram.com/earthlingsmusic/";

export const E_LOGO = {
  src: "/brand/e-white.png",
  width: 561,
  height: 640,
} as const;

export const SPACEBAR_LOGO = {
  src: "/brand/spacebar-white.png",
  width: 1400,
  height: 259,
} as const;

export const HERO_CARDS = [
  {
    src: "/landing/char01.jpg",
    name: 'Jay "Buckets" Hydes',
    title: "Janitor",
    className:
      "left-0 top-[50px] w-[150px] -rotate-[8deg] min-[900px]:top-[70px] min-[900px]:w-[270px]",
  },
  {
    src: "/landing/char06.jpg",
    name: 'SpaceBar "S.B."',
    title: "Founder",
    className:
      "left-[90px] top-0 z-[2] w-[170px] min-[900px]:left-[160px] min-[900px]:w-[320px]",
  },
  {
    src: "/landing/char09.jpg",
    name: 'Agent "Agent E" Elway',
    title: "Head of Security",
    className:
      "left-[200px] top-[70px] w-[150px] rotate-[8deg] min-[900px]:left-[350px] min-[900px]:top-[100px] min-[900px]:w-[270px]",
  },
] as const;

export const CREW = [
  {
    src: "/landing/char06.jpg",
    name: 'SpaceBar "S.B."',
    title: "Founder",
  },
  {
    src: "/landing/char17.jpg",
    name: "FAZE.ONE",
    title: "Founder",
  },
  {
    src: "/landing/char13.jpg",
    name: "Rico",
    title: "Head of IT",
  },
  {
    src: "/landing/char07.jpg",
    name: 'Louie "Nibbles" Cruton',
    title: "SVP of System Design",
  },
  {
    src: "/landing/char09.jpg",
    name: 'Agent "Agent E" Elway',
    title: "Head of Security",
  },
  {
    src: "/landing/char12.jpg",
    name: 'Elroy "Figgs" Figgleton',
    title: "Head of Accounting",
  },
] as const;

export const PILLARS = [
  {
    index: "01",
    title: "Artists first",
    body: "Release tools and support designed around the people making the music.",
    swatch: "bg-[#F4A63A]",
  },
  {
    index: "02",
    title: "Fans & collectors",
    body: "Characters, collectibles and a community that grows with every release.",
    swatch: "bg-[#E8552B]",
  },
  {
    index: "03",
    title: "Powered by SpaceBar.Music",
    body: "Open, practical tools powered by the team behind SpaceBar.Music.",
    swatch: "bg-[#2BB3A8]",
  },
] as const;

export const HQ_HIGHLIGHTS = [
  {
    title: "Listen & Watch Together",
    body: "Catch music, premieres, and sessions with the crew.",
  },
  {
    title: "Explore the Rooms",
    body: "Hang out across spaces built around the Earthlings universe and characters.",
  },
  {
    title: "Opening in Waves",
    body: "HQ is in invite-only closed beta right now. Jump into Discord to get on the list.",
  },
] as const;

export const HQ_ROOMS = [
  {
    name: "Lounge",
    detail: "Drop in and listen",
    swatch: "bg-[#F4A63A]",
  },
  {
    name: "Theater",
    detail: "Premieres and sessions",
    swatch: "bg-[#E8552B]",
  },
  {
    name: "Live BoomBox",
    detail: "Music with the crew",
    swatch: "bg-[#2BB3A8]",
  },
  {
    name: "Crew Hangouts",
    detail: "Rooms around the universe",
    swatch: "bg-[#F4A63A]",
  },
] as const;

export const NAV_LINKS = [
  { href: "/#about", label: "About" },
  { href: "/#crew", label: "The Crew" },
  { href: "/collections", label: "Collections" },
  { href: "/#hq", label: "Earthlings HQ" },
  { href: "/#community", label: "Community" },
] as const;

/**
 * Afterlife OG counts, checked against the collection inventory.
 * 210 pieces are in collectors' hands, 165 are still buried, 375 total.
 * Tiers among those 210: Common 177, Earthling 19, OG 12, XRP 2.
 * Four other Common pieces are not in collectors' hands, so they are
 * not part of this breakdown.
 * The instrumental companion shows 211 of 375.
 */
export const AFTERLIFE_TOTAL = 375;
export const AFTERLIFE_UNEARTHED = 210;
export const AFTERLIFE_BURIED = 165;

export const AFTERLIFE_CREDIT =
  "Earthlings Music – “Afterlife OG” feat. Eminem & Dope Knife";

export const XRP_CAFE_ART_URL = "https://xrp.cafe/collection/afterlifeog";
export const XRP_CAFE_INSTRUMENTAL_URL =
  "https://xrp.cafe/collection/afterlifeoginstrumental";

export const AFTERLIFE_THUMBS = [
  { token: "343", src: "/landing/afterlife/sleeve-343.webp" },
  { token: "152", src: "/landing/afterlife/sleeve-152.webp" },
  { token: "177", src: "/landing/afterlife/sleeve-177.webp" },
  { token: "034", src: "/landing/afterlife/sleeve-034.webp" },
  { token: "341", src: "/landing/afterlife/sleeve-341.webp" },
  { token: "323", src: "/landing/afterlife/sleeve-323.webp" },
] as const;

export const AFTERLIFE_TIERS = [
  {
    id: "common",
    label: "Common",
    count: 177,
    src: "/landing/afterlife/sleeve-341.webp",
    token: "341",
  },
  {
    id: "earthling",
    label: "Earthling",
    count: 19,
    src: "/landing/afterlife/sleeve-323.webp",
    token: "323",
  },
  {
    id: "og",
    label: "OG",
    count: 12,
    src: "/landing/afterlife/sleeve-152.webp",
    token: "152",
  },
  {
    id: "xrp",
    label: "XRP",
    count: 2,
    src: "/landing/afterlife/sleeve-272.webp",
    token: "272",
  },
] as const;

export const AFTERLIFE_INSTRUMENTAL = {
  name: "Afterlife OG: The Instrumental",
  pieces: 211,
  total: AFTERLIFE_TOTAL,
  src: "/landing/afterlife/instrumental-343.webp",
  width: 640,
  height: 640,
} as const;

if (process.env.NODE_ENV !== "production") {
  const afterlifeTierSum = AFTERLIFE_TIERS.reduce((sum, tier) => sum + tier.count, 0);
  if (afterlifeTierSum !== AFTERLIFE_UNEARTHED) {
    console.warn("Afterlife tier counts do not add up to the unearthed total.");
  }
}

export const SOCIAL_LINKS = [
  { href: X_URL, label: "X" },
  { href: INSTAGRAM_URL, label: "Instagram" },
] as const;
