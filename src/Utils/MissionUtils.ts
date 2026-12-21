import { getManualUrl, getModuleIdToName } from "./ModSearchUtils";

const MISSIONS_URL = "https://bombs.samfun.dev/json/missionsreduced";

type MissionBomb = {
  modules: number;
  strikes: number;
  widgets: number;
  time: number;
};

type Mission = {
  name: string;
  missionId?: string | null;
  inGameName?: string | null;
  authors: string[];
  bombs: MissionBomb[];
  moduleList: string[];
  designedForTP: boolean;
  tpSolve: boolean;
  completions: number;
};

type MissionManuals = {
  manuals: { modName: string; manualUrl: string }[];
  /** Module IDs without a manual (e.g. pools like ALL_SOLVABLE) */
  skipped: string[];
};

function sortKey(name: string) {
  return name.replace(/^the /i, '').toLowerCase();
}

let missionsRequest: Promise<Mission[]> | null = null;
/** Fetches the mission list (once per page load, unless it fails). */
const fetchMissions = () => {
  missionsRequest ??= fetch(MISSIONS_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<Mission[]>;
    })
    .then((missions) =>
      missions.sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name)))
    )
    .catch((error) => {
      missionsRequest = null;
      throw error;
    });
  return missionsRequest;
};

/** The manuals for every module in a mission, sorted by name. */
const getMissionManuals = async (mission: Mission): Promise<MissionManuals> => {
  const moduleIdToName = await getModuleIdToName();
  const names = new Set<string>();
  const skipped: string[] = [];
  for (const moduleId of mission.moduleList) {
    const name = moduleIdToName.get(moduleId);
    if (name) names.add(name);
    else skipped.push(moduleId);
  }
  return {
    manuals: [...names]
      .sort((a, b) => a.localeCompare(b))
      .map((modName) => ({ modName, manualUrl: getManualUrl(modName) })),
    skipped,
  };
};

const formatTime = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

const searchMissions = (missions: Mission[], query: string) => {
  const q = query.trim().toLowerCase();
  if (!q) return missions;
  return missions.filter(
    (mission) =>
      mission.name.toLowerCase().includes(q) ||
      mission.inGameName?.toLowerCase().includes(q) ||
      mission.missionId?.toLowerCase().includes(q) ||
      mission.authors.some((author) => author.toLowerCase().includes(q))
  );
};

export { fetchMissions, formatTime, getMissionManuals, searchMissions };
export type { Mission, MissionManuals };
