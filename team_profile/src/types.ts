export type MemberRole = "captain" | "member";

export interface Member {
  fullName: string;
  role: MemberRole;
  group: string;
}

export interface Team {
  name: string;
  members: Member[];
}

export interface ProfileData {
  team: Team;
  submissions: never[];
}