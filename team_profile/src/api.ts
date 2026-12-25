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
    { fullName: "Семён Волков", role: "captain", university: "Национальный Исследовательский Университет - Высшая Школа Экономики", group: "РИС-42-67" },
    { fullName: "Сидорова Мария Александровна", role: "member", university: "НИУ ВШЭ - Казахстан", group: "РИС-42-67" },
    { fullName: "Андрей Петров", role: "member", university: "МГУ", group: "ВМК-21-3" },
    { fullName: "Василий Козлов", role: "member", university: "МГУ", group: "ВМК-21-3" }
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

async function fetchJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (res.status === 401) {
    clearToken();
    window.location.href = "/login";
    throw new Error("Токен недействителен");
  }

  if (!res.ok) {
    throw new Error(`Не удалось загрузить ${url} (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export async function fetchTeam(token: string): Promise<Team> {
  return fetchJson<Team>("/api/me/team", token);
}

export async function fetchSubmissions(token: string): Promise<Submission[]> {
  return fetchJson<Submission[]>("/api/me/submissions", token);
}

export async function loadProfile(): Promise<ProfileData> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    return {
      team: MOCK_TEAM,
      submissions: MOCK_SUBMISSIONS
    };
  }

  const token = requireAuth();
  const [team, submissions] = await Promise.all([
    fetchTeam(token),
    fetchSubmissions(token)
  ]);
  return { team, submissions };
}