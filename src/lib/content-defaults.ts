import hero from "@/assets/hero.jpg";
import story from "@/assets/story.jpg";
import milk from "@/assets/milk.jpg";
import { storyImages } from "./story-images";

export type Lang = "sr" | "en" | "de";
export const LANGS = ["sr", "en", "de"] as const;
export const langLabels: Record<Lang, string> = { sr: "ME", en: "EN", de: "DE" };
export const isLang = (value: unknown): value is Lang => value === "sr" || value === "en" || value === "de";
type Localized = { sr?: string; en?: string; de?: string };
// German falls back to English, then to the original, wherever a translation is not entered yet.
export function localized(value: Localized, lang: Lang): string {
  return (lang === "de" ? value.de || value.en || value.sr : value[lang] || value.sr || value.en) || "";
}
export function resolveText(read: (key: string) => string | undefined, key: string, lang: Lang): string {
  const own = read(`t:${key}:${lang}`) ?? defaultTexts[key]?.[lang];
  if (lang === "de" && !own) return resolveText(read, key, "en");
  return own ?? "";
}

export const defaultImages: Record<string, string> = {
  hero,
  story,
  milk,
  "education.img": story,
  "visits.img": hero,
  "apartments.img": milk,
  ...storyImages,
};

export const defaultTexts: Record<string, { sr: string; en: string; de?: string }> = {
  "brand.name": { sr: "Farma Magarica", en: "Donkey Farm" },
  "page.home.title": { sr: "Prva početna", en: "First home page", de: "Erste Startseite" },
  "nav.home": { sr: "Početna", en: "Home" },
  "nav.story": { sr: "Naša priča", en: "Our story" },
  "nav.milk": { sr: "Mlijeko", en: "Milk" },
  "nav.contact": { sr: "Kontakt", en: "Contact" },
  "nav.education": { sr: "Edukacije", en: "Education" },
  "nav.visits": { sr: "Posjete", en: "Visits" },
  "nav.apartments": { sr: "Apartmani", en: "Apartments" },
  "hero.eyebrow": { sr: "Porodična farma od 2009.", en: "Family farm since 2009" },
  "hero.title": { sr: "Gdje magarci žive sporo, a mlijeko liječi", en: "Where donkeys live slowly and milk heals" },
  "hero.subtitle": {
    sr: "Na obroncima planine, naših trideset magarica pase slobodno, a mi ih muzemo ručno — kao što su to radili naši djedovi.",
    en: "On the mountain slopes, our thirty jennies graze freely, and we milk them by hand — just as our grandparents did.",
  },
  "hero.cta": { sr: "Pitaj o mlijeku", en: "Ask about the milk" },
  "hero.cta2": { sr: "Upoznaj farmu", en: "Meet the farm" },
  "story.eyebrow": { sr: "Naša priča", en: "Our story" },
  "story.title": { sr: "Sve je počelo s jednom magaricom po imenu Mila", en: "It all started with one jenny named Mila" },
  "story.p1": {
    sr: "Prije petnaest godina, naš djed je doveo Milu na imanje da pomaže u vinogradu. Ubrzo smo otkrili koliko su magarci nježni, pametni i privrženi.",
    en: "Fifteen years ago, our grandfather brought Mila to the estate to help in the vineyard. We soon discovered how gentle, clever and loyal donkeys are.",
  },
  "story.p2": {
    sr: "Danas brinemo o cijelom stadu. Svaka magarica ima ime, svoj pašnjak i svoje ždrijebe — mlijeko uzimamo tek kada mladunče dobije svoje.",
    en: "Today we care for a whole herd. Every jenny has a name, her own pasture and her foal — we only take milk once the young one has had its share.",
  },
  "stat1.value": { sr: "30", en: "30" },
  "stat1.label": { sr: "magarica u stadu", en: "jennies in the herd" },
  "stat2.value": { sr: "15", en: "15" },
  "stat2.label": { sr: "godina iskustva", en: "years of experience" },
  "stat3.value": { sr: "100%", en: "100%" },
  "stat3.label": { sr: "ručna mužnja", en: "hand milked" },
  "milk.eyebrow": { sr: "Magareće mlijeko", en: "Donkey milk" },
  "milk.title": { sr: "Najbliže majčinom mlijeku", en: "The closest to mother's milk" },
  "milk.text": {
    sr: "Magareće mlijeko je poznato još od Kleopatre. Bogato je vitaminima, a siromašno mastima — idealno za osjetljive stomake i njegu kože.",
    en: "Donkey milk has been treasured since Cleopatra. Rich in vitamins and low in fat — ideal for sensitive stomachs and skin care.",
  },
  "b1.title": { sr: "Za imunitet", en: "For immunity" },
  "b1.text": { sr: "Prirodni lizozim i laktoferin jačaju odbranu organizma.", en: "Natural lysozyme and lactoferrin support the body's defences." },
  "b2.title": { sr: "Za kožu", en: "For skin" },
  "b2.text": { sr: "Umiruje suhu i osjetljivu kožu, koristi se u sapunima i kremama.", en: "Soothes dry and sensitive skin, used in soaps and creams." },
  "b3.title": { sr: "Za djecu", en: "For children" },
  "b3.text": { sr: "Lako svarljivo, često podnošljivo kod alergije na kravlje mlijeko.", en: "Easily digestible, often tolerated by those allergic to cow's milk." },
  "education.eyebrow": { sr: "Edukacije", en: "Education" },
  "education.title": { sr: "Učimo zajedno o magarcima", en: "Learning about donkeys together" },
  "education.text": {
    sr: "Organizujemo radionice za škole, porodice i sve koji žele da nauče kako se brine o magarcima — od ishrane i mužnje do pravilnog ophođenja prema životinjama.",
    en: "We run workshops for schools, families and anyone who wants to learn how to care for donkeys — from feeding and milking to treating animals properly.",
  },
  "visits.eyebrow": { sr: "Posjete", en: "Visits" },
  "visits.title": { sr: "Dođite da upoznate stado", en: "Come and meet the herd" },
  "visits.text": {
    sr: "Vođene ture farmom, druženje s magarcima i degustacija svježeg mlijeka. Posjete traju oko sat vremena i prilagođene su djeci i odraslima.",
    en: "Guided farm tours, time with the donkeys and fresh milk tasting. Visits last about an hour and suit both children and adults.",
  },
  "apartments.eyebrow": { sr: "Apartmani", en: "Apartments" },
  "apartments.title": { sr: "Prenoćite na farmi", en: "Stay overnight on the farm" },
  "apartments.text": {
    sr: "Izdajemo udobne apartmane u sklopu farme. Probudite se uz pogled na pašnjake i zvuke stada. Rezervacije su moguće tokom cijele godine — javite nam se za slobodne termine.",
    en: "We rent out comfortable apartments on the farm. Wake up to views of the pastures and the sounds of the herd. Reservations are available all year round — contact us for available dates.",
  },
  "chat.title": { sr: "Imate pitanje o mlijeku?", en: "A question about the milk?" },
  "chat.text": {
    sr: "Naš asistent zna sve o upotrebi magarećeg mlijeka — od doziranja do njege kože.",
    en: "Our assistant knows all about using donkey milk — from dosage to skin care.",
  },
  "contact.eyebrow": { sr: "Posjetite nas", en: "Visit us" },
  "contact.title": { sr: "Vrata farme su uvijek otvorena", en: "The farm gate is always open" },
  "contact.text": {
    sr: "Dođite da upoznate stado, probate svježe mlijeko i prošetate pašnjacima.",
    en: "Come meet the herd, taste fresh milk and walk through the pastures.",
  },
  "contact.address": { sr: "Selo Bukovica bb, Crna Gora", en: "Bukovica village, Montenegro" },
  "contact.phone": { sr: "+382 67 000 000", en: "+382 67 000 000" },
  "contact.email": { sr: "info@farmamagarica.me", en: "info@donkeyfarm.me" },
  "contact.hours": { sr: "Svaki dan 9–18h", en: "Every day 9am–6pm" },
  "footer.text": { sr: "S ljubavlju prema magarcima.", en: "Made with love for donkeys." },
};
