
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type AuthMode = "login" | "signup" | "forgot" | "reset";

type AuthLayoutProps = {
  children: ReactNode;
  mode: AuthMode;
};

const content: Record<
  AuthMode,
  {
    prompt: string;
    link: string;
    href: string;
    headline: string;
    description: string;
  }
> = {
  login: {
    prompt: "Don’t have an account?",
    link: "Register",
    href: "/sign-up",
    headline: "Built for where your business is going.",
    description:
      "Whether you're just getting started or expanding your reach, Vendbaze gives you the tools to take your business further.",
  },
  signup: {
    prompt: "Already have an account?",
    link: "Login",
    href: "/login",
    headline: "Everything you need to grow your business.",
    description:
      "Bring your products online, reach more customers and manage your business with Vendbaze.",
  },
  forgot: {
    prompt: "Remember your password?",
    link: "Login",
    href: "/login",
    headline: "Getting back to business starts here.",
    description:
      "Your business is waiting. Recover access to your Vendbaze account and pick up right where you left off.",
  },
  reset: {
    prompt: "Remember your password?",
    link: "Login",
    href: "/login",
    headline: "A fresh start for your business.",
    description:
      "Secure your account and get back to managing, growing and taking your business further with Vendbaze.",
  },
};

export default function AuthLayout({
  children,
  mode,
}: AuthLayoutProps) {
  const page = content[mode];

  return (
    <main className="grid h-dvh w-full grid-cols-1 overflow-hidden bg-white p-0 lg:grid-cols-[42.3%_57.7%] lg:gap-0 lg:p-[14px]">
      {/* Form section */}
      <section className="flex h-full min-h-0 flex-col overflow-y-auto px-6 py-6 sm:px-8 lg:overflow-hidden lg:px-9 lg:py-2">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <Link href="/" aria-label="Vendbaze home">
            <Image
              src="/vendbaze-logo.png"
              alt="Vendbaze"
              width={160}
              height={44}
              priority
              className="h-auto w-[126px]"
            />
          </Link>

          <div className="flex shrink-0 items-center gap-2.5 text-xs">
            <span className="hidden text-right text-[#626262] sm:inline">
              {page.prompt}
            </span>

            <Link
              href={page.href}
              className="rounded-[7px] border border-[#bdbdbd] px-2.5 py-1.5 font-semibold text-[#171717] transition hover:border-[#F75221] hover:text-[#F75221]"
            >
              {page.link}
            </Link>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 items-center justify-center py-6 lg:py-3">
          <div className="w-full max-w-[326px]">{children}</div>
        </div>

        <footer className="flex shrink-0 flex-col items-center justify-between gap-2 pb-1 text-[11px] text-[#666666] sm:flex-row">
          <p>2026 Vendbaze. All rights reserved.</p>

          <div className="flex items-center gap-2.5">
            <span>Terms of Service</span>
            <span>Privacy</span>
          </div>
        </footer>
      </section>

      {/* Desktop hero */}
      <aside className="relative hidden h-full min-h-0 overflow-hidden rounded-[16px] bg-[#29231e] lg:block">
        <Image
          src="/hero1.webp"
          alt="A business owner in his clothing store"
          fill
          priority
          sizes="58vw"
          className="object-cover object-center"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/15 to-black/80" />

        <div className="absolute inset-x-0 bottom-0 px-8 pb-11 pt-20 text-white xl:px-11 xl:pb-12">
          <div className="mx-auto max-w-[496px]">
            <h2 className="text-xl font-bold leading-tight tracking-[-0.04em] xl:text-[24px]">
              {page.headline}
            </h2>

            <p className="mt-2.5 max-w-[472px] text-xs leading-relaxed text-white/75">
              {page.description}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile hero */}
      <div className="relative mx-4 mb-4 h-[224px] shrink-0 overflow-hidden rounded-xl bg-[#29231e] lg:hidden">
        <Image
          src="/hero1.webp"
          alt="A business owner in his clothing store"
          fill
          sizes="100vw"
          className="object-cover object-center"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/80" />

        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <h2 className="text-base font-bold leading-tight">
            {page.headline}
          </h2>

          <p className="mt-2 text-[11px] leading-relaxed text-white/75">
            {page.description}
          </p>
        </div>
      </div>
    </main>
  );
}
