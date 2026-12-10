const FAN = {
  src: "/landing/afterlife/record-fan.webp",
  width: 1320,
  height: 1096,
  alt: "Afterlife OG records #341, #323, and #177. Shrink-wrapped jackets with the vinyl slid out.",
} as const;

export function RecordFan({
  priority = false,
  className = "",
}: {
  priority?: boolean;
  className?: string;
}) {
  return (
    <img
      src={FAN.src}
      alt={FAN.alt}
      width={FAN.width}
      height={FAN.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`h-auto w-full drop-shadow-[0_22px_28px_rgba(0,0,0,0.5)] ${className}`}
    />
  );
}
