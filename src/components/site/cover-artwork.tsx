import { cn } from "@/lib/utils";

export function CoverArtwork({
  src,
  ratio = "aspect-[16/10]",
  className,
  priority = false,
}: {
  src: string | null;
  ratio?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("artwork-frame min-w-0", className)} aria-hidden="true">
      <div className={cn("artwork-image w-full", ratio)}>
        {src && (
          <img
            src={src}
            alt=""
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>
    </div>
  );
}
