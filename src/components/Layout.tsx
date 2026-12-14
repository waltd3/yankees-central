import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { useSite } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";

const NAV = [
  { to: "/tickets", label: "Tickets" },
  { to: "/seats", label: "Our seats" },
  { to: "/stadium", label: "Stadium guide" },
  { to: "/videos", label: "Videos" },
  { to: "/quotes", label: "Quotes" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
];

const navText = "font-display text-[1.05rem] font-semibold uppercase tracking-[0.06em] no-underline";

export function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const site = useSite().data;
  useEffect(() => {
    setOpen(false);
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className="bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
          <Link to="/" className="flex shrink-0 items-center" aria-label="Yankees Central home">
            <img src="/images/logos/YS-2.png" alt="Yankees Central" className="h-16 w-auto sm:h-20" width={612} height={259} />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    className={({ isActive }) =>
                      cn(
                        navText,
                        "relative block px-2.5 py-2 text-navy hover:text-stitch xl:px-3",
                        isActive && "after:absolute after:inset-x-2.5 after:-bottom-0.5 after:h-0.5 after:bg-stitch xl:after:inset-x-3",
                      )
                    }
                  >
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button className="-mr-2 inline-flex items-center gap-1.5 rounded-md p-2 text-navy lg:hidden" aria-label="Open menu">
                <Menu className="size-7" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-white">
              <SheetHeader>
                <SheetTitle className="text-2xl text-navy">Menu</SheetTitle>
              </SheetHeader>
              <nav aria-label="Main">
                <ul className="px-2">
                  <li>
                    <NavLink to="/" end className={({ isActive }) => cn(navText, "block rounded-sm px-3 py-3 text-xl text-navy", isActive ? "bg-muted" : "hover:bg-muted")}>
                      Home
                    </NavLink>
                  </li>
                  {NAV.map((n) => (
                    <li key={n.to}>
                      <NavLink
                        to={n.to}
                        className={({ isActive }) =>
                          cn(navText, "block rounded-sm px-3 py-3 text-xl text-navy", isActive ? "bg-muted" : "hover:bg-muted")
                        }
                      >
                        {n.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <div className="h-1 bg-navy" aria-hidden />

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:py-12">
        <Outlet />
      </main>

      <div className="frieze frieze-up mt-12" aria-hidden />
      <footer className="pinstripe text-white/80">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="font-serif text-2xl font-bold text-white">Yankees Central</p>
            <p className="mt-1 italic">{site?.tagline || "DJ walks on water, Mo is Mo, and winning is everything."}</p>
            <Link to="/tickets" className="mt-4 inline-block font-semibold text-white underline decoration-white/40 hover:text-sky">
              See the games we have tickets for
            </Link>
          </div>
          <div>
            <p className={cn(navText, "text-white")}>Get in touch</p>
            {site?.contact_email && (
              <a className="mt-2 block text-sky hover:text-white" href={`mailto:${site.contact_email}`}>
                {site.contact_email}
              </a>
            )}
            {site?.phone && <p className="mt-1">{site.phone}</p>}
            <Link to="/about#contact" className="mt-1 block text-sky hover:text-white">
              Send us a message
            </Link>
          </div>
          <div>
            <p className={cn(navText, "text-white")}>Follow along</p>
            <div className="mt-2 flex flex-col gap-1">
              {site?.youtube_url && <a className="text-sky hover:text-white" href={site.youtube_url} rel="noopener" target="_blank">YouTube</a>}
              {site?.twitter_url && <a className="text-sky hover:text-white" href={site.twitter_url} rel="noopener" target="_blank">X / Twitter</a>}
              {site?.facebook_url && <a className="text-sky hover:text-white" href={site.facebook_url} rel="noopener" target="_blank">Facebook</a>}
              <Link to="/about#press" className="text-sky hover:text-white">In the press</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/15 py-4 text-center text-sm text-white/60">
          © {new Date().getFullYear()} Yankees Central. Not affiliated with the New York Yankees or Major League Baseball.
        </div>
      </footer>
    </div>
  );
}
