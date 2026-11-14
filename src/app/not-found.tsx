
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="w-full px-6 md:px-12 py-6">
        <Link href="/" aria-label="Vendbaze home">
          <Image
            src="/vendbaze-logo.png"
            alt="Vendbaze"
            width={150}
            height={42}
            priority
            className="h-auto w-[130px] object-contain"
          />
        </Link>
      </header>

      {/* Main content */}
      <section className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-[560px] text-center">

          <h1 className="text-[64px] leading-[0.95] font-bold tracking-[-0.07em] text-[#171717] sm:text-[88px]">
            Lost your
            <br />
            way?
          </h1>

          <p className="mx-auto mt-6 max-w-[390px] text-[14px] leading-7 text-[#737373]">
            Looks like this page doesn't exist or may have been moved.
            Don't worry, there's plenty more to explore.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#df5c17]"
            >
              <ArrowLeft size={15} />
              Back home
            </Link>
          </div>

          <p className="mt-16 text-[12px] text-[#A3A3A3]">
            Need help?{" "}
            <a
              href="mailto:vendbaze@gmail.com"
              className="font-medium text-[#737373] underline underline-offset-4 hover:text-[#F26A21]"
            >
              Contact our team
            </a>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#F0F0F0] px-6 py-6 text-center">
        <p className="text-[12px] text-[#A3A3A3]">
          © {new Date().getFullYear()} Vendbaze. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
