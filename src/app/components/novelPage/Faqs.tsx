import Heading from "@/app/components/Heading";
import { scriptIsUrdu } from "@/lib/novelExtras";

export type FaqItem = { question?: string; answer?: string };

export default function Faqs({ faqs }: { faqs?: FaqItem[] }) {
  const valid = (faqs || []).filter((f) => f && f.question && f.answer);
  if (valid.length === 0) return null;

  return (
    <section aria-labelledby="faqs-heading" className="py-2">
      <Heading name="Frequently Asked Questions" />
      <div className="mx-2 flex flex-col gap-4 sm:mx-6 lg:mx-20">
        {valid.map((item, index) => {
          const qUrdu = scriptIsUrdu(item.question);
          const aUrdu = scriptIsUrdu(item.answer);
          return (
          <details
            key={`${item.question}-${index}`}
            className="group rounded-2xl border border-line bg-surface p-5 shadow-md transition-all duration-300 hover:border-brand hover:shadow-xl"
          >
            <summary
              dir={qUrdu ? "rtl" : "ltr"}
              lang={qUrdu ? "ur" : "en"}
              className={`cursor-pointer list-none text-lg font-extrabold text-brand marker:hidden [&::-webkit-details-marker]:hidden ${qUrdu ? "font-urdu text-right" : ""}`}
            >
              {item.question}
            </summary>
            <p
              dir={aUrdu ? "rtl" : "ltr"}
              lang={aUrdu ? "ur" : "en"}
              className={`mt-3 leading-7 text-tertiary font-medium ${aUrdu ? "font-urdu text-right" : ""}`}
            >
              {item.answer}
            </p>
          </details>
          );
        })}
      </div>
    </section>
  );
}

export function faqJsonLd(faqs?: FaqItem[]) {
  const valid = (faqs || []).filter((f) => f && f.question && f.answer);
  if (valid.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}
