import { createId, getDefaultProgress } from './storage.js';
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
      // Starter project setup alone is not a contribution; record actual collaboration or completed work.
      const contributed = !team.isStarter || team.completed || (team.memberIds || []).length > 1 ||
        state.tasks.some((task) => task.teamId === team.id && task.assigneeId === memberId && task.status === 'Completed');
      if (contributed) nextLog = appendUniqueActivity(nextLog, {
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
        label: (prog.workspaceCompletedChallengeIds || []).includes(chId) ? `Workspace challenge credit (${chId})` : `Completed challenge (${chId})`,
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
      : users.filter((u) => normalizeCollegeName(u.college).toLowerCase() === normalizeCollegeName(collegeFilter).toLowerCase());

  const rows = filteredUsers.map((student) => {
    const userEvents = (activityLog || []).filter((ev) => {
      if (ev.userId !== student.id) return false;
      if (!cutoffMs) return true;
      const t = Date.parse(ev.timestamp);
      return Number.isFinite(t) && t >= cutoffMs && t <= nowMs;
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
    return a.student.name.localeCompare(b.student.name) || a.student.id.localeCompare(b.student.id);
  });

  return rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}


// Illustrative profiles appear in discovery and rankings, but cannot sign in or receive messages.
export const COLLEGES = {
  aloysius: 'St Aloysius (Deemed to be University)',
  ajiet: 'A. J. Institute of Engineering & Technology (AJIET)',
  canara: 'Canara Engineering College',
};

export function normalizeCollegeName(value) {
  const name = String(value || '').trim();
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (key.startsWith('staloysius')) return COLLEGES.aloysius;
  if (key === 'ajiet' || key.startsWith('ajinstituteofengineering')) return COLLEGES.ajiet;
  if (key === 'canara' || key.startsWith('canaraengineeringcollege')) return COLLEGES.canara;
  return name;
}

const SAMPLE_STUDENTS = [
  { id: 'lb-example-01', name: 'Aarav Mehta', college: COLLEGES.aloysius, department: 'Computer Science', year: '3rd Year', preferredRole: 'Full-Stack Developer', experienceLevel: 'Advanced', skills: ['React', 'Node.js', 'SQL', 'Git'], interests: ['Web Development', 'EdTech'], availability: ['Evenings', 'Weekends'], bio: 'Interested in building practical web applications for campus communities.', isSample: true },
  { id: 'lb-example-02', name: 'Nisha Rao', college: COLLEGES.ajiet, department: 'Artificial Intelligence & Machine Learning (AIML)', year: '3rd Year', preferredRole: 'AI/ML Engineer', experienceLevel: 'Advanced', skills: ['Python', 'Machine Learning', 'TensorFlow', 'Git'], interests: ['AI', 'Healthcare', 'Hackathons'], availability: ['Evenings', 'Flexible'], bio: 'Explores machine learning projects and enjoys collaborating on prototypes.', isSample: true },
  { id: 'lb-example-03', name: 'Kiran Shetty', college: COLLEGES.canara, department: 'Artificial Intelligence & Machine Learning (AIML)', year: '2nd Year', preferredRole: 'AI/ML Engineer', experienceLevel: 'Intermediate', skills: ['Python', 'OpenCV', 'Data Analysis', 'Figma'], interests: ['Computer Vision', 'AI', 'Disaster Management'], availability: ['Weekends', 'Evenings'], bio: 'Interested in applying computer vision and data analysis to real-world problems.', isSample: true },
  { id: 'lb-example-04', name: 'Meera Shah', college: COLLEGES.aloysius, department: 'Computer Science', year: '2nd Year', preferredRole: 'Mobile Developer', experienceLevel: 'Intermediate', skills: ['React Native', 'Firebase', 'JavaScript'], interests: ['Mobile Apps', 'Student Solutions'], availability: ['Flexible', 'Weekends'], bio: 'Enjoys designing accessible mobile experiences for students.', isSample: true },
  { id: 'lb-example-05', name: 'Dev Kumar', college: COLLEGES.ajiet, department: 'Computer Science & Engineering', year: '3rd Year', preferredRole: 'Backend Developer', experienceLevel: 'Advanced', skills: ['Java', 'SQL', 'Docker', 'Node.js'], interests: ['APIs', 'Cloud Computing', 'Hackathons'], availability: ['Weekdays', 'Evenings'], bio: 'Interested in reliable APIs, databases and collaborative software projects.', isSample: true },
  { id: 'lb-example-06', name: 'Ananya Das', college: COLLEGES.aloysius, department: 'B.Sc. Physics, Mathematics & Computer Science', year: '2nd Year', preferredRole: 'Data Analyst', experienceLevel: 'Intermediate', skills: ['Python', 'SQL', 'Excel', 'Data Visualization'], interests: ['Analytics', 'Research', 'AI'], availability: ['Weekends', 'Flexible'], bio: 'Enjoys turning research questions into data-driven insights.', isSample: true },
];

export function getDiscoveryStudents(users) {
  return users.filter((u) => !u.isSample).map((u) => ({ ...u, college: normalizeCollegeName(u.college) }));
}
const SAMPLE_COUNTS = [
  [3, 4, 3, 8, 4], [2, 4, 3, 7, 4], [2, 3, 2, 6, 3],
  [1, 3, 2, 5, 3], [1, 2, 2, 4, 2], [1, 1, 1, 3, 2],
];
const SAMPLE_TYPES = [
  ['project', POINTS_RULES.PROJECT_COMPLETED, 'Sample project'],
  ['challenge', POINTS_RULES.CHALLENGE_COMPLETED, 'Sample challenge'],
  ['collaboration', POINTS_RULES.TEAM_CONTRIBUTION, 'Sample team contribution'],
  ['task', POINTS_RULES.TASK_COMPLETED, 'Sample task'],
  ['skill', POINTS_RULES.SKILL_LEARNED, 'Sample skill'],
];

export function getLeaderboardDataset(users, activityLog, nowMs = Date.now()) {
  const sampleEvents = SAMPLE_STUDENTS.flatMap((student, studentIndex) =>
    SAMPLE_TYPES.flatMap(([type, points, label], typeIndex) =>
      Array.from({ length: SAMPLE_COUNTS[studentIndex][typeIndex] }, (_, i) => {
        const id = `${student.id}:${type}:${i}`;
        return {
          id, userId: student.id, activityKey: id, type, points,
          label: `${label} ${i + 1}`,
          timestamp: new Date(nowMs - (1 + (i * 3 + typeIndex + studentIndex) % 29) * 86400000).toISOString(),
          isSample: true,
        };
      })
    )
  );
  return {
    users: [...getDiscoveryStudents(users), ...SAMPLE_STUDENTS],
    activityLog: [...activityLog.filter((event) => !event.isSample), ...sampleEvents],
  };
}

export function updateRankingHistories(progressByUser, rankedRows, timestamp = new Date().toISOString()) {
  let next = progressByUser;
  for (const row of rankedRows) {
    if (row.student.isSample) continue;
    const userId = row.student.id;
    const progress = { ...getDefaultProgress(), ...(progressByUser[userId] || {}) };
    const history = progress.rankingHistory || [];
    const last = history[history.length - 1];
    if (last?.scope === 'sample-comparison-v1' && last.rank === row.rank &&
        last.points === row.points && last.totalStudents === rankedRows.length) continue;
    if (next === progressByUser) next = { ...progressByUser };
    next[userId] = {
      ...progress,
      rankingHistory: [...history, {
        id: createId('rank'), rank: row.rank, points: row.points,
        totalStudents: rankedRows.length, timestamp, scope: 'sample-comparison-v1',
      }].slice(-25),
    };
  }
  return next;
}

