import { useState, type FormEvent } from "react";
import { api, useSite } from "@/lib/api";
import { Button, Card, ErrorNote, Html, Input, Label, PageTitle, Textarea } from "@/components/ui";

export default function About() {
  const site = useSite().data;
  return (
    <>
      <PageTitle sub="Lifelong Yankees fans with a pair of season tickets.">About us</PageTitle>
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          <Html html={site?.about_html} className="text-lg" />
          <Card className="border-t-4 border-t-navy">
            <h2 className="mb-1 text-3xl">Contact us</h2>
            <p className="mb-5 text-muted-foreground">Questions about tickets, or just want to talk Yankees? Send us a note.</p>
            <ContactForm />
          </Card>
        </div>
        <aside className="space-y-4">
          <Card className="bg-paper">
            <h2 className="mb-2 text-2xl">Get in touch</h2>
            {site?.contact_email && <p><a href={`mailto:${site.contact_email}`}>{site.contact_email}</a></p>}
            {site?.phone && <p className="mt-1">{site.phone}</p>}
          </Card>
        </aside>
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
