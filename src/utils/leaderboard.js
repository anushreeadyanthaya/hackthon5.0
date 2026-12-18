import { createId } from './storage.js';
import { normalizeList } from './matching.js';

export const POINTS_RULES = {
  PROJECT_COMPLETED: 100,
  CHALLENGE_COMPLETED: 30,
  TASK_COMPLETED: 10,
  TEAM_CONTRIBUTION: 20,
  SKILL_LEARNED: 15,
};

/**
 * Appends an activity record only if (userId, activityKey) has not already been awarded.
 * Guarantees duplicate points cannot be awarded for the same activity.
 */
export function appendUniqueActivity(activityLog, entry) {
  const exists = activityLog.some(
    (item) => item.userId === entry.userId && item.activityKey === entry.activityKey
  );
  if (exists) return activityLog;
  return [
    ...activityLog,
    {
      id: entry.id || createId('act'),
      userId: entry.userId,
      activityKey: entry.activityKey,
      type: entry.type,
      label: entry.label,
      points: entry.points,
      timestamp: entry.timestamp || new Date().toISOString(),
      isSample: Boolean(entry.isSample),
    },
  ];
}

/**
 * Reconciles state entities (completed projects, claimed challenges, completed tasks,
 * team memberships, and learned skills) into the deduplicated activityLog.
 */
export function reconcileActivityLog(state) {
  let nextLog = Array.isArray(state.activityLog) ? [...state.activityLog] : [];
  const validUserIds = new Set(state.users.map((u) => u.id));

  // 1. Team contributions (20 pts per team project contributed to)
  //    & Completed team projects (100 pts per completed project)
  for (const team of state.teams) {
    for (const memberId of team.memberIds || []) {
      if (!validUserIds.has(memberId)) continue;
      nextLog = appendUniqueActivity(nextLog, {
        userId: memberId,
        activityKey: `team:${team.id}`,
        type: 'collaboration',
        label: `Contributed to team: ${team.name}`,
        points: POINTS_RULES.TEAM_CONTRIBUTION,
        timestamp: team.createdAt,
        isSample: Boolean(team.isSample),
      });

      if (team.completed) {
        nextLog = appendUniqueActivity(nextLog, {
          userId: memberId,
          activityKey: `project:${team.id}`,
          type: 'project',
          label: `Completed team project: ${team.name}`,
          points: POINTS_RULES.PROJECT_COMPLETED,
          timestamp: team.completedAt || team.createdAt,
          isSample: Boolean(team.isSample),
        });
      }
    }
  }

  // 2. Completed assigned tasks (10 pts per completed task assigned to user)
  for (const task of state.tasks) {
    if (task.status === 'Completed' && task.assigneeId && validUserIds.has(task.assigneeId)) {
      nextLog = appendUniqueActivity(nextLog, {
        userId: task.assigneeId,
        activityKey: `task:${task.id}`,
        type: 'task',
        label: `Completed task: ${task.title}`,
        points: POINTS_RULES.TASK_COMPLETED,
        timestamp: task.completedAt || task.createdAt,
        isSample: Boolean(task.isSample),
      });
    }
  }

  // 3. Per-user progress: claimed challenges (30 pts), logged projects (100 pts), learned skills (15 pts)
  for (const user of state.users) {
    const prog = state.progressByUser?.[user.id];
    if (!prog) continue;

    for (const chId of prog.claimedChallengeIds || []) {
      nextLog = appendUniqueActivity(nextLog, {
        userId: user.id,
        activityKey: `challenge:${chId}`,
        type: 'challenge',
        label: `Completed challenge (${chId})`,
        points: POINTS_RULES.CHALLENGE_COMPLETED,
        isSample: Boolean(user.isSample),
      });
    }

    for (const proj of prog.completedProjects || []) {
      nextLog = appendUniqueActivity(nextLog, {
        userId: user.id,
        activityKey: `project:${proj.id}`,
        type: 'project',
        label: `Completed project: ${proj.title}`,
        points: POINTS_RULES.PROJECT_COMPLETED,
        timestamp: proj.completedAt,
        isSample: Boolean(user.isSample),
      });
    }

    for (const skill of normalizeList(prog.learnedSkills || [])) {
      nextLog = appendUniqueActivity(nextLog, {
        userId: user.id,
        activityKey: `skill:${skill.toLowerCase()}`,
        type: 'skill',
        label: `Learned & verified skill: ${skill}`,
        points: POINTS_RULES.SKILL_LEARNED,
        isSample: Boolean(user.isSample),
      });
    }
  }

  return nextLog;
}

export function getInitials(name) {
  const parts = String(name || 'S').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function computeUserAchievements(counts) {
  const badges = [];
  if (counts.projects >= 1) badges.push('Project Shipper');
  if (counts.collaboration >= 1) badges.push('Team Contributor');
  if (counts.challenges >= 1) badges.push('Challenge Winner');
  if (counts.tasks >= 2) badges.push('Task Finisher');
  if (counts.skills >= 2) badges.push('Skill Explorer');
  return badges;
}

/**
 * Computes sorted leaderboard rows from actual recorded activities.
 * timeframe: 'overall' | 'weekly' | 'monthly'
 * collegeFilter: 'All' | <college string>
 */
export function computeLeaderboard({
  users,
  activityLog,
  timeframe = 'overall',
  collegeFilter = 'All',
  nowMs = Date.now(),
}) {
  const cutoffMs =
    timeframe === 'weekly'
      ? nowMs - 7 * 86400000
      : timeframe === 'monthly'
      ? nowMs - 30 * 86400000
      : 0;

  const filteredUsers =
    collegeFilter === 'All'
      ? users
      : users.filter((u) => (u.college || '').toLowerCase() === collegeFilter.toLowerCase());

  const rows = filteredUsers.map((student) => {
    const userEvents = (activityLog || []).filter((ev) => {
      if (ev.userId !== student.id) return false;
      if (!cutoffMs) return true;
      const t = Date.parse(ev.timestamp);
      return Number.isFinite(t) ? t >= cutoffMs : false;
    });

    const counts = {
      projects: 0,
      challenges: 0,
      tasks: 0,
      collaboration: 0,
      skills: 0,
    };

    let points = 0;
    for (const ev of userEvents) {
      points += ev.points || 0;
      if (ev.type === 'project') counts.projects += 1;
      else if (ev.type === 'challenge') counts.challenges += 1;
      else if (ev.type === 'task') counts.tasks += 1;
      else if (ev.type === 'collaboration') counts.collaboration += 1;
      else if (ev.type === 'skill') counts.skills += 1;
    }

    const achievements = computeUserAchievements(counts);

    return {
      student,
      initials: getInitials(student.name),
      points,
      counts,
      achievements,
      recentActivities: userEvents
        .slice()
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
        .slice(0, 5),
    };
  });

  // Deterministic sort: points desc, projects desc, tasks desc, name asc
  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.counts.projects !== a.counts.projects) return b.counts.projects - a.counts.projects;
    if (b.counts.tasks !== a.counts.tasks) return b.counts.tasks - a.counts.tasks;
    return a.student.name.localeCompare(b.student.name);
  });

  return rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}
