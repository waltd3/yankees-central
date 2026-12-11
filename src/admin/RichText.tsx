import { useEffect, useRef } from "react";
import { cx } from "@/components/ui";

/**
 * A small word-processor style editor: bold, italic, headings, lists and links.
 * Pasted text comes in as plain text so formatting from other sites doesn't
 * leak in. Stores HTML.
 */
export function RichText({ value, onChange, id, minHeight = 180 }: { value: string; onChange: (html: string) => void; id?: string; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  // Only push outside changes into the editor (not every keystroke, or the cursor jumps).
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
  }, [value]);

  const emit = () => onChange(clean(ref.current?.innerHTML ?? ""));
  const cmd = (name: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(name, false, arg);
    emit();
  };

  return (
    <div className="overflow-hidden rounded-md border border-input bg-white focus-within:border-steel focus-within:ring-3 focus-within:ring-ring/50">
      <div className="flex flex-wrap gap-1 border-b bg-muted/60 px-2 py-1.5" role="toolbar" aria-label="Formatting">
        <Tool label="Bold" onClick={() => cmd("bold")}><b>B</b></Tool>
        <Tool label="Italic" onClick={() => cmd("italic")}><i>I</i></Tool>
        <Tool label="Heading" onClick={() => cmd("formatBlock", "h3")}>Heading</Tool>
        <Tool label="Normal text" onClick={() => cmd("formatBlock", "p")}>Text</Tool>
        <Tool label="Bullet list" onClick={() => cmd("insertUnorderedList")}>• List</Tool>
        <Tool
          label="Add link"
          onClick={() => {
            const url = window.prompt("Link address (https://…)");
            if (url) cmd("createLink", /^https?:\/\//i.test(url) || url.startsWith("/") || url.startsWith("mailto:") ? url : `https://${url}`);
          }}
        >
          🔗 Link
        </Tool>
        <Tool label="Remove link" onClick={() => cmd("unlink")}>Unlink</Tool>
      </div>
      <div
        id={id}
        ref={ref}
        contentEditable
        role="textbox"
        aria-multiline
        suppressContentEditableWarning
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
        className={cx("prose-yc px-4 py-3 text-base outline-none")}
        style={{ minHeight }}
      />
    </div>
  );
}

function Tool({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick} className="rounded px-2.5 py-1 text-sm text-navy hover:bg-white">
      {children}
    </button>
  );
}

/** Drop scripts, event handlers and inline styles the browser may add. */
function clean(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((el) => {
    for (const a of [...el.attributes]) {
      if (a.name.startsWith("on") || a.name === "style" || a.name === "class") el.removeAttribute(a.name);
      if (a.name === "href" && /^\s*javascript:/i.test(a.value)) el.removeAttribute("href");
    }
  });
  const out = doc.body.firstElementChild?.innerHTML ?? "";
  return out === "<br>" ? "" : out;
}
