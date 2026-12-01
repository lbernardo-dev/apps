import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAppBySlug, getAppRouteSlugs, getPublishedApps } from "@/lib/content";
import { LegalDocument } from "@/components/LegalDocument";
import { SupportPageClient } from "@/components/SupportPageClient";
import { AppFaqClient } from "@/components/AppFaqClient";
import { KinseraChildModeGuide } from "@/components/KinseraChildModeGuide";
import { RenuviaGuide } from "@/components/RenuviaGuide";
import { VitalsPathGuide } from "@/components/VitalsPathGuide";
import { MaskIDGuideClient } from "@/components/MaskIDGuideClient";
import { JsonLd } from "@/components/JsonLd";
import { getAppPath, getAppSubpagePath, SUBPAGE_SLUGS } from "@/lib/routes";
import { constructMetadata } from "@/lib/metadata";

type PageProps = {
  params: Promise<{ locale: string; slug: string; subpage: string }>;
};

const VALID_SUBPAGES = ["support", "privacy", "terms", "subscriptions", "family-safety", "faq", "child-mode", "guide"];

export async function generateStaticParams() {
  const allApps = await getPublishedApps();
  const params: { locale: string; slug: string; subpage: string }[] = [];

  for (const app of allApps) {
    for (const subpage of VALID_SUBPAGES) {
      if (subpage === "child-mode" && app.slug !== "kinsera") continue;
      if (subpage === "guide" && !["renuvia", "vitalspath", "shield"].includes(app.slug)) continue;
      if (subpage === "subscriptions" && !app.legal?.subscriptions && !app.pricing?.length) {
        continue;
      }
      if (subpage === "family-safety" && !app.legal?.safety) {
        continue;
      }
      const routeSlugs = subpage === "guide" ? [app.slug] : getAppRouteSlugs(app);
      for (const slug of routeSlugs) {
        params.push({ locale: "en", slug, subpage });
      }
    }
  }
  return params;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug, subpage } = await params;
  if (locale !== "en") return {};
  const app = await getAppBySlug(slug);

  if (!app) return {};

  const subpageKey = (Object.keys(SUBPAGE_SLUGS) as (keyof typeof SUBPAGE_SLUGS)[])
    .find((key) => SUBPAGE_SLUGS[key].en === subpage);
  if (!subpageKey) return {};

  const buildMetadata = (title: string, description: string) => constructMetadata({
    title,
    description,
    canonicalPath: getAppSubpagePath(app.slug, subpageKey, "en"),
    locale: "en",
    alternateLocales: {
      es: getAppSubpagePath(app.slug, subpageKey, "es"),
      en: getAppSubpagePath(app.slug, subpageKey, "en")
    }
  });

  if (subpage === "guide" && app.slug === "renuvia") {
    return buildMetadata("Renuvia guide: usage, privacy, and limits", "Renuvia tutorials for OCR capture, renewal dossiers, reminders, plans, sync, and known limitations.");
  }
  if (subpage === "guide" && app.slug === "vitalspath") {
    return buildMetadata("VitalsPath guide: tutorials, privacy, and limits", "Bilingual help for medication, symptoms, appointments, data retention, iCloud sync, notifications, and the limits of VitalsPath.");
  }
  if (subpage === "support") {
    return buildMetadata(`Technical support: ${app.name}`, `Help center and contact for technical support of the application ${app.name}.`);
  }
  if (subpage === "privacy") {
    return buildMetadata(`Privacy policy: ${app.name}`, app.legal?.privacy?.title_en || `Privacy policy of ${app.name}`);
  }
  if (subpage === "terms") {
    return buildMetadata(`Terms of use: ${app.name}`, app.legal?.terms?.title_en || `Terms of use of ${app.name}`);
  }
  if (subpage === "subscriptions") {
    return buildMetadata(app.legal?.subscriptions?.title_en || `Subscription terms: ${app.name}`, app.legal?.subscriptions?.title_en || `Purchase conditions of ${app.name}`);
  }
  if (subpage === "family-safety") {
    return buildMetadata(`Family safety: ${app.name}`, app.legal?.safety?.title_en || `Family safety statement for ${app.name}`);
  }
  if (subpage === "faq") {
    return buildMetadata(`Frequently asked questions: ${app.name}`, `Answers to common questions about using ${app.name}.`);
  }
  if (subpage === "guide" && app.slug === "shield") {
    return buildMetadata("MaskID guide, tutorials, and limitations", "Step-by-step guidance, privacy, sync, and MaskID limitations.");
  }
  if (subpage === "child-mode" && app.slug === "kinsera") {
    return buildMetadata("Kinsera Child Mode: setup, timer, and limits", "How to configure Kinsera Child Mode on one device or between a guardian and a linked client, with setup steps, privacy notes, and Apple platform limits.");
  }

  return {};
}

export default async function LocalizedCaseSubpageEN({ params }: PageProps) {
  const { locale, slug, subpage } = await params;
  if (locale !== "en") {
    notFound();
  }
  const app = await getAppBySlug(slug);

  if (!app) {
    notFound();
  }

  const backUrl = getAppPath(app.slug, "en");

  if (subpage === "support") {
    return <SupportPageClient app={app} />;
  }

  if (subpage === "guide" && app.slug === "renuvia") {
    return <RenuviaGuide locale="en" />;
  }
  if (subpage === "guide" && app.slug === "vitalspath") {
    return <VitalsPathGuide app={app} />;
  }

  if (subpage === "child-mode" && app.slug === "kinsera") {
    return <KinseraChildModeGuide locale="en" />;
  }

  if (subpage === "privacy") {
    return (
      <LegalDocument
        title={app.legal.privacy.title}
        titleEn={app.legal.privacy.title_en}
        updatedAt={app.legal.privacy.updatedAt}
        body={app.legal.privacy.body}
        bodyEn={app.legal.privacy.body_en}
        backUrl={backUrl}
        appName={app.name}
        app={app}
      />
    );
  }

  if (subpage === "terms") {
    return (
      <LegalDocument
        title={app.legal.terms.title}
        titleEn={app.legal.terms.title_en}
        updatedAt={app.legal.terms.updatedAt}
        body={app.legal.terms.body}
        bodyEn={app.legal.terms.body_en}
        backUrl={backUrl}
        appName={app.name}
        app={app}
      />
    );
  }

  if (subpage === "subscriptions" && app.legal.subscriptions) {
    return (
      <LegalDocument
        title={app.legal.subscriptions.title}
        titleEn={app.legal.subscriptions.title_en}
        updatedAt={app.legal.subscriptions.updatedAt}
        body={app.legal.subscriptions.body}
        bodyEn={app.legal.subscriptions.body_en}
        backUrl={`${backUrl}#pricing`}
        appName={app.name}
        app={app}
      />
    );
  }

  if (subpage === "family-safety" && app.legal.safety) {
    return (
      <LegalDocument
        title={app.legal.safety.title}
        titleEn={app.legal.safety.title_en}
        updatedAt={app.legal.safety.updatedAt}
        body={app.legal.safety.body}
        bodyEn={app.legal.safety.body_en}
        backUrl={backUrl}
        appName={app.name}
        app={app}
      />
    );
  }

  if (subpage === "guide" && app.slug === "shield") {
    return <MaskIDGuideClient app={app} />;
  }

  if (subpage === "child-mode" && app.slug === "kinsera") {
    return <KinseraChildModeGuide locale="en" />;
  }

  if (subpage === "faq") {
    return (
      <>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: app.faq.map((item) => ({
              "@type": "Question",
              name: item.question_en || item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer_en || item.answer
              }
            }))
          }}
        />
        <AppFaqClient app={app} />
      </>
    );
  }

  notFound();
}
