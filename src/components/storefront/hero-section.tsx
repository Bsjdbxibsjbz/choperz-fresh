"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Fish, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-[#102D38] text-[#F6F3EA]">
      <div className="mx-auto grid max-w-[1440px] lg:min-h-[650px] lg:grid-cols-[0.92fr_1.08fr]">
        <div className="relative order-2 z-10 flex flex-col justify-center px-5 pb-12 pt-8 sm:px-8 sm:pb-16 lg:order-1 lg:px-14 lg:py-24 xl:px-20">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="mb-5 flex items-center gap-3 sm:mb-7">
            <span className="flex size-9 items-center justify-center rounded-full border border-[#168477]/50 bg-[#168477]/15">
              <Fish className="size-[17px] text-[#7EC6B2]" />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B1C3C2] sm:text-xs">Fresh from the coast</span>
          </motion.div>

          <motion.h1 id="hero-heading" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }} className="max-w-[650px] font-[family-name:var(--font-manrope)] text-[clamp(2.65rem,7vw,5.7rem)] font-extrabold leading-[0.99] tracking-[-0.065em]">
            The ocean&apos;s finest.
            <span className="mt-2 block text-[#8FB8A9]">At your table.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.18 }} className="mt-5 max-w-[440px] text-sm leading-7 text-[#D0DEDA] sm:mt-7 sm:text-base sm:leading-8">
            Discover thoughtfully selected fish, prawns and crabs. Your favourite coastal flavours, brought closer to home.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.28 }} className="mt-7 flex flex-col gap-3 min-[420px]:flex-row sm:mt-9">
            <Link href="/products" className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#168477] px-7 text-sm font-bold text-white shadow-lg shadow-black/10 transition-all hover:-translate-y-0.5 hover:bg-[#1A9584] sm:min-h-14">
              Explore seafood <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a href="#our-promise" className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 px-6 text-sm font-semibold text-[#F6F3EA] transition-colors hover:border-[#8FB8A9] hover:bg-white/5 sm:min-h-14">
              Discover our promise
            </a>
          </motion.div>

          <div className="mt-8 flex items-center gap-3 sm:mt-12">
            <span className="flex -space-x-2"><i className="size-2 rounded-full bg-[#168477]" /><i className="size-2 rounded-full bg-[#8FB8A9]" /><i className="size-2 rounded-full bg-[#E58B62]" /></span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#A9BEC0] sm:text-[10px]">A fresher way to enjoy seafood</span>
          </div>
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="relative order-1 h-[250px] overflow-hidden sm:h-[360px] lg:order-2 lg:h-full lg:min-h-[650px]">
          <Image src="/images/storefront/hero-seafood.jpg" alt="Fresh seafood arranged for a coastal meal" fill priority sizes="(max-width: 1023px) 100vw, 54vw" className="object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102D38]/75 via-[#102D38]/10 to-[#102D38]/10 lg:bg-gradient-to-r lg:from-[#102D38]/35 lg:via-transparent lg:to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 sm:bottom-7 sm:left-7 sm:right-7">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/20 bg-[#102D38]/65 p-3 text-white shadow-xl backdrop-blur-xl sm:gap-3 sm:rounded-2xl sm:p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#168477] sm:size-10"><Sparkles className="size-4 sm:size-5" /></span>
              <div><p className="text-xs font-bold sm:text-sm">Selected with care</p><p className="mt-0.5 text-[10px] text-white/75 sm:mt-1 sm:text-[11px]">Every detail matters</p></div>
            </div>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-white/75 sm:block">CHOPERZ FRESH · EST. 2026</span>
          </div>
        </motion.div>
      </div>
      <div className="h-1 w-full bg-gradient-to-r from-[#102D38] via-[#168477] to-[#E58B62]" />
    </section>
  );
}
