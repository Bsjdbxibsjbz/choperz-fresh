import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Drumstick, Fish } from "lucide-react";

const quickLinks = [
  { label: "Fresh fish", href: "/products?category=fish" },
  { label: "Prawns", href: "/products?category=prawns" },
  { label: "Crabs", href: "/products?category=crab" },
  { label: "Chicken", href: "/products?category=chicken" },
];

export function CategoryShowcase() {
  return (
    <section className="bg-[#F6F3EA] px-4 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-28">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#168477]">Explore our collection</p>
            <h2 className="mt-3 max-w-xl font-[family-name:var(--font-manrope)] text-3xl font-extrabold tracking-[-0.055em] text-[#102D38] sm:mt-4 sm:text-4xl lg:text-5xl">Something fresh for every table.</h2>
            <p className="mt-3 text-sm leading-6 text-[#60717A] sm:leading-7">Explore our seafood and chicken collections.</p>
          </div>
          <Link href="/products" className="inline-flex min-h-10 items-center gap-2 text-xs font-bold text-[#168477] hover:text-[#102D38]">Shop all products <ArrowUpRight className="size-4" /></Link>
        </div>

        <div className="mt-7 grid gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-2">
          <Link href="/products?category=seafood" className="group relative isolate min-h-[300px] overflow-hidden rounded-[22px] bg-[#102D38] sm:min-h-[420px] sm:rounded-[28px]">
            <Image src="/images/storefront/fish-market.jpg" alt="Fresh seafood selection" fill sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#081A21]/95 via-[#102D38]/25 to-transparent" />
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/25 bg-[#102D38]/55 px-3 py-2 text-[9px] font-semibold tracking-[0.12em] text-white backdrop-blur-md sm:left-7 sm:top-7 sm:px-4 sm:text-xs"><Fish className="size-3.5" /> THE COASTAL COLLECTION</div>
            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-9">
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#8FB8A9] sm:text-[10px]">Fresh from the ocean</p>
              <h3 className="mt-2 font-[family-name:var(--font-manrope)] text-4xl font-extrabold tracking-[-0.06em] text-white sm:mt-3 sm:text-5xl">Seafood.</h3>
              <p className="mt-2 max-w-sm text-xs leading-6 text-white/80 sm:mt-3 sm:text-sm sm:leading-7">Discover fish, prawns and crabs for your next coastal meal.</p>
              <span className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#168477] px-5 text-xs font-bold text-white transition-colors group-hover:bg-[#1A9584] sm:mt-6 sm:min-h-11 sm:px-6">Explore seafood <ArrowUpRight className="size-4" /></span>
            </div>
          </Link>

          <Link href="/products?category=chicken" className="group relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[22px] bg-[#102D38] p-5 sm:min-h-[420px] sm:rounded-[28px] sm:p-9">
            <div aria-hidden="true" className="absolute -right-16 top-10 size-80 rounded-full bg-[#168477]/20 blur-3xl transition-all duration-700 group-hover:bg-[#168477]/35" />
            <div aria-hidden="true" className="absolute -bottom-36 -right-20 size-96 rounded-full border border-[#8FB8A9]/20" />
            <div className="relative z-10 flex items-center justify-between">
              <span className="flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-2 text-[9px] font-semibold tracking-[0.12em] text-[#DCECE5] sm:px-4 sm:text-xs"><Drumstick className="size-3.5" /> CHICKEN COLLECTION</span>
              <ArrowUpRight className="size-5 text-[#8FB8A9] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
            </div>
            <div className="relative z-10 my-5 flex flex-1 items-center justify-center">
              <div className="flex size-32 items-center justify-center rounded-full border border-[#8FB8A9]/20 bg-[#168477]/15 shadow-2xl shadow-black/20 sm:size-52">
                <div className="flex size-24 items-center justify-center rounded-full bg-[#DCECE5] text-[#102D38] transition-transform duration-500 group-hover:rotate-[-12deg] group-hover:scale-110 sm:size-36"><Drumstick className="size-14 sm:size-20" strokeWidth={1.2} /></div>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#8FB8A9] sm:text-[10px]">Everyday favourites</p>
              <h3 className="mt-2 font-[family-name:var(--font-manrope)] text-4xl font-extrabold tracking-[-0.06em] text-white sm:mt-3 sm:text-5xl">Chicken.</h3>
              <p className="mt-2 max-w-sm text-xs leading-6 text-white/80 sm:mt-3 sm:text-sm sm:leading-7">Explore chicken strips, wings and lollipops.</p>
              <span className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#F6F3EA] px-5 text-xs font-bold text-[#102D38] transition-colors group-hover:bg-[#DCECE5] sm:mt-6 sm:min-h-11 sm:px-6">Explore chicken <ArrowUpRight className="size-4" /></span>
            </div>
          </Link>
        </div>

        <nav aria-label="Quick product categories" className="mt-6 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-7 sm:flex-wrap sm:overflow-visible">
          {quickLinks.map((item) => <Link key={item.label} href={item.href} className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-[#D8E1DC] bg-white px-4 text-xs font-semibold text-[#102D38] transition-colors hover:border-[#168477] hover:text-[#168477]">{item.label}</Link>)}
        </nav>
      </div>
    </section>
  );
}
