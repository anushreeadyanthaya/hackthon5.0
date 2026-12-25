import React, { useEffect, useMemo, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import { Icon, LogoMark } from './components/Icons';
import DashboardOverview from './pages/DashboardOverview';
import FindTeammatesPage from './pages/FindTeammatesPage';
import ProfilePage from './pages/ProfilePage';
import SkillGapPage from './pages/SkillGapPage';
import CrossCollegePage from './pages/CrossCollegePage';
import TeamsPage from './pages/TeamsPage';
import TasksPage from './pages/TasksPage';
import ChallengesPage from './pages/ChallengesPage';
import AchievementsPage from './pages/AchievementsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import {
  CHALLENGES_CATALOG,
} from './data/sampleData';
import { getProfileCompleteness, normalizeList } from './utils/matching';
import {
  computeLeaderboard,
  getLeaderboardDataset,
  getDiscoveryStudents,
  updateRankingHistories,
  reconcileActivityLog,
} from './utils/leaderboard';
import {
  clearSessionStorage,
  createId,
  getDefaultProgress,
  ensureStarterTeams,
  applyWorkspaceChallengeCredits,
  toggleExampleConnection,
  loadAppState,
  saveAppState,
} from './utils/storage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'teammates', label: 'Find Teammates', icon: 'teammates' },
  { id: 'profile', label: 'My Profile', icon: 'profile' },
  { id: 'skillgap', label: 'Skill Gap Analysis', icon: 'skillgap' },
  { id: 'crosscollege', label: 'Cross-College Discovery', icon: 'crosscollege' },
  { id: 'teams', label: 'My Teams', icon: 'teams' },
  { id: 'tasks', label: 'Tasks & Milestones', icon: 'tasks' },
  { id: 'challenges', label: 'Challenges & Rewards', icon: 'challenges' },
  { id: 'achievements', label: 'Achievements', icon: 'achievements' },
  { id: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
];

export default function App() {
  const [state, setState] = useState(() => {
    const initial = applyWorkspaceChallengeCredits(ensureStarterTeams(loadAppState()), CHALLENGES_CATALOG.map((challenge) => challenge.id));
    return {
      ...initial,
      activityLog: reconcileActivityLog(initial),
    };
  });
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const reconciled = reconcileActivityLog(state);
    if (reconciled.length !== (state.activityLog || []).length) {
      setState((prev) => ({
        ...prev,
        activityLog: reconcileActivityLog(prev),
      }));
    }
  }, [state.users, state.teams, state.tasks, state.progressByUser, state.activityLog]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.sessionUserId) || null,
    [state.users, state.sessionUserId]
  );

  const otherStudents = useMemo(() => {
    if (!currentUser) return [];
    return state.users.filter((u) => u.id !== currentUser.id);
  }, [state.users, currentUser]);

  const directoryStudents = useMemo(() => {
    if (!currentUser) return [];
    return getDiscoveryStudents(state.users).filter((u) => u.id !== currentUser.id);
  }, [state.users, currentUser]);

  const myTeams = useMemo(() => {
    if (!currentUser) return [];
    return state.teams.filter((t) => t.memberIds.includes(currentUser.id));
  }, [state.teams, currentUser]);

  const pendingTeamInvites = useMemo(() => {
    if (!currentUser) return [];
    return state.teams.filter(
      (t) =>
        t.pendingInviteIds.includes(currentUser.id) &&
        !t.memberIds.includes(currentUser.id)
    );
  }, [state.teams, currentUser]);

  const myTasks = useMemo(() => {
    const teamIdSet = new Set(myTeams.map((t) => t.id));
    return state.tasks.filter((task) => teamIdSet.has(task.teamId));
  }, [state.tasks, myTeams]);

  const userProgress = useMemo(() => {
    if (!currentUser) return getDefaultProgress();
    return {
      ...getDefaultProgress(),
      ...(state.progressByUser[currentUser.id] || {}),
    };
  }, [state.progressByUser, currentUser]);

  const challengeStates = useMemo(() => {
    if (!currentUser) return [];
    const completeness = getProfileCompleteness(currentUser);
    const userConnectionsCount = state.connections.filter(
      (c) => c.fromId === currentUser.id || c.toId === currentUser.id
    ).length;
    const completedTasksCount = myTasks.filter((t) => t.status === 'Completed' && t.assigneeId === currentUser.id).length;

    return CHALLENGES_CATALOG.map((ch) => {
      let progress = 0;
      if (ch.id === 'ch-profile') progress = completeness;
      else if (ch.id === 'ch-connect') progress = userConnectionsCount;
      else if (ch.id === 'ch-skill-gap') progress = userProgress.skillGapChecksRun || 0;
      else if (ch.id === 'ch-team') progress = myTeams.length;
      else if (ch.id === 'ch-tasks') progress = completedTasksCount;
      else if (ch.id === 'ch-learn-skill') {
        const manualDone = (userProgress.manualCompletedChallengeIds || []).includes(ch.id);
        const loggedSkill = (userProgress.learnedSkills || []).length > 0;
        progress = manualDone || loggedSkill ? 1 : 0;
      } else {
        progress = (userProgress.manualCompletedChallengeIds || []).includes(ch.id) ? 1 : 0;
      }

      const selfReported = Boolean(userProgress.challengeCompletionNotes?.[ch.id]);
      const workspaceCredited = (userProgress.workspaceCompletedChallengeIds || []).includes(ch.id);
      const claimed = (userProgress.claimedChallengeIds || []).includes(ch.id);
      if (selfReported || workspaceCredited) progress = Math.max(progress, ch.target);
      if (claimed) progress = Math.max(progress, ch.target);
      const eligible = progress >= ch.target;

      return {
        ...ch,
        progress,
        claimed,
        eligible,
        selfReported,
        workspaceCredited,
      };
    });
  }, [currentUser, state.connections, myTeams.length, myTasks, userProgress]);

  const leaderboardDataset = useMemo(
    () => getLeaderboardDataset(state.users, state.activityLog || []),
    [state.users, state.activityLog]
  );

  const overallLeaderboard = useMemo(
    () =>
      computeLeaderboard({
        ...leaderboardDataset,
        timeframe: 'overall',
        collegeFilter: 'All',
      }),
    [leaderboardDataset]
  );

  const myLeaderboardEntry = useMemo(() => {
    if (!currentUser) return null;
    return overallLeaderboard.find((r) => r.student.id === currentUser.id) || null;
  }, [overallLeaderboard, currentUser]);

  const totalPoints = myLeaderboardEntry ? myLeaderboardEntry.points : 0;

  // Record changes for every registered student, including accounts not currently signed in.
  useEffect(() => {
    setState((prev) => {
      const activityLog = reconcileActivityLog(prev);
      const ranked = computeLeaderboard(getLeaderboardDataset(prev.users, activityLog));
      const progressByUser = updateRankingHistories(prev.progressByUser, ranked);
      if (progressByUser === prev.progressByUser && activityLog.length === prev.activityLog.length) return prev;
      return { ...prev, activityLog, progressByUser };
    });
  }, [state.users, state.activityLog]);

  // Protect dashboard routes from unauthenticated access via hash navigation
  useEffect(() => {
    function syncFromHash() {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (!currentUser) {
        if (hash !== 'login') {
          window.location.hash = '#/login';
        }
        return;
      }
      if (NAV_ITEMS.some((item) => item.id === hash)) {
        setActivePage(hash);
      } else if (!hash || hash === 'login') {
        window.location.hash = `#/${activePage}`;
      }
    }
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [currentUser, activePage]);

  // Auth handlers
  function handleLogin(email, password) {
    const match = state.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (!match) {
      return { ok: false, error: 'Invalid email or password. Only registered students can log in.' };
    }
    if (match.password !== password) {
      return { ok: false, error: 'Invalid email or password. Please check your credentials.' };
    }
    setState((prev) => ({ ...prev, sessionUserId: match.id }));
    setActivePage('dashboard');
    window.location.hash = '#/dashboard';
    return { ok: true };
  }

  function handleRegister(form) {
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === form.email.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser = {
      id: createId('stu'),
      name: form.name,
      email: form.email,
      password: form.password,
      college: form.college,
      department: form.department,
      year: form.year,
      preferredRole: form.preferredRole,
      experienceLevel: 'Intermediate',
      skills: [],
      interests: [],
      availability: ['Evenings', 'Weekends'],
      bio: '',
    };
    setState((prev) => ensureStarterTeams({
      ...prev,
      users: [...prev.users, newUser],
    }));
    window.location.hash = '#/login';
    return { ok: true };
  }

  function handleResetPassword(email, newPassword) {
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (!exists) {
      return { ok: false, error: 'No account found with that email address.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.email.toLowerCase() === email.toLowerCase() ? { ...u, password: newPassword } : u
      ),
    }));
    return { ok: true };
  }

  function handleLogout() {
    setMobileMenuOpen(false);
    clearSessionStorage();
    setState((prev) => ({ ...prev, sessionUserId: null }));
    setActivePage('dashboard');
    window.location.hash = '#/login';
  }

  function handleSaveProfile(updatedFields) {
    if (!currentUser) return;
    setState((prev) => {
      const currProg = {
        ...getDefaultProgress(),
        ...(prev.progressByUser[currentUser.id] || {}),
      };
      const mergedSkills = normalizeList([
        ...(currProg.learnedSkills || []),
        ...(updatedFields.skills || []),
      ]);
      return {
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, ...updatedFields } : u
        ),
        progressByUser: {
          ...prev.progressByUser,
          [currentUser.id]: {
            ...currProg,
            learnedSkills: mergedSkills,
          },
        },
      };
    });
  }

  // Connections
  function handleConnect(targetStudentId) {
    if (!currentUser || targetStudentId === currentUser.id) return;
    if (!state.users.some((u) => u.id === targetStudentId && !u.isSample)) {
      if (directoryStudents.some((student) => student.id === targetStudentId && student.isSample)) {
        updateCurrentUserProgress((progress) => toggleExampleConnection(progress, targetStudentId));
      }
      return;
    }
    const alreadyExists = state.connections.some(
      (c) =>
        (c.fromId === currentUser.id && c.toId === targetStudentId) ||
        (c.fromId === targetStudentId && c.toId === currentUser.id)
    );
    if (alreadyExists) return;
    const conn = {
      id: createId('conn'),
      fromId: currentUser.id,
      toId: targetStudentId,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, connections: [...prev.connections, conn] }));
  }

  function handleAcceptConnection(connId) {
    setState((prev) => ({
      ...prev,
      connections: prev.connections.map((c) =>
        c.id === connId ? { ...c, status: 'accepted' } : c
      ),
    }));
  }

  function handleRejectConnection(connId) {
    setState((prev) => ({
      ...prev,
      connections: prev.connections.filter((c) => c.id !== connId),
    }));
  }

  // Teams
  function handleCreateTeam({ name, description, neededSkills }) {
    if (!currentUser) return;
    const newTeam = {
      id: createId('team'),
      name,
      description,
      neededSkills,
      ownerId: currentUser.id,
      memberIds: [currentUser.id],
      pendingInviteIds: [],
      completed: false,
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) => ({ ...prev, teams: [newTeam, ...prev.teams] }));
  }

  function handleInviteToTeam(teamId, studentId) {
    if (!state.users.some((u) => u.id === studentId)) return { message: 'This profile is not a registered account.' };
    const team = state.teams.find((t) => t.id === teamId);
    if (!team) return { message: 'Team not found.' };
    if (team.memberIds.includes(studentId)) {
      return { message: 'Already a member of this team.' };
    }
    if (team.pendingInviteIds.includes(studentId)) {
      return { message: 'Invitation already sent.' };
    }
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? { ...t, pendingInviteIds: [...t.pendingInviteIds, studentId] }
          : t
      ),
    }));
    return { message: `Invited to ${team.name}.` };
  }

  function handleAcceptTeamInvite(teamId) {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              memberIds: normalizeList([...t.memberIds, currentUser.id]),
              pendingInviteIds: t.pendingInviteIds.filter((id) => id !== currentUser.id),
            }
          : t
      ),
    }));
  }

  function handleRejectTeamInvite(teamId) {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              pendingInviteIds: t.pendingInviteIds.filter((id) => id !== currentUser.id),
            }
          : t
      ),
    }));
  }

  function handleMarkTeamCompleted(teamId) {
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? { ...t, completed: true, completedAt: t.completedAt || new Date().toISOString() }
          : t
      ),
    }));
  }

  function handleLeaveTeam(teamId) {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              memberIds: t.memberIds.filter((id) => id !== currentUser.id),
            }
          : t
      ),
    }));
  }

  // Tasks
  function handleCreateTask(taskData) {
    const newTask = {
      id: createId('task'),
      ...taskData,
      status: 'To Do',
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
  }

  function handleUpdateTaskStatus(taskId, status) {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              completedAt:
                status === 'Completed'
                  ? t.completedAt || new Date().toISOString()
                  : t.completedAt,
            }
          : t
      ),
    }));
  }

  function handleDeleteTask(taskId) {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }

  // Progress / Challenges / Growth
  function updateCurrentUserProgress(updater) {
    if (!currentUser) return;
    setState((prev) => {
      const current = {
        ...getDefaultProgress(),
        ...(prev.progressByUser[currentUser.id] || {}),
      };
      return {
        ...prev,
        progressByUser: {
          ...prev.progressByUser,
          [currentUser.id]: updater(current),
        },
      };
    });
  }

  function handleRunSkillGapCheck() {
    updateCurrentUserProgress((p) => ({
      ...p,
      skillGapChecksRun: (p.skillGapChecksRun || 0) + 1,
    }));
  }

  function handleClaimChallenge(challengeId) {
    if (!challengeStates.some((ch) => ch.id === challengeId && ch.eligible && !ch.claimed)) return;
    updateCurrentUserProgress((p) => ({
      ...p,
      claimedChallengeIds: normalizeList([...(p.claimedChallengeIds || []), challengeId]),
    }));
  }

  function handleClaimAllChallenges() {
    const eligibleIds = challengeStates.filter((ch) => ch.eligible && !ch.claimed).map((ch) => ch.id);
    if (!eligibleIds.length) return;
    updateCurrentUserProgress((p) => ({
      ...p,
      claimedChallengeIds: normalizeList([...(p.claimedChallengeIds || []), ...eligibleIds]),
    }));
  }

  function handleCompleteChallenges(entries) {
    const valid = entries.filter(({ id, note }) =>
      challengeStates.some((ch) => ch.id === id && !ch.claimed && !ch.eligible) && String(note || '').trim());
    if (!valid.length) return;
    updateCurrentUserProgress((p) => ({
      ...p,
      manualCompletedChallengeIds: normalizeList([...(p.manualCompletedChallengeIds || []), ...valid.map((e) => e.id)]),
      challengeCompletionNotes: {
        ...(p.challengeCompletionNotes || {}),
        ...Object.fromEntries(valid.map((e) => [e.id, String(e.note).trim()])),
      },
    }));
  }

  function handleCompleteManualChallenge(challengeId, note) {
    handleCompleteChallenges([{ id: challengeId, note }]);
  }

  function handleAddLearnedSkill(skill) {
    updateCurrentUserProgress((p) => ({
      ...p,
      learnedSkills: normalizeList([...(p.learnedSkills || []), skill]),
    }));
  }

  function handleAddCompletedProject(project) {
    updateCurrentUserProgress((p) => ({
      ...p,
      completedProjects: [
        ...(p.completedProjects || []),
        {
          id: createId('proj'),
          ...project,
          completedAt: new Date().toISOString(),
        },
      ],
    }));
  }

  function navigateTo(pageId) {
    setActivePage(pageId);
    setMobileMenuOpen(false);
    window.location.hash = `#/${pageId}`;
  }

  if (!currentUser) {
    return (
      <AuthScreen
        onLogin={handleLogin}
        onRegister={handleRegister}
        onResetPassword={handleResetPassword}
        registeredCount={state.users.length}
      />
    );
  }

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        className={`sidebar ${mobileMenuOpen ? 'is-open' : ''}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-top">
          <div className="brand-lockup">
            <LogoMark size={30} />
            <div>
              <span className="brand-name">TeamSync AI</span>
              <span className="brand-tag">Student Workspace</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn mobile-only"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => navigateTo(item.id)}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="title-with-badge">
              <strong>{currentUser.name}</strong>
            </div>
            <span>{currentUser.college}</span>
            <span className="points-chip">{totalPoints} pts earned</span>
          </div>

          <button type="button" className="nav-item nav-logout" onClick={handleLogout}>
            <Icon name="logout" size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-btn"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="app-sidebar"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Icon name="menu" size={20} />
          </button>
          <div className="brand-lockup">
            <LogoMark size={24} />
            <span className="brand-name">TeamSync AI</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>
        </header>

        <main className="main-content">
          {activePage === 'dashboard' && (
            <DashboardOverview
              currentUser={currentUser}
              otherStudents={otherStudents}
              connections={state.connections}
              myTeams={myTeams}
              pendingTeamInvites={pendingTeamInvites}
              myTasks={myTasks}
              points={totalPoints}
              onNavigate={navigateTo}
              onAcceptTeamInvite={handleAcceptTeamInvite}
              onRejectTeamInvite={handleRejectTeamInvite}
            />
          )}

          {activePage === 'profile' && (
            <ProfilePage currentUser={currentUser} onSaveProfile={handleSaveProfile} />
          )}

          {activePage === 'teammates' && (
            <FindTeammatesPage
              currentUser={currentUser}
              otherStudents={directoryStudents}
              exampleConnectionIds={userProgress.exampleConnectionIds || []}
              connections={state.connections}
              myTeams={myTeams}
              onConnect={handleConnect}
              onAcceptConnection={handleAcceptConnection}
              onRejectConnection={handleRejectConnection}
              onInviteToTeam={handleInviteToTeam}
            />
          )}

          {activePage === 'skillgap' && (
            <SkillGapPage
              currentUser={currentUser}
              allUsers={state.users}
              otherStudents={otherStudents}
              myTeams={myTeams}
              onRunSkillGapCheck={handleRunSkillGapCheck}
              onConnect={handleConnect}
              onInviteToTeam={handleInviteToTeam}
            />
          )}

          {activePage === 'crosscollege' && (
            <CrossCollegePage
              currentUser={currentUser}
              otherStudents={directoryStudents}
              exampleConnectionIds={userProgress.exampleConnectionIds || []}
              connections={state.connections}
              onConnect={handleConnect}
              onAcceptConnection={handleAcceptConnection}
              onRejectConnection={handleRejectConnection}
            />
          )}

          {activePage === 'teams' && (
            <TeamsPage
              currentUser={currentUser}
              allUsers={state.users}
              otherStudents={otherStudents}
              myTeams={myTeams}
              pendingTeamInvites={pendingTeamInvites}
              onCreateTeam={handleCreateTeam}
              onInviteToTeam={handleInviteToTeam}
              onAcceptTeamInvite={handleAcceptTeamInvite}
              onRejectTeamInvite={handleRejectTeamInvite}
              onMarkTeamCompleted={handleMarkTeamCompleted}
              onLeaveTeam={handleLeaveTeam}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'tasks' && (
            <TasksPage
              currentUser={currentUser}
              allUsers={state.users}
              myTeams={myTeams}
              myTasks={myTasks}
              onCreateTask={handleCreateTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onDeleteTask={handleDeleteTask}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'challenges' && (
            <ChallengesPage
              challengeStates={challengeStates}
              totalPoints={totalPoints}
              onClaimChallenge={handleClaimChallenge}
              onClaimAllChallenges={handleClaimAllChallenges}
              onNavigate={navigateTo}
              onCompleteManualChallenge={handleCompleteManualChallenge}
              onCompleteChallenges={handleCompleteChallenges}
            />
          )}

          {activePage === 'achievements' && (
            <AchievementsPage
              currentUser={currentUser}
              userProgress={userProgress}
              myTeams={myTeams}
              myTasks={myTasks}
              connections={state.connections}
              totalPoints={totalPoints}
              challengeStates={challengeStates}
              onAddLearnedSkill={handleAddLearnedSkill}
              onAddCompletedProject={handleAddCompletedProject}
            />
          )}

          {activePage === 'leaderboard' && (
            <LeaderboardPage
              currentUser={currentUser}
              allUsers={leaderboardDataset.users}
              activityLog={leaderboardDataset.activityLog}
              rankingHistory={userProgress.rankingHistory || []}
            />
          )}
        </main>
      </div>

    </div>
  );
}

