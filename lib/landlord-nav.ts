export type LandlordPillar = "advertise" | "paperwork" | "management";

export interface LandlordPillarConfig {
  id: LandlordPillar;
  href: string;
  labelKey: string;
  descriptionKey: string;
}

export const LANDLORD_PILLARS: LandlordPillarConfig[] = [
  {
    id: "advertise",
    href: "/landlord/listings",
    labelKey: "landlordNav.advertise",
    descriptionKey: "landlordNav.advertiseDesc",
  },
  {
    id: "paperwork",
    href: "/landlord/paperwork",
    labelKey: "landlordNav.paperwork",
    descriptionKey: "landlordNav.paperworkDesc",
  },
  {
    id: "management",
    href: "/landlord/rent-management",
    labelKey: "landlordNav.management",
    descriptionKey: "landlordNav.managementDesc",
  },
];

const PILLAR_PATHS: Record<LandlordPillar, string[]> = {
  advertise: [
    "/landlord/listings",
    "/landlord/publish",
    "/landlord/visits",
    "/landlord/appointments",
    "/landlord/availability",
    "/landlord/messages",
  ],
  paperwork: [
    "/landlord/paperwork",
    "/landlord/applications",
    "/landlord/leases",
    "/landlord/quick-actions",
    "/landlord/locations",
  ],
  management: ["/landlord/rent-management"],
};

export function getActiveLandlordPillar(pathname: string): LandlordPillar | null {
  if (pathname === "/landlord" || pathname === "/landlord/dashboard") return "advertise";

  for (const [pillar, paths] of Object.entries(PILLAR_PATHS) as [
    LandlordPillar,
    string[],
  ][]) {
    if (paths.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
      return pillar;
    }
  }

  return null;
}

export function shouldShowLandlordNav(pathname: string): boolean {
  if (!pathname.startsWith("/landlord")) return false;
  if (/^\/landlord\/[a-f0-9-]{36}$/i.test(pathname)) return false;
  return (
    getActiveLandlordPillar(pathname) !== null ||
    pathname === "/landlord/profile" ||
    pathname === "/landlord/dashboard" ||
    pathname === "/landlord"
  );
}
