import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import { ArrowUpRight } from "lucide-react";
import type { Link as LinkRow } from "@shared/schema";
import { api, useApi, useSite } from "@/lib/api";
import { Button, ErrorNote, Html, Input, Label, PageTitle, SectionTitle, Textarea } from "@/components/ui";

export default function About() {
  const site = useSite().data;
  const links = useApi<LinkRow[]>("/links");
  const { hash } = useLocation();
  useEffect(() => {
    if (hash && links.data) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, links.data]);

  return (
    <>
      <PageTitle sub="Lifelong Yankees fans with a pair of season tickets.">About us</PageTitle>
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-12">
          <Html html={site?.about_html} className="text-lg" />

          <section id="contact" className="scroll-mt-6 border-t-4 border-double border-navy pt-5">
            <h2 className="mb-1 text-3xl">Contact us</h2>
            <p className="mb-5 text-muted-foreground">
              Questions about tickets, or just want to talk Yankees? Send us a note
              {site?.contact_email && (
                <>
                  {" "}or email <a href={`mailto:${site.contact_email}`}>{site.contact_email}</a>
                </>
              )}
              {site?.phone && <> or call {site.phone}</>}.
            </p>
            <ContactForm />
          </section>
        </div>

        {links.data && links.data.length > 0 && (
          <aside id="press" className="scroll-mt-6 self-start">
            <SectionTitle>In the press</SectionTitle>
            <ul className="divide-y">
              {links.data.map((l) => (
                <li key={l.id}>
                  <a href={l.url} target="_blank" rel="noopener" className="group flex gap-3 py-4 text-ink no-underline hover:text-ink">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xl group-hover:text-steel">{l.title}</h3>
                      {l.description && <p className="mt-1 text-muted-foreground">{l.description}</p>}
                    </div>
                    <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted-foreground group-hover:text-steel" />
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </>
  );
}

function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<unknown>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setState("sending");
    setError(null);
    try {
      await api("/contact", { method: "POST", json: Object.fromEntries(new FormData(form)) });
      setState("sent");
      form.reset();
    } catch (err) {
      setError(err);
      setState("idle");
    }
  }

  if (state === "sent") return <p className="rounded-md border border-ok/30 bg-ok/10 px-4 py-3 text-ok" role="status">Thanks! Your message is on its way. We'll get back to you soon.</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="c-name">Name</Label>
          <Input id="c-name" name="name" required maxLength={100} autoComplete="name" />
        </div>
        <div>
          <Label htmlFor="c-email">Email</Label>
          <Input id="c-email" name="email" type="email" required maxLength={200} autoComplete="email" />
        </div>
      </div>
      <div>
        <Label htmlFor="c-phone">Phone (optional)</Label>
        <Input id="c-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" />
      </div>
      <div>
        <Label htmlFor="c-message">Message</Label>
        <Textarea id="c-message" name="message" required maxLength={5000} rows={5} />
      </div>
      {/* Hidden from people; bots fill it in. */}
      <div className="hidden" aria-hidden>
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {error ? <ErrorNote error={error} /> : null}
      <Button type="submit" size="lg" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</Button>
    </form>
  );
}
