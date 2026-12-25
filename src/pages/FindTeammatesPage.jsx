import React, { useMemo, useState } from 'react';
import { calculateCompatibility } from '../utils/matching';
import { ROLE_OPTIONS, AVAILABILITY_OPTIONS } from '../data/sampleData';
import StudentDirectoryEmptyState from '../components/StudentDirectoryEmptyState';

export default function FindTeammatesPage({
  currentUser,
  otherStudents,
  connections,
  exampleConnectionIds = [],
  myTeams,
  onConnect,
  onAcceptConnection,
  onRejectConnection,
  onInviteToTeam,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [minScore, setMinScore] = useState(0);
  const [inviteTeamId, setInviteTeamId] = useState(myTeams[0]?.id || '');
  const [statusMessage, setStatusMessage] = useState('');

  function getConnectionState(studentId) {
    const conn = connections.find(
      (c) =>
        (c.fromId === currentUser.id && c.toId === studentId) ||
        (c.fromId === studentId && c.toId === currentUser.id)
    );
    if (!conn) return { status: 'none', conn: null };
    if (conn.status === 'accepted') return { status: 'connected', conn };
    if (conn.fromId === currentUser.id) return { status: 'sent', conn };
    return { status: 'incoming', conn };
  }

  const rankedMatches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return otherStudents
      .map((student) => ({
        student,
        match: calculateCompatibility(currentUser, student),
      }))
      .filter(({ student, match }) => {
        if (match.score < minScore) return false;
        if (roleFilter !== 'All' && student.preferredRole !== roleFilter) return false;
        if (
          availabilityFilter !== 'All' &&
          !(student.availability || []).includes(availabilityFilter)
        ) {
          return false;
        }
        if (!query) return true;
        const haystack = [
          student.name,
          student.college,
          student.department,
          student.preferredRole,
          ...(student.skills || []),
          ...(student.interests || []),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => b.match.score - a.match.score);
  }, [otherStudents, currentUser, search, roleFilter, availabilityFilter, minScore]);

  function handleInvite(studentId, studentName) {
    const targetId = inviteTeamId || myTeams[0]?.id;
    if (!targetId) return;
    const res = onInviteToTeam(targetId, studentId);
    if (res?.message) {
      setStatusMessage(`${studentName}: ${res.message}`);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Find Teammates</h1>
          <p className="page-subtitle">
            Find collaborators by skill synergy, shared interests,
            complementary roles, availability, and experience.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="alert alert-success" role="status">
          {statusMessage}
        </div>
      )}

      <div className="card filter-bar">
        <div className="field filter-search">
          <label htmlFor="tm-search">Search name, skill, interest, or college</label>
          <input
            id="tm-search"
            type="search"
            placeholder="e.g. React, Python, EdTech, AI..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="tm-role">Preferred Role</label>
          <select id="tm-role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="All">All Roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tm-avail">Availability</label>
          <select
            id="tm-avail"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
          >
            <option value="All">Any Availability</option>
            {AVAILABILITY_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tm-min">Min Score: {minScore}%</label>
          <input
            id="tm-min"
            type="range"
            min="0"
            max="80"
            step="10"
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
          />
        </div>
      </div>

      {otherStudents.length === 0 ? (
        <StudentDirectoryEmptyState />
      ) : rankedMatches.length === 0 ? (
        <div className="empty-state-card">
          <h3>No teammates match your current filters</h3>
          <p>Try clearing the search box or lowering the minimum compatibility score.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSearch('');
              setRoleFilter('All');
              setAvailabilityFilter('All');
              setMinScore(0);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {myTeams.length > 0 && (
            <div className="inline-team-selector">
              <label htmlFor="tm-invite-team">Invite matches directly to team:</label>
              <select
                id="tm-invite-team"
                value={inviteTeamId || myTeams[0].id}
                onChange={(e) => setInviteTeamId(e.target.value)}
              >
                {myTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="cards-grid">
            {rankedMatches.map(({ student, match }) => {
              const connInfo = getConnectionState(student.id);
              const selectedTeam = myTeams.find((t) => t.id === (inviteTeamId || myTeams[0]?.id));
              const alreadyInTeam = selectedTeam?.memberIds.includes(student.id);
              const alreadyInvited = selectedTeam?.pendingInviteIds.includes(student.id);

              return (
                <article key={student.id} className="card student-card">
                  <div className="student-card-top">
                    <div>
                      <div className="title-with-badge">
                        <h3>{student.name}</h3>
                        {student.isSample && <span className="badge badge-neutral">Example profile</span>}
                      </div>
                      <p className="muted-text">
                        {student.preferredRole || 'Role not set'} &middot; {student.experienceLevel || 'N/A'}
                      </p>
                      <p className="muted-small">
                        {student.college} &middot; {student.department} ({student.year})
                      </p>
                    </div>
                    <div className="score-box" aria-label={`Compatibility score ${match.score}%`}>
                      <strong>{match.score}%</strong>
                      <span>Match</span>
                    </div>
                  </div>

                  {student.bio && <p className="student-bio">{student.bio}</p>}

                  <div className="reasons-box">
                    <span className="section-mini-label">Why you match</span>
                    <ul>
                      {match.reasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="meta-tags-block">
                    <span className="section-mini-label">Skills</span>
                    <div className="tag-list">
                      {(student.skills || []).length > 0 ? (
                        student.skills.map((skill) => (
                          <span key={skill} className="tag-chip tag-chip-sm">
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="muted-small">No skills listed</span>
                      )}
                    </div>
                  </div>

                  <div className="meta-tags-block">
                    <span className="section-mini-label">Interests &amp; Schedule</span>
                    <div className="tag-list">
                      {(student.interests || []).map((interest) => (
                        <span key={interest} className="tag-chip tag-chip-sm tag-chip-pink">
                          {interest}
                        </span>
                      ))}
                      {(student.availability || []).map((slot) => (
                        <span key={slot} className="tag-chip tag-chip-sm">
                          {slot}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="card-footer-actions">
                     {student.isSample && (
                      <>
                        <button type="button" className={`btn ${exampleConnectionIds.includes(student.id) ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={() => onConnect(student.id)}>
                          {exampleConnectionIds.includes(student.id) ? 'Withdraw Interest' : 'Connect'}
                        </button>
                        <span className="muted-small" role="status">{exampleConnectionIds.includes(student.id) ? 'Interest saved locally' : 'Example profile · records interest locally'}</span>
                      </>
                    )}
                    {!student.isSample && connInfo.status === 'none' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onConnect(student.id)}
                      >
                        Connect
                      </button>
                    )}
                    {connInfo.status === 'sent' && (
                      <button type="button" className="btn btn-secondary btn-sm" disabled>
                        Request Sent
                      </button>
                    )}
                    {connInfo.status === 'connected' && (
                      <span className="badge badge-pink">Connected</span>
                    )}
                    {connInfo.status === 'incoming' && (
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onAcceptConnection(connInfo.conn.id)}
                        >
                          Accept Request
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onRejectConnection(connInfo.conn.id)}
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {!student.isSample && myTeams.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={alreadyInTeam || alreadyInvited}
                        onClick={() => handleInvite(student.id, student.name)}
                      >
                        {alreadyInTeam
                          ? 'In Team'
                          : alreadyInvited
                          ? 'Invited'
                          : 'Invite to Team'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

