import Image from "next/image";

export function ProfileAvatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase()).join("");
  return <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-neutral-200 bg-neutral-100 font-semibold text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" style={{ width: size, height: size, fontSize: size / 3 }}>{url?.startsWith("https://res.cloudinary.com/") ? <Image src={url} alt={`Foto de ${name}`} fill sizes={`${size}px`} className="object-cover" /> : initials || "?"}</span>;
}
