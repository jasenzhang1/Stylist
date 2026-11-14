"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "This week", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/radar", label: "Radar", icon: "M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M12 12l5-5M5.6 18.4a9 9 0 1 1 12.8 0M8.5 15.5a5 5 0 1 1 7 0" },
  { href: "/closet", label: "Closet", icon: "M12 3a2 2 0 0 0-2 2M12 5v3L3 15v2h18v-2l-9-7" },
  { href: "/inspo", label: "Inspo", icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { href: "/profile", label: "Profile", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export default function Nav() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      {/* tablet / desktop: top bar */}
      <header className="sticky top-0 z-20 hidden border-b border-line bg-bg/85 backdrop-blur md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-display text-2xl tracking-tight">
            Stylist
          </Link>
          <nav className="flex gap-1">
            {tabs.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  active(t.href) ? "bg-ink text-bg" : "text-muted hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {/* phone: brand bar + bottom tabs */}
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 px-4 py-3 backdrop-blur md:hidden">
        <span className="font-display text-xl">Stylist</span>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${
              active(t.href) ? "text-ink" : "text-muted"
            }`}
          >
            <Icon d={t.icon} />
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
