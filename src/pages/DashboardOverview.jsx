import React from 'react';
import { calculateCompatibility, getProfileCompleteness } from '../utils/matching';
import StudentDirectoryEmptyState from '../components/StudentDirectoryEmptyState';

export default function DashboardOverview({
  currentUser,
  otherStudents,
  connections,
  myTeams,
  pendingTeamInvites,
  myTasks,
  points,
  onNavigate,
  onOpenAddPeer,
  onAcceptTeamInvite,
  onRejectTeamInvite,
}) {
  const completeness = getProfileCompleteness(currentUser);
  const acceptedConnections = connections.filter(
    (c) =>
      c.status === 'accepted' &&
      (c.fromId === currentUser.id || c.toId === currentUser.id)
  );
  const incomingRequests = connections.filter(
    (c) => c.status === 'pending' && c.toId === currentUser.id
  );

  const openTasks = myTasks.filter((t) => t.status !== 'Completed');
  const completedTasks = myTasks.filter((t) => t.status === 'Completed');

  const topMatches = otherStudents
    .map((student) => ({
      student,
      match: calculateCompatibility(currentUser, student),
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 3);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Welcome back, {currentUser.name}</h1>
          <p className="page-subtitle">
            {currentUser.college} &middot; {currentUser.department} &middot; {currentUser.year}
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('profile')}
          >
            Edit Profile
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('teammates')}
          >
            Find Teammates
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Profile Strength</span>
          <strong className="stat-value">{completeness}%</strong>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${completeness}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-label">Connections</span>
          <strong className="stat-value">{acceptedConnections.length}</strong>
          <span className="stat-meta">
            {incomingRequests.length} incoming {incomingRequests.length === 1 ? 'request' : 'requests'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Teams</span>
          <strong className="stat-value">{myTeams.length}</strong>
          <span className="stat-meta">
            {pendingTeamInvites.length} pending {pendingTeamInvites.length === 1 ? 'invite' : 'invites'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Tasks &amp; Points</span>
          <strong className="stat-value">{points} pts</strong>
          <span className="stat-meta">
            {completedTasks.length} done / {openTasks.length} open tasks
          </span>
        </div>
      </div>

      {completeness < 80 && (
        <div className="callout-banner">
          <div>
            <strong>Complete your profile for accurate AI teammate matching</strong>
            <p>
              Add your technical skills, interests, preferred role, and weekly availability so the
              rule-based matching engine can score compatibility accurately.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('profile')}
          >
            Update My Profile
          </button>
        </div>
      )}

      {pendingTeamInvites.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Pending Team Invitations</h2>
              <p>Review invitations from student project teams.</p>
            </div>
          </div>
          <div className="list-stack">
            {pendingTeamInvites.map((team) => (
              <div key={team.id} className="inline-row-card">
                <div>
                  <div className="title-with-badge">
                    <strong>{team.name}</strong>
                  </div>
                  <p className="muted-text">{team.description}</p>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onAcceptTeamInvite(team.id)}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onRejectTeamInvite(team.id)}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Top Teammate Matches</h2>
              <p>Ranked using your skills, interests, role synergy, and availability.</p>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate('teammates')}
            >
              View all
            </button>
          </div>

          {topMatches.length === 0 ? (
            <StudentDirectoryEmptyState
              onAddPeerClick={onOpenAddPeer}
            />
          ) : (
            <div className="list-stack">
              {topMatches.map(({ student, match }) => (
                <div key={student.id} className="inline-row-card">
                  <div>
                    <div className="title-with-badge">
                      <strong>{student.name}</strong>
                      <span className="badge badge-pink">{match.score}% Match</span>
                    </div>
                    <p className="muted-text">
                      {student.preferredRole || 'Student Builder'} &middot; {student.college}
                    </p>
                    <p className="reason-line">{match.reasons[0]}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onNavigate('teammates')}
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2>Quick Workflow</h2>
              <p>Move from profile setup to an active student team.</p>
            </div>
          </div>
          <div className="quick-actions-grid">
            <button
              type="button"
              className="quick-action-tile"
              onClick={() => onNavigate('skillgap')}
            >
              <strong>Run Skill Gap Analysis</strong>
              <span>Compare project requirements against your team and spot missing skills.</span>
            </button>
            <button
              type="button"
              className="quick-action-tile"
              onClick={() => onNavigate('crosscollege')}
            >
              <strong>Cross-College Discovery</strong>
              <span>Filter registered students across campuses by department and skills.</span>
            </button>
            <button
              type="button"
              className="quick-action-tile"
              onClick={() => onNavigate('teams')}
            >
              <strong>Create or Manage Teams</strong>
              <span>Launch a project team, invite peers, and assign team roles.</span>
            </button>
            <button
              type="button"
              className="quick-action-tile"
              onClick={() => onNavigate('tasks')}
            >
              <strong>Tasks &amp; Milestones</strong>
              <span>Assign tasks with deadlines and track progress toward demo day.</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
