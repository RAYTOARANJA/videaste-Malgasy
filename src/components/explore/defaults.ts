import type { ExploreContent } from "./types";

const D = "/explore-demo";

/**
 * Contenu de démonstration (texte de la maquette).
 * Le futur panneau /admin remplacera ces valeurs via la prop `content`.
 */
export const defaultExploreContent: ExploreContent = {
  brand: {
    logoUrl: "",
    siteName: "Edit Market Pro",
    tagline: "Digital Assets & Creative Resources",
  },
  hero: {
    heading: "Designing spaces. Elevating lives.",
    text: "Architecture that inspires. Interiors that reflect you.",
    stats: [
      { value: "250+", label: "Projects Completed" },
      { value: "Ambala, Haryana", label: "Proudly based in and serving India" },
    ],
    search: { placeholder: "Search projects, products, categories…", action: "/search", param: "q", buttonLabel: "Search" },
    since: "SINCE 2000",
    autoplayMs: 6500,
    direction: "ltr",
    categories: [
      { id: "c1", title: "Residential", subtitle: "Villas & homes", cardMediaUrl: `${D}/p1.jpg`, backgroundMediaUrl: `${D}/featured.jpg`, href: "/catalog/residential" },
      { id: "c2", title: "Interiors", subtitle: "Living spaces", cardMediaUrl: `${D}/p2.jpg`, backgroundMediaUrl: `${D}/about.jpg`, href: "/catalog/interiors" },
      { id: "c3", title: "Commercial", subtitle: "Work & retail", cardMediaUrl: `${D}/p3.jpg`, backgroundMediaUrl: `${D}/p3.jpg`, href: "/catalog/commercial" },
      { id: "c4", title: "Bedrooms", subtitle: "Calm & light", cardMediaUrl: `${D}/p4.jpg`, backgroundMediaUrl: `${D}/p4.jpg`, href: "/catalog/bedrooms" },
      { id: "c5", title: "Villas", subtitle: "Modern living", cardMediaUrl: `${D}/featured.jpg`, backgroundMediaUrl: `${D}/p1.jpg`, href: "/catalog/villas" },
    ],
  },
  about: {
    title: "Inspired by purpose. Driven by detail.",
    text: "Aakriti Architects is a premier architecture and interior design studio based in Ambala, creating timeless spaces since 2000. We believe in thoughtful design that blends functionality, aesthetics, and craftsmanship — tailored to the way you live, work, and dream.",
    features: [
      { icon: "star", title: "Client First", text: "Your vision is our foundation." },
      { icon: "sofa", title: "Timeless Design", text: "Spaces that age beautifully and function effortlessly." },
      { icon: "check", title: "End-to-End Expertise", text: "From concept to completion, we handle it all." },
    ],
    button: { label: "More About Us", href: "/about" },
    imageUrl: `${D}/about.jpg`,
    badgeLabel: "Since",
    badgeValue: "2000",
    badgeText: "Building trust. Designing the future.",
  },
  services: {
    title: "Complete design solutions for every space.",
    items: [
      { icon: "building", title: "Architectural Design", text: "Innovative architecture that blends form, function and context." },
      { icon: "sofa", title: "Interior Design", text: "Interiors that express your style and enhance daily living." },
      { icon: "home", title: "Residential Projects", text: "Beautiful homes crafted around your lifestyle and aspirations." },
      { icon: "building", title: "Commercial Projects", text: "Functional, modern spaces that elevate business environments." },
      { icon: "factory", title: "Industrial Projects", text: "Efficient, future-ready facilities designed for performance." },
      { icon: "plan", title: "Planning & Consultation", text: "Smart planning and expert guidance for better decisions." },
    ],
  },
  gallery: {
    title: "Spaces that speak our design language.",
    speedSeconds: 40,
    items: [
      { id: "g1", imageUrl: `${D}/p1.jpg`, alt: "Project 1" },
      { id: "g2", imageUrl: `${D}/p2.jpg`, alt: "Project 2" },
      { id: "g3", imageUrl: `${D}/p3.jpg`, alt: "Project 3" },
      { id: "g4", imageUrl: `${D}/p4.jpg`, alt: "Project 4" },
    ],
  },
  subcategories: {
    title: "Browse by project type",
    text: "Tap a frame to open its collection.",
    exploreAll: { label: "Explore All Projects", href: "/explore/all" },
    speedSeconds: 45,
    items: [
      { id: "s1", title: "Modern villas", mediaUrl: `${D}/p3.jpg`, href: "/catalog/villas" },
      { id: "s2", title: "Living rooms", mediaUrl: `${D}/p2.jpg`, href: "/catalog/living" },
      { id: "s3", title: "Facades", mediaUrl: `${D}/p1.jpg`, href: "/catalog/facades" },
      { id: "s4", title: "Bedrooms", mediaUrl: `${D}/p4.jpg`, href: "/catalog/bedrooms" },
      { id: "s5", title: "Lounges", mediaUrl: `${D}/about.jpg`, href: "/catalog/lounges" },
    ],
  },
  featured: {
    eyebrow: "Featured project",
    title: "Modern living. Timeless elegance.",
    description: "This residence is a perfect balance of modern architecture and warm interiors, designed to offer comfort, openness and sophistication.",
    details: ["Location: Ambala, Haryana", "Project Type: Residential", "Area: 7,500 sq. ft."],
    mediaUrl: `${D}/featured.jpg`,
    buttonLabel: "View Product",
    href: "/product/featured",
  },
  quote: {
    title: "Trusted by homeowners and businesses alike.",
    text: "Aakriti Architects transformed our vision into a stunning reality. Their attention to detail, creativity and professionalism made the entire journey seamless and enjoyable.",
    author: "Ritika & Arjun Mehta",
    place: "Ambala",
    avatarUrl: `${D}/avatar.jpg`,
    rating: "4.6 Rating on Google",
  },
  contact: {
    title: "Let's create something extraordinary together.",
    text: "Book a consultation with our design experts.",
    phone: "+91 94160 55307",
    email: "aakritiarch@yahoo.com",
    address: "Manauli House, 41-F, Jail Road, near Sector-1 Entry Gate, Ambala, Haryana 134003",
    button: { label: "Book Consultation", href: "/contact" },
    videoUrl: `${D}/p2.jpg`,
  },
  footer: {
    copyright: "© 2024 Aakriti Architects. All Rights Reserved.",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
};
