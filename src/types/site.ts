export type ThemeMode = 'auto' | 'light' | 'dark';

export interface StatItem {
  id: string;
  value: number;
  suffix?: string;
  label: string;
}

export interface SupplyTile {
  id: string;
  title: string;
  href: string;
}

export interface ProductItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  ctaLabel: string;
}

export interface DirectionCard {
  id: string;
  letter: string;
  percentage: number;
  title: string;
  description: string;
}

export interface WhyPrinciple {
  id: string;
  title: string;
  description: string;
}

export interface ClientItem {
  id: string;
  name: string;
  logoUrl: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  imageUrl: string;
  wide: boolean;
  gradient?: string;
}

export interface FloatHighlight {
  title: string;
  description: string;
}

export interface SiteConfig {
  themeMode: ThemeMode;
  brand: {
    name: string;
    subName: string;
    logoUrl: string;
    footerSummary: string;
  };
  contact: {
    emailLabel: string;
    email: string;
    phoneLabel: string;
    phone: string;
    whatsappNumber: string;
    address: string;
    facebookUrl: string;
    linkedinUrl: string;
  };
  hero: {
    headline: string;
    subtitle: string;
    primaryCtaText: string;
    secondaryCtaText: string;
    videoUrl: string;
    highlights: [FloatHighlight, FloatHighlight];
  };
  about: {
    tag: string;
    headline: string;
    paragraphs: string[];
    ctaText: string;
    imageUrl: string;
    imagePlaceholder: string;
    checklist: string[];
  };
  stats: StatItem[];
  tilesSection: {
    tag: string;
    headline: string;
    tiles: SupplyTile[];
  };
  productsSection: {
    tag: string;
    headline: string;
    ctaText: string;
    products: ProductItem[];
  };
  directionSection: {
    tag: string;
    headline: string;
    items: DirectionCard[];
  };
  whySection: {
    tag: string;
    headline: string;
    subtitle: string;
    imageUrl: string;
    imagePlaceholder: string;
    principles: WhyPrinciple[];
  };
  clientsSection: {
    tag: string;
    headline: string;
    clients: ClientItem[];
  };
  projectsSection: {
    tag: string;
    headline: string;
    projects: ProjectItem[];
  };
  ctaBanner: {
    tag: string;
    headline: string;
    subtitle: string;
    whatsappCtaText: string;
    quoteCtaText: string;
  };
  footer: {
    stayInTouchTitle: string;
    stayInTouchText: string;
    copyrightText: string;
    noticeText: string;
  };
}

export interface InquiryItem {
  id: string;
  type: 'quote' | 'newsletter';
  name: string;
  company: string;
  email: string;
  phone: string;
  product: string;
  message: string;
  status: 'new' | 'contacted';
  createdAt: string;
}
