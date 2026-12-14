import type { Faq } from "@shared/schema";
import { useApi } from "@/lib/api";
import { ErrorNote, Html, Loading, PageTitle } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function StadiumFaq() {
  const { data, isLoading, error } = useApi<Faq[]>("/faqs");
  return (
    <>
      <PageTitle eyebrow="The insider's guide" sub="The questions nobody thinks to ask until they're standing outside Gate 6.">
        Stadium FAQ
      </PageTitle>
      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {isLoading ? (
            <Loading />
          ) : error ? (
            <ErrorNote error={error} />
          ) : (
            <Accordion type="multiple" defaultValue={data!.slice(0, 1).map((f) => String(f.id))} className="rounded-lg border bg-white">
              {data!.map((f) => (
                <AccordionItem key={f.id} value={String(f.id)} className="px-5">
                  <AccordionTrigger className="py-4 font-display text-xl font-semibold text-navy hover:no-underline">{f.question}</AccordionTrigger>
                  <AccordionContent className="pb-5 text-base">
                    <Html html={f.answer} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
        <figure>
          <img src="/images/stadium.jpg" alt="Yankee Stadium from our seats" className="w-full rounded-lg border" loading="lazy" width={1000} height={1333} />
          <figcaption className="mt-2 text-sm text-muted-foreground">Yankee Stadium, from our seats.</figcaption>
        </figure>
      </div>
    </>
  );
}
