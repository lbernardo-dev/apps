import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { AppDetailClient } from "@/components/AppDetailClient";
import { getAppBySlug, getAppRouteSlugs, getPublishedApps } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";
import { getAppPath } from "@/lib/routes";
import { constructMetadata } from "@/lib/metadata";
import { getAppCover } from "@/lib/product-media";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateStaticParams() {
  const allApps = await getPublishedApps();
  return allApps.flatMap((app) => getAppRouteSlugs(app).map((slug) => ({ locale: "en", slug })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (locale !== "en") return {};
  const app = await getAppBySlug(slug);

  if (!app) return {};

  const title = app.seo.title_en ?? `${app.name} | RomeroDev`;
  const desc = app.seo.description_en ?? app.shortDescription_en ?? app.shortDescription;

  return constructMetadata({
    title,
    description: desc,
    keywords: app.seo.keywords_en ?? app.seo.keywords,
    image: app.seo.image ?? getAppCover(app, "en"),
    canonicalPath: getAppPath(app.slug, "en"),
    locale: "en",
    alternateLocales: {
      es: getAppPath(app.slug, "es"),
      en: getAppPath(app.slug, "en")
    }
  });
}

export default async function LocalizedCaseDetailPageEN({ params }: PageProps) {
  const { locale, slug } = await params;
  if (locale !== "en") {
    notFound();
  }
  const app = await getAppBySlug(slug);

  if (!app) {
    notFound();
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: app.name,
          description: app.shortDescription_en || app.shortDescription,
          applicationCategory: app.category,
          operatingSystem: app.platform.join(", "),
          url: absoluteUrl(`/en/case-studies/${app.slug}/`),
          sameAs: app.appStoreUrl,
          softwareVersion: app.appStore?.version,
          dateModified: app.appStore?.currentVersionReleaseDate ?? app.updatedAt,
          author: app.appStore?.developer ? { "@type": "Person", name: app.appStore.developer } : undefined,
          ...(app.userRatingCount && app.userRatingCount > 0
            ? { aggregateRating: { "@type": "AggregateRating", ratingValue: app.averageRating ?? 0, ratingCount: app.userRatingCount } }
            : {})
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: absoluteUrl("/en/")
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Apps",
              item: absoluteUrl("/en/products/")
            },
            {
              "@type": "ListItem",
              position: 3,
              name: app.name,
              item: absoluteUrl(`/en/case-studies/${app.slug}/`)
            }
          ]
        }}
      />
      <AppDetailClient app={app} />
    </>
  );
}
