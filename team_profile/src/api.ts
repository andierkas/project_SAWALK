import type { ProfileData, Submission, Team } from "./types";

export const USE_MOCK = true;

const TOKEN_KEY = "token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function requireAuth(): string {
  const token = getToken();
  if (!token) {
    window.location.href = "/login";
    throw new Error("Нет токена - редирект на логин");
  }
  return token;
}

const MOCK_TEAM: Team = {
  name: "Шмакодявкис",
  members: [
    { fullName: "Волков Семён", role: "captain", university: "НИУ ВШЭ - Пермь", group: "РИС-47-62" },
    { fullName: "Сидорова Мария Александровна", role: "member", university: "НИУ ВШЭ - Астана", group: "РИС-42-67" },
    { fullName: "Петров Андрей Антонович", role: "member", university: "МГУ", group: "ВМК-21-32" },
    { fullName: "Козлов Василий Игоревич", role: "member", university: "МГУ", group: "ВМК-21-3" }
  ]
};

const MOCK_SUBMISSIONS: Submission[] = [
  { riddleId: 1, riddleTitle: "Загадка 1: ...", status: "sent", submittedAt: "2026-05-10T14:32:00Z", canSubmit: false },
  { riddleId: 2, riddleTitle: "Загадка тюремная: ...", status: "checked", submittedAt: "2026-05-10T15:10:00Z", canSubmit: false },
  { riddleId: 3, riddleTitle: "Загадка от партнёра: ...", status: "not_sent", submittedAt: null, canSubmit: true },
  { riddleId: 4, riddleTitle: "Загадка 4: ...", status: "not_sent", submittedAt: null, canSubmit: true },
  { riddleId: 5, riddleTitle: "Ещё одна загадка", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 6, riddleTitle: "Последняя финальная загадка", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 7, riddleTitle: "Загадка. ПОСЛЕДНЯЯ ГОНКА: ...", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 8, riddleTitle: "акдагаЗ: ...", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 9, riddleTitle: "Вайбкод загадка: ...", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 10, riddleTitle: "НеВайбкод загадка: ...", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 11, riddleTitle: "Загадка про загадку: ...", status: "not_sent", submittedAt: null, canSubmit: false },
  { riddleId: 12, riddleTitle: "Фантазия кончилась... Загадка: ...", status: "not_sent", submittedAt: null, canSubmit: false }
];

export async function loadProfile(): Promise<ProfileData> {
  await new Promise((r) => setTimeout(r, 600));
  return {
    team: MOCK_TEAM,
    submissions: MOCK_SUBMISSIONS
  };
}