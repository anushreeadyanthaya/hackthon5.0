import React, { useMemo, useState } from 'react';
import { normalizeCollegeName } from '../utils/leaderboard';
import StudentDirectoryEmptyState from '../components/StudentDirectoryEmptyState';

export default function CrossCollegePage({
  currentUser,
  otherStudents,
  connections,
  exampleConnectionIds = [],
  onConnect,
  onAcceptConnection,
  onRejectConnection,
}) {
  const [collegeFilter, setCollegeFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [skillQuery, setSkillQuery] = useState('');
  const [interestQuery, setInterestQuery] = useState('');
  const [onlyOtherColleges, setOnlyOtherColleges] = useState(false);

  const colleges = useMemo(() => {
    const set = new Set(otherStudents.map((s) => s.college).filter(Boolean));
    return Array.from(set).sort();
  }, [otherStudents]);

  const departments = useMemo(() => {
    const set = new Set(otherStudents.map((s) => s.department).filter(Boolean));
    return Array.from(set).sort();
  }, [otherStudents]);

  const incomingRequests = useMemo(
    () =>
      connections
        .filter((c) => c.status === 'pending' && c.toId === currentUser.id)
        .map((c) => ({
          conn: c,
          sender: otherStudents.find((s) => s.id === c.fromId),
        }))
        .filter((item) => Boolean(item.sender)),
    [connections, currentUser.id, otherStudents]
  );

  const filteredStudents = useMemo(() => {
    const sk = skillQuery.trim().toLowerCase();
    const intr = interestQuery.trim().toLowerCase();

    return otherStudents.filter((student) => {
      if (
        onlyOtherColleges &&
        normalizeCollegeName(student.college).toLowerCase() === normalizeCollegeName(currentUser.college).toLowerCase()
      ) {
        return false;
      }
      if (collegeFilter !== 'All' && student.college !== collegeFilter) return false;
      if (departmentFilter !== 'All' && student.department !== departmentFilter) return false;
      if (sk) {
        const hasSkill = (student.skills || []).some((s) => s.toLowerCase().includes(sk));
        if (!hasSkill) return false;
      }
      if (intr) {
        const hasInterest = (student.interests || []).some((i) => i.toLowerCase().includes(intr));
        if (!hasInterest) return false;
      }
      return true;
    });
  }, [
    otherStudents,
    onlyOtherColleges,
    currentUser.college,
    collegeFilter,
    departmentFilter,
    skillQuery,
    interestQuery,
  ]);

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

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Cross-College Discovery</h1>
          <p className="page-subtitle">
            Discover student builders across colleges and departments and send connection requests.
          </p>
        </div>
      </div>

      {incomingRequests.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Incoming Connection Requests ({incomingRequests.length})</h2>
              <p>Accept or decline peer requests from other students.</p>
            </div>
          </div>
          <div className="list-stack">
            {incomingRequests.map(({ conn, sender }) => (
              <div key={conn.id} className="inline-row-card">
                <div>
                  <div className="title-with-badge">
                    <strong>{sender.name}</strong>
                  </div>
                  <p className="muted-text">
                    {sender.college} &middot; {sender.department} &middot; {sender.preferredRole}
                  </p>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onAcceptConnection(conn.id)}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onRejectConnection(conn.id)}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="card filter-bar">
        <div className="field">
          <label htmlFor="cc-college">College</label>
          <select
            id="cc-college"
            value={collegeFilter}
            onChange={(e) => setCollegeFilter(e.target.value)}
          >
            <option value="All">All Colleges</option>
            {colleges.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cc-dept">Department</label>
          <select
            id="cc-dept"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cc-skill">Filter by Skill</label>
          <input
            id="cc-skill"
            type="search"
            placeholder="e.g. Python, Figma"
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="cc-interest">Filter by Interest</label>
          <input
            id="cc-interest"
            type="search"
            placeholder="e.g. EdTech, AI"
            value={interestQuery}
            onChange={(e) => setInterestQuery(e.target.value)}
          />
        </div>
      </div>

      <label className="checkbox-inline">
        <input
          type="checkbox"
          checked={onlyOtherColleges}
          onChange={(e) => setOnlyOtherColleges(e.target.checked)}
        />
        <span>Show students from other colleges only (exclude {currentUser.college})</span>
      </label>

      {otherStudents.length === 0 ? (
        <StudentDirectoryEmptyState />
      ) : filteredStudents.length === 0 ? (
        <div className="empty-state-card">
          <h3>No students match these cross-college filters</h3>
          <p>Broaden the college, department, skill, or interest filter to view more peers.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setCollegeFilter('All');
              setDepartmentFilter('All');
              setSkillQuery('');
              setInterestQuery('');
              setOnlyOtherColleges(false);
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredStudents.map((student) => {
            const connInfo = getConnectionState(student.id);
            const isCrossCampus =
              normalizeCollegeName(student.college).toLowerCase() !== normalizeCollegeName(currentUser.college).toLowerCase();

            return (
              <article key={student.id} className="card student-card">
                <div className="student-card-top">
                  <div>
                    <div className="title-with-badge">
                      <h3>{student.name}</h3>
                      {student.isSample && <span className="badge badge-neutral">Example profile</span>}
                      {isCrossCampus && <span className="badge badge-pink">Cross-College</span>}
                    </div>
                    <p className="muted-text">
                      {student.college} &middot; {student.department}
                    </p>
                    <p className="muted-small">
                      {student.year} &middot; {student.preferredRole}
                    </p>
                  </div>
                </div>

                {student.bio && <p className="student-bio">{student.bio}</p>}

                <div className="meta-tags-block">
                  <span className="section-mini-label">Skills</span>
                  <div className="tag-list">
                    {(student.skills || []).map((s) => (
                      <span key={s} className="tag-chip tag-chip-sm">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="meta-tags-block">
                  <span className="section-mini-label">Interests</span>
                  <div className="tag-list">
                    {(student.interests || []).map((i) => (
                      <span key={i} className="tag-chip tag-chip-sm tag-chip-pink">
                        {i}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="card-footer-actions">
                   {student.isSample && (
                      <>
                        <button type="button" className={`btn ${exampleConnectionIds.includes(student.id) ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={() => onConnect(student.id)}>
                          {exampleConnectionIds.includes(student.id) ? 'Withdraw Interest' : 'Send Connection Request'}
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
                      Send Connection Request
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
                        Accept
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
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

