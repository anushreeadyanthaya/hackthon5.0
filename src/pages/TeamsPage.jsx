import React, { useState } from 'react';
import { parseCommaInput } from '../utils/matching';
import { normalizeCollegeName } from '../utils/leaderboard';

export default function TeamsPage({
  currentUser,
  allUsers,
  otherStudents,
  myTeams,
  pendingTeamInvites,
  onCreateTeam,
  onInviteToTeam,
  onAcceptTeamInvite,
  onRejectTeamInvite,
  onMarkTeamCompleted,
  onLeaveTeam,
  onNavigate,
}) {
  const activeTeams = myTeams.filter((team) => !team.completed);
  const [teamName, setTeamName] = useState('');
  const [description, setDescription] = useState('');
  const [neededSkillsInput, setNeededSkillsInput] = useState('');
  const [inviteSelection, setInviteSelection] = useState({});
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  function handleCreate(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!teamName.trim()) {
      setError('Please enter a team name.');
      return;
    }
    onCreateTeam({
      name: teamName.trim(),
      description: description.trim() || 'Student collaboration project team.',
      neededSkills: parseCommaInput(neededSkillsInput),
    });
    setTeamName('');
    setDescription('');
    setNeededSkillsInput('');
    setFeedback('Team created. You can now invite students and assign tasks.');
  }

  function handleInvite(teamId) {
    const studentId = inviteSelection[teamId];
    if (!studentId) return;
    const res = onInviteToTeam(teamId, studentId);
    if (res?.message) {
      setFeedback(res.message);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>My Teams</h1>
          <p className="page-subtitle">
            Create project teams, invite registered students, and manage team invitations.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onNavigate('tasks')}
        >
          Go to Tasks &amp; Milestones
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}

      {pendingTeamInvites.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Pending Team Invitations ({pendingTeamInvites.length})</h2>
              <p>Accept or decline invitations to join other student teams.</p>
            </div>
          </div>
          <div className="list-stack">
            {pendingTeamInvites.map((team) => {
              const owner = allUsers.find((u) => u.id === team.ownerId);
              return (
                <div key={team.id} className="inline-row-card">
                  <div>
                    <div className="title-with-badge">
                      <strong>{team.name}</strong>
                    </div>
                    <p className="muted-text">{team.description}</p>
                    <p className="muted-small">
                      Invited by {owner?.name || 'Team Lead'} &middot; {team.memberIds.length}{' '}
                      current members
                    </p>
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onAcceptTeamInvite(team.id)}
                    >
                      Accept Invite
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onRejectTeamInvite(team.id)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="two-col-grid">
        <form onSubmit={handleCreate} className="card form-stack">
          <h2>Create a New Team</h2>
          <div className="field">
            <label htmlFor="team-name">Team / Project Name</label>
            <input
              id="team-name"
              type="text"
              placeholder="e.g. Campus Pulse AI"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="team-desc">Project Goal</label>
            <textarea
              id="team-desc"
              rows={3}
              placeholder="Describe what your team is building and who it helps."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="team-skills">Target Skills (comma-separated)</label>
            <input
              id="team-skills"
              type="text"
              placeholder="React, Node.js, UI/UX Design, Python"
              value={neededSkillsInput}
              onChange={(e) => setNeededSkillsInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Create Team
          </button>
        </form>

        <section className="card form-stack">
          <div className="card-header">
            <div>
              <h2>My Teams ({activeTeams.length} active)</h2>
              <p>Teams where you are a member or organizer.</p>
            </div>
          </div>

          {myTeams.length === 0 ? (
            <div className="empty-inline">
              <p className="muted-text">
                You have not joined or created a team yet. Use the form on the left to launch one.
              </p>
            </div>
          ) : (
            <div className="list-stack">
              {myTeams.map((team) => {
                const members = team.memberIds
                  .map((id) => allUsers.find((u) => u.id === id))
                  .filter(Boolean);
                const inviteable = otherStudents.filter(
                  (s) =>
                    !team.memberIds.includes(s.id) &&
                    !team.pendingInviteIds.includes(s.id)
                );
                const selectedInviteId = inviteSelection[team.id] || inviteable[0]?.id || '';

                return (
                  <article key={team.id} className="team-detail-card">
                    <div className="student-card-top">
                      <div>
                        <div className="title-with-badge">
                          <h3>{team.name}</h3>
                          {team.completed ? <span className="badge badge-pink">Completed</span> : <span className="badge badge-pink">Active</span>}
                        </div>
                        <p className="muted-text">{team.description}</p>
                      </div>
                    </div>

                    {(team.neededSkills || []).length > 0 && (
                      <div className="tag-list">
                        {team.neededSkills.map((sk) => (
                          <span key={sk} className="tag-chip tag-chip-sm">
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="members-list">
                      <span className="section-mini-label">Members ({members.length})</span>
                      <div className="member-rows">
                        {members.map((member) => (
                          <div key={member.id} className="member-pill-row">
                            <div>
                              <strong>{member.name}</strong>
                              <span className="muted-small">
                                {' '}
                                &middot; {member.preferredRole || 'Member'} ({normalizeCollegeName(member.college)})
                              </span>
                            </div>
                            {member.id === team.ownerId && (
                              <span className="badge badge-pink">Lead</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {team.pendingInviteIds.length > 0 && (
                      <p className="muted-small">
                        Pending invites:{' '}
                        {team.pendingInviteIds
                          .map((id) => allUsers.find((u) => u.id === id)?.name)
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}

                    {!team.completed && team.ownerId === currentUser.id && inviteable.length > 0 ? (
                      <div className="inline-input-group">
                        <select
                          aria-label={`Select student to invite to ${team.name}`}
                          value={selectedInviteId}
                          onChange={(e) =>
                            setInviteSelection((prev) => ({
                              ...prev,
                              [team.id]: e.target.value,
                            }))
                          }
                        >
                          {inviteable.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.preferredRole || s.college})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            if (!inviteSelection[team.id] && selectedInviteId) {
                              onInviteToTeam(team.id, selectedInviteId);
                            } else {
                              handleInvite(team.id);
                            }
                          }}
                        >
                          Invite Member
                        </button>
                      </div>
                    ) : (
                      <p className="muted-small">
                        No additional registered students available to invite yet.
                      </p>
                    )}

                    <div className="card-footer-actions">
                      {!team.completed && team.ownerId === currentUser.id && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onMarkTeamCompleted(team.id)}
                        >
                          Mark Project Completed
                        </button>
                      )}
                      {team.ownerId !== currentUser.id && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onLeaveTeam(team.id)}
                        >
                          Leave Team
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

