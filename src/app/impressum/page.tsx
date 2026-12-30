import type { Metadata } from "next";
import { OperatorDetails } from "@/components/layout/operator-details";
import { TextPage, TextSection } from "@/components/layout/text-page";
import { legal } from "@/i18n/de/legal";

const text = legal.imprint;

export const metadata: Metadata = {
  title: text.title,
  description: text.description,
  alternates: { canonical: "/impressum" },
};

export default function ImprintPage() {
  return (
    <TextPage title={text.title}>
      <TextSection title={text.operatorTitle}>
        <OperatorDetails />
      </TextSection>
      <TextSection title={text.roleTitle}>
        {text.role.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </TextSection>
      <TextSection title={text.liabilityTitle}>
        <p>{text.liability}</p>
      </TextSection>
    </TextPage>
  );
}
