import type { Faq } from "@shared/schema";
import { useApi } from "@/lib/api";
import { ErrorNote, Html, Loading, PageTitle } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function StadiumFaq() {
  const { data, isLoading, error } = useApi<Faq[]>("/faqs");
  return (
    <>
      <PageTitle sub="What we've learned from going to about 25 games a year.">Stadium guide</PageTitle>
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {isLoading ? (
            <Loading />
          ) : error ? (
            <ErrorNote error={error} />
          ) : (
            <Accordion type="multiple" defaultValue={data!.slice(0, 1).map((f) => String(f.id))} className="border-y border-navy/30">
              {data!.map((f) => (
                <AccordionItem key={f.id} value={String(f.id)}>
                  <AccordionTrigger className="py-4 font-serif text-xl font-bold text-navy hover:no-underline">{f.question}</AccordionTrigger>
                  <AccordionContent className="pb-6 text-base">
                    <Html html={f.answer} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            Times, prices and rules last checked in December 2026. The Yankees change them now and then, so check yankees.com before you go.
          </p>
        </div>
        <figure className="self-start">
          <img src="/images/stadium.jpg" alt="Yankee Stadium from our seats" className="w-full rounded-sm border-4 border-white shadow-[0_0_0_1px_var(--color-border)]" loading="lazy" width={1000} height={1333} />
          <figcaption className="mt-2 text-sm text-muted-foreground italic">Yankee Stadium, from our seats.</figcaption>
        </figure>
      </div>
    </>
  );
}
