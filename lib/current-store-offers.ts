import type { AppItem } from "./types";

/** Storefront release notes dated November/December 2026 supersede older plan cards. */
export function applyCurrentStoreOffer(app: AppItem): AppItem {
  const verifiedVersions: Record<string, string> = { snapinbox: "1.1.5", renuvia: "1.1.6", kinsera: "1.1.5", culmina: "1.1.1" };
  if (!verifiedVersions[app.slug] || app.appStore?.version !== verifiedVersions[app.slug]) return app;
  const name = app.name.split(":")[0].trim();
  const previousEs = app.slug === "renuvia"
    ? "Las suscripciones activas mantienen el acceso hasta el final del periodo pagado y no se renovarán, según las notas de la versión 1.1.6."
    : app.slug === "snapinbox"
      ? "Los antiguos suscriptores conservan el acceso durante su periodo pagado, según las notas de la versión 1.1.5."
      : app.slug === "kinsera"
        ? "Puedes consultar en Ajustes el estado de renovación de una suscripción existente, según las notas de la versión 1.1.5."
        : "Consulta en Ajustes el estado y las condiciones de cualquier suscripción existente.";
  const previousEn = app.slug === "renuvia"
    ? "Active subscriptions retain access until the end of the paid period and will not renew, according to version 1.1.6 release notes."
    : app.slug === "snapinbox"
      ? "Previous subscribers retain access during their paid period, according to version 1.1.5 release notes."
      : app.slug === "kinsera"
        ? "You can check the renewal status of an existing subscription in Settings, according to version 1.1.5 release notes."
        : "Check the status and terms of any existing subscription in Settings.";
  const eligibilityEs = app.slug === "kinsera" ? "Quienes empiezan a usar la app" : app.slug === "renuvia" ? "Quienes estrenan la app y quienes ya usan Free" : "Los nuevos usuarios";
  const eligibilityEn = app.slug === "kinsera" ? "New users" : app.slug === "renuvia" ? "New and existing Free users" : "New users";
  const purchaseEs = `${eligibilityEs} reciben 15 días de acceso completo. Después se ofrece una compra única; Apple muestra el precio y las condiciones antes de confirmar. El acceso incluido no inicia un cobro automático.`;
  const purchaseEn = `${eligibilityEn} receive 15 days of full access. A one-time purchase is offered afterwards; Apple displays the price and terms before confirmation. The included access does not start an automatic charge.`;
  const subscriptions = {
    ...(app.legal.subscriptions ?? app.legal.terms),
    title: `Compras y suscripciones de ${name}`,
    title_en: `${name} purchases and subscriptions`,
    updatedAt: app.appStore.currentVersionReleaseDate?.slice(0, 10) ?? app.updatedAt,
    body: ["## Acceso y compra", purchaseEs, "## Suscripciones anteriores", previousEs, "Para consultar o gestionar una suscripción existente, abre Ajustes > tu nombre > Suscripciones. Eliminar la app no cancela una suscripción.", "## Restauración y reembolsos", "Usa Restaurar compras en la app con la misma cuenta de Apple. Apple gestiona las solicitudes de reembolso en https://reportaproblem.apple.com.", `Para consultas sobre compras: ${app.supportEmail}.`],
    body_en: ["## Access and purchase", purchaseEn, "## Previous subscriptions", previousEn, "To check or manage an existing subscription, open Settings > your name > Subscriptions. Deleting the app does not cancel a subscription.", "## Restore and refunds", "Use Restore Purchases in the app with the same Apple Account. Apple handles refund requests at https://reportaproblem.apple.com.", `For purchase support: ${app.supportEmail}.`]
  };
  return {
    ...app,
    pricing: [{ name: "Acceso vitalicio", name_en: "Lifetime access", price: "Precio en App Store", cadence: "pago único", cadence_en: "one-time purchase", description: purchaseEs, description_en: purchaseEn, featured: true, isIndicative: true }],
    freeFeatures: [purchaseEs], freeFeatures_en: [purchaseEn],
    legal: { ...app.legal, subscriptions },
    faq: app.faq.map(item => /cancelo o restauro|restauro SnapInbox Pro/i.test(item.question) ? { ...item, answer: `${previousEs} Usa Restaurar compras en la app con la misma cuenta de Apple. Las suscripciones existentes se pueden consultar en Ajustes > tu nombre > Suscripciones.`, answer_en: `${previousEn} Use Restore Purchases in the app with the same Apple Account. Check existing subscriptions in Settings > your name > Subscriptions.` } : item)
  };
}
