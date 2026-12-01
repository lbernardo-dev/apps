import type {
  AppItem,
  AppChangelogEntry,
  FaqItem,
  HomeSection,
  LandingAnnouncement,
  LandingSurvey,
  LandingSurveyOption,
  Testimonial,
} from "@/lib/types";
import { createClient } from "@supabase/supabase-js";
import type { AppStoreReview } from "./appstore";
import appStoreSnapshot from "@/lib/generated/appstore-data.json";
import { changelogFromRows, changelogFromSnapshot } from "@/lib/changelog";
import { reviewsForLocale } from "@/lib/reviews";
import { enrichKnownProduct } from "@/lib/product-enrichment";
import { applyCurrentStoreOffer } from "@/lib/current-store-offers";
import { kinseraApp } from "./kinsera-content";
import { snapInboxApp } from "./snapinbox-content";
import { schoolSnapApp } from "./schoolsnap-content";
import { culminaApp, lumaShelfApp, vitalsBudApp } from "./foundation-apps";
import { getFallbackAppFeatureComparisons } from "./app-comparisons";
import { absoluteUrl } from "@/lib/site";
import {
  buzzwatchFaq,
  buzzwatchFreeFeatures,
  buzzwatchFreeFeaturesEn,
  buzzwatchGuides,
  buzzwatchLegal,
  buzzwatchLimitations,
  buzzwatchPricing,
  buzzwatchProFeatures,
  buzzwatchProFeaturesEn
} from "./buzzwatch-content";
import { vitalspathFaq, vitalspathGuideSections, vitalspathLegal } from "./vitalspath-content";
import {
  renuviaFaq,
  renuviaFreeFeatures,
  renuviaFreeFeaturesEn,
  renuviaLegal,
  renuviaPricing,
  renuviaProFeatures,
  renuviaProFeaturesEn
} from "@/lib/renuvia-content";

type SnapshotEntry = {
  appId: string;
  trackName: string;
  trackViewUrl: string;
  version: string;
  buildNumber?: string | null;
  releaseNotes?: string | null;
  currentVersionReleaseDate: string | null;
  minimumOsVersion: string;
  formattedPrice: string;
  developer: string;
  languages: string[];
  fileSizeBytes?: string;
  averageUserRating: number;
  userRatingCount: number;
  syncedAt?: string;
  reviews?: Array<{
    id?: string;
    author: string;
    rating: number;
    title: string;
    content: string;
    date: string;
    market?: string;
    locale?: string;
    source?: string;
    sourceUrl?: string;
    externalId?: string;
  }>;
  changelog?: AppChangelogEntry[];
};

function applyAppStoreSnapshot(app: AppItem): AppItem {
  const snapshot = appStoreSnapshot[app.slug as keyof typeof appStoreSnapshot] as SnapshotEntry | undefined;
  if (!snapshot) return app;
  const publishedDate = snapshot.currentVersionReleaseDate?.slice(0, 10);
  const snapshotChangelog = changelogFromSnapshot(appStoreSnapshot, app.slug);
  const changelogByVersion = new Map<string, AppChangelogEntry>(
    snapshotChangelog.map((entry) => [entry.version, entry])
  );
  for (const entry of app.changelog ?? []) {
    const snapshotEntry = changelogByVersion.get(entry.version);
    changelogByVersion.set(
      entry.version,
      snapshotEntry
        ? {
            ...snapshotEntry,
            ...entry,
            releaseNotes: entry.releaseNotes.trim() ? entry.releaseNotes : snapshotEntry.releaseNotes,
            releaseNotesEn: entry.releaseNotesEn ?? snapshotEntry.releaseNotesEn,
            releaseDate: entry.releaseDate ?? snapshotEntry.releaseDate,
            buildNumber: entry.buildNumber ?? snapshotEntry.buildNumber,
            localizations: {
              ...(snapshotEntry.localizations ?? {}),
              ...(entry.localizations ?? {})
            }
          }
        : entry
    );
  }
  const mergedChangelog = Array.from(changelogByVersion.values()).sort((left, right) => {
    const releaseDateOrder = (right.releaseDate ?? "").localeCompare(left.releaseDate ?? "");
    return releaseDateOrder || right.version.localeCompare(left.version, undefined, { numeric: true });
  });
  return {
    ...app,
    // A checked-in snapshot only comes from Apple's public storefront. It is
    // therefore the source that moves a catalog record out of pre-release
    // states in static builds too, even when Supabase still has an older row.
    status: "published",
    publishedAt: app.publishedAt ?? publishedDate,
    updatedAt: publishedDate ?? app.updatedAt,
    supportedLocales: app.supportedLocales?.length
      ? app.supportedLocales
      : snapshot.languages.map((language) => language.toLowerCase()),
    appStoreUrl: snapshot.trackViewUrl,
    primaryCtaUrl: snapshot.trackViewUrl,
    averageRating: snapshot.averageUserRating,
    userRatingCount: snapshot.userRatingCount,
    appStoreReviews: snapshot.reviews ?? [],
    changelog: mergedChangelog,
    appStore: {
      trackName: snapshot.trackName,
      version: snapshot.version,
      buildNumber: snapshot.buildNumber ?? undefined,
      releaseNotes: snapshot.releaseNotes ?? undefined,
      currentVersionReleaseDate: snapshot.currentVersionReleaseDate ?? undefined,
      minimumOsVersion: snapshot.minimumOsVersion,
      formattedPrice: snapshot.formattedPrice,
      developer: snapshot.developer,
      languages: snapshot.languages,
      fileSizeBytes: snapshot.fileSizeBytes,
      sourceUrl: snapshot.trackViewUrl,
      syncedAt: snapshot.syncedAt ?? new Date().toISOString()
    }
  };
}

export const apps: AppItem[] = [
  culminaApp,
  lumaShelfApp,
  vitalsBudApp,
  kinseraApp,
  snapInboxApp,
  schoolSnapApp,
  {
    id: "vitalspath",
    slug: "vitalspath",
    name: "VitalsPath",
    tagline: "Salud familiar, medicación y citas en un único espacio privado.",
    tagline_en: "Family health, medications, and appointments in a single private space.",
    shortDescription:
      "Registra hasta dos medicamentos gratis y organiza síntomas, constantes, perfiles familiares y citas en un solo lugar.",
    shortDescription_en:
      "Track up to two medications for free and organize symptoms, vitals, family profiles, and appointments in one place.",
    longDescription:
      "VitalsPath te ayuda a planificar dosis, registrar síntomas y constantes, preparar citas y tener el contexto diario a mano con widgets, Live Activities y Apple Watch.",
    longDescription_en:
      "VitalsPath helps you plan doses, log symptoms and vitals, manage appointments, and keep daily context at hand with widgets, Live Activities, and Apple Watch.",
    problem:
      "Gestionar la salud familiar es más difícil de lo que debería. Múltiples apps, recordatorios fallidos, información dispersa.",
    problem_en:
      "Managing family health is harder than it should be. Multiple apps, missed reminders, and scattered medical history.",
    benefits: [
      "Control de Tratamientos: Organiza medicamentos asociados a condiciones médicas.",
      "Citas Médicas: Gestiona visitas, especialistas y clínicas favoritas.",
      "Enfermedades y Condiciones: Seguimiento detallado del historial de patologías.",
      "Perfiles Familiares: Gestiona a toda tu familia desde un lugar central.",
      "Medicamentos y Dosis: Control exhaustivo de tomas, alertas y stock.",
      "Más de 100 Síntomas: Seguimiento de severidad y fases de recuperación."
    ],
    benefits_en: [
      "Treatment Control: Organize medicines associated with specific medical conditions.",
      "Medical Appointments: Manage visits, specialists, and favorite clinics.",
      "Diseases & Conditions: Detailed tracking of health histories and pathologies.",
      "Family Profiles: Manage your entire family's needs from one central hub.",
      "Medications & Doses: Exhaustive control of intakes, alerts, and stocks.",
      "Over 100 Symptoms: Track severity levels and recovery phases over time."
    ],
    features: [
      "Recordatorios de Pastillas: Alertas inteligentes y seguimiento de stock.",
      "Diario de Síntomas: Registra cómo te sientes. Sigue síntomas, ánimo y constantes.",
      "Calendario Médico: Organiza tus citas, visitas a especialistas y farmacias.",
      "Alertas de Reposición: Avisos inteligentes cuando se te acaben las recetas o pastillas.",
      "Escáner de texto: Ayuda a completar algunos datos de medicación; revisa cada resultado antes de guardarlo.",
      "Actividades en Vivo & Dynamic Island: Consulta el estado de dosis activas desde la pantalla de bloqueo, sujeto a iOS.",
      "Ecosistema Apple: Funciones opcionales para Apple Watch, widgets, notificaciones y sincronización de iCloud, sujetas a permisos y disponibilidad del sistema."
    ],
    features_en: [
      "Pill Reminders: Smart alerts and active stock tracking.",
      "Symptom Diary: Log how you feel. Track symptoms, mood, and vital signs.",
      "Doctor Calendar: Organize appointments, specialist visits, and pharmacies.",
      "Refill Alerts: Intelligent warnings before you run out of prescriptions or pills.",
      "Text scanner: Helps fill in some medication details; review every result before saving.",
      "Live Activities & Dynamic Island: View active dose status from the Lock Screen, subject to iOS.",
      "Apple ecosystem: Optional Apple Watch, widget, notification, and iCloud sync features, subject to permissions and system availability."
    ],
    audience: "Familias, pacientes crónicos y personas que gestionan múltiples tratamientos de salud.",
    audience_en: "Families, chronic patients, and individuals managing multiple complex health treatments.",
    status: "published",
    featured: true,
    category: "Medicina",
    category_en: "Medical",
    platform: ["iOS", "iPadOS", "watchOS"],
    supportEmail: "romerodev.apps+vitalspath@gmail.com",
    websiteUrl: absoluteUrl("/es/casos/vitalspath/"),
    iconUrl: "assets/images/vitalspath/AppIcon_v3-512.png",
    videoUrl: "assets/videos/vitalspath-preview.mp4",
    screenshots: [
      "Día actual",
      "Medicación",
      "Tratamiento",
      "Perfiles",
      "Condiciones",
      "Bienestar",
      "Citas",
      "Privacidad",
      "Insights",
      "Widgets"
    ],
    appStoreUrl: "https://apps.apple.com/es/app/vitalspath-salud-familiar/id6760143192",
    primaryCtaLabel: "Consíguelo en el App Store",
    primaryCtaUrl: "https://apps.apple.com/es/app/vitalspath-salud-familiar/id6760143192",
    secondaryCtaLabel: "Soporte de la App",
    secondaryCtaUrl: "/apps/vitalspath/support",
    updatedAt: "2026-10-14",
    seo: {
      title: "VitalsPath: salud familiar, medicación y citas",
      description:
        "Organiza pastillas, recetas, constantes vitales, síntomas y citas médicas para toda tu familia de forma privada con VitalsPath."
    },
    faq: vitalspathFaq,
    guideSections: vitalspathGuideSections,
    legal: vitalspathLegal,
  },
  {
    id: "fc8651fd-6baf-4c38-8e12-c8b3b045148c",
    slug: "reps",
    name: "StreakReps",
    tagline: "Planifica, registra y progresa.",
    tagline_en: "Plan, log, and progress.",
    shortDescription:
      "Organiza tu rutina, anota cada serie y revisa récords, equilibrio muscular y señales de recuperación antes de entrenar.",
    shortDescription_en:
      "Organize your workout, log every set, and review records, muscle balance, and recovery signals before training.",
    longDescription:
      "Una bitácora de gimnasio inteligente diseñada específicamente para iOS. StreakReps mantiene el plan del día, el temporizador de descanso, las notas y el historial de series en una sola pantalla enfocada para no interrumpir tu entrenamiento. Traduce tu historial en señales de recuperación y fuerza, marcas personales (PR), estimaciones de 1RM, y volumen.",
    longDescription_en:
      "A smart gym logbook designed specifically for iOS. StreakReps keeps the daily plan, active rest timer, notes, and set history in one focused flow, so logging never interrupts training. Translate your history into recovery signals, PRs, 1RM estimations, and volume.",
    problem:
      "Registrar entrenamientos en papel o en hojas de cálculo complejas interrumpe el ritmo del gimnasio y dificulta visualizar tu sobrecarga progresiva.",
    problem_en:
      "Logging workouts on paper or complex spreadsheets interrupts your gym flow and makes it hard to visualize your progressive overload.",
    benefits: [
      "Flujo sin fricciones: Temporizador de descanso, notas e historial en una sola pantalla.",
      "Sugerencias inteligentes: Progresiones automáticas basadas en tu historial reciente.",
      "Resúmenes y rachas: Racha de constancia e informes visuales al terminar."
    ],
    benefits_en: [
      "Frictionless flow: Rest timers, notes, and set history on a single screen.",
      "Smart suggestions: Automatic progressions suggested from recent history.",
      "Summaries and streaks: Consistency streaks and visual summaries after each session."
    ],
    features: [
      "Creador de Rutinas: Diseña planes semanales, ajusta rangos de repeticiones y descansos.",
      "Calendario Histórico: Vista mensual de sesiones completadas, omitidas o perdidas.",
      "Señales de Recuperación: Seguimiento de marcas personales (PR), volumen e integración con Apple Health."
    ],
    features_en: [
      "Plan Builder: Design weekly routines, tune rest, and adjust rep ranges.",
      "Historical Calendar: Monthly view of completed, skipped, and missed sessions.",
      "Recovery Signals: Track personal records (PR), volume, and Apple Health integration."
    ],
    audience: "Entusiastas del gimnasio, atletas de fuerza y personas que quieren llevar un control de su sobrecarga progresiva.",
    audience_en: "Gym enthusiasts, strength athletes, and people wanting to track their progressive overload.",
    status: "published",
    featured: true,
    category: "Salud y forma física",
    category_en: "Health & Fitness",
    platform: ["iOS", "watchOS"],
    supportEmail: "romerodev.app+streakreps@gmail.com",
    iconUrl: "assets/images/reps/icons/streakreps-appstore-icon.webp",
    videoUrl: "assets/videos/streakreps-preview.mp4",
    screenshots: [
      "01-train-smarter",
      "02-follow-real-plan",
      "03-control-load",
      "04-see-weekly-progress",
      "05-connect-health",
      "06-map-every-muscle",
      "07-find-core-exercises",
      "08-start-structured",
      "09-track-your-body",
      "10-stay-consistent"
    ],
    appStoreUrl: "https://apps.apple.com/es/app/streakreps-rutinas-y-pesas/id6775801149",
    primaryCtaLabel: "Consíguelo en el App Store",
    primaryCtaLabel_en: "Get it on the App Store",
    primaryCtaUrl: "https://apps.apple.com/es/app/streakreps-rutinas-y-pesas/id6775801149",
    secondaryCtaLabel: "Características",
    secondaryCtaLabel_en: "Features",
    secondaryCtaUrl: "/apps/reps#features",
    colorPrimary: "#2459e0",
    colorSecondary: "#ff632e",
    updatedAt: "2026-10-03",
    seo: {
      title: "StreakReps - Entrenamiento de fuerza, progreso y recuperación | RomeroDev",
      description: "StreakReps para iPhone y Apple Watch: planes, registro de series, fuerza, recuperación, rutas GPS y Apple Health."
    },
    faq: [],
    legal: {
      privacy: {
        title: "Política de privacidad de StreakReps",
        title_en: "Privacy Policy of StreakReps",
        updatedAt: "2026-07-11",
        body: []
      },
      terms: {
        title: "Términos de uso de StreakReps",
        title_en: "Terms of Use of StreakReps",
        updatedAt: "2026-07-11",
        body: []
      }
    }
  },
  {
    id: "shield",
    slug: "shield",
    name: "MaskID",
    tagline: "Protege tu identidad antes de compartir un documento.",
    tagline_en: "Protect your identity before sharing a document.",
    shortDescription:
      "Oculta datos personales innecesarios en documentos generales o de identidad y comparte solo la información que cada trámite necesita.",
    shortDescription_en:
      "Hide unnecessary personal data in general or identity documents and share only what each process requires.",
    longDescription:
      "MaskID protege tu identidad cuando una inmobiliaria, agencia de viajes, profesional o entidad te pide documentación. Prepara contratos, nóminas, extractos, reservas o documentos de identidad para alquileres, viajes y procesos legales; oculta lo que el destinatario no necesita y exporta una copia verificada sin modificar el original.",
    longDescription_en:
      "MaskID protects your identity when a landlord, travel provider, professional, or organization asks for documentation. Prepare contracts, payslips, statements, bookings, or identity documents for rentals, travel, and legal processes; hide what the recipient does not need and export a verified copy without changing the original.",
    problem:
      "Compartir un documento completo puede revelar más información de la necesaria: domicilio, número de identificación, firma, datos bancarios o códigos personales. Una captura improvisada o un rectángulo dentro de un PDF tampoco garantiza que esos datos dejen de ser recuperables.",
    problem_en:
      "Sharing a complete document can expose more information than necessary: your address, identification number, signature, bank details, or personal codes. A quick screenshot or a rectangle placed over a PDF does not guarantee that the hidden data cannot be recovered.",
    benefits: [
      "Protege tu identidad: Comparte documentos de identificación sin entregar todos tus datos personales.",
      "Comparte solo lo necesario: Adapta cada copia al alquiler, viaje, trámite legal o destinatario concreto.",
      "Salida comprobada: La exportación rasteriza el resultado y busca texto residual recuperable.",
      "Privacidad desde el origen: Los documentos, el OCR, las máscaras y la exportación se procesan en el dispositivo."
    ],
    benefits_en: [
      "Protect your identity: Share identification documents without disclosing all your personal data.",
      "Share only what is needed: Tailor each copy to a rental, trip, legal process, or specific recipient.",
      "Checked output: Export flattens the result and checks for recoverable residual text.",
      "Private by design: Documents, OCR, masks, and exports are processed on device."
    ],
    features: [
      "Captura e importación: Cámara, escáner, Fotos, Archivos, PDF y extensión Compartir.",
      "OCR conservador: Sugerencias para identidad, email, teléfono, IBAN y tarjetas, siempre sujetas a revisión.",
      "Editor de precisión: Máscaras editables, documentos multipágina, estilos y ajustes de imagen.",
      "Flujos repetibles: Plantillas semánticas y procesamiento por lotes en MaskID Pro.",
      "Exportación segura: Copias PDF o imagen rasterizadas con verificación posterior.",
      "Privacidad local: Cifrado en reposo, Vault, archivos temporales protegidos y sin seguimiento publicitario.",
      "Accesibilidad nativa: iPhone, iPad, teclado, VoiceOver y Dynamic Type."
    ],
    features_en: [
      "Capture and import: Camera, scanner, Photos, Files, PDF, and the Share Extension.",
      "Conservative OCR: Suggestions for identity, email, phone, IBAN, and card data, always subject to review.",
      "Precision editor: Editable masks, multi-page documents, styles, and image adjustments.",
      "Repeatable workflows: Semantic templates and batch processing in MaskID Pro.",
      "Secure export: Rasterized PDF or image copies with post-export verification.",
      "Local privacy: Encryption at rest, Vault, protected temporary files, and no advertising tracking.",
      "Native accessibility: iPhone, iPad, keyboard, VoiceOver, and Dynamic Type."
    ],
    audience:
      "Personas que deben compartir documentos generales o de identificación con inmobiliarias, alojamientos, agencias, profesionales, empresas o entidades durante alquileres, viajes, procesos legales y otros trámites puntuales.",
    audience_en:
      "People who need to share general or identity documents with landlords, accommodation providers, agencies, professionals, companies, or organizations during rentals, travel, legal processes, and other occasional procedures.",
    status: "published",
    featured: true,
    category: "Productividad",
    category_en: "Productivity",
    platform: ["iOS", "iPadOS", "watchOS"],
    supportEmail: "romerodev.app+shield@gmail.com",
    iconUrl: "assets/images/shield/maskid-appstore-icon.webp",
    coverImageUrl: "assets/images/shield/screens/simulator/01-home_es.jpg",
    videoUrl: "assets/videos/maskid-preview.mp4",
    screenshots: [
      "01-home",
      "02-capture",
      "03-editor",
      "04-ocr",
      "05-export",
      "06-gallery",
      "07-vault",
      "08-batch",
      "09-paywall",
      "10-settings"
    ],
    appStoreUrl: "https://apps.apple.com/es/app/maskid-protege-datos-privados/id6790398619",
    primaryCtaLabel: "Consíguelo en el App Store",
    primaryCtaLabel_en: "Get it on the App Store",
    primaryCtaUrl: "https://apps.apple.com/es/app/maskid-protege-datos-privados/id6790398619",
    secondaryCtaLabel: "Ver funciones",
    secondaryCtaLabel_en: "View features",
    secondaryCtaUrl: "/apps/shield#features",
    colorPrimary: "#e6b900",
    colorSecondary: "#22c55e",
    updatedAt: "2026-10-03",
    seo: {
      title: "MaskID - Protege tu identidad al compartir documentos | RomeroDev",
      description:
        "Oculta datos personales en documentos de identidad, alquileres, viajes y trámites legales. Comparte únicamente lo necesario con MaskID."
    },
    faq: [],
    legal: {
      privacy: {
        title: "Política de privacidad de MaskID",
        title_en: "MaskID Privacy Policy",
        updatedAt: "2026-07-20",
        body: []
      },
      terms: {
        title: "Términos de uso de MaskID",
        title_en: "MaskID Terms of Use",
        updatedAt: "2026-07-13",
        body: []
      }
    }
  },
  {
    id: "upledger",
    slug: "upledger",
    name: "UpLedger",
    tagline: "Tus finanzas claras, privadas y bajo control.",
    tagline_en: "Clear, private finances under your control.",
    shortDescription: "Registra movimientos, organiza cuentas y presupuestos, revisa tu patrimonio y toma decisiones con previsiones privadas.",
    shortDescription_en: "Track transactions, organize accounts and budgets, review your net worth, and plan ahead with private forecasts.",
    longDescription: "UpLedger convierte las finanzas personales en un sistema claro: cuentas, movimientos, presupuestos, patrimonio y previsiones en una experiencia diseñada para iPhone y iPad.",
    longDescription_en: "UpLedger turns personal finances into a clear system: accounts, transactions, budgets, net worth, and forecasts in an experience designed for iPhone and iPad.",
    problem: "Las hojas de cálculo y las apps que monetizan los datos convierten una tarea cotidiana en algo disperso, lento y poco confiable.",
    problem_en: "Spreadsheets and data-hungry apps turn an everyday task into a fragmented, slow, and untrustworthy experience.",
    benefits: [
      "Claridad diaria: entiende ingresos, gastos, cuentas y presupuestos desde una vista útil.",
      "Decisiones con contexto: revisa patrimonio y previsiones antes de comprometerte.",
      "Privacidad por diseño: tus registros se guardan en el dispositivo y en tu iCloud privado si activas sincronización."
    ],
    benefits_en: [
      "Daily clarity: understand income, expenses, accounts, and budgets from one useful view.",
      "Decisions with context: review net worth and forecasts before you commit.",
      "Privacy by design: records stay on-device and in your private iCloud when sync is enabled."
    ],
    features: [
      "Captura flexible: registra manualmente o inicia un borrador con texto, voz, recibo, Siri, Atajos o Apple Watch.",
      "Control antes de guardar: revisa y aprueba cada borrador para incorporarlo al libro.",
      "Cuentas y presupuestos: organiza categorías, reglas, gastos y límites mensuales.",
      "Facturas y movimientos recurrentes: prepara compromisos y consulta su impacto.",
      "Patrimonio y previsiones: revisa el flujo de caja, los patrones y escenarios futuros.",
      "Ecosistema Apple: iPhone, iPad, Apple Watch, widgets, Atajos y sincronización opcional con iCloud."
    ],
    features_en: [
      "Flexible capture: enter manually or start a draft with text, voice, a receipt, Siri, Shortcuts, or Apple Watch.",
      "Review before saving: check and approve each draft before it enters your ledger.",
      "Accounts and budgets: organize categories, rules, spending, and monthly limits.",
      "Bills and recurring transactions: prepare commitments and review their impact.",
      "Net worth and forecasts: review cash flow, patterns, and future scenarios.",
      "Apple ecosystem: iPhone, iPad, Apple Watch, widgets, Shortcuts, and optional iCloud sync."
    ],
    audience: "Personas que quieren gestionar sus finanzas personales sin publicidad, sin vender sus datos y sin perder tiempo en hojas de cálculo.",
    audience_en: "People who want to manage personal finances without ads, selling their data, or losing time in spreadsheets.",
    status: "published",
    featured: true,
    category: "Finanzas",
    category_en: "Finance",
    platform: ["iOS", "iPadOS", "watchOS"],
    supportEmail: "romerodev.app@gmail.com",
    iconUrl: "assets/images/upledger/upledger-appstore-icon.webp",
    screenshots: ["Resumen", "Facturas", "Capturar", "Plan", "Libro", "Tendencias", "Hogar", "Cuentas", "Detalle", "Ajustes"],
    appStoreUrl: "https://apps.apple.com/es/app/upledger-finanzas-personales/id6797293742",
    version: "1.1.2",
    primaryCtaLabel: "Descargar en el App Store",
    primaryCtaLabel_en: "Get it on the App Store",
    primaryCtaUrl: "https://apps.apple.com/es/app/upledger-finanzas-personales/id6797293742",
    secondaryCtaLabel: "Centro de soporte",
    secondaryCtaLabel_en: "Support center",
    secondaryCtaUrl: "/es/casos/upledger/soporte/",
    colorPrimary: "#2563eb",
    colorSecondary: "#14b8a6",
    updatedAt: "2026-10-13",
    promotionalText: "Consulta en Apple el precio vigente, las promociones disponibles y las condiciones de renovación antes de confirmar. La oferta puede variar por territorio y cuenta.",
    promotionalText_en: "Check Apple for the current price, available offers, and renewal terms before confirming. Offers may vary by territory and account.",
    seo: {
      title: "UpLedger: finanzas personales privadas y claras | RomeroDev",
      description: "Gestiona cuentas, gastos, presupuestos, patrimonio y previsiones desde iPhone o iPad con UpLedger.",
      keywords: "ingresos,dinero,hogar,control,cuenta,tarjeta,movimiento,recibo,meta,calendario,registro,diario,saldo",
      keywords_en: "spending,tracker,income,savings,household,receipt,transaction,account,calendar,plan,organizer,record"
    },
    pricing: [
      { name: "Mensual", name_en: "Monthly", price: "2,99 €", price_en: "€2.99", cadence: "/mes", cadence_en: "/month", description: "Precio estándar observado en App Store España el 13/10/2026; Apple muestra el importe final y las condiciones antes de confirmar.", description_en: "Standard price observed in the Spanish App Store on 13 Oct 2026; Apple shows the final amount and terms before confirmation.", isIndicative: true },
      { name: "Anual", name_en: "Annual", price: "22,99 €", price_en: "€22.99", cadence: "/año", cadence_en: "/year", description: "Precio estándar observado en App Store España el 13/10/2026. Puede haber ofertas; Apple muestra precio y renovación antes de confirmar.", description_en: "Standard price observed in the Spanish App Store on 13 Oct 2026. Offers may be available; Apple shows price and renewal terms before confirmation.", featured: true, isIndicative: true }
    ],
    freeFeatures: ["1 cuenta", "Hasta 2 reglas de clasificación", "Hasta 2 movimientos recurrentes", "1 miembro del hogar", "Registro manual y control de finanzas"],
    freeFeatures_en: ["1 account", "Up to 2 classification rules", "Up to 2 recurring transactions", "1 household member", "Manual finance tracking and control"],
    proFeatures: ["Límites ampliados para cuentas, reglas, movimientos recurrentes y hogar", "Previsiones ampliadas y análisis avanzado", "Sincronización opcional con iCloud", "Exportación CSV, JSON y PDF"],
    proFeatures_en: ["Higher limits for accounts, rules, recurring transactions, and household members", "Extended forecasts and advanced analysis", "Optional iCloud sync", "CSV, JSON, and PDF export"],
    faq: [
      { question: "¿UpLedger se conecta a mi banco?", question_en: "Does UpLedger connect to my bank?", answer: "No. UpLedger no se conecta a bancos ni solicita tus credenciales bancarias. Añades movimientos manualmente o con las herramientas de captura disponibles.", answer_en: "No. UpLedger does not connect to banks or request your bank credentials. Add transactions manually or with the available capture tools." },
      { question: "¿Cómo empiezo a organizar mis finanzas?", question_en: "How do I start organizing my finances?", answer: "Crea tus cuentas, introduce el saldo inicial y registra ingresos y gastos con fecha y categoría. La guía de esta página explica el recorrido paso a paso.", answer_en: "Create your accounts, enter opening balances, and record income and spending with dates and categories. The guide on this page walks you through it." },
      { question: "¿La captura añade directamente un movimiento?", question_en: "Does capture add a transaction immediately?", answer: "No. Dictado, texto e imágenes crean un borrador. Revisa importe, fecha, cuenta y categoría; el movimiento solo se incorpora cuando lo apruebas.", answer_en: "No. Dictation, text, and images create a draft. Review the amount, date, account, and category; the transaction is added only after you approve it." },
      { question: "¿Puede equivocarse el reconocimiento de recibos?", question_en: "Can receipt recognition be wrong?", answer: "Sí. OCR y dictado pueden omitir o interpretar mal datos. Compara siempre las sugerencias con el recibo original antes de aprobar.", answer_en: "Yes. OCR and dictation can omit or misread details. Always compare suggestions with the original receipt before approving." },
      { question: "¿Dónde se guardan mis datos?", question_en: "Where is my data stored?", answer: "Los datos se guardan localmente en el dispositivo. Si activas la sincronización, UpLedger utiliza tu contenedor privado de iCloud. Sin sincronización ni una exportación, puede que solo tengas una copia local.", answer_en: "Data is stored locally on your device. If you enable sync, UpLedger uses your private iCloud container. Without sync or an export, you may have only a local copy." },
      { question: "¿Qué necesito para sincronizar con iCloud?", question_en: "What do I need to sync with iCloud?", answer: "La sincronización es opcional y requiere iCloud Drive, sesión iniciada con tu Apple ID, permiso para UpLedger y espacio disponible en iCloud.", answer_en: "Sync is optional and requires iCloud Drive, an Apple ID sign-in, permission for UpLedger, and available iCloud storage." },
      { question: "¿Qué incluye el plan gratuito?", question_en: "What does the free plan include?", answer: "Incluye 1 cuenta, hasta 2 reglas de clasificación, hasta 2 movimientos recurrentes y 1 miembro del hogar. La app muestra los límites y la oferta vigentes.", answer_en: "It includes 1 account, up to 2 classification rules, up to 2 recurring transactions, and 1 household member. The app shows current limits and offers." },
      { question: "¿Qué desbloquea UpLedger Pro?", question_en: "What does UpLedger Pro unlock?", answer: "Amplía los límites del plan gratuito e incluye previsiones ampliadas, análisis avanzado, sincronización opcional con iCloud y exportación CSV, JSON y PDF.", answer_en: "It raises free-plan limits and includes extended forecasts, advanced analysis, optional iCloud sync, and CSV, JSON, and PDF export." },
      { question: "¿Las previsiones son una recomendación financiera?", question_en: "Are forecasts financial recommendations?", answer: "No. Son estimaciones informativas basadas en los datos y supuestos introducidos; no garantizan resultados ni sustituyen asesoramiento profesional.", answer_en: "No. They are informational estimates based on your records and assumptions; they do not guarantee results or replace professional advice." },
      { question: "¿Tengo que usar funciones de IA?", question_en: "Do I have to use AI features?", answer: "No. La asistencia inteligente es opcional. Los modelos locales no se descargan automáticamente; un proveedor externo requiere configuración y tu consentimiento antes de enviar el texto necesario.", answer_en: "No. Intelligent assistance is optional. Local models are not downloaded automatically; an external provider requires setup and your consent before necessary text is sent." },
      { question: "¿Qué comparte la opción Diagnósticos y uso?", question_en: "What does Diagnostics and usage share?", answer: "Es opcional. Si la activas, se envían eventos técnicos agregados y fallos; no se envían movimientos, saldos, comercios ni textos financieros.", answer_en: "It is optional. When enabled, aggregated technical events and crashes are sent; transactions, balances, merchants, and financial text are not." },
      { question: "¿Qué dispositivos son compatibles?", question_en: "Which devices are supported?", answer: "UpLedger requiere iOS o iPadOS 26 o posterior. Apple Watch y otras funciones del ecosistema requieren dispositivos y versiones compatibles.", answer_en: "UpLedger requires iOS or iPadOS 26 or later. Apple Watch and other ecosystem features require compatible devices and OS versions." },
      { question: "¿Cuál es el precio de UpLedger Pro?", question_en: "How much does UpLedger Pro cost?", answer: "En App Store España se observaron 2,99 € al mes, 22,99 € al año y 49,99 € por la compra de por vida el 13/10/2026. La disponibilidad puede variar por cuenta u oferta; confirma el importe y la renovación en la hoja de compra de Apple.", answer_en: "The Spanish App Store showed €2.99 monthly, €22.99 annually, and a €49.99 lifetime purchase on 13 Oct 2026. Availability may vary by account or offer; confirm the amount and renewal terms in Apple's purchase sheet." },
      { question: "¿Existe una compra de por vida?", question_en: "Is there a lifetime purchase?", answer: "La ficha de App Store España muestra UpLedger Pro Vitalicio por 49,99 € (observado el 13/10/2026). La disponibilidad depende de lo que Apple ofrezca a tu cuenta en la pantalla de compra.", answer_en: "The Spanish App Store listing shows UpLedger Pro Lifetime for €49.99 (observed on 13 Oct 2026). Availability depends on what Apple offers to your account in the purchase sheet." },
      { question: "¿Cómo restauro, cambio o cancelo mi suscripción?", question_en: "How do I restore, change, or cancel my subscription?", answer: "Restaura compras desde la pantalla de suscripción de UpLedger con el mismo Apple ID. Para cambiar o cancelar, abre Ajustes de iOS > tu nombre > Suscripciones. Eliminar la app no cancela la suscripción.", answer_en: "Restore purchases on UpLedger's subscription screen using the same Apple ID. To change or cancel, open iOS Settings > your name > Subscriptions. Deleting the app does not cancel a subscription." },
      { question: "¿Cómo contacto con soporte?", question_en: "How do I contact support?", answer: "Usa el centro de soporte de esta página para consultar ayuda y enviar una pregunta sobre UpLedger.", answer_en: "Use this page's support center to find help and send a question about UpLedger." }
    ],
    legal: {
      privacy: {
        title: "Política de privacidad de UpLedger",
        title_en: "UpLedger Privacy Policy",
        updatedAt: "2026-10-13",
        body: [
          "## 1. Responsable", "Responsable: Lester Romero Bernardo (RomeroDev), Calle Madre Juana María Condesa Lluch 6, Valencia, España. Contacto de privacidad: privacy@upledger.app.",
          "## 2. Datos y finalidad", "UpLedger almacena cuentas, movimientos, categorías, presupuestos, previsiones, preferencias y borradores para prestar las funciones de gestión financiera. No utiliza los datos financieros para publicidad ni los vende.",
          "## 3. Almacenamiento y sincronización", "Los datos se almacenan localmente mediante SwiftData. Si activas la sincronización, se usa el contenedor privado de iCloud asociado a tu Apple ID. Puedes eliminar datos desde la app. Si solo guardas datos localmente, perder o desinstalar la app puede eliminar tu única copia; exporta datos o activa iCloud si necesitas conservar una copia.",
          "## 4. Proveedores opcionales", "Apple procesa las compras con StoreKit. RevenueCat gestiona técnicamente el estado de la suscripción y no recibe movimientos ni saldos. Si activas Diagnósticos y uso, Firebase Analytics y Crashlytics reciben eventos técnicos y fallos agregados, nunca movimientos, importes, comercios, texto capturado, correo ni saldos.",
          "## 5. IA y servicios externos", "La asistencia inteligente local no transmite tus registros. Si configuras un proveedor de IA propio, UpLedger pide consentimiento antes de enviar el texto necesario a ese proveedor. Los tipos de cambio e inflación pueden consultar servicios públicos para la divisa o país solicitado, sin enviar tu historial financiero.",
          "## 6. Permisos", "Micrófono y reconocimiento de voz se solicitan para dictado; biometría para el bloqueo local; notificaciones para alertas; y los permisos solo se usan al activar la función correspondiente.",
          "## 7. Derechos y contacto", "Puedes solicitar acceso, rectificación, supresión, limitación, oposición, portabilidad o retirada del consentimiento escribiendo a privacy@upledger.app. También puedes reclamar ante la autoridad competente."
        ],
        body_en: [
          "## 1. Controller", "Controller: Lester Romero Bernardo (RomeroDev), Calle Madre Juana María Condesa Lluch 6, Valencia, Spain. Privacy contact: privacy@upledger.app.",
          "## 2. Data and purpose", "UpLedger stores accounts, transactions, categories, budgets, forecasts, preferences, and drafts to provide personal-finance features. It does not use financial data for advertising or sell it.",
          "## 3. Storage and sync", "Data is stored locally through SwiftData. If you enable sync, UpLedger uses the private iCloud container associated with your Apple ID. You can delete data in the app. If you store data only locally, losing or uninstalling the app may remove your only copy; export your data or enable iCloud if you need to keep a copy.",
          "## 4. Optional providers", "Apple processes purchases through StoreKit. RevenueCat technically manages subscription status and does not receive transactions or balances. If you enable Diagnostics and usage, Firebase Analytics and Crashlytics receive aggregated technical events and crashes, never transactions, amounts, merchants, captured text, email, or balances.",
          "## 5. AI and external services", "Local intelligent assistance does not transmit records. If you configure your own AI provider, UpLedger asks for consent before sending the text needed to that provider. Exchange rates and inflation may query public services for the requested currency or country without sending your financial history.",
          "## 6. Permissions", "Microphone and speech recognition are requested for dictation; biometrics for local lock; notifications for alerts; and every permission is used only when you enable its related feature.",
          "## 7. Rights and contact", "You can request access, rectification, erasure, restriction, objection, portability, or withdraw consent by writing to privacy@upledger.app. You may also complain to the competent authority."
        ]
      },
      terms: {
        title: "Términos de uso de UpLedger", title_en: "UpLedger Terms of Use", updatedAt: "2026-08-02",
        body: [
          "## 1. Aceptación", "Al instalar o utilizar UpLedger aceptas estos términos y la Política de privacidad.",
          "## 2. Naturaleza del servicio", "UpLedger es una herramienta de organización financiera personal. No presta asesoramiento financiero, fiscal, contable, legal ni de inversión, y no sustituye a un profesional cualificado.",
          "## 3. Uso responsable", "Eres responsable de revisar la información introducida, proteger tu dispositivo y Apple ID y utilizar la app de forma lícita. No debes intentar acceder a sistemas ajenos, eludir medidas de seguridad ni introducir datos de terceros sin autorización.",
          "## 4. Exactitud y disponibilidad", "Los cálculos, categorías, previsiones y sugerencias son informativos y pueden contener errores o depender de datos incompletos. Verifica cualquier decisión económica relevante. No garantizamos disponibilidad ininterrumpida de servicios de Apple o terceros.",
          "## 5. Propiedad intelectual", "UpLedger, su código, marca, diseño y materiales propios pertenecen a Lester Romero Bernardo (RomeroDev) o a sus licenciantes. Se concede una licencia personal, limitada, revocable y no transferible para usar la app conforme a estos términos.",
          "## 6. Compras", "Las funciones Pro se procesan mediante Apple y se rigen además por las Condiciones de suscripción publicadas en esta web y la información mostrada por App Store antes de comprar.",
          "## 7. Legislación y contacto", "Se aplica la legislación española, sin perjuicio de los derechos imperativos del consumidor. Contacto: romerodev.app@gmail.com."
        ],
        body_en: [
          "## 1. Acceptance", "By installing or using UpLedger, you accept these terms and the Privacy Policy.",
          "## 2. Nature of the service", "UpLedger is a personal-finance organization tool. It does not provide financial, tax, accounting, legal, or investment advice and does not replace a qualified professional.",
          "## 3. Responsible use", "You are responsible for reviewing entered information, protecting your device and Apple ID, and using the app lawfully. You must not attempt to access third-party systems, circumvent security measures, or enter third-party data without authorization.",
          "## 4. Accuracy and availability", "Calculations, categories, forecasts, and suggestions are informational and may be inaccurate or depend on incomplete data. Verify any relevant financial decision. We do not guarantee uninterrupted availability of Apple or third-party services.",
          "## 5. Intellectual property", "UpLedger, its code, brand, design, and own materials belong to Lester Romero Bernardo (RomeroDev) or its licensors. You receive a personal, limited, revocable, non-transferable license to use the app under these terms.",
          "## 6. Purchases", "Pro features are processed by Apple and are also governed by the Subscription Terms published on this website and the information the App Store displays before purchase.",
          "## 7. Law and contact", "Spanish law applies, without prejudice to mandatory consumer rights. Contact: romerodev.app@gmail.com."
        ]
      },
      subscriptions: {
        title: "Condiciones de suscripción de UpLedger Pro", title_en: "UpLedger Pro Subscription Terms", updatedAt: "2026-10-13",
        body: [
          "## 1. Planes", "UpLedger puede ofrecer funciones gratuitas y planes Pro mensuales o anuales. La disponibilidad de cada plan y oferta puede variar por territorio y cuenta.",
          "## 2. Precio, facturación y promociones", "En App Store España se observaron 2,99 € al mes y 22,99 € al año el 13/10/2026. Son precios observados, no una garantía de precio futuro. Apple muestra antes de confirmar el importe vigente, impuestos, moneda, duración, promociones, pruebas elegibles y precio de renovación.",
          "## 3. Renovación y cancelación", "Las suscripciones se renuevan automáticamente según las condiciones mostradas por Apple, salvo cancelación con la antelación indicada por Apple. Gestiona o cancela en Ajustes > tu nombre > Suscripciones. Eliminar la app no cancela una suscripción.",
          "## 4. Restauración y acceso", "Restaura una compra desde la pantalla de suscripción de UpLedger usando el mismo Apple ID. Al terminar el periodo pagado, las funciones Pro pueden dejar de estar disponibles; tus datos no se eliminan automáticamente.",
          "## 5. Compras únicas y reembolsos", "La ficha de App Store España mostraba UpLedger Pro Vitalicio por 49,99 € el 13/10/2026. La disponibilidad para cada cuenta y territorio se confirma en la hoja de compra de Apple. Apple gestiona pagos y solicitudes de reembolso en reportaproblem.apple.com.",
          "## 6. Contacto", "Para consultas sobre la suscripción, utiliza el centro de soporte de UpLedger."
        ],
        body_en: [
          "## 1. Plans", "UpLedger may offer free features and monthly or annual Pro plans. Plan and offer availability may vary by territory and account.",
          "## 2. Price, billing, and offers", "The Spanish App Store showed €2.99 monthly and €22.99 annually on 13 Oct 2026. These are observed prices, not a promise of future pricing. Before confirmation, Apple shows the current amount, taxes, currency, duration, promotions, eligible trials, and renewal price.",
          "## 3. Renewal and cancellation", "Subscriptions renew automatically under the terms Apple displays unless canceled within Apple's stated timeframe. Manage or cancel in Settings > your name > Subscriptions. Deleting the app does not cancel a subscription.",
          "## 4. Restore and access", "Restore a purchase from UpLedger's subscription screen using the same Apple ID. When a paid period ends, Pro features may no longer be available; your data is not automatically deleted.",
          "## 5. One-time purchases and refunds", "The Spanish App Store listing showed UpLedger Pro Lifetime for €49.99 on 13 Oct 2026. Availability for each account and territory is confirmed in Apple's purchase sheet. Apple handles payments and refund requests at reportaproblem.apple.com.",
          "## 6. Contact", "For subscription questions, use the UpLedger support center."
        ]

      }
    }
  },
  {
    id: "renuvia",
    slug: "renuvia",
    legacySlugs: ["expirely"],
    name: "Renuvia",
    tagline: "Convierte cada renovación en un expediente listo para actuar.",
    tagline_en: "Turn every renewal into a dossier ready for action.",
    shortDescription:
      "Un radar privado que convierte fechas de renovación en expedientes con preparación, requisitos e historial.",
    shortDescription_en:
      "A private radar that turns renewal dates into dossiers with readiness, requirements, and history.",
    longDescription:
      "Renuvia reúne tus fechas de renovación en un Radar vivo y convierte cada plazo en un expediente: emisor, referencia, checklist, documentos necesarios, siguiente acción e historial.",
    longDescription_en:
      "Renuvia brings renewal dates into a live Radar and turns each deadline into a dossier: issuer, reference, checklist, required documents, next action, and history.",
    problem:
      "Renovar no consiste solo en recordar una fecha: hay requisitos, documentos, responsables y decisiones previas que preparar. La información suele quedar repartida y la urgencia aparece demasiado tarde.",
    problem_en:
      "Renewing is not just remembering a date: there are requirements, documents, owners, and decisions to prepare. The information is scattered and urgency arrives too late.",
    benefits: [
      "Radar de preparación: Ve qué expediente necesita una decisión, un documento o contacto hoy.",
      "Playbooks de renovación: Adapta el checklist a pasaportes, inspecciones, seguros, contratos, garantías y permisos.",
      "Evidencia organizada: Conserva emisor, referencia, documentos requeridos, fechas y trazabilidad de cada renovación.",
      "Privacidad local: Añade manualmente sin conexión o captura con OCR en el dispositivo; todo queda revisable antes de guardar."
    ],
    benefits_en: [
      "Readiness Radar: See which dossier needs a decision, document, or contact today.",
      "Renewal playbooks: Adapt the checklist to passports, inspections, insurance, contracts, warranties, and permits.",
      "Organized evidence: Keep issuer, reference, required documents, dates, and renewal history together.",
      "Local privacy: Add entries offline or capture with on-device OCR; review everything before saving."
    ],
    features: [
      "Radar de preparación: Ordena expedientes por urgencia, preparación y siguiente acción.",
      "Playbooks: Inicia checklists específicos para identidad, vehículo, seguro, contrato, garantía, suscripción o permiso.",
      "Requisitos: Marca documentos reunidos y pendientes dentro del expediente.",
      "Historial de renovación: Conserva la fecha anterior, la nueva y cuándo registraste el cambio.",
      "Captura revisable: Usa cámara, Fotos, PDF o código de barras con OCR local y confirma cada campo.",
      "Privacidad y control: Sin cuenta, entrada manual offline, exportación CSV/JSON e iCloud opcional."
    ],
    features_en: [
      "Readiness Radar: Sort dossiers by urgency, readiness, and next action.",
      "Playbooks: Start focused checklists for identity, vehicle, insurance, contracts, warranties, subscriptions, or permits.",
      "Requirements: Mark gathered and missing documents inside each dossier.",
      "Renewal history: Preserve the previous date, the new date, and when the change was recorded.",
      "Reviewable capture: Use camera, Photos, PDF, or barcode with on-device OCR and confirm every field.",
      "Privacy and control: No account, offline manual entry, CSV/JSON export, and optional iCloud."
    ],
    audience:
      "Personas y hogares que necesitan preparar renovaciones reales —identidad, vehículo, seguros, contratos, garantías, suscripciones y permisos— sin depender de hojas de cálculo.",
    audience_en:
      "People and households who need to prepare real renewals—identity, vehicles, insurance, contracts, warranties, subscriptions, and permits—without spreadsheets.",
    status: "published",
    featured: true,
    category: "Productividad",
    category_en: "Productivity",
    platform: ["iOS", "iPadOS"],
    supportEmail: "romerodev.app+renuvia@gmail.com",
    supportedLocales: ["es", "en"],
    iconUrl: "assets/images/renuvia/renuvia-appstore-icon.webp",
    coverImageUrl: "assets/images/renuvia/screens/01_radar_es.png",
    videoUrl: "assets/videos/renuvia/renuvia-hero.mp4",
    screenshots: [
      "01_radar",
      "02_scanner",
      "03_review",
      "04_vault",
      "05_renewals",
      "06_analytics",
      "07_calendar",
      "08_alerts",
      "09_categories",
      "10_privacy"
    ],
    appStoreUrl: "https://apps.apple.com/es/app/renuvia-vencimientos/id6804756403",
    primaryCtaLabel: "Descargar en el App Store",
    primaryCtaLabel_en: "Get it on the App Store",
    primaryCtaUrl: "https://apps.apple.com/es/app/renuvia-vencimientos/id6804756403",
    secondaryCtaLabel: "Soporte de la app",
    secondaryCtaLabel_en: "App support",
    secondaryCtaUrl: "/es/casos/renuvia/soporte/",
    colorPrimary: "#4f46e5",
    colorSecondary: "#22d3ee",
    publishedAt: "2026-09-09",
    updatedAt: "2026-10-03",
    promotionalText:
      "No solo recuerdes la fecha: prepara el expediente, completa requisitos y conserva la historia de cada renovación.",
    promotionalText_en:
      "Do more than remember the date: prepare the dossier, complete requirements, and keep every renewal history.",
    seo: {
      title: "Renuvia: expedientes privados de renovación con Radar | RomeroDev",
      description:
        "Prepara renovaciones de identidad, vehículos, seguros, contratos, garantías y permisos con expedientes, checklist, documentos y Radar local.",
      keywords: "renovación,expediente,radar,checklist,documentos,seguro,contrato,garantía,permiso,OCR",
      keywords_en: "renewal,dossier,radar,checklist,documents,insurance,contract,warranty,permit,OCR"
    },
    pricing: renuviaPricing,
    freeFeatures: renuviaFreeFeatures,
    freeFeatures_en: renuviaFreeFeaturesEn,
    proFeatures: renuviaProFeatures,
    proFeatures_en: renuviaProFeaturesEn,
    faq: renuviaFaq,
    legal: renuviaLegal
  },
  {
    id: "buzzwatch",
    slug: "buzzwatch",
    name: "BuzzWatch",
    tagline: "Toda tu cartera de apps de App Store Connect, en una vista clara.",
    tagline_en: "Your App Store Connect app portfolio, in one clear view.",
    shortDescription: "Consulta reseñas, analítica, ventas, suscripciones, versiones y TestFlight de tus apps desde iPhone o iPad.",
    shortDescription_en: "Review ratings, analytics, sales, subscriptions, versions, and TestFlight data for your apps on iPhone or iPad.",
    longDescription: "BuzzWatch reúne el rendimiento y el estado de tus apps de App Store Connect: compara descargas, ventas e ingresos por app y territorio; consulta reseñas y valoración; revisa eventos y productos de suscripción, versiones, envíos a revisión y TestFlight. También permite registrar gastos compartidos o asignados a apps para estimar coste y beneficio.",
    longDescription_en: "BuzzWatch brings together the performance and status of your App Store Connect apps: compare downloads, sales, and proceeds by app and storefront; review customer ratings; inspect subscription events and products, versions, review submissions, and TestFlight. You can also track shared or app-specific expenses to estimate costs and profit.",
    problem: "La información de un portfolio vive en distintas secciones de App Store Connect y no siempre ofrece una vista práctica para comparar apps, revisar incidencias y entender costes.",
    problem_en: "Portfolio data is spread across App Store Connect, making it harder to compare apps, review issues, and understand costs in one workflow.",
    benefits: [
      "Cartera de apps: consulta fichas, versiones y estados disponibles de un vistazo.",
      "Rendimiento: compara descargas, ventas, ingresos, países y evolución por app.",
      "Suscripciones: revisa productos, planes y eventos reportados por Apple; un trial gratuito no cuenta como venta.",
      "Relación con clientes: filtra reseñas por estrellas y territorio y responde desde la app cuando Apple lo permite.",
      "Coste y beneficio: introduce gastos de herramientas y asígnalos a una o varias apps o al portfolio compartido.",
      "Privacidad local: guarda la clave API en el Llavero y los datos importados en el dispositivo."
    ],
    benefits_en: [
      "App portfolio: review listings, versions, and available statuses at a glance.",
      "Performance: compare downloads, sales, proceeds, storefronts, and trends by app.",
      "Subscriptions: inspect products, plans, and Apple-reported events; a free trial is not a sale.",
      "Customer feedback: filter reviews by star rating and storefront, and reply where Apple permits.",
      "Costs and profit: enter tool expenses and assign them to apps or the shared portfolio.",
      "Local privacy: keep the API key in Keychain and imported data on the device."
    ],
    features: [
      "Panel de cartera: clasificaciones, comparativas y cambios detectados entre las apps conectadas.",
      "App Analytics: consulta y solicita informes disponibles a través de App Store Connect.",
      "Ventas y finanzas: importa informes de Sales & Trends y financieros cuando la clave, el rol, el Vendor Number y la cuenta conceden acceso.",
      "Suscripciones e In-App Purchases: consulta el catálogo y los eventos que Apple exponga para cada app.",
      "Reseñas: distribución por estrellas y país, filtros, reseñas completas y respuestas compatibles.",
      "Versiones y TestFlight: consulta versiones, envíos a revisión, builds, grupos y comentarios de pruebas disponibles.",
      "Gastos de desarrollo: registra cuotas de Apple Developer, IA, dominios, hosting y herramientas; distribuye el coste entre apps o de forma general.",
      "Exportación local: guarda una copia de datos seleccionados sin incluir credenciales privadas."
    ],
    features_en: [
      "Portfolio dashboard: rankings, comparisons, and detected changes across connected apps.",
      "App Analytics: view and request reports available through App Store Connect.",
      "Sales and finance: import Sales & Trends and financial reports when the key, role, Vendor Number, and account grant access.",
      "Subscriptions and in-app purchases: inspect the catalog and events Apple exposes for each app.",
      "Reviews: rating and storefront distribution, filters, full review text, and supported replies.",
      "Versions and TestFlight: review available versions, review submissions, builds, groups, and tester feedback.",
      "Development expenses: track Apple Developer, AI, domain, hosting, and tool fees; allocate costs to selected apps or the shared portfolio.",
      "Local export: save selected data without private credentials."
    ],
    productNotes: [
      {
        title: "Los datos incompletos no se representan como cero",
        title_en: "Missing data is not reported as zero",
        body: "BuzzWatch distingue un valor cero de un informe que falta, un permiso insuficiente o un error de importación. Consulta el estado de cada fuente y contrástalo con App Store Connect.",
        body_en: "BuzzWatch distinguishes a zero value from a missing report, insufficient permission, or import error. Check each source status and compare it with App Store Connect."
      }
    ],
    audience: "Desarrolladores independientes y equipos pequeños que gestionan varias apps de App Store y quieren una visión conjunta de producto, rendimiento y coste.",
    audience_en: "Independent developers and small teams managing multiple App Store apps who need a shared view of product, performance, and cost.",
    status: "coming_soon",
    featured: true,
    category: "Productividad para desarrolladores",
    category_en: "Developer productivity",
    platform: ["iOS", "iPadOS"],
    supportedLocales: ["es", "en"],
    supportEmail: "romerodev.app@gmail.com",
    iconUrl: "assets/images/buzzwatch/buzzwatch-app-icon.png",
    screenshots: [],
    websiteUrl: absoluteUrl("/es/casos/buzzwatch/"),
    bundleIdentifier: "com.romerodev.buzzwatch",
    version: "1.0.0",
    primaryCtaLabel: "Ver funciones",
    primaryCtaLabel_en: "Explore features",
    primaryCtaUrl: "#features",
    secondaryCtaLabel: "Centro de ayuda",
    secondaryCtaLabel_en: "Help center",
    secondaryCtaUrl: "/support",
    colorPrimary: "#45c0b5",
    colorSecondary: "#f5b942",
    updatedAt: "2026-11-12",
    followEnabled: false,
    seo: {
      title: "BuzzWatch: analítica, ventas y reseñas de apps | RomeroDev",
      title_en: "BuzzWatch: app analytics, sales, and reviews | RomeroDev",
      description: "Organiza analítica, ventas, suscripciones, reseñas y estados de tus apps de App Store Connect. BuzzWatch está en preparación para iPhone y iPad.",
      description_en: "Organize App Store Connect analytics, sales, subscriptions, reviews, and app statuses. BuzzWatch is in preparation for iPhone and iPad.",
      keywords: "App Store Connect,analítica,ventas,reseñas,desarrollador,TestFlight,suscripciones,apps,finanzas",
      keywords_en: "App Store Connect,analytics,sales,reviews,developer,TestFlight,subscriptions,apps,finance",
      image: absoluteUrl("/assets/images/buzzwatch/buzzwatch-app-icon.png")
    },
    pricing: buzzwatchPricing,
    freeFeatures: buzzwatchFreeFeatures,
    freeFeatures_en: buzzwatchFreeFeaturesEn,
    proFeatures: buzzwatchProFeatures,
    proFeatures_en: buzzwatchProFeaturesEn,
    faq: buzzwatchFaq,
    guides: buzzwatchGuides,
    limitations: buzzwatchLimitations,
    legal: buzzwatchLegal,
    links: [
      { kind: "website", label: "Web de BuzzWatch", label_en: "BuzzWatch website", url: absoluteUrl("/es/casos/buzzwatch/"), isExternal: true },
      { kind: "support", label: "Soporte BuzzWatch", label_en: "BuzzWatch support", url: absoluteUrl("/es/casos/buzzwatch/soporte/"), isExternal: true },
      { kind: "feedback", label: "Enviar una consulta", label_en: "Contact support", url: "mailto:romerodev.app@gmail.com?subject=BuzzWatch%20support", isExternal: true },
      { kind: "privacy", label: "Política de privacidad", label_en: "Privacy policy", url: absoluteUrl("/es/casos/buzzwatch/privacidad/"), isExternal: true },
      { kind: "terms", label: "Términos y condiciones", label_en: "Terms and conditions", url: absoluteUrl("/es/casos/buzzwatch/terminos/"), isExternal: true },
      { kind: "subscriptions", label: "Precio y compra Lifetime", label_en: "Lifetime price and purchase", url: absoluteUrl("/es/casos/buzzwatch/suscripciones/"), isExternal: true }
    ]
  }
];

export const homeSections: HomeSection[] = [
  {
    title: "Producto antes que plantilla",
    body: "Cada app se presenta con contexto, problema, beneficios, soporte y documentación legal preparada para publicación."
  },
  {
    title: "Base estática, contenido dinámico",
    body: "El sitio exporta a GitHub Pages y se conecta a Supabase para administrar contenido, assets y contactos."
  },
  {
    title: "SEO técnico desde el inicio",
    body: "Metadatos, sitemap, datos estructurados y rutas limpias forman parte de la base, no de una fase posterior."
  }
];

export const testimonials: Testimonial[] = [];

export const generalFaq: FaqItem[] = [
  {
    question: "¿Puedes desarrollar una app completa desde cero?",
    answer:
      "Sí. El foco está en apps iOS y productos digitales con estrategia, UI, desarrollo, preparación de publicación y soporte."
  },
  {
    question: "¿Este sitio funciona sin servidor propio?",
    answer:
      "Sí. El frontend se exporta como estático para GitHub Pages. Supabase cubre autenticación, base de datos, storage y reglas de acceso."
  },
  {
    question: "¿Cómo se actualizan las páginas legales de una app?",
    answer:
      "Pueden editarse desde el panel admin y guardarse en Supabase. Para rutas nuevas se recomienda lanzar un nuevo deploy estático."
  }
];

// Supabase fetching helper
export async function fetchAppsFromSupabase(): Promise<AppItem[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return [];
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const { data: dbApps, error: appsError } = await supabase
      .from("apps")
      .select("*");

    if (appsError || !dbApps) {
      console.error("Error fetching apps from Supabase:", appsError);
      return [];
    }

    const { data: dbFaqs } = await supabase
      .from("app_faqs")
      .select("*")
      .order("sort_order", { ascending: true });

    const { data: dbLegal } = await supabase
      .from("app_legal_pages")
      .select("*");

    // Extended catalog surfaces are optional until the catalog migration has
    // been applied. Each result is intentionally independent so an older
    // Supabase project can still render the core catalog.
    const [sectionsResult, linksResult, mediaResult, snapshotsResult, reviewsResult, auditsResult, changelogResult, localizationResult, featureComparisonsResult] = await Promise.all([
      supabase.from("app_sections").select("*").order("sort_order", { ascending: true }),
      supabase.from("app_links").select("*").order("sort_order", { ascending: true }),
      supabase.from("app_media").select("*").order("sort_order", { ascending: true }),
      supabase.from("app_store_snapshots").select("*"),
      supabase.from("app_reviews").select("*").eq("is_published", true).order("review_date", { ascending: false }),
      supabase.from("app_catalog_audits").select("*"),
      supabase.from("app_changelog").select("*").order("release_date", { ascending: false }),
      supabase.from("app_changelog_localizations").select("*"),
      supabase.from("app_feature_comparisons").select("*").order("sort_order", { ascending: true })
    ]);
    const dbSections = sectionsResult.data ?? [];
    const dbLinks = linksResult.data ?? [];
    const dbMedia = mediaResult.data ?? [];
    const dbSnapshots = snapshotsResult.data ?? [];
    const dbReviews = reviewsResult.data ?? [];
    const dbAudits = auditsResult.data ?? [];
    const dbChangelog = changelogResult.data ?? [];
    const dbChangelogLocalizations = localizationResult.data ?? [];
    const dbFeatureComparisons = featureComparisonsResult.data ?? [];

    const mappedApps = await Promise.all(
      dbApps.map(async (app): Promise<AppItem> => {
        // Static generation consumes persisted App Store snapshots/reviews.
        // The explicit catalog sync job owns network reads from Apple's public
        // endpoints; keeping them out of page generation makes deploys
        // deterministic and prevents a storefront outage from hanging Pages.
        const persistedReviews = dbReviews.filter((r) => r.app_id === app.id || r.app_slug === app.slug);
        const reviews: AppStoreReview[] = [];

        const faq = (dbFaqs ?? [])
          .filter((f) => f.app_id === app.id && f.is_enabled !== false)
          .map((f) => ({
            question: f.question,
            question_en: f.question_en || undefined,
            answer: f.answer,
            answer_en: f.answer_en || undefined
          }));

        const privacyPage = (dbLegal ?? []).find((l) => l.app_id === app.id && l.kind === "privacy");
        const termsPage = (dbLegal ?? []).find((l) => l.app_id === app.id && l.kind === "terms");
        const subscriptionsPage = (dbLegal ?? []).find((l) => l.app_id === app.id && l.kind === "subscriptions");
        const safetyPage = (dbLegal ?? []).find((l) => l.app_id === app.id && l.kind === "safety");
        const storeSnapshot = dbSnapshots.find((s) => s.app_id === app.id || s.app_slug === app.slug);
        const allGuideSections = dbSections
          .filter((section) => section.app_id === app.id)
          .map((section) => ({
            id: section.id,
            sectionKey: section.section_key || undefined,
            title: section.title,
            titleEn: section.title_en || undefined,
            body: section.body,
            bodyEn: section.body_en || undefined,
            sortOrder: section.sort_order ?? 0
          }));
        const keyedGuideSections = allGuideSections.filter((section) => section.sectionKey);
        const guideSections = keyedGuideSections.length ? keyedGuideSections : allGuideSections;
        const links = dbLinks.filter((l) => l.app_id === app.id);
        const media = dbMedia.filter((m) => m.app_id === app.id);
        const audit = dbAudits.find((a) => a.app_id === app.id);
        const changelogRows = dbChangelog.filter((entry) => entry.app_id === app.id || entry.app_slug === app.slug);
        const changelogIds = new Set(changelogRows.map((entry) => entry.id));
        const changelogLocalizations = dbChangelogLocalizations.filter(
          (entry) => entry.app_slug === app.slug || changelogIds.has(entry.changelog_id)
        );
        const liveChangelog = changelogFromRows(changelogRows, changelogLocalizations);
        const featureComparisons = dbFeatureComparisons
          .filter((comparison) => comparison.app_id === app.id)
          .map((comparison) => ({
            id: comparison.id,
            appId: comparison.app_id,
            featureKey: comparison.feature_key,
            title: comparison.title,
            title_en: comparison.title_en || undefined,
            freeStatus: comparison.free_status,
            freeDetail: comparison.free_detail,
            freeDetail_en: comparison.free_detail_en || undefined,
            proStatus: comparison.pro_status,
            proDetail: comparison.pro_detail,
            proDetail_en: comparison.pro_detail_en || undefined,
            sortOrder: comparison.sort_order ?? 0,
            isEnabled: comparison.is_enabled !== false,
            sourceNote: comparison.source_note || undefined,
          }));

        return {
          id: app.id,
          slug: app.slug,
          name: app.name,
          tagline: app.tagline,
          tagline_en: app.tagline_en || undefined,
          shortDescription: app.short_description,
          shortDescription_en: app.short_description_en || undefined,
          longDescription: app.long_description,
          longDescription_en: app.long_description_en || undefined,
          problem: app.problem || "",
          problem_en: app.problem_en || undefined,
          benefits: app.benefits || [],
          benefits_en: app.benefits_en || [],
          features: app.features || [],
          features_en: app.features_en || [],
          audience: app.audience || "",
          audience_en: app.audience_en || undefined,
          status: app.status as AppItem["status"],
          featured: app.featured || false,
          category: app.category,
          category_en: app.category_en || undefined,
          platform: app.platform || [],
          supportedLocales: app.supported_locales?.length ? app.supported_locales : undefined,
          appStoreUrl: app.app_store_url || undefined,
          websiteUrl: app.website_url || undefined,
          supportEmail: app.support_email,
          iconUrl: app.icon_url || undefined,
          coverImageUrl: app.cover_image_url || undefined,
          screenshots: app.screenshots || [],
          videoUrl: app.video_url || undefined,
          primaryCtaLabel: app.primary_cta_label,
          primaryCtaLabel_en: app.primary_cta_label_en || undefined,
          primaryCtaUrl: app.primary_cta_url,
          secondaryCtaLabel: app.secondary_cta_label || undefined,
          secondaryCtaLabel_en: app.secondary_cta_label_en || undefined,
          secondaryCtaUrl: app.secondary_cta_url || undefined,
          colorPrimary: app.color_primary || undefined,
          colorSecondary: app.color_secondary || undefined,
          publishedAt: app.published_at || undefined,
          updatedAt: app.updated_at ? new Date(app.updated_at).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
          seo: {
            title: app.seo_title || `${app.name} - ${app.tagline}`,
            description: app.seo_description || app.short_description,
            image: app.seo_image || undefined
          },
          pricing: Array.isArray(app.pricing) ? app.pricing : [],
          freeFeatures: app.free_features || [],
          freeFeatures_en: app.free_features_en || [],
          proFeatures: app.pro_features || [],
          proFeatures_en: app.pro_features_en || [],
          featureComparisons: featureComparisons.length ? featureComparisons : undefined,
          links: links.length ? links.map((l) => ({
            kind: l.kind,
            label: l.label,
            label_en: l.label_en || undefined,
            url: l.url,
            isPrimary: Boolean(l.is_primary),
            isExternal: l.is_external !== false
          })) : undefined,
          media: media.length ? media.map((m) => ({
            kind: m.kind,
            path: m.path,
            alt: m.alt || app.name,
            alt_en: m.alt_en || undefined,
            locale: m.locale || undefined,
            sortOrder: m.sort_order ?? undefined,
            source: m.source || undefined
          })) : undefined,
          bundleIdentifier: app.bundle_identifier || undefined,
          version: app.version || undefined,
          buildNumber: app.build_number || undefined,
          followEnabled: app.follow_enabled !== false,
          completeness: audit ? {
            score: Number(audit.score ?? 0),
            missing: audit.missing_fields || [],
            verifiedAt: audit.verified_at || undefined,
            sourcePath: audit.source_path || undefined
          } : undefined,
          faq,
          guideSections,
          legal: {
            privacy: {
              title: privacyPage?.title || `Política de privacidad de ${app.name}`,
              title_en: privacyPage?.title_en || `Privacy policy of ${app.name}`,
              updatedAt: privacyPage?.updated_at ? new Date(privacyPage.updated_at).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
              body: privacyPage?.body ? privacyPage.body.split("\n").filter(Boolean) : [],
              body_en: privacyPage?.body_en ? privacyPage.body_en.split("\n").filter(Boolean) : []
            },
            terms: {
              title: termsPage?.title || `Términos y condiciones de ${app.name}`,
              title_en: termsPage?.title_en || `Terms and conditions of ${app.name}`,
              updatedAt: termsPage?.updated_at ? new Date(termsPage.updated_at).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
              body: termsPage?.body ? termsPage.body.split("\n").filter(Boolean) : [],
              body_en: termsPage?.body_en ? termsPage.body_en.split("\n").filter(Boolean) : []
            },
            subscriptions: subscriptionsPage ? {
              title: subscriptionsPage.title,
              title_en: subscriptionsPage.title_en || undefined,
              updatedAt: subscriptionsPage.updated_at ? new Date(subscriptionsPage.updated_at).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
              body: subscriptionsPage.body ? subscriptionsPage.body.split("\n").filter(Boolean) : [],
              body_en: subscriptionsPage.body_en ? subscriptionsPage.body_en.split("\n").filter(Boolean) : []
            } : undefined,
            safety: safetyPage ? {
              title: safetyPage.title,
              title_en: safetyPage.title_en || undefined,
              updatedAt: safetyPage.updated_at ? new Date(safetyPage.updated_at).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
              body: safetyPage.body ? safetyPage.body.split("\n").filter(Boolean) : [],
              body_en: safetyPage.body_en ? safetyPage.body_en.split("\n").filter(Boolean) : []
            } : undefined
          },
          averageRating: storeSnapshot?.average_rating,
          userRatingCount: storeSnapshot?.user_rating_count ?? 0,
          appStoreReviews: persistedReviews.length ? persistedReviews.map((r) => ({
            id: r.id,
            author: r.author,
            rating: r.rating,
            title: r.title || "",
            content: r.content,
            date: r.review_date || new Date(r.created_at).toISOString().split("T")[0],
            market: r.market || undefined,
            locale: r.locale || undefined,
            source: r.source || undefined,
            sourceUrl: r.source_url || undefined,
            externalId: r.external_id || undefined
          })) : reviews.map((r) => ({
            id: r.id,
            author: r.author,
            rating: r.rating,
            title: r.title,
            content: r.content,
            date: new Date(r.updatedAt).toISOString().split("T")[0],
            market: r.market,
            locale: r.locale,
            source: r.source,
            sourceUrl: r.sourceUrl,
            externalId: r.externalId
          })),
          appStore: storeSnapshot ? {
            trackName: storeSnapshot.track_name,
            version: storeSnapshot.version,
            buildNumber: storeSnapshot.build_number || undefined,
            releaseNotes: storeSnapshot.release_notes || undefined,
            currentVersionReleaseDate: storeSnapshot.current_version_release_date || undefined,
            minimumOsVersion: storeSnapshot.minimum_os_version || undefined,
            formattedPrice: storeSnapshot.formatted_price || undefined,
            developer: storeSnapshot.developer || undefined,
            languages: storeSnapshot.languages || [],
            fileSizeBytes: storeSnapshot.file_size_bytes || undefined,
            sourceUrl: storeSnapshot.track_view_url,
            syncedAt: storeSnapshot.synced_at
          } : undefined,
          changelog: liveChangelog.length ? liveChangelog : changelogFromSnapshot(appStoreSnapshot, app.slug)
        };
      })
    );

    return mappedApps;
  } catch (err) {
    console.error("Supabase dynamic fetch failed:", err);
    return [];
  }
}

export async function getApps(): Promise<AppItem[]> {
  const dbApps = await fetchAppsFromSupabase();
  const merged = apps.map(enrichKnownProduct);

  const longerList = <T,>(candidate: T[] | undefined, fallback: T[] | undefined): T[] | undefined => {
    if (!candidate?.length) return fallback;
    if (!fallback?.length || candidate.length >= fallback.length) return candidate;
    return fallback;
  };

  const textOr = (candidate: string | undefined, fallback: string): string => candidate?.trim() || fallback;
  const optionalTextOr = (candidate: string | undefined, fallback: string | undefined): string | undefined => candidate?.trim() || fallback;

  const mergeLegalPage = (
    fallback: AppItem["legal"]["privacy"],
    candidate: AppItem["legal"]["privacy"] | undefined
  ): AppItem["legal"]["privacy"] => ({
    ...fallback,
    ...candidate,
    title: textOr(candidate?.title, fallback.title),
    title_en: optionalTextOr(candidate?.title_en, fallback.title_en),
    updatedAt: textOr(candidate?.updatedAt, fallback.updatedAt),
    body: candidate?.body?.length ? candidate.body : fallback.body,
    body_en: candidate?.body_en?.length ? candidate.body_en : fallback.body_en
  });

  const mergeVitalsBudLegalPage = (
    fallback: AppItem["legal"]["privacy"],
    candidate: AppItem["legal"]["privacy"] | undefined,
    contactEmail: string
  ): AppItem["legal"]["privacy"] => {
    const page = mergeLegalPage(fallback, candidate);
    const replaceContact = (line: string) =>
      line.replaceAll("romerodev.app@gmail.com", contactEmail);
    return {
      ...page,
      body: page.body.map(replaceContact),
      body_en: page.body_en?.map(replaceContact)
    };
  };

  for (const dbApp of dbApps) {
    const idx = merged.findIndex(
      (a) => a.slug === dbApp.slug || a.legacySlugs?.includes(dbApp.slug)
    );
    if (idx >= 0) {
      const fallback = merged[idx];
      const isKinseraCurrentListing = fallback.slug === "kinsera";
      const isCulminaStoreReviewListing = fallback.slug === "culmina";
      const isVitalsBudPublicListing = fallback.slug === "vitalsbud";
      const isVitalsPathCurrentListing = fallback.slug === "vitalspath";
      const isVitalsPathContentMigrated = Boolean(dbApp.guideSections?.some((section) => section.sectionKey === "start"));
      const isStreakRepsCurrentListing = fallback.slug === "reps";
      const isSchoolSnapCurrentListing = fallback.slug === "schoolsnap";
      const isUpLedgerCurrentListing = fallback.slug === "upledger";
      const isRenuviaCurrentListing = fallback.slug === "renuvia";
      const fallbackHasConfiguredPrice = fallback.pricing?.some(
        (plan) => !/precio en app store|en desarrollo/i.test(plan.price)
      );
      merged[idx] = {
        ...fallback,
        ...dbApp,
        id: fallback.id,
        slug: fallback.slug,
        legacySlugs: fallback.legacySlugs,
        name: fallback.name,
        status: isCulminaStoreReviewListing || isVitalsBudPublicListing ? fallback.status : dbApp.status,
        // Supabase is the editable layer, but empty/short fields must never
        // erase the curated product record or its real media assets.
        tagline: isKinseraCurrentListing || isVitalsBudPublicListing || isStreakRepsCurrentListing || isUpLedgerCurrentListing ? fallback.tagline : textOr(dbApp.tagline, fallback.tagline),
        tagline_en: isKinseraCurrentListing || isVitalsBudPublicListing || isStreakRepsCurrentListing || isUpLedgerCurrentListing ? fallback.tagline_en : optionalTextOr(dbApp.tagline_en, fallback.tagline_en),
        shortDescription: isKinseraCurrentListing || isVitalsBudPublicListing || isVitalsPathCurrentListing || isStreakRepsCurrentListing || isUpLedgerCurrentListing ? fallback.shortDescription : textOr(dbApp.shortDescription, fallback.shortDescription),
        shortDescription_en: isKinseraCurrentListing || isVitalsBudPublicListing || isVitalsPathCurrentListing || isStreakRepsCurrentListing || isUpLedgerCurrentListing ? fallback.shortDescription_en : optionalTextOr(dbApp.shortDescription_en, fallback.shortDescription_en),
        longDescription: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.longDescription : textOr(dbApp.longDescription, fallback.longDescription),
        longDescription_en: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.longDescription_en : optionalTextOr(dbApp.longDescription_en, fallback.longDescription_en),
        problem: isUpLedgerCurrentListing ? fallback.problem : textOr(dbApp.problem, fallback.problem),
        problem_en: isUpLedgerCurrentListing ? fallback.problem_en : optionalTextOr(dbApp.problem_en, fallback.problem_en),
        benefits: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.benefits : longerList(dbApp.benefits, fallback.benefits) ?? [],
        benefits_en: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.benefits_en : longerList(dbApp.benefits_en, fallback.benefits_en),
        features: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.features : longerList(dbApp.features, fallback.features) ?? [],
        features_en: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.features_en : longerList(dbApp.features_en, fallback.features_en),
        audience: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.audience : textOr(dbApp.audience, fallback.audience),
        audience_en: isKinseraCurrentListing || isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.audience_en : optionalTextOr(dbApp.audience_en, fallback.audience_en),
        category: textOr(dbApp.category, fallback.category),
        category_en: optionalTextOr(dbApp.category_en, fallback.category_en),
        platform: isStreakRepsCurrentListing ? fallback.platform : longerList(dbApp.platform, fallback.platform) ?? fallback.platform,
        supportEmail: isVitalsBudPublicListing || isUpLedgerCurrentListing ? fallback.supportEmail : textOr(dbApp.supportEmail, fallback.supportEmail),
        appStoreUrl: isVitalsBudPublicListing ? fallback.appStoreUrl : optionalTextOr(dbApp.appStoreUrl, fallback.appStoreUrl),
        websiteUrl: isVitalsPathCurrentListing
          ? fallback.websiteUrl
          : optionalTextOr(dbApp.websiteUrl, fallback.websiteUrl),
        videoUrl: isVitalsBudPublicListing ? fallback.videoUrl : optionalTextOr(dbApp.videoUrl, fallback.videoUrl),
        iconUrl: isVitalsBudPublicListing ? fallback.iconUrl : optionalTextOr(dbApp.iconUrl, fallback.iconUrl),
        coverImageUrl: isVitalsBudPublicListing ? fallback.coverImageUrl : optionalTextOr(dbApp.coverImageUrl, fallback.coverImageUrl),
        screenshots: isVitalsBudPublicListing ? fallback.screenshots : longerList(dbApp.screenshots, fallback.screenshots) ?? [],
        links: isVitalsBudPublicListing ? fallback.links : dbApp.links?.length ? dbApp.links : fallback.links,
        media: isVitalsBudPublicListing ? fallback.media : dbApp.media?.length ? dbApp.media : fallback.media,
        bundleIdentifier: dbApp.bundleIdentifier ?? fallback.bundleIdentifier,
        version: isVitalsBudPublicListing ? undefined : isCulminaStoreReviewListing || isStreakRepsCurrentListing ? fallback.version : dbApp.version ?? fallback.version,
        buildNumber: isVitalsBudPublicListing ? undefined : isCulminaStoreReviewListing || isStreakRepsCurrentListing ? fallback.buildNumber : dbApp.buildNumber ?? fallback.buildNumber,
        supportedLocales: isVitalsBudPublicListing ? fallback.supportedLocales : dbApp.supportedLocales?.length ? dbApp.supportedLocales : fallback.supportedLocales,
        followEnabled: dbApp.followEnabled ?? fallback.followEnabled,
        completeness: isVitalsBudPublicListing ? fallback.completeness : dbApp.completeness ?? fallback.completeness,
        appStore: isVitalsBudPublicListing ? undefined : dbApp.appStore ?? fallback.appStore,
        changelog: isVitalsBudPublicListing ? undefined : dbApp.changelog?.length ? dbApp.changelog : fallback.changelog,
        appStoreReviews: dbApp.appStoreReviews?.length ? dbApp.appStoreReviews : fallback.appStoreReviews,
        averageRating: dbApp.averageRating ?? fallback.averageRating,
        userRatingCount: dbApp.userRatingCount ?? fallback.userRatingCount,
        promotionalText: isUpLedgerCurrentListing ? fallback.promotionalText : optionalTextOr(dbApp.promotionalText, fallback.promotionalText),
        promotionalText_en: isUpLedgerCurrentListing ? fallback.promotionalText_en : optionalTextOr(dbApp.promotionalText_en, fallback.promotionalText_en),
        primaryCtaLabel: isVitalsBudPublicListing ? fallback.primaryCtaLabel : textOr(dbApp.primaryCtaLabel, fallback.primaryCtaLabel),
        primaryCtaLabel_en: isVitalsBudPublicListing ? fallback.primaryCtaLabel_en : optionalTextOr(dbApp.primaryCtaLabel_en, fallback.primaryCtaLabel_en),
        primaryCtaUrl: isVitalsBudPublicListing ? fallback.primaryCtaUrl : textOr(dbApp.primaryCtaUrl, fallback.primaryCtaUrl),
        secondaryCtaLabel: optionalTextOr(dbApp.secondaryCtaLabel, fallback.secondaryCtaLabel),
        secondaryCtaLabel_en: optionalTextOr(dbApp.secondaryCtaLabel_en, fallback.secondaryCtaLabel_en),
        secondaryCtaUrl: optionalTextOr(dbApp.secondaryCtaUrl, fallback.secondaryCtaUrl),
        colorPrimary: optionalTextOr(dbApp.colorPrimary, fallback.colorPrimary),
        colorSecondary: optionalTextOr(dbApp.colorSecondary, fallback.colorSecondary),
        updatedAt: isKinseraCurrentListing || isCulminaStoreReviewListing || isVitalsBudPublicListing || isStreakRepsCurrentListing || isUpLedgerCurrentListing ? fallback.updatedAt : textOr(dbApp.updatedAt, fallback.updatedAt),
        pricing: isVitalsBudPublicListing || isStreakRepsCurrentListing || isSchoolSnapCurrentListing || isUpLedgerCurrentListing ? fallback.pricing : fallbackHasConfiguredPrice
          ? fallback.pricing
          : longerList(dbApp.pricing, fallback.pricing),
        freeFeatures: isKinseraCurrentListing || isCulminaStoreReviewListing || isVitalsBudPublicListing || isVitalsPathCurrentListing || isRenuviaCurrentListing || isSchoolSnapCurrentListing || isUpLedgerCurrentListing ? fallback.freeFeatures : longerList(dbApp.freeFeatures, fallback.freeFeatures),
        freeFeatures_en: isKinseraCurrentListing || isCulminaStoreReviewListing || isVitalsBudPublicListing || isVitalsPathCurrentListing || isRenuviaCurrentListing || isSchoolSnapCurrentListing || isUpLedgerCurrentListing ? fallback.freeFeatures_en : longerList(dbApp.freeFeatures_en, fallback.freeFeatures_en),
        proFeatures: isCulminaStoreReviewListing || isVitalsBudPublicListing || isRenuviaCurrentListing || isSchoolSnapCurrentListing || isUpLedgerCurrentListing ? fallback.proFeatures : longerList(dbApp.proFeatures, fallback.proFeatures),
        proFeatures_en: isCulminaStoreReviewListing || isVitalsBudPublicListing || isRenuviaCurrentListing || isSchoolSnapCurrentListing || isUpLedgerCurrentListing ? fallback.proFeatures_en : longerList(dbApp.proFeatures_en, fallback.proFeatures_en),
        faq: isVitalsPathCurrentListing
          ? isVitalsPathContentMigrated && dbApp.faq?.length ? dbApp.faq : fallback.faq
          : isKinseraCurrentListing || isCulminaStoreReviewListing || isVitalsBudPublicListing || isStreakRepsCurrentListing || isRenuviaCurrentListing || isSchoolSnapCurrentListing || isUpLedgerCurrentListing
            ? fallback.faq
            : longerList(dbApp.faq, fallback.faq) ?? [],
        guideSections: isVitalsPathCurrentListing && !isVitalsPathContentMigrated
          ? fallback.guideSections
          : dbApp.guideSections?.length ? dbApp.guideSections : fallback.guideSections,
        guides: isSchoolSnapCurrentListing || isStreakRepsCurrentListing ? fallback.guides : longerList(dbApp.guides, fallback.guides),
        productNotes: isStreakRepsCurrentListing ? fallback.productNotes : longerList(dbApp.productNotes, fallback.productNotes),
        limitations: isSchoolSnapCurrentListing || isStreakRepsCurrentListing ? fallback.limitations : longerList(dbApp.limitations, fallback.limitations),
        featureComparisons: isCulminaStoreReviewListing || isVitalsBudPublicListing || isRenuviaCurrentListing || isUpLedgerCurrentListing
          ? fallback.featureComparisons ?? getFallbackAppFeatureComparisons(fallback.slug)
          : dbApp.featureComparisons?.length ? dbApp.featureComparisons : fallback.featureComparisons ?? getFallbackAppFeatureComparisons(fallback.slug),
        seo: {
          ...fallback.seo,
          title: isKinseraCurrentListing || isVitalsBudPublicListing || isStreakRepsCurrentListing ? fallback.seo.title : textOr(dbApp.seo.title, fallback.seo.title),
          description: isKinseraCurrentListing || isVitalsBudPublicListing || isStreakRepsCurrentListing ? fallback.seo.description : textOr(dbApp.seo.description, fallback.seo.description),
          description_en: isKinseraCurrentListing || isStreakRepsCurrentListing ? fallback.seo.description_en : optionalTextOr(dbApp.seo.description_en, fallback.seo.description_en),
          keywords: isKinseraCurrentListing ? fallback.seo.keywords : optionalTextOr(dbApp.seo.keywords, fallback.seo.keywords),
          keywords_en: isKinseraCurrentListing ? fallback.seo.keywords_en : optionalTextOr(dbApp.seo.keywords_en, fallback.seo.keywords_en),
          image: optionalTextOr(dbApp.seo.image, fallback.seo.image)
        },
        legal: {
          privacy: isUpLedgerCurrentListing || isKinseraCurrentListing || (isVitalsPathCurrentListing && !isVitalsPathContentMigrated)
            ? fallback.legal.privacy
            : isVitalsBudPublicListing
              ? mergeVitalsBudLegalPage(fallback.legal.privacy, dbApp.legal.privacy, fallback.supportEmail)
              : mergeLegalPage(fallback.legal.privacy, dbApp.legal.privacy),
          terms: isUpLedgerCurrentListing || isKinseraCurrentListing || (isVitalsPathCurrentListing && !isVitalsPathContentMigrated)
            ? fallback.legal.terms
            : isVitalsBudPublicListing
              ? mergeVitalsBudLegalPage(fallback.legal.terms, dbApp.legal.terms, fallback.supportEmail)
              : mergeLegalPage(fallback.legal.terms, dbApp.legal.terms),
          subscriptions: isCulminaStoreReviewListing || isUpLedgerCurrentListing || isRenuviaCurrentListing || (isVitalsPathCurrentListing && !isVitalsPathContentMigrated)
            ? fallback.legal.subscriptions
            : fallback.legal.subscriptions || dbApp.legal.subscriptions
              ? isVitalsBudPublicListing
                ? mergeVitalsBudLegalPage(fallback.legal.subscriptions ?? dbApp.legal.subscriptions!, dbApp.legal.subscriptions, fallback.supportEmail)
                : mergeLegalPage(fallback.legal.subscriptions ?? dbApp.legal.subscriptions!, dbApp.legal.subscriptions)
              : undefined,
          safety: fallback.legal.safety || dbApp.legal.safety
            ? isKinseraCurrentListing ? fallback.legal.safety : mergeLegalPage(fallback.legal.safety ?? dbApp.legal.safety!, dbApp.legal.safety)
            : undefined
        }
      };
    } else {
      merged.push(dbApp);
    }
  }

  const normalized = merged.map(applyAppStoreSnapshot).map(enrichKnownProduct).map(applyCurrentStoreOffer);
  const curatedBuzzWatch = apps.find((app) => app.slug === "buzzwatch");
  return normalized.map((app) => {
    if (app.slug !== "buzzwatch" || !curatedBuzzWatch) return app;
    // Keep the public BuzzWatch profile curated and explicitly pre-release,
    // even if an older editable catalog row or storefront snapshot exists.
    return { ...app, ...curatedBuzzWatch, id: app.id, status: "coming_soon" };
  });
}

export async function getPublishedApps(): Promise<AppItem[]> {
  const all = await getApps();
  return all.filter((app) => app.status !== "archived");
}

export async function getFeaturedApps(): Promise<AppItem[]> {
  const all = await getPublishedApps();
  return all.filter((app) => app.featured);
}

export async function getAppBySlug(slug: string): Promise<AppItem | undefined> {
  const all = await getApps();
  return all.find((app) => app.slug === slug || app.legacySlugs?.includes(slug));
}

export function getAppRouteSlugs(app: Pick<AppItem, "slug" | "legacySlugs">): string[] {
  return [app.slug, ...(app.legacySlugs ?? [])];
}

// Fetch home sections from Supabase
export async function getHomeSections(): Promise<Record<string, HomeSection>> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return {};

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data } = await supabase
      .from("home_sections")
      .select("key, title, title_en, body, body_en, is_enabled")
      .order("sort_order", { ascending: true });
    if (!data) return {};

    const result: Record<string, HomeSection> = {};
    for (const row of data) {
      if (row.is_enabled) {
        result[row.key] = {
          title: row.title,
          title_en: row.title_en || undefined,
          body: row.body,
          body_en: row.body_en || undefined
        };
      }
    }
    return result;
  } catch (err) {
    console.error("Error fetching home sections:", err);
    return {};
  }
}

function isLiveLandingItem(item: { is_enabled: boolean; starts_at?: string | null; ends_at?: string | null }) {
  if (!item.is_enabled) return false;
  const now = Date.now();
  return (!item.starts_at || new Date(item.starts_at).getTime() <= now)
    && (!item.ends_at || new Date(item.ends_at).getTime() >= now);
}

export async function getLandingAnnouncements(): Promise<LandingAnnouncement[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return [];

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data, error } = await supabase
      .from("landing_announcements")
      .select("*")
      .eq("is_enabled", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []).filter(isLiveLandingItem) as LandingAnnouncement[];
  } catch (err) {
    console.error("Error fetching landing announcements:", err);
    return [];
  }
}

export async function getLandingSurveys(): Promise<LandingSurvey[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return [];

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data, error } = await supabase
      .from("landing_surveys")
      .select("*")
      .eq("is_enabled", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;

    const liveRows = (data ?? []).filter(isLiveLandingItem);
    return await Promise.all(liveRows.map(async (row) => {
      const { data: resultRows } = await supabase.rpc("get_landing_survey_results", { p_slug: row.slug });
      const results = Object.fromEntries(
        (resultRows ?? []).map((result: { option_id: string; votes: number | string }) => [result.option_id, Number(result.votes) || 0])
      );
      const options = (Array.isArray(row.options) ? row.options : []) as LandingSurveyOption[];
      return { ...row, options, results } as LandingSurvey;
    }));
  } catch (err) {
    console.error("Error fetching landing surveys:", err);
    return [];
  }
}

// Fetch testimonials from Supabase, falling back to real App Store reviews
// synced into the snapshot. Curated rows (if added in the Dashboard) take
// precedence; otherwise we surface the best real reviews, already filtered by
// the active locale so the section never shows fake quotes.
export async function getTestimonials(locale: "es" | "en" = "es"): Promise<Testimonial[]> {
  const curated = await fetchCuratedTestimonials();
  if (curated.length > 0) return curated;

  const entries = Object.entries(appStoreSnapshot);
  const result: Testimonial[] = [];
  for (const [slug, entry] of entries) {
    if (slug === "__changelog") continue;
    const app = entry as SnapshotEntry;
    const appName = app.trackName?.split(":")[0]?.trim() || slug;
    const reviews = reviewsForLocale(app.reviews, locale, 2).slice(0, 2);
    for (const r of reviews) {
      result.push({
        quote: r.content,
        name: r.author,
        role: locale === "es" ? `Reseña de ${appName}` : `${appName} review`
      });
    }
  }
  return result.slice(0, 6);
}

async function fetchCuratedTestimonials(): Promise<Testimonial[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return [];

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data } = await supabase
      .from("testimonials")
      .select("quote, quote_en, name, role, role_en")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });
    return (data ?? []).map((t) => ({
      quote: t.quote,
      quote_en: t.quote_en || undefined,
      name: t.name,
      role: t.role || "",
      role_en: t.role_en || undefined
    }));
  } catch (err) {
    console.error("Error fetching testimonials:", err);
    return [];
  }
}

// Fetch about profile from Supabase
export async function getAboutProfile(): Promise<any> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data } = await supabase
      .from("about_profiles")
      .select("*")
      .eq("slug", "lester-romero-bernardo")
      .maybeSingle();
    return data;
} catch (err) {
    console.error("Error fetching profile:", err);
    return null;
  }
}
