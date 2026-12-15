export type LandingStat = {
  value: string;
  label: string;
};

const landingStats: LandingStat[] = [
  { value: "08", label: "Colleges" },
  { value: "61", label: "Academic programmes" },
  { value: "12K+", label: "University community" },
  { value: "24/7", label: "Digital access" },
];

export function getLandingStats(): LandingStat[] {
  return landingStats.map((stat) => ({ ...stat }));
}
