import React, { useMemo, useState } from 'react';
import { computeLeaderboard, POINTS_RULES } from '../utils/leaderboard';

const TIMEFRAME_OPTIONS = [
  { id: 'overall', label: 'Overall' },
  { id: 'weekly', label: 'Weekly (7d)' },
  { id: 'monthly', label: 'Monthly (30d)' },
];

function getPlaceBadgeLabel(rank) {
  if (rank === 1) return '1st Place';
  if (rank === 2) return '2nd Place';
  if (rank === 3) return '3rd Place';
  return `#${rank}`;
}

export default function LeaderboardPage({
  currentUser,
  allUsers,
  activityLog,
  rankingHistory,
  onOpenAddPeer,
}) {
  const [timeframe, setTimeframe] = useState('overall');
  const [collegeFilter, setCollegeFilter] = useState('All');

  const colleges = useMemo(() => {
    const set = new Set(allUsers.map((u) => u.college).filter(Boolean));
    return Array.from(set).sort();
  }, [allUsers]);

  const rankedRows = useMemo(
    () =>
      computeLeaderboard({
        users: allUsers,
        activityLog,
        timeframe,
        collegeFilter,
      }),
    [allUsers, activityLog, timeframe, collegeFilter]
  );

  const myRowIndex = rankedRows.findIndex((r) => r.student.id === currentUser.id);
  const myRow = myRowIndex >= 0 ? rankedRows[myRowIndex] : null;
  const studentAbove = myRowIndex > 0 ? rankedRows[myRowIndex - 1] : null;

  let nextRankPercent = 100;
  let nextRankLabel = 'Leading the current leaderboard';
  if (myRow && studentAbove) {
    const gap = Math.max(0, studentAbove.points - myRow.points + 1);
    const target = Math.max(studentAbove.points + 1, 1);
    nextRankPercent = Math.min(99, Math.round((myRow.points / target) * 100));
    nextRankLabel = `${gap} more pts to pass ${studentAbove.student.name} (#${studentAbove.rank})`;
  } else if (!myRow && collegeFilter !== 'All') {
    nextRankLabel = 'Switch to All Colleges or your college to view your rank';
    nextRankPercent = 0;
  }

  const topThree = rankedRows.slice(0, 3);
  const restRows = rankedRows.slice(3);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Student Leaderboard</h1>
          <p className="page-subtitle">
            Compare logged student contributions with illustrative sample profiles. Sample students are not registered accounts.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={onOpenAddPeer}>
            Add Student Profile
          </button>
        </div>
      </div>

      {/* Logged-in student summary */}
      <section className="card lb-my-summary">
        <div className="lb-my-grid">
          <div className="lb-my-identity">
            <div className="avatar-circle avatar-circle-lg">{myRow?.initials || 'ME'}</div>
            <div>
              <div className="title-with-badge">
                <h2>{currentUser.name}</h2>
                <span className="badge badge-pink">Your Position</span>
              </div>
              <p className="muted-text">
                {currentUser.college} &middot; {currentUser.department}
              </p>
              <div className="tag-list" style={{ marginTop: '0.45rem' }}>
                {myRow && myRow.achievements.length > 0 ? (
                  myRow.achievements.map((badge) => (
                    <span key={badge} className="tag-chip tag-chip-sm tag-chip-pink">
                      {badge}
                    </span>
                  ))
                ) : (
                  <span className="muted-small">
                    Complete tasks, teams, or challenges to earn achievement badges
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="lb-my-metrics">
            <div className="lb-metric-box">
              <span className="stat-label">Current Rank</span>
              <strong className="stat-value">
                {myRow ? `#${myRow.rank}` : 'N/A'}
              </strong>
              <span className="stat-meta">of {rankedRows.length} ranked</span>
            </div>
            <div className="lb-metric-box">
              <span className="stat-label">
                {timeframe === 'overall'
                  ? 'Total Points'
                  : timeframe === 'weekly'
                  ? 'Weekly Points'
                  : 'Monthly Points'}
              </span>
              <strong className="stat-value">{myRow ? myRow.points : 0} pts</strong>
              <span className="stat-meta">
                {myRow
                  ? `${myRow.counts.projects} proj, ${myRow.counts.tasks} tasks, ${myRow.counts.skills} skills`
                  : 'Filter mismatch'}
              </span>
            </div>
          </div>
        </div>

        <div className="lb-next-rank">
          <div className="field-label-row">
            <span className="muted-small">Progress to Next Rank</span>
            <span className="muted-small">{nextRankLabel}</span>
          </div>
          <div className="progress-track progress-track-lg">
            <div className="progress-fill" style={{ width: `${nextRankPercent}%` }} />
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="card lb-filter-bar">
        <div className="field">
          <span className="field-heading">Timeframe</span>
          <div className="choice-pills" role="group" aria-label="Leaderboard timeframe">
            {TIMEFRAME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`choice-pill ${timeframe === opt.id ? 'is-active' : ''}`}
                onClick={() => setTimeframe(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field lb-college-select">
          <label htmlFor="lb-college">College-wise Filter</label>
          <div className="inline-input-group">
            <select
              id="lb-college"
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
            >
              <option value="All">All Colleges ({allUsers.length} students)</option>
              {colleges.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
            {currentUser.college && collegeFilter !== currentUser.college && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCollegeFilter(currentUser.college)}
              >
                My College
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <section aria-label="Top 3 Students">
          <div className="lb-section-heading">
            <h2>Top Rated Students</h2>
            <span className="muted-small">
              Showing {TIMEFRAME_OPTIONS.find((t) => t.id === timeframe)?.label} standings
            </span>
          </div>

          <div className="lb-podium-grid">
            {topThree.map((entry) => {
              const isMe = entry.student.id === currentUser.id;
              return (
                <article
                  key={entry.student.id}
                  className={`card lb-podium-card ${entry.rank === 1 ? 'is-first' : ''} ${
                    isMe ? 'is-me' : ''
                  }`}
                >
                  <div className="student-card-top">
                    <span
                      className={`badge ${
                        entry.rank === 1 ? 'badge-pink' : 'badge-neutral'
                      }`}
                    >
                      {getPlaceBadgeLabel(entry.rank)}
                    </span>
                    <div className="row-actions">
                      {isMe && <span className="badge badge-pink">You</span>}
                      {entry.student.isSample && <span className="badge badge-neutral">Sample</span>}
                    </div>
                  </div>

                  <div className="lb-podium-identity">
                    <div
                      className={`avatar-circle ${entry.rank === 1 ? 'avatar-circle-pink' : ''}`}
                    >
                      {entry.initials}
                    </div>
                    <div>
                      <h3>{entry.student.name}</h3>
                      <p className="muted-text">{entry.student.college}</p>
                      <p className="muted-small">{entry.student.preferredRole || 'Student'}</p>
                    </div>
                  </div>

                  <div className="tag-list">
                    {(entry.student.skills || []).slice(0, 3).map((skill) => <span key={skill} className="tag-chip tag-chip-sm">{skill}</span>)}
                  </div>

                  <div className="lb-points-banner">
                    <strong>{entry.points}</strong>
                    <span>points</span>
                  </div>

                  <div className="lb-mini-breakdown">
                    <span>{entry.counts.projects} Projects</span>
                    <span>{entry.counts.collaboration} Teams</span>
                    <span>{entry.counts.challenges} Challenges</span>
                    <span>{entry.counts.tasks} Tasks</span>
                    <span>{entry.counts.skills} Skills</span>
                  </div>

                  {entry.achievements.length > 0 && (
                    <div className="tag-list">
                      {entry.achievements.slice(0, 3).map((b) => (
                        <span key={b} className="tag-chip tag-chip-sm tag-chip-pink">
                          {b}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Remaining Rankings Table */}
      {restRows.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Full Rankings (4th Place Onwards)</h2>
              <p>Recorded contributions and clearly labeled sample comparisons.</p>
            </div>
          </div>

          <div className="table-scroll">
            <table className="lb-table">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Student</th>
                  <th scope="col">College</th>
                  <th scope="col">Projects</th>
                  <th scope="col">Teams</th>
                  <th scope="col">Challenges</th>
                  <th scope="col">Tasks</th>
                  <th scope="col">Skills</th>
                  <th scope="col">Achievements</th>
                  <th scope="col">Points</th>
                </tr>
              </thead>
              <tbody>
                {restRows.map((entry) => {
                  const isMe = entry.student.id === currentUser.id;
                  return (
                    <tr key={entry.student.id} className={isMe ? 'is-me-row' : ''}>
                      <td>
                        <strong>#{entry.rank}</strong>
                      </td>
                      <td>
                        <div className="lb-table-student">
                          <div className="avatar-circle avatar-circle-sm">{entry.initials}</div>
                          <div>
                            <div className="title-with-badge">
                              <strong>{entry.student.name}</strong>
                              {isMe && <span className="badge badge-pink">You</span>}
                            </div>
                            <span className="muted-small">{entry.student.preferredRole}</span>
                          </div>
                        </div>
                      </td>
                      <td>{entry.student.college}</td>
                      <td>{entry.counts.projects}</td>
                      <td>{entry.counts.collaboration}</td>
                      <td>{entry.counts.challenges}</td>
                      <td>{entry.counts.tasks}</td>
                      <td>{entry.counts.skills}</td>
                      <td>
                        {entry.achievements.length > 0 ? (
                          <div className="tag-list">
                            {entry.achievements.slice(0, 2).map((b) => (
                              <span key={b} className="tag-chip tag-chip-sm">
                                {b}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="muted-small">None yet</span>
                        )}
                      </td>
                      <td>
                        <strong className="lb-table-pts">{entry.points} pts</strong>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Points Guide & Ranking History */}
      <div className="two-col-grid">
        <section className="card form-stack">
          <div className="card-header">
            <div>
              <h2>How Points Are Earned</h2>
              <p>Each activity is recorded once to prevent duplicate points.</p>
            </div>
          </div>
          <ul className="points-guide-list">
            <li>
              <span>Completing a project</span>
              <strong>+{POINTS_RULES.PROJECT_COMPLETED} pts</strong>
            </li>
            <li>
              <span>Completing a challenge</span>
              <strong>+{POINTS_RULES.CHALLENGE_COMPLETED} pts</strong>
            </li>
            <li>
              <span>Contributing to a team project</span>
              <strong>+{POINTS_RULES.TEAM_CONTRIBUTION} pts</strong>
            </li>
            <li>
              <span>Learning &amp; logging a new skill</span>
              <strong>+{POINTS_RULES.SKILL_LEARNED} pts</strong>
            </li>
            <li>
              <span>Completing an assigned task</span>
              <strong>+{POINTS_RULES.TASK_COMPLETED} pts</strong>
            </li>
          </ul>
        </section>

        <section className="card form-stack">
          <div className="card-header">
            <div>
              <h2>Your Ranking History</h2>
              <p>Overall rank snapshots, including sample comparisons. Previous records are preserved.</p>
            </div>
          </div>

          {!rankingHistory || rankingHistory.length === 0 ? (
            <p className="muted-text">
              Your ranking snapshots will appear here as you earn points across projects,
              tasks, challenges, and skills.
            </p>
          ) : (
            <div className="list-stack">
              {rankingHistory
                .slice()
                .reverse()
                .slice(0, 8)
                .map((snap, index, visible) => (
                  <div key={snap.id} className="inline-row-card">
                    <div>
                      <strong>
                        Rank #{snap.rank} of {snap.totalStudents}
                      </strong>
                      <p className="muted-small">
                        {new Date(snap.timestamp).toLocaleString()} · {snap.scope === 'sample-comparison-v1' ? 'With samples' : 'Previous rankings'}
                      </p>
                    </div>
                    <div>
                      <span className="badge badge-pink">{snap.points} pts</span>
                      {visible[index + 1]?.scope === snap.scope && visible[index + 1]?.totalStudents === snap.totalStudents && visible[index + 1]?.rank !== snap.rank && (
                        <p className="muted-small">{visible[index + 1].rank > snap.rank ? 'Up' : 'Down'} {Math.abs(visible[index + 1].rank - snap.rank)} places</p>
                      )}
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

