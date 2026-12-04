import { CENTERS, DISTRICTS } from "./centers";

/** needs: "center" = district + center (search by code/name), "district" = district only, "none" = nothing extra */
export type Need = "center" | "district" | "none";
export const ROLES = [
  { key: "MRCU", label: "MS-CIT Regional Coordination Unit (MRCU)", needs: "none" },
  { key: "KRCU", label: "KLiC Regional Coordination Unit (KRCU)", needs: "none" },
  { key: "ALC", label: "ALC Coordinator", needs: "center" },
  { key: "LF", label: "Learning Facilitator (LF)", needs: "center" },
  { key: "SBU", label: "Strategic Business Unit (SBU)", needs: "none" },
  { key: "DCU", label: "DCU (District Coordination Unit)", needs: "district" },
  { key: "SDC", label: "Skill Development Catalyst (SDC)", needs: "none" },
  { key: "ORG", label: "Organizer Team", needs: "none" },
] as const;
export type RoleKey = (typeof ROLES)[number]["key"];
export const roleByKey = (k: string) => ROLES.find(r => r.key === k);
export { CENTERS, DISTRICTS };

/** Value stored in `centerCode`. The attendance software groups/IDs people by this field,
 *  so roles without a center get a stable pseudo-code: "DCU-NAGPUR", "MRCU", "SBU", ... */
export const pseudoCode = (role: RoleKey, district?: string) =>
  role === "DCU" ? `DCU-${(district || "").toUpperCase()}` : role;
