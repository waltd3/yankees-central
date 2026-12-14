import { useEffect, useState } from "react";
import { formatDate } from "@shared/dates";
import { SETTINGS, type Field, type Message, type Seat, type Settings as SettingsT, type Subscriber } from "@shared/schema";
import { api, useApi } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Card, cx, ErrorNote, Loading, Select, Label } from "@/components/ui";
import { AdminTitle } from "./AdminLayout";
import { ResourceEditor } from "./ResourceEditor";
import { FieldInput } from "./FieldInput";
import { useRowMutations, useRows, type Row } from "./adminApi";

const clip = (s: unknown, n = 90) => {
  const t = String(s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
};

export function SeatsAdmin() {
  const seats = useRows<Seat>("seats");
  const [seatId, setSeatId] = useState<number | null>(null);
  const current = seatId ?? seats.data?.[0]?.id ?? null;
  return (
    <>
      <AdminTitle sub="Your seat location and the photos buyers see on each game page.">Seats & photos</AdminTitle>
      <ResourceEditor
        resource="seats"
        noun="set of seats"
        fields={[
          { name: "section", label: "Section", type: "text", required: true },
          { name: "row", label: "Row", type: "text", required: true },
          { name: "seat_numbers", label: "Seat numbers", type: "text", required: true, help: "Like 1-2" },
          { name: "description", label: "Description", type: "textarea", help: "Shown on every game page, e.g. On the aisle, under the overhang, behind home plate." },
        ]}
        columns={[
          { label: "Seats", render: (r) => <b className="text-navy">Section {String(r.section)}, Row {String(r.row)}, Seats {String(r.seat_numbers)}</b> },
          { label: "Description", render: (r) => clip(r.description) },
        ]}
      />
      {current && (
        <div className="mt-10">
          <div className="mb-4 flex flex-wrap items-end gap-4">
            <h2 className="text-2xl">Photos</h2>
            {(seats.data?.length ?? 0) > 1 && (
              <div>
                <Label htmlFor="photo-seat">For seats</Label>
                <Select id="photo-seat" value={current} onChange={(e) => setSeatId(Number(e.target.value))}>
                  {seats.data!.map((s) => <option key={s.id} value={s.id}>Sec {s.section}, Row {s.row}</option>)}
                </Select>
              </div>
            )}
          </div>
          <ResourceEditor
            resource="seat_photos"
            noun="photo"
            sortable
            filter={(r) => r.seat_id === current}
            fixed={{ seat_id: current }}
            fields={[
              { name: "url", label: "Photo", type: "image", required: true },
              { name: "caption", label: "Caption (optional)", type: "text" },
            ]}
            columns={[
              { label: "Photo", render: (r) => <img src={String(r.url)} alt="" className="h-20 w-28 rounded object-cover" /> },
              { label: "Caption", render: (r) => String(r.caption ?? "") },
            ]}
          />
        </div>
      )}
    </>
  );
}

export function VideosAdmin() {
  return (
    <>
      <AdminTitle sub="Paste a YouTube link to add a video. The starred one shows on the home page.">Videos</AdminTitle>
      <ResourceEditor
        resource="videos"
        noun="video"
        sortable
        fields={[
          { name: "youtube_id", label: "YouTube link", type: "youtube", required: true },
          { name: "title", label: "Title", type: "text", required: true },
          { name: "description", label: "Description (optional)", type: "textarea" },
          { name: "category_id", label: "Category", type: "select", ref: { resource: "video_categories", labelField: "name" } },
          { name: "vertical", label: "Vertical video (a YouTube Short)", type: "bool" },
          { name: "featured", label: "Show on the home page", type: "bool" },
        ]}
        columns={[
          { label: "Video", render: (r) => <img src={`https://i.ytimg.com/vi/${String(r.youtube_id)}/default.jpg`} alt="" className="h-16 rounded" /> },
          { label: "Title", render: (r) => <><b className="text-navy">{String(r.title)}</b>{r.featured ? <span className="ml-2 text-pending">★ Home page</span> : null}</> },
        ]}
      />
      <h2 className="mt-10 mb-4 text-2xl">Video categories</h2>
      <ResourceEditor
        resource="video_categories"
        noun="category"
        sortable
        fields={[{ name: "name", label: "Name", type: "text", required: true }]}
        columns={[{ label: "Name", render: (r) => String(r.name) }]}
      />
    </>
  );
}

export function QuotesAdmin() {
  const people = useRows("quote_people");
  const [personId, setPersonId] = useState<number | null>(null);
  const current = personId ?? people.data?.[0]?.id ?? null;
  return (
    <>
      <AdminTitle sub="Quotes are grouped by who said them (Yogisms, Sterlingisms…).">Quotes</AdminTitle>
      {people.data && people.data.length > 0 && current && (
        <>
          <div className="mb-4 flex flex-wrap gap-2" role="tablist">
            {people.data.map((p) => (
              <button key={p.id} role="tab" aria-selected={p.id === current} onClick={() => setPersonId(p.id)} className={cx("rounded-full border px-4 py-2 font-semibold", p.id === current ? "border-navy bg-navy text-white" : "bg-white text-navy hover:border-navy")}>
                {String(p.name)}
              </button>
            ))}
          </div>
          <ResourceEditor
            key={current}
            resource="quotes"
            noun="quote"
            sortable
            filter={(r) => r.person_id === current}
            fixed={{ person_id: current }}
            fields={[
              { name: "text", label: "Quote", type: "textarea", required: true },
              { name: "note", label: "Note (optional)", type: "text", help: "Who or when, if it helps." },
            ]}
            columns={[{ label: "Quote", render: (r) => <>“{String(r.text)}”{r.note ? <span className="block text-sm text-muted-foreground">{String(r.note)}</span> : null}</> }]}
          />
        </>
      )}
      <h2 className="mt-10 mb-4 text-2xl">Groups</h2>
      <ResourceEditor
        resource="quote_people"
        noun="group"
        sortable
        fields={[
          { name: "name", label: "Name", type: "text", required: true, help: "e.g. Yogisms" },
          { name: "description", label: "Introduction (optional)", type: "textarea" },
        ]}
        columns={[{ label: "Group", render: (r) => <b className="text-navy">{String(r.name)}</b> }, { label: "Introduction", render: (r) => clip(r.description) }]}
      />
    </>
  );
}

export function LinksAdmin() {
  return (
    <>
      <AdminTitle sub="Press about us and other sites worth sharing. Shown under “In the press” on the About page.">Links</AdminTitle>
      <ResourceEditor
        resource="links"
        noun="link"
        sortable
        fields={[
          { name: "title", label: "Title", type: "text", required: true },
          { name: "url", label: "Web address", type: "url", required: true, help: "Starts with https://" },
          { name: "description", label: "Description (optional)", type: "textarea" },
        ]}
        columns={[
          { label: "Link", className: "px-4 py-3 align-top min-w-56", render: (r) => <><b className="text-navy">{String(r.title)}</b><a href={String(r.url)} target="_blank" rel="noopener" className="block max-w-72 truncate text-sm">{String(r.url)}</a></> },
          { label: "Description", render: (r) => clip(r.description) },
        ]}
      />
    </>
  );
}

export function FaqAdmin() {
  return (
    <>
      <AdminTitle sub="Questions and answers on the Stadium guide page.">Stadium guide</AdminTitle>
      <ResourceEditor
        resource="faqs"
        noun="question"
        sortable
        fields={[
          { name: "question", label: "Question", type: "text", required: true },
          { name: "answer", label: "Answer", type: "html", required: true },
        ]}
        columns={[{ label: "Question", render: (r) => <b className="text-navy">{String(r.question)}</b> }, { label: "Answer", render: (r) => clip(r.answer) }]}
      />
    </>
  );
}

export function BlogAdmin() {
  const today = new Date().toISOString().slice(0, 10);
  const fields: Field[] = [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "body", label: "Post", type: "html", required: true },
    { name: "published_at", label: "Date", type: "date", required: true },
    { name: "status", label: "Status", type: "select", options: [{ value: "published", label: "Published (everyone can see it)" }, { value: "draft", label: "Draft (only you)" }] },
    { name: "slug", label: "Web address ending (optional)", type: "text", help: "Made from the title if left empty." },
  ];
  return (
    <>
      <AdminTitle sub="Write about the team, the season, or a day at the Stadium.">Blog</AdminTitle>
      <ResourceEditor
        resource="posts"
        noun="post"
        defaults={{ published_at: today, status: "published" }}
        fields={fields}
        columns={[
          { label: "Date", render: (r) => formatDate(String(r.published_at), "MMM D, YYYY"), className: "whitespace-nowrap px-4 py-3 align-top" },
          { label: "Title", render: (r) => <><b className="text-navy">{String(r.title)}</b>{r.status === "draft" && <span className="ml-2 text-sm text-pending">Draft</span>}</> },
        ]}
        rowActions={(r) => r.status === "published" ? <a href={`/blog/${String(r.slug)}`} target="_blank" className="rounded-md px-2.5 py-1 text-sm font-semibold hover:bg-muted">View</a> : null}
      />
    </>
  );
}

export function MessagesAdmin() {
  const { data, isLoading, error } = useRows<Message>("messages");
  const m = useRowMutations("messages");
  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;
  return (
    <>
      <AdminTitle sub="Notes people sent from the contact form on the About page.">Messages</AdminTitle>
      {data!.length === 0 && <p className="rounded-lg bg-white px-5 py-8 text-center text-muted-foreground">No messages yet.</p>}
      <div className="space-y-4">
        {data!.map((msg) => (
          <Card key={msg.id} className={cx(!msg.read && "border-l-4 border-l-stitch")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{msg.name} {!msg.read && <span className="ml-2 rounded-full bg-stitch px-2 py-0.5 text-xs font-semibold text-white">New</span>}</p>
                <p className="text-sm">
                  <a href={`mailto:${msg.email}?subject=${encodeURIComponent("Re: your message to Yankees Central")}`}>{msg.email}</a>
                  {msg.phone && <> · <a href={`tel:${msg.phone}`}>{msg.phone}</a></>}
                </p>
                <p className="text-sm text-muted-foreground">{msg.created_at.replace("T", " ").slice(0, 16)} UTC</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => m.update.mutate({ id: msg.id, read: !msg.read })}>{msg.read ? "Mark unread" : "Mark read"}</Button>
                <Button size="sm" variant="danger" onClick={() => window.confirm("Delete this message?") && m.remove.mutate(msg.id)}>Delete</Button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap">{msg.message}</p>
          </Card>
        ))}
      </div>
    </>
  );
}

export function SubscribersAdmin() {
  const { data, isLoading, error } = useRows<Subscriber>("subscribers");
  const m = useRowMutations("subscribers");
  const [copied, setCopied] = useState(false);
  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;
  const emails = data!.map((s) => s.email);
  async function copyAll() {
    await navigator.clipboard.writeText(emails.join(", "));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <>
      <AdminTitle sub="People who asked to hear when the season's games are up. Copy the list into the BCC line of one email.">Email list</AdminTitle>
      {emails.length === 0 ? (
        <p className="rounded-lg bg-white px-5 py-8 text-center text-muted-foreground">Nobody yet. The sign-up box shows on the home and ticket pages whenever no games are listed.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Button onClick={copyAll}>Copy all {emails.length} emails</Button>
            {copied && <span className="text-ok" role="status">Copied. Paste them into BCC.</span>}
          </div>
          <ul className="divide-y rounded-lg border bg-white">
            {data!.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <a href={`mailto:${s.email}`} className="font-semibold">{s.email}</a>
                  <p className="text-sm text-muted-foreground">Signed up {formatDate(s.created_at.slice(0, 10), "MMM D, YYYY")}</p>
                </div>
                <Button size="sm" variant="danger" onClick={() => window.confirm(`Remove ${s.email} from the list?`) && m.remove.mutate(s.id)}>Remove</Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export function SettingsAdmin() {
  const { data, isLoading, error } = useApi<SettingsT>("/admin/settings");
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  return (
    <>
      <AdminTitle sub="Payment, contact details and the text on the ticket and About pages.">Settings & text</AdminTitle>
      <SettingsForm initial={data as Record<string, string>} />
    </>
  );
}

function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const save = useMutation({
    mutationFn: () => api<SettingsT>("/admin/settings", { method: "PUT", json: values }),
    onSuccess: () => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["/site"] });
    },
  });
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6">
        {SETTINGS.map((s) => (
          <Card key={s.key}>
            <FieldInput
              field={{ name: s.key, label: s.label, type: s.type === "html" ? "html" : s.type === "youtube" ? "youtube" : "text", help: "help" in s ? s.help : undefined }}
              value={values[s.key] ?? ""}
              onChange={(v) => {
                setDirty(true);
                setValues((cur) => ({ ...cur, [s.key]: String(v ?? "") }));
              }}
            />
          </Card>
        ))}
        <div className="sticky bottom-0 -mx-4 flex items-center gap-4 border-t bg-background/95 px-4 py-4 backdrop-blur">
          <Button type="submit" size="lg" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save settings"}</Button>
          {save.isSuccess && !dirty && <span className="text-ok">Saved.</span>}
          {dirty && <span className="text-muted-foreground">You have unsaved changes.</span>}
          {save.error && <ErrorNote error={save.error} />}
        </div>
      </form>
    </>
  );
}

export type { Row };
