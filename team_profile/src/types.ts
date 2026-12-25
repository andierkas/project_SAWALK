export type MemberRole = "captain" | "member";

export interface Member {
  fullName: string;
  role: MemberRole;
  university: string;
  group: string;
}

export interface Team {
  name: string;
  members: Member[];
}

export type SubmissionStatus = "not_sent" | "sent" | "checked";

export interface Submission {
  riddleId: number;
  riddleTitle: string;
  status: SubmissionStatus;
  submittedAt: string | null;
  canSubmit: boolean;
}

export interface ProfileData {
  team: Team;
  submissions: Submission[];
}

export type LoadState = "loading" | "error" | "ready";

export interface AnswerFormOptions {
  riddleId: number;
  onSuccess?: () => void;
}

export interface SawalkAnswerFormApi {
  mount: (container: HTMLElement, options: AnswerFormOptions) => void;
}

declare global {
  interface Window {
    SawalkAnswerForm?: SawalkAnswerFormApi;
  }
}