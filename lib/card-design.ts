export type CardTemplate = "classic" | "modern" | "dark";
export type CardOrientation = "portrait" | "landscape";

export type CardStudent = {
  id: string;
  studentNumber: string;
  firstName: string;
  middleName: string;
  lastName: string;
  firstNameAm: string;
  middleNameAm: string;
  lastNameAm: string;
  college: string;
  department: string;
  program: string;
  studyYear: number;
  photoUrl?: string;
  issueDate: string;
  expiryDate: string;
  verificationUrl?: string;
};

export type CardSettings = {
  validityYears: number;
  defaultTemplate: CardTemplate;
  signatoryName: string;
  signatureStorageKey?: string;
  universityName?: string;
  universityNameAm?: string;
};

export const CARD_TEMPLATES: Array<{ id: CardTemplate; name: string; description: string }> = [
  { id: "classic", name: "Classic", description: "University crest, formal white panel" },
  { id: "modern", name: "Modern", description: "Clean green geometry and profile rail" },
  { id: "dark", name: "Dark", description: "Premium emerald and gold security finish" },
];

export function cardDisplayName(student: CardStudent) {
  return [student.firstName, student.middleName, student.lastName].filter(Boolean).join(" ");
}

export function cardExpiryDate(issueDate: Date, validityYears: number) {
  const expiry = new Date(issueDate);
  expiry.setFullYear(expiry.getFullYear() + validityYears);
  return expiry.toISOString().slice(0, 10);
}

export function formatCardDate(value: string) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "2-digit", timeZone: "UTC" }).format(date);
}
