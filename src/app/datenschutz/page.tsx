import type { Metadata } from "next";
import { OperatorDetails } from "@/components/layout/operator-details";
import { TextList, TextPage, TextSection } from "@/components/layout/text-page";
import { legal } from "@/i18n/de/legal";
import { DeleteData } from "./delete-data";

const text = legal.privacy;

export const metadata: Metadata = {
  title: text.title,
  description: text.description,
  alternates: { canonical: "/datenschutz" },
};

const paragraphs = (items: string[]) => items.map((item) => <p key={item}>{item}</p>);

export default function PrivacyPage() {
  return (
    <TextPage title={text.title} intro={text.intro}>
      <TextSection title={text.controllerTitle}>
        <OperatorDetails />
      </TextSection>
      <TextSection title={text.storageTitle}>
        <p>{text.storage}</p>
        <TextList items={text.storageItems} />
        <p>{text.storagePurpose}</p>
        <DeleteData />
      </TextSection>
      <TextSection title={text.locationTitle}>{paragraphs(text.location)}</TextSection>
      <TextSection title={text.sharingTitle}>{paragraphs(text.sharing)}</TextSection>
      <TextSection title={text.logsTitle}>
        <p>{text.logs}</p>
      </TextSection>
      <TextSection title={text.linksTitle}>
        <p>{text.links}</p>
      </TextSection>
      <TextSection title={text.rightsTitle}>{paragraphs(text.rights)}</TextSection>
      <p className="mt-8 text-[13px] text-ink-3">{text.updated}</p>
    </TextPage>
  );
}
