import type { Metadata } from "next";
import { TextList, TextPage, TextSection } from "@/components/layout/text-page";
import { RatingLabel } from "@/components/shared/rating";
import { legal } from "@/i18n/de/legal";

const text = legal.methodology;

export const metadata: Metadata = {
  title: text.title,
  description: text.description,
  alternates: { canonical: "/methodik" },
};

const colors = ["green", "yellow", "red", "gray"] as const;

const paragraphs = (items: string[]) => items.map((item) => <p key={item}>{item}</p>);

export default function MethodologyPage() {
  return (
    <TextPage title={text.title} intro={text.intro}>
      <TextSection title={text.ratingTitle}>
        {paragraphs(text.rating)}
        <dl className="divide-y divide-line rounded-panel border border-line bg-surface">
          {colors.map((color) => (
            <div key={color} className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr] sm:gap-4">
              <dt className="text-ink">
                <RatingLabel rating={{ color, provisional: false, reason: "", asOf: "", reference: null }} />
              </dt>
              <dd>{text.ratings[color]}</dd>
            </div>
          ))}
        </dl>
        <p>{text.provisional}</p>
      </TextSection>
      <TextSection title={text.discountTitle}>
        <p>{text.discount}</p>
      </TextSection>
      <TextSection title={text.sortingTitle}>{paragraphs(text.sorting)}</TextSection>
      <TextSection title={text.compatibilityTitle}>
        <p>{text.compatibility}</p>
        <TextList items={text.checks} />
        <p>{text.power}</p>
        <p>{text.limits}</p>
      </TextSection>
      <TextSection title={text.swapTitle}>
        <p>{text.swap}</p>
        <TextList items={text.swapRules} />
        {paragraphs(text.swapNotes)}
      </TextSection>
      <TextSection title={text.dataTitle}>{paragraphs(text.data)}</TextSection>
      <TextSection title={text.sourcesTitle}>{paragraphs(text.sources)}</TextSection>
      <TextSection title={text.purchaseTitle}>{paragraphs(text.purchase)}</TextSection>
      <TextSection title={text.sourceTitle}>
        <p>
          {text.source.before}
          <a href="https://www.geonames.org/" className="link">
            GeoNames
          </a>
          {text.source.between}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="link">
            CC BY 4.0
          </a>
          {text.source.after}
        </p>
      </TextSection>
    </TextPage>
  );
}
