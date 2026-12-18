import React, { useMemo, useState } from 'react';
import { PROJECT_TEMPLATES } from '../data/sampleData';
import { analyzeSkillGap, normalizeList, parseCommaInput } from '../utils/matching';

export default function SkillGapPage({
  currentUser,
  allUsers,
  otherStudents,
  myTeams,
  onRunSkillGapCheck,
  onConnect,
  onInviteToTeam,
  onOpenAddPeer,
}) {
  const [selectedSource, setSelectedSource] = useState(myTeams[0]?.id || 'self');
  const [requiredSkills, setRequiredSkills] = useState([
    'React',
    'Python',
    'UI/UX Design',
    'PostgreSQL',
    'Testing',
  ]);
  const [skillInput, setSkillInput] = useState('');
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [inviteMessage, setInviteMessage] = useState('');

  const teamMembers = useMemo(() => {
    if (selectedSource === 'self') {
      return [currentUser];
    }
    const team = myTeams.find((t) => t.id === selectedSource);
    if (!team) return [currentUser];
    return team.memberIds
      .map((id) => allUsers.find((u) => u.id === id))
      .filter(Boolean);
  }, [selectedSource, myTeams, allUsers, currentUser]);

  const analysis = useMemo(
    () => analyzeSkillGap(requiredSkills, teamMembers, otherStudents),
    [requiredSkills, teamMembers, otherStudents]
  );

  function addRequiredSkill() {
    const parsed = parseCommaInput(skillInput);
    if (parsed.length === 0) return;
    setRequiredSkills((prev) => normalizeList([...prev, ...parsed]));
    setSkillInput('');
  }

  function removeRequiredSkill(skill) {
    setRequiredSkills((prev) => prev.filter((item) => item !== skill));
  }

  function applyTemplate(tpl) {
    setRequiredSkills(tpl.skills);
    setHasAnalyzed(true);
    onRunSkillGapCheck();
  }

  function handleAnalyze(e) {
    e.preventDefault();
    if (skillInput.trim()) {
      addRequiredSkill();
    }
    setHasAnalyzed(true);
    onRunSkillGapCheck();
  }

  function handleInviteFromRec(student) {
    if (selectedSource !== 'self') {
      const res = onInviteToTeam(selectedSource, student.id);
      if (res?.message) setInviteMessage(`${student.name}: ${res.message}`);
    } else {
      onConnect(student.id);
      setInviteMessage(`Connection request sent to ${student.name}.`);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Skill Gap Analysis</h1>
          <p className="page-subtitle">
            Enter your project’s required skills and compare them against your profile or team to
            uncover missing capabilities.
          </p>
        </div>
      </div>

      {inviteMessage && (
        <div className="alert alert-success" role="status">
          {inviteMessage}
        </div>
      )}

      <div className="two-col-grid">
        <form onSubmit={handleAnalyze} className="card form-stack">
          <h2>Project Requirements</h2>

          <div className="field">
            <label htmlFor="sg-target">Compare Against</label>
            <select
              id="sg-target"
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
            >
              <option value="self">My Profile Only ({currentUser.name})</option>
              {myTeams.map((team) => (
                <option key={team.id} value={team.id}>
                  Team: {team.name} ({team.memberIds.length} members)
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <span className="field-heading">Quick Project Presets</span>
            <div className="choice-pills">
              {PROJECT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  className="choice-pill"
                  onClick={() => applyTemplate(tpl)}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="sg-skill-input">Required Project Skills</label>
            <div className="inline-input-group">
              <input
                id="sg-skill-input"
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addRequiredSkill();
                  }
                }}
                placeholder="Add skill e.g. Docker, Figma, SQL..."
              />
              <button type="button" className="btn btn-secondary" onClick={addRequiredSkill}>
                Add
              </button>
            </div>
            <div className="tag-list">
              {requiredSkills.map((skill) => (
                <span key={skill} className="tag-chip">
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => removeRequiredSkill(skill)}
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="team-members-preview">
            <span className="section-mini-label">
              Members included ({teamMembers.length})
            </span>
            <div className="tag-list">
              {teamMembers.map((m) => (
                <span key={m.id} className="tag-chip tag-chip-sm">
                  {m.name} ({(m.skills || []).length} skills)
                </span>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            Analyze Skill Coverage
          </button>
        </form>

        <section className="card form-stack">
          <div className="card-header">
            <div>
              <h2>Coverage Summary</h2>
              <p>
                {analysis.covered.length} of {analysis.requiredSkills.length} required skills covered
              </p>
            </div>
            <span className="badge badge-pink">{analysis.coveragePercent}% Covered</span>
          </div>

          <div className="progress-track progress-track-lg">
            <div className="progress-fill" style={{ width: `${analysis.coveragePercent}%` }} />
          </div>

          {!hasAnalyzed && (
            <p className="muted-small">
              Live comparison is shown below. Click &ldquo;Analyze Skill Coverage&rdquo; to log
              this check toward your Planning challenge.
            </p>
          )}

          <div className="gap-columns">
            <div className="gap-box">
              <h3>Covered Skills ({analysis.covered.length})</h3>
              {analysis.covered.length === 0 ? (
                <p className="muted-text">No required skills are covered yet.</p>
              ) : (
                <ul className="gap-list">
                  {analysis.covered.map((item) => (
                    <li key={item.skill} className="gap-item gap-item-ok">
                      <strong>{item.skill}</strong>
                      <span>Covered by {item.coveredBy.join(', ')}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="gap-box">
              <h3>Missing Skills ({analysis.missing.length})</h3>
              {analysis.missing.length === 0 ? (
                <p className="muted-text">
                  All listed project requirements are covered by this team.
                </p>
              ) : (
                <ul className="gap-list">
                  {analysis.missing.map((skill) => (
                    <li key={skill} className="gap-item gap-item-missing">
                      <strong>{skill}</strong>
                      <span>Skill gap detected — recruit or learn this skill</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>

      {analysis.missing.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Recommended Students to Fill Missing Skills</h2>
              <p>
                Registered students whose profiles cover one or more of your missing skills:{' '}
                {analysis.missing.join(', ')}.
              </p>
            </div>
          </div>

          {analysis.recommendations.length === 0 ? (
            <div className="empty-inline">
              <p className="muted-text">
                {otherStudents.length === 0
                  ? 'No other student profiles are registered yet to recommend.'
                  : 'None of the currently registered students list those missing skills yet.'}
              </p>
              <div className="row-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAddPeer}>
                  Add Student Profile
                </button>
              </div>
            </div>
          ) : (
            <div className="cards-grid">
              {analysis.recommendations.map(({ student, fillsSkills }) => (
                <article key={student.id} className="inline-row-card rec-card">
                  <div>
                    <div className="title-with-badge">
                      <strong>{student.name}</strong>
                    </div>
                    <p className="muted-text">
                      {student.preferredRole || 'Student'} &middot; {student.college}
                    </p>
                    <p className="reason-line">Fills gaps: {fillsSkills.join(', ')}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleInviteFromRec(student)}
                  >
                    {selectedSource !== 'self' ? 'Invite to Team' : 'Connect'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
