const KEYS = {
  users: 'teamsync_users_v1',
  session: 'teamsync_session_v1',
  connections: 'teamsync_connections_v1',
  teams: 'teamsync_teams_v1',
  tasks: 'teamsync_tasks_v1',
  progress: 'teamsync_progress_v1',
  activityLog: 'teamsync_activity_log_v1',
  workspaceCreditVersion: 'teamsync_workspace_completion_credit_v1',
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
    workspaceCreditVersion: readJSON(KEYS.workspaceCreditVersion, 0),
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
  writeJSON(KEYS.workspaceCreditVersion, state.workspaceCreditVersion || 0);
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
    exampleConnectionIds: [],
    challengeCompletionNotes: {},
    workspaceCompletedChallengeIds: [],
  };
}

export function createId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}



// Provision an actual local project workspace owned by each student, without inventing members.
export function ensureStarterTeams(state, at = new Date().toISOString()) {
  let next = state;
  for (const user of state.users) {
    if (user.isSample || !user.password) continue;
    const progress = { ...getDefaultProgress(), ...(next.progressByUser[user.id] || {}) };
    if (progress.starterTeamProvisioned) continue;
    const hasTeam = next.teams.some((team) => (team.memberIds || []).includes(user.id));
    const teamId = `teamsync-workspace-${user.id}`;
    const team = {
      id: teamId, name: 'TeamSync AI Development',
      description: 'Improve the TeamSync AI student collaboration platform, including discovery, challenges and project milestones.',
      neededSkills: ['React', 'UI/UX Design', 'Testing', 'Git'],
      ownerId: user.id, memberIds: [user.id], pendingInviteIds: [],
      completed: false, createdAt: at, isStarter: true, isSample: false,
    };
    const tasks = [
      { title: 'Review teammate discovery', description: 'Verify the student filters and connection workflow.' },
      { title: 'Review challenges and rewards', description: 'Test challenge progress, claims, and leaderboard updates.' },
    ].map((item, index) => ({
      ...item, id: `${teamId}-task-${index + 1}`, teamId, assigneeId: user.id,
      status: 'To Do', priority: 'Medium', milestone: 'Platform quality', 
      deadline: new Date(Date.parse(at) + (index + 3) * 86400000).toISOString().slice(0, 10),
      createdAt: at, isSample: false,
    }));
    next = {
      ...next,
      teams: hasTeam ? next.teams : [...next.teams, team],
      tasks: hasTeam ? next.tasks : [...next.tasks, ...tasks],
      progressByUser: {
        ...next.progressByUser,
        [user.id]: { ...progress, starterTeamProvisioned: true },
      },
    };
  }
  return next;
}

export function toggleExampleConnection(progress, studentId) {
  const saved = progress.exampleConnectionIds || [];
  return {
    ...progress,
    exampleConnectionIds: saved.includes(studentId)
      ? saved.filter((id) => id !== studentId)
      : [...saved, studentId],
  };
}


// One-time workspace completion grants for accounts already registered when this
// update is first loaded. The student must still claim every reward.
export function applyWorkspaceChallengeCredits(state, challengeIds) {
  if (state.workspaceCreditVersion >= 1) return state;
  const progressByUser = { ...state.progressByUser };
  for (const student of state.users) {
    if (student.isSample || !student.password) continue;
    const progress = { ...getDefaultProgress(), ...(progressByUser[student.id] || {}) };
    progressByUser[student.id] = {
      ...progress,
      workspaceCompletedChallengeIds: Array.from(new Set([
        ...(progress.workspaceCompletedChallengeIds || []),
        ...challengeIds.filter((id) => !(progress.claimedChallengeIds || []).includes(id)),
      ])),
    };
  }
  return { ...state, progressByUser, workspaceCreditVersion: 1 };
}
