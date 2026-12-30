"use client";

import { useState } from "react";

type AvatarSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-12 w-12 text-base",
};

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  const fallback = (email || "U").trim();
  return fallback.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  name,
  email,
  image,
  size = "md",
  className = "",
}: {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  size?: AvatarSize;
  className?: string;
}) {
  const normalizedImage = image?.trim() || "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(normalizedImage && failedSrc !== normalizedImage);
  const displayName = (name || email || "User").trim();
  const initials = getInitials(name, email);

  return (
    <span
      role="img"
      aria-label={`${displayName} avatar`}
      title={displayName}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-rose-100 bg-rose-600 font-bold leading-none text-white ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={normalizedImage}
          alt=""
          onError={() => setFailedSrc(normalizedImage)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}
