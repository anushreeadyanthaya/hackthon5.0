import React, { useState } from 'react';
import { normalizeList } from '../utils/matching';

export default function AchievementsPage({
  currentUser,
  userProgress,
  myTeams,
  myTasks,
  connections,
  totalPoints,
  challengeStates,
  onAddLearnedSkill,
  onAddCompletedProject,
}) {
  const [skillName, setSkillName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectOutcome, setProjectOutcome] = useState('');

  const profileSkills = normalizeList(currentUser.skills);
  const learnedSkills = normalizeList([
    ...profileSkills,
    ...(userProgress.learnedSkills || []),
  ]);

  const completedTeams = myTeams.filter((t) => t.completed);
  const completedProjects = [
    ...completedTeams.map((t) => ({
      id: t.id,
      title: t.name,
      summary: t.description,
      source: 'Team Project',
    })),
    ...(userProgress.completedProjects || []).map((p) => ({
      ...p,
      source: 'Logged Project',
    })),
  ];

  const completedTasksCount = myTasks.filter((t) => t.status === 'Completed').length;
  const acceptedConnectionsCount = connections.filter(
    (c) =>
      c.status === 'accepted' &&
      (c.fromId === currentUser.id || c.toId === currentUser.id)
  ).length;
  const claimedRewardsCount = challengeStates.filter((c) => c.claimed).length;

  const achievements = [
    {
      id: 'ach-profile',
      title: 'Verified Student Builder',
      description: 'Set up your profile with skills, interests, and preferred role.',
      unlocked: profileSkills.length > 0 && Boolean(currentUser.college),
    },
    {
      id: 'ach-network',
      title: 'Campus Networker',
      description: 'Connect with at least 1 peer student on TeamSync AI.',
      unlocked: acceptedConnectionsCount >= 1,
    },
    {
      id: 'ach-team',
      title: 'Team Launcher',
      description: 'Create or join an active student project team.',
      unlocked: myTeams.length >= 1,
    },
    {
      id: 'ach-tasks',
      title: 'Consistent Shipper',
      description: 'Complete at least 2 team tasks or milestones.',
      unlocked: completedTasksCount >= 2,
    },
    {
      id: 'ach-project',
      title: 'Project Finisher',
      description: 'Finish at least 1 student project from start to demo.',
      unlocked: completedProjects.length >= 1,
    },
    {
      id: 'ach-points',
      title: 'Collaboration Leader',
      description: 'Earn 150+ points from challenges and milestones.',
      unlocked: totalPoints >= 150,
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  function handleAddSkill(e) {
    e.preventDefault();
    if (!skillName.trim()) return;
    onAddLearnedSkill(skillName.trim());
    setSkillName('');
  }

  function handleAddProject(e) {
    e.preventDefault();
    if (!projectName.trim()) return;
    onAddCompletedProject({
      title: projectName.trim(),
      summary: projectOutcome.trim() || 'Completed student project.',
    });
    setProjectName('');
    setProjectOutcome('');
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Student Growth &amp; Achievements</h1>
          <p className="page-subtitle">
            Track your completed projects, newly learned skills, unlocked achievements, and overall
            collaboration progress.
          </p>
        </div>
        <div className="completeness-pill">
          <span>Achievements Unlocked</span>
          <strong>
            {unlockedCount} / {achievements.length}
          </strong>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Completed Projects</span>
          <strong className="stat-value">{completedProjects.length}</strong>
          <span className="stat-meta">Finished team &amp; logged builds</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Learned Skills</span>
          <strong className="stat-value">{learnedSkills.length}</strong>
          <span className="stat-meta">Profile + growth skills tracked</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Tasks Completed</span>
          <strong className="stat-value">{completedTasksCount}</strong>
          <span className="stat-meta">Milestones delivered</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Reward Points</span>
          <strong className="stat-value">{totalPoints} pts</strong>
          <span className="stat-meta">{claimedRewardsCount} challenge rewards claimed</span>
        </div>
      </div>

      <section className="card form-stack">
        <div className="card-header">
          <div>
            <h2>Achievement Milestones</h2>
            <p>Unlocked automatically as you collaborate and ship work.</p>
          </div>
        </div>
        <div className="cards-grid">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`achievement-card ${ach.unlocked ? 'is-unlocked' : 'is-locked'}`}
            >
              <div className="student-card-top">
                <strong>{ach.title}</strong>
                <span className={`badge ${ach.unlocked ? 'badge-pink' : 'badge-neutral'}`}>
                  {ach.unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <p className="muted-text">{ach.description}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="two-col-grid">
        <section className="card form-stack">
          <h2>Learned Skills ({learnedSkills.length})</h2>
          <form onSubmit={handleAddSkill} className="inline-input-group">
            <input
              type="text"
              placeholder="Log a new skill learned (e.g. Docker)"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Log Skill
            </button>
          </form>

          {learnedSkills.length === 0 ? (
            <p className="muted-text">
              Add skills in your profile or log one above to track your technical growth.
            </p>
          ) : (
            <div className="tag-list">
              {learnedSkills.map((skill) => (
                <span key={skill} className="tag-chip">
                  {skill}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className="card form-stack">
          <h2>Completed Projects ({completedProjects.length})</h2>
          <form onSubmit={handleAddProject} className="form-stack">
            <div className="inline-input-group">
              <input
                type="text"
                placeholder="Project title"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Log Project
              </button>
            </div>
            <input
              type="text"
              placeholder="Short outcome (e.g. Won Best Prototype, 2nd place)"
              value={projectOutcome}
              onChange={(e) => setProjectOutcome(e.target.value)}
            />
          </form>

          {completedProjects.length === 0 ? (
            <p className="muted-text">
              No completed projects yet. Mark a team project completed in My Teams or log one above.
            </p>
          ) : (
            <div className="list-stack">
              {completedProjects.map((proj) => (
                <div key={proj.id} className="inline-row-card">
                  <div>
                    <div className="title-with-badge">
                      <strong>{proj.title}</strong>
                      <span className="badge badge-neutral">{proj.source}</span>
                    </div>
                    <p className="muted-text">{proj.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
