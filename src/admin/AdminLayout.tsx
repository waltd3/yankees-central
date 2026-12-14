import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import {
  Armchair,
  CalendarDays,
  CircleHelp,
  ExternalLink,
  FileText,
  Home,
  Inbox,
  Link2,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Settings,
  Clapperboard,
} from "lucide-react";
import { useApi } from "@/lib/api";
import { cx, ErrorNote } from "@/components/ui";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const NAV = [
  { to: "/admin", label: "Home", icon: Home, end: true },
  { to: "/admin/games", label: "Games & tickets", icon: CalendarDays },
  { to: "/admin/craigslist", label: "Craigslist ads", icon: Megaphone },
  { to: "/admin/seats", label: "Seats & photos", icon: Armchair },
  { to: "/admin/messages", label: "Messages", icon: Inbox },
  { to: "/admin/email-list", label: "Email list", icon: Mail },
  { to: "/admin/blog", label: "Blog", icon: FileText },
  { to: "/admin/videos", label: "Videos", icon: Clapperboard },
  { to: "/admin/quotes", label: "Quotes", icon: MessageSquareQuote },
  { to: "/admin/links", label: "Links", icon: Link2 },
  { to: "/admin/faq", label: "Stadium guide", icon: CircleHelp },
  { to: "/admin/settings", label: "Settings & text", icon: Settings },
];

function NavList({ onPick }: { onPick?: () => void }) {
  return (
    <ul className="space-y-0.5 p-3">
      {NAV.map((n) => (
        <li key={n.to}>
          <NavLink
            to={n.to}
            end={n.end}
            onClick={onPick}
            className={({ isActive }) =>
              cx(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-base no-underline",
                isActive ? "bg-navy font-semibold text-white hover:text-white" : "text-ink hover:bg-muted hover:text-navy",
              )
            }
          >
            <n.icon className="size-[1.15rem] shrink-0" />
            {n.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

export function AdminLayout() {
  const me = useApi<{ email: string }>("/admin/me");
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="pinstripe flex h-14 items-center justify-between gap-4 px-4 text-white">
        <div className="flex items-center gap-2">
          <button className="-ml-1 rounded p-1.5 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-6" />
          </button>
          <Link to="/admin" className="font-display text-xl font-semibold tracking-wide text-white no-underline hover:text-sky">
            Yankees Central <span className="font-medium text-white/60">Admin</span>
          </Link>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {me.data && <span className="hidden text-white/70 sm:inline">{me.data.email}</span>}
          <a href="/" target="_blank" className="inline-flex items-center gap-1 text-white/90 no-underline hover:text-white">
            View site <ExternalLink className="size-3.5" />
          </a>
          <a href="/cdn-cgi/access/logout" className="inline-flex items-center gap-1 text-white/90 no-underline hover:text-white">
            <LogOut className="size-3.5" /> Sign out
          </a>
        </div>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 bg-white p-0">
          <SheetTitle className="px-6 pt-5 font-display text-xl text-navy">Admin</SheetTitle>
          <nav aria-label="Admin">
            <NavList onPick={() => setOpen(false)} />
          </nav>
        </SheetContent>
      </Sheet>

      <div className="mx-auto flex max-w-7xl">
        <nav className="sticky top-0 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r bg-white md:block" aria-label="Admin">
          <NavList />
        </nav>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {me.error ? (
            <div className="mx-auto max-w-xl space-y-3">
              <ErrorNote error={me.error} />
              <p>
                The admin area needs you to sign in. Reload the page, or open <a href="/admin">/admin</a> again.
              </p>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}

export function AdminTitle({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-6 border-b pb-4">
      <h1 className="text-4xl">{children}</h1>
      {sub && <p className="mt-1 text-muted-foreground">{sub}</p>}
    </div>
  );
}
