import { useState } from "react";
import type { Field } from "@shared/schema";
import { youtubeId } from "@shared/youtube";
import { Input, Label, Select, Textarea } from "@/components/ui";
import { RichText } from "./RichText";
import { uploadPhoto, useRows } from "./adminApi";
import type { ResourceName } from "@shared/schema";

export function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const id = `f-${field.name}`;
  const label = (
    <Label htmlFor={id} help={field.help}>
      {field.label}
      {field.required && <span className="text-sold"> *</span>}
    </Label>
  );
  const str = value == null ? "" : String(value);

  switch (field.type) {
    case "textarea":
      return <div>{label}<Textarea id={id} value={str} onChange={(e) => onChange(e.target.value)} rows={field.name === "body" ? 14 : 4} /></div>;
    case "html":
      return <div>{label}<RichText id={id} value={str} onChange={onChange} /></div>;
    case "int":
      return <div>{label}<Input id={id} type="number" inputMode="numeric" value={str} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} className="max-w-40" /></div>;
    case "bool":
      return (
        <label className="flex items-center gap-3 py-1">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-steel" />
          <span className="font-semibold text-navy">{field.label}</span>
          {field.help && <span className="text-sm text-muted-foreground">{field.help}</span>}
        </label>
      );
    case "date":
      return <div>{label}<Input id={id} type="date" value={str} onChange={(e) => onChange(e.target.value)} className="max-w-52" /></div>;
    case "time":
      return <div>{label}<Input id={id} type="time" value={str} onChange={(e) => onChange(e.target.value || null)} className="max-w-40" /></div>;
    case "select":
      return field.ref ? (
        <RefSelect field={field} id={id} label={label} value={value} onChange={onChange} />
      ) : (
        <div>
          {label}
          <Select id={id} value={str} onChange={(e) => onChange(e.target.value)}>
            {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </div>
      );
    case "youtube":
      return <YoutubeInput id={id} label={label} value={str} onChange={onChange} />;
    case "image":
      return <ImageInput id={id} label={label} value={str} onChange={onChange} />;
    default:
      return <div>{label}<Input id={id} type={field.type === "url" ? "url" : "text"} value={str} onChange={(e) => onChange(e.target.value)} /></div>;
  }
}

function RefSelect({ field, id, label, value, onChange }: { field: Field; id: string; label: React.ReactNode; value: unknown; onChange: (v: unknown) => void }) {
  const { data } = useRows(field.ref!.resource as ResourceName);
  return (
    <div>
      {label}
      <Select id={id} value={value == null ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}>
        {!field.required && <option value="">(none)</option>}
        {data?.map((r) => <option key={r.id} value={r.id}>{String(r[field.ref!.labelField])}</option>)}
      </Select>
    </div>
  );
}

function YoutubeInput({ id, label, value, onChange }: { id: string; label: React.ReactNode; value: string; onChange: (v: unknown) => void }) {
  const [text, setText] = useState(value ? `https://youtu.be/${value}` : "");
  const parsed = youtubeId(text);
  return (
    <div>
      {label}
      <Input
        id={id}
        value={text}
        placeholder="Paste the YouTube link, e.g. https://www.youtube.com/watch?v=…"
        onChange={(e) => {
          setText(e.target.value);
          onChange(youtubeId(e.target.value) ?? (e.target.value.trim() ? e.target.value : ""));
        }}
      />
      {text && !parsed && <p className="mt-1 text-sm text-sold">That doesn't look like a YouTube link.</p>}
      {parsed && <img src={`https://i.ytimg.com/vi/${parsed}/mqdefault.jpg`} alt="Video preview" className="mt-2 w-60 rounded-md border" />}
    </div>
  );
}

function ImageInput({ id, label, value, onChange }: { id: string; label: React.ReactNode; value: string; onChange: (v: unknown) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div>
      {label}
      {value && <img src={value} alt="" className="mb-2 max-h-48 rounded-md border" />}
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          setError("");
          try {
            onChange(await uploadPhoto(file));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed");
          } finally {
            setBusy(false);
          }
        }}
        className="block text-sm file:mr-3 file:rounded-md file:border-0 file:bg-navy file:px-4 file:py-2 file:font-semibold file:text-white"
      />
      {busy && <p className="mt-1 text-sm text-muted-foreground">Uploading…</p>}
      {error && <p className="mt-1 text-sm text-sold">{error}</p>}
    </div>
  );
}
