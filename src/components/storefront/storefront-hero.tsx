import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Search, UtensilsCrossed } from "lucide-react";
import { money } from "@/lib/client-api";
import { matchesSearch } from "@/lib/search";
import type { StorefrontProduct } from "@/components/storefront/types";

export function StorefrontHero({ name, featured, catalog, search, onSearch }: { name: string; featured: StorefrontProduct[]; catalog: StorefrontProduct[]; search: string; onSearch: (value: string) => void }) {
  const hero = featured.find(product => product.imageUrl) ?? featured[0];
  const matches = catalog.filter(product => matchesSearch(search, product.name, product.description));
  return <section id="inicio" className="border-b border-neutral-200 bg-[#f7f5f0] px-5 pb-12 pt-28 dark:border-neutral-800 dark:bg-neutral-950 sm:px-8 sm:pb-20 lg:px-12">
    <div className="mx-auto grid max-w-[1440px] items-center gap-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
      <div className="max-w-2xl">
        <p className="mb-5 text-sm tracking-[0.15em] text-neutral-500 uppercase">{name} · Cocina peruana</p>
        <h1 className="text-5xl font-normal leading-[1.04] tracking-tight text-neutral-950 dark:text-white sm:text-6xl xl:text-7xl">El sabor del mar,<br /><span className="italic text-neutral-500">en cada encuentro.</span></h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">Descubre nuestra carta y disfruta tus platos favoritos, preparados al momento para compartir en el restaurante, recoger o recibir en casa.</p>
        <div className="mt-8 flex flex-wrap gap-3"><a href="#carta" className="inline-flex items-center gap-3 rounded-md bg-neutral-900 px-6 py-3 text-base text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900">Explorar la carta <ArrowRight size={17} /></a><Link href="/menu" className="inline-flex items-center gap-2 rounded-md border border-neutral-300 px-5 py-3 text-base dark:border-neutral-700">Pedir desde mi mesa <ArrowRight size={15} /></Link></div>
        <form className="mt-8" onSubmit={event => { event.preventDefault(); document.getElementById("carta")?.scrollIntoView({ behavior: "smooth" }); }}><label className="flex min-h-12 items-center gap-3 rounded-lg border border-neutral-300 bg-white px-4 focus-within:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900"><Search size={19} className="shrink-0 text-neutral-500" /><input aria-label="Buscar platos" value={search} onChange={event => onSearch(event.target.value)} placeholder="Buscar ceviche, arroz con mariscos…" className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none" /><button type="submit" className="text-sm font-medium text-neutral-600 hover:underline dark:text-neutral-300">Ver carta</button></label></form>
        {search && <div className="mt-2 rounded-lg bg-white p-2 dark:bg-neutral-900">{matches.slice(0, 5).map(product => <a key={product.id} href="#carta" className="flex justify-between gap-3 rounded p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"><span>{product.name}</span><strong>{money(product.price)}</strong></a>)}<a href="#carta" className="block p-2 text-sm underline">{matches.length ? `Ver ${matches.length} resultados en la carta` : "Sin coincidencias. Ver carta."}</a></div>}
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="relative aspect-[5/4] w-full">{hero?.imageUrl ? <Image src={hero.imageUrl} alt={hero.name} fill priority sizes="(max-width: 1024px) 100vw, 48vw" className="object-cover" /> : <div className="grid h-full place-items-center text-neutral-400"><UtensilsCrossed size={66} strokeWidth={0.8} /></div>}</div>
        {hero && <div className="flex items-center justify-between gap-4 bg-white px-5 py-4 dark:bg-neutral-900"><div><p className="text-xs uppercase tracking-wide text-neutral-500">De nuestra carta</p><h2 className="mt-1 text-xl font-medium">{hero.name}</h2></div><strong className="text-lg">{money(hero.price)}</strong></div>}
      </div>
    </div>
  </section>;
}
