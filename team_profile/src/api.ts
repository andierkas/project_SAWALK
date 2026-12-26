import type { ProfileData, Team } from "./types";

const API_BASE = `${window.location.protocol}//${window.location.hostname}:3000`;

export async function loadProfile(): Promise<ProfileData> {
  const res = await fetch(`${API_BASE}/api/me`, {
    credentials: "include"
  });

  if (res.status === 401) {
    window.location.href = "/login";
    throw new Error("Не авторизован");
  }

  if (!res.ok) {
    throw new Error(`Не удалось загрузить команду (${res.status})`);
  }

  const data = (await res.json()) as { team: Record<string, string | null> };
  const row = data.team;

  const members = [];
  for (let i = 1; i <= 6; i += 1) {
    const fullName = row[`player_${i}`];
    if (fullName) {
      members.push({
        fullName,
        role: i === 1 ? ("captain" as const) : ("member" as const),
        group: row[`group_${i}`] ?? ""
      });
    }
  }

  const team: Team = {
    name: row.team_name ?? "",
    members
  };

  return { team, submissions: [] };
}