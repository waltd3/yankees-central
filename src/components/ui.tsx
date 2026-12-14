// The site's own building blocks, on top of the shadcn/ui primitives in ./ui/.
// Pages import from here so the look can change in one place.
import { forwardRef, useEffect, type ButtonHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Link } from "react-router";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button as UiButton } from "./ui/button";
import { Card as UiCard } from "./ui/card";
import { Badge } from "./ui/badge";
import { Alert, AlertDescription } from "./ui/alert";

export { Input } from "./ui/input";
export { Textarea } from "./ui/textarea";

export const cx = cn;

type Variant = "primary" | "secondary" | "danger" | "ghost";
const VARIANT = { primary: "default", secondary: "outline", danger: "destructive", ghost: "ghost" } as const;
const SIZE = { sm: "sm", md: "default", lg: "lg" } as const;

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "md" | "lg" | "sm" }
>(function Button({ variant = "primary", size = "md", ...p }, ref) {
  return <UiButton ref={ref} variant={VARIANT[variant]} size={SIZE[size]} {...p} />;
});

export function ButtonLink({
  to,
  children,
  variant = "primary",
  size = "md",
  className,
}: { to: string; children: ReactNode; variant?: Variant; size?: "md" | "lg" | "sm"; className?: string }) {
  return (
    <UiButton
      asChild
      variant={VARIANT[variant]}
      size={SIZE[size]}
      className={cn("no-underline", variant === "primary" ? "text-white hover:text-white" : "text-navy hover:text-navy", className)}
    >
      <Link to={to}>{children}</Link>
    </UiButton>
  );
}

/** Native select styled like the inputs: on phones it opens the system picker. */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...p }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "yc-select h-10 w-full appearance-none rounded-lg border border-input bg-white py-1.5 pr-9 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      {...p}
    />
  );
});

export function Label({ children, help, htmlFor }: { children: ReactNode; help?: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block">
      <span className="font-semibold text-navy">{children}</span>
      {help && <span className="block text-sm text-muted-foreground">{help}</span>}
    </label>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <UiCard className={cn("gap-0 rounded-sm border p-5 text-base shadow-none ring-0", className)}>{children}</UiCard>;
}

/** Sets the browser tab title ("Tickets · Yankees Central"). */
export function useDocTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · Yankees Central` : "Yankees Central · Our own Yankees season tickets";
  }, [title]);
}

/** Page heading with an optional line under it and a double rule, like a program. */
export function PageTitle({ children, sub, eyebrow }: { children: ReactNode; sub?: ReactNode; eyebrow?: ReactNode }) {
  useDocTitle(typeof children === "string" ? children : undefined);
  return (
    <div className="mb-10 border-b-4 border-double border-navy pb-5">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="text-4xl sm:text-[3.25rem]">{children}</h1>
      {sub && <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{sub}</p>}
    </div>
  );
}

/** Section heading used inside a page. */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 border-b border-border pb-2">
      <h2 className="text-2xl sm:text-3xl">{children}</h2>
      {action && <div className="shrink-0 text-base">{action}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <p className="py-6 text-muted-foreground italic" role="status">
      Loading…
    </p>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  return (
    <Alert variant="destructive" className="border-sold/30 bg-sold/5 text-base">
      <AlertCircle />
      <AlertDescription className="text-sold">{error instanceof Error ? error.message : "Something went wrong."}</AlertDescription>
    </Alert>
  );
}

export function Html({ html, className }: { html?: string | null; className?: string }) {
  if (!html) return null;
  return <div className={cn("prose-yc", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

const STATUS: Record<string, { label: string; className: string }> = {
  available: { label: "For sale", className: "bg-ok/10 text-ok" },
  pending: { label: "On hold", className: "bg-pending/10 text-pending" },
  sold: { label: "Sold", className: "bg-sold/10 text-sold" },
  hidden: { label: "Hidden", className: "bg-mist text-muted-foreground" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status];
  return <Badge className={cn("rounded-full", s?.className)}>{s?.label ?? status}</Badge>;
}
