const KEYS = {
  users: 'teamsync_users_v1',
  session: 'teamsync_session_v1',
  connections: 'teamsync_connections_v1',
  teams: 'teamsync_teams_v1',
  tasks: 'teamsync_tasks_v1',
  progress: 'teamsync_progress_v1',
  activityLog: 'teamsync_activity_log_v1',
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    if (value === null && key === KEYS.session) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

export function loadAppState() {
  const rawUsers = readJSON(KEYS.users, []).filter((u) => !u.isSample);
  const validUserIds = new Set(rawUsers.map((u) => u.id));
  const rawSession = readJSON(KEYS.session, null);
  const validSession = rawSession && validUserIds.has(rawSession) ? rawSession : null;

  return {
    users: rawUsers,
    sessionUserId: validSession,
    connections: readJSON(KEYS.connections, []).filter((c) => !c.isSample),
    teams: readJSON(KEYS.teams, []).filter((t) => !t.isSample),
    tasks: readJSON(KEYS.tasks, []).filter((t) => !t.isSample),
    progressByUser: readJSON(KEYS.progress, {}),
    activityLog: readJSON(KEYS.activityLog, []).filter((a) => !a.isSample),
  };
}

export function saveAppState(state) {
  writeJSON(KEYS.users, state.users);
  writeJSON(KEYS.session, state.sessionUserId);
  writeJSON(KEYS.connections, state.connections);
  writeJSON(KEYS.teams, state.teams);
  writeJSON(KEYS.tasks, state.tasks);
  writeJSON(KEYS.progress, state.progressByUser);
  writeJSON(KEYS.activityLog, state.activityLog || []);
}

export function clearSessionStorage() {
  try {
    localStorage.removeItem(KEYS.session);
  } catch {
    // Ignore storage errors
  }
}

export function getDefaultProgress() {
  return {
    claimedChallengeIds: [],
    manualCompletedChallengeIds: [],
    learnedSkills: [],
    completedProjects: [],
    skillGapChecksRun: 0,
    rankingHistory: [],
  };
}

export function createId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
