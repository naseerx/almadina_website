// Text shared by the admin pages, in both languages. Text used by one page
// only lives in that page.
import type { Lang } from "./installments.ts";

// Project types and stage names are saved in Urdu, and the client tracker shows
// them as saved. English is only for display in the admin area.
export const PROJECT_TYPES = ["تجارتی", "رہائشی", "مسجد", "پلازہ", "ولا"];

export const DEFAULT_STAGES = [
  "جائے وقوع کی تیاری",
  "بنیاد",
  "چنائی / ڈھانچہ",
  "چھت کا کام",
  "پلستر",
  "بجلی و پلمبنگ",
  "بڑھئی کا کام",
  "ٹائلنگ و فرش",
  "رنگ کاری",
  "آخری تکمیل",
  "چابی کی حوالگی",
];

const ENGLISH = new Map([
  ["تجارتی", "Commercial"],
  ["رہائشی", "Residential"],
  ["مسجد", "Mosque"],
  ["پلازہ", "Plaza"],
  ["ولا", "Villa"],
  ["جائے وقوع کی تیاری", "Site preparation"],
  ["بنیاد", "Foundation"],
  ["چنائی / ڈھانچہ", "Masonry and structure"],
  ["چھت کا کام", "Roof work"],
  ["پلستر", "Plaster"],
  ["بجلی و پلمبنگ", "Electrical and plumbing"],
  ["بڑھئی کا کام", "Carpentry"],
  ["ٹائلنگ و فرش", "Tiling and flooring"],
  ["رنگ کاری", "Painting"],
  ["آخری تکمیل", "Final finishing"],
  ["چابی کی حوالگی", "Key handover"],
]);

const URDU = new Map([...ENGLISH].map(([urdu, english]) => [english.toLowerCase(), urdu]));

/** A saved type or stage name in the chosen language. Custom names stay as typed. */
export function showTerm(saved: string, lang: Lang): string {
  return (lang === "en" && ENGLISH.get(saved)) || saved;
}

/** What to save for a typed type or stage name: the Urdu one if it is built in. */
export function savedTerm(typed: string): string {
  const name = typed.trim();
  return URDU.get(name.toLowerCase()) ?? name;
}

/** 24 اکتوبر، 2026 or 24 Oct 2026 */
export function formatDate(date: string, lang: Lang): string {
  return new Date(date).toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
}

const UR = {
  dashboard: "ڈیش بورڈ",
  active: "فعال",
  completed: "مکمل",
  inProgress: "جاری ہے",
  cancel: "منسوخ",
  confirmDelete: "ہاں، حذف کریں",
  linkCreated: "عوامی لنک بن گیا",
  linkRevoked: "عوامی لنک منسوخ ہو گیا",
  changeFailed: "تبدیلی محفوظ نہیں ہو سکی",
  createLink: "عوامی لنک بنائیں",
  projectName: "پروجیکٹ کا نام",
  clientName: "کلائنٹ کا نام",
  address: "پتہ",
  startDate: "شروع کی تاریخ",
  buildStages: "تعمیراتی مراحل",
  deleteProject: "پروجیکٹ حذف کریں",
  deleteProjectTitle: "پروجیکٹ حذف کریں؟",
  deleteProjectWarning: "یہ عمل واپس نہیں ہو سکتا۔ اس پروجیکٹ کے تمام مراحل اور میڈیا بھی مستقل طور پر حذف ہو جائیں گے۔",
  projectDeleted: "پروجیکٹ حذف کر دیا گیا",
  projectDeleteFailed: "پروجیکٹ حذف نہیں ہو سکا",
};

const EN: typeof UR = {
  dashboard: "Dashboard",
  active: "Active",
  completed: "Completed",
  inProgress: "In progress",
  cancel: "Cancel",
  confirmDelete: "Yes, delete",
  linkCreated: "Public link created",
  linkRevoked: "Public link turned off",
  changeFailed: "The change could not be saved",
  createLink: "Create public link",
  projectName: "Project name",
  clientName: "Client name",
  address: "Address",
  startDate: "Start date",
  buildStages: "Construction stages",
  deleteProject: "Delete project",
  deleteProjectTitle: "Delete this project?",
  deleteProjectWarning: "This cannot be undone. All stages and media in this project will also be permanently deleted.",
  projectDeleted: "Project deleted",
  projectDeleteFailed: "The project could not be deleted",
};

export const COMMON = { ur: UR, en: EN };
