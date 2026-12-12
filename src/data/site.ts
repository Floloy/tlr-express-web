/**
 * Central site data.
 *
 * Everything here is either supplied by the client or an explicitly marked
 * placeholder. Do not add invented phone numbers, clients, certifications,
 * fleet capacities or coverage claims: see README.md > Data still pending.
 */

const env = import.meta.env;

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export const site = {
  name: 'TLR Express',
  legalName: 'Transportes & Servicios Los Reyes S.A.C.',
  ruc: '20481890919',
  slogan: 'Entrega a tiempo',
  foundedYear: 2008,
  country: 'Perú',
  url: stripTrailingSlash(env.PUBLIC_SITE_URL || 'https://tlrexpress.pe'),
  email: (env.PUBLIC_CONTACT_EMAIL || '').trim(),
  phone: (env.PUBLIC_CONTACT_PHONE || '+51 989 163 661').trim(),
  whatsapp: (env.PUBLIC_WHATSAPP_NUMBER || '51989163661').trim(),
  quoteEndpoint: (env.PUBLIC_QUOTE_ENDPOINT || '/api/quote').trim(),
  instagram: 'https://www.instagram.com/tlr_express.pe',
  tiktok: 'https://www.tiktok.com/@tlr_express.pe',
  /**
   * External Libro de Reclamaciones URL. Empty until the company provides its
   * official link; when configured, it is shown only in the footer's legal section.
   */
  complaintsUrl: (env.PUBLIC_COMPLAINTS_URL || '').trim(),
  description:
    'TLR Express, transportes y servicios Los Reyes S.A.C.: transporte terrestre de carga pesada y voluminosa, almacenaje y distribución desde Lima y Trujillo hacia todo el Perú.',
} as const;

export interface NavItem {
  href: string;
  label: string;
  /** Match this pathname prefix to mark the item as current. */
  match: string;
}

export const nav: NavItem[] = [
  { href: '/', label: 'Inicio', match: '/' },
  { href: '/servicios/', label: 'Servicios y Flota', match: '/servicios' },
  { href: '/contacto/', label: 'Contacto y Sedes', match: '/contacto' },
];

export interface Sede {
  id: 'lima' | 'trujillo' | 'trujillo-el-porvenir';
  eyebrow: string;
  name: string;
  addressLines: string[];
  mapQuery?: string;
  note: string;
}

export const sedes: Sede[] = [
  {
    id: 'lima',
    eyebrow: 'Sede Lima',
    name: 'Lima',
    addressLines: [],
    note: 'Coordinación de recepción y despacho en Lima.',
  },
  {
    id: 'trujillo',
    eyebrow: 'Sede Trujillo',
    name: 'Trujillo',
    addressLines: [],
    note: 'Coordinación de recepción y despacho en Trujillo.',
  },
  {
    id: 'trujillo-el-porvenir',
    eyebrow: 'Sede Trujillo - El Porvenir',
    name: 'Trujillo - El Porvenir',
    addressLines: [],
    note: 'Coordinación de recepción y despacho en El Porvenir.',
  },
];

export interface FleetUnit {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  bullets: string[];
}

/**
 * Fleet categories are deliberately qualitative. No tonnage, volume, length,
 * daily-departure or coverage figures were confirmed by the company, so none
 * are published here.
 */
export const fleet: FleetUnit[] = [
  {
    slug: 'furgon',
    name: 'Furgones cerrados',
    tagline: 'Carga seca protegida',
    description:
      'Unidad cerrada para mercadería que necesita resguardo frente a lluvia, polvo y manipulación: abarrotes, textiles, repuestos y cajas paletizadas.',
    image: '/img/flota-furgon.svg',
    imageAlt: 'Ilustración de un furgón cerrado de carga',
    bullets: ['Carga seca y paletizada', 'Resguardo de la mercadería', 'Ideal para distribución urbana'],
  },
  {
    slug: 'plataforma',
    name: 'Plataformas abiertas',
    tagline: 'Carga sobredimensionada',
    description:
      'Plataforma para maquinaria, estructuras metálicas, tuberías y materiales de construcción que requieren carga y descarga con equipo.',
    image: '/img/flota-plataforma.svg',
    imageAlt: 'Ilustración de un camión plataforma con carga industrial',
    bullets: ['Maquinaria y estructuras', 'Amarre y eslingado', 'Carga y descarga coordinada'],
  },
  {
    slug: 'trailer',
    name: 'Semirremolques',
    tagline: 'Despachos de gran volumen',
    description:
      'Semirremolque para despachos completos desde el puerto, almacenes o fábricas hacia provincias, con coordinación de ruta.',
    image: '/img/flota-trailer.svg',
    imageAlt: 'Ilustración de un semirremolque de carga de gran volumen',
    bullets: ['Volúmenes mayores', 'Rutas nacionales', 'Coordinación de despacho'],
  },
];

export const cargoSolutions = [
  {
    title: 'Carga seca y paletizada',
    description:
      'Abarrotes, textiles, ferretería y cajas paletizadas que necesitan viajar protegidas y consolidadas.',
  },
  {
    title: 'Maquinaria y carga especial',
    description:
      'Equipos industriales, estructuras y materiales que requieren plataforma, amarre y coordinación de maniobras.',
  },
  {
    title: 'Almacenaje y consolidación',
    description:
      'Recepción en sede, consolidación de pedidos y despacho coordinado para distribuidores y comercios.',
  },
];

export const sectors = [
  { title: 'Distribuidores mayoristas', description: 'Abarrotes, bebidas y consumo masivo.' },
  { title: 'Comercios y ferreterías', description: 'Repuestos, herramientas y materiales.' },
  { title: 'Talleres y fábricas', description: 'Insumos, maquinaria y producto terminado.' },
  { title: 'Importadores y exportadores', description: 'Carga desde el puerto y almacenes.' },
];

/** Macro-regions only. Specific routes and frequencies are quoted per shipment. */
export const corridors = [
  {
    name: 'Costa',
    description:
      'Despachos a lo largo de la costa peruana. La disponibilidad se confirma según la ruta y la fecha de tu cotización.',
  },
  {
    name: 'Sierra',
    description:
      'Unidades y coordinación para rutas de sierra. Coordinamos la unidad adecuada al tipo y volumen de carga.',
  },
  {
    name: 'Selva',
    description:
      'Coordinación de despachos hacia la selva, con planificación de ruta y tiempos informados al cotizar.',
  },
];

export const processSteps = [
  {
    title: 'Cuéntanos tu carga',
    description: 'Origen, destino, tipo de mercadería y peso estimado. Con eso dimensionamos la unidad.',
  },
  {
    title: 'Recibe tu cotización',
    description: 'Te enviamos la tarifa y la disponibilidad por el canal que indiques en el formulario.',
  },
  {
    title: 'Coordinamos el recojo',
    description: 'Definimos fecha, sede o dirección de recojo y la documentación del despacho.',
  },
  {
    title: 'Seguimos tu entrega',
    description: 'Coordinamos la entrega en destino con el contacto que registres para la carga.',
  },
];

export const legalLinks = [
  { href: '/privacidad/', label: 'Política de privacidad' },
  { href: '/terminos/', label: 'Términos y condiciones' },
  { href: '/cookies/', label: 'Política de cookies' },
];

export const contactPending = {
  phone: 'Teléfono por confirmar',
  email: 'Correo por confirmar',
  hours: 'Horario de atención por confirmar',
  whatsapp: 'WhatsApp por confirmar',
} as const;

export function whatsappHref(message: string): string | null {
  if (!/^\d{9,15}$/.test(site.whatsapp)) return null;
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function mailtoHref(subject?: string): string | null {
  if (!site.email) return null;
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `mailto:${site.email}${query}`;
}

export function telHref(): string | null {
  const digits = site.phone.replace(/[^\d+]/g, '');
  return digits.length >= 6 ? `tel:${digits}` : null;
}

export function mapsHref(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
