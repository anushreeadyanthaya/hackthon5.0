import React, { useState } from 'react';
import { CHALLENGES_CATALOG } from '../data/sampleData';

export default function ChallengesPage({
  challengeStates,
  totalPoints,
  onClaimChallenge,
  onClaimAllChallenges,
  onNavigate,
  onCompleteManualChallenge,
  onCompleteChallenges,
}) {
  const [recording, setRecording] = useState(null);
  const [completionNote, setCompletionNote] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewSelections, setReviewSelections] = useState([]);
  const [reviewNote, setReviewNote] = useState('');
  const claimedCount = challengeStates.filter((c) => c.claimed).length;
  const ready = challengeStates.filter((c) => c.eligible && !c.claimed);
  const readyPoints = ready.reduce((sum, c) => sum + c.points, 0);
  const unfinished = challengeStates.filter((c) => !c.eligible && !c.claimed);
  const completedCount = challengeStates.length - unfinished.length;
  const nextTier = totalPoints >= 350 ? null : totalPoints >= 180 ? 350 : totalPoints >= 50 ? 180 : 50;
  const actionPages = { 'ch-profile': ['profile', 'Edit Profile'], 'ch-connect': ['teammates', 'Find Teammates'], 'ch-skill-gap': ['skillgap', 'Run Skill Gap Audit'], 'ch-team': ['teams', 'Open My Teams'], 'ch-tasks': ['tasks', 'Open Tasks'], 'ch-learn-skill': ['achievements', 'Log a Skill'] };

  const rewardTier =
    totalPoints >= 350
      ? 'Campus Lead Builder'
      : totalPoints >= 180
      ? 'Active Collaborator'
      : totalPoints >= 50
      ? 'Rising Contributor'
      : 'Getting Started';

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Challenges &amp; Rewards</h1>
          <p className="page-subtitle">
            Complete skill-building and collaboration activities to earn points and unlock rewards.
          </p>
        </div>
        <div className="completeness-pill">
          <span>Total Points</span>
          <strong>{totalPoints} pts</strong>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Current Reward Tier</span>
          <strong className="stat-value stat-value-sm">{rewardTier}</strong>
          <span className="stat-meta">Earn points across team &amp; skill milestones</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Rewards Claimed</span>
          <strong className="stat-value">
            {claimedCount} / {CHALLENGES_CATALOG.length}
          </strong>
          <span className="stat-meta">{completedCount} completed · {ready.length} awaiting claim</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Next Tier Target</span>
          <strong className="stat-value">
            {totalPoints >= 350 ? 'Max Tier' : totalPoints >= 180 ? '350 pts' : totalPoints >= 50 ? '180 pts' : '50 pts'}
          </strong>
          <span className="stat-meta">Points unlock recognition badges</span>
        </div>
      </div>

      <section className="card form-stack">
        <div className="card-header">
          <div>
            <h2>Reward Progress</h2>
            <p>{nextTier === null ? 'Highest reward tier unlocked.' : `${nextTier - totalPoints} points to the next tier.`}</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" disabled={!ready.length} onClick={onClaimAllChallenges}>
            {ready.length ? `Claim All (+${readyPoints} pts)` : 'No rewards ready'}
          </button>
        </div>
        <div className="progress-track progress-track-lg">
          <div className="progress-fill" style={{ width: `${nextTier === null ? 100 : Math.min(100, Math.round(totalPoints / nextTier * 100))}%` }} />
        </div>
        <p className="muted-small">{claimedCount} claimed · {ready.length} ready to claim · {challengeStates.length - claimedCount - ready.length} in progress</p>
      </section>

      {unfinished.length > 0 && (
        <section className="card form-stack">
          <div className="card-header">
            <div>
              <h2>Completed outside TeamSync?</h2>
              <p>Record activities you already finished to unlock their rewards.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReviewOpen((open) => !open)}>
              {reviewOpen ? 'Close Review' : 'Review Completion'}
            </button>
          </div>
          {reviewOpen && (
            <form className="form-stack" onSubmit={(e) => {
              e.preventDefault();
              if (!reviewSelections.length || !reviewNote.trim()) return;
              onCompleteChallenges(reviewSelections.map((id) => ({ id, note: reviewNote.trim() })));
              setReviewSelections([]);
              setReviewNote('');
              setReviewOpen(false);
            }}>
              <div className="list-stack">
                {unfinished.map((ch) => (
                  <label key={ch.id} className="checkbox-inline">
                    <input type="checkbox" checked={reviewSelections.includes(ch.id)} onChange={(e) => setReviewSelections((ids) => e.target.checked ? [...ids, ch.id] : ids.filter((id) => id !== ch.id))} />
                    <span>{ch.title}</span>
                  </label>
                ))}
              </div>
              <label htmlFor="review-note">Completion details</label>
              <textarea id="review-note" required rows={3} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder="Describe the activities you actually completed." />
              <p className="muted-small">These completions are self-reported. Points are not awarded until you claim each reward.</p>
              <button type="submit" className="btn btn-primary btn-sm" disabled={!reviewSelections.length || !reviewNote.trim()}>Confirm Selected Completions</button>
            </form>
          )}
        </section>
      )}

      <div className="cards-grid">
        {challengeStates.map((ch) => {
          const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
          return (
            <article key={ch.id} className="card challenge-card">
              <div className="student-card-top">
                <div>
                  <span className="badge badge-neutral">{ch.category}</span>
                  <h3>{ch.title}</h3>
                </div>
                <span className="badge badge-pink">+{ch.points} pts</span>
              </div>

              <p className="muted-text">{ch.description}</p>

              <div className="challenge-progress">
                <div className="field-label-row">
                  <span className="muted-small">
                    {ch.eligible ? 'Completed' : 'Progress'}: {Math.min(ch.progress, ch.target)} / {ch.target} {ch.unit}
                  </span>
                  <span className="muted-small">{pct}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {ch.workspaceCredited ? <p className="muted-small">Workspace completion credit</p> : ch.selfReported && <p className="muted-small">Completion recorded by you.</p>}
              {recording === ch.id && !ch.eligible && (
                <form className="form-stack" onSubmit={(e) => {
                  e.preventDefault();
                  if (!completionNote.trim()) return;
                  onCompleteManualChallenge(ch.id, completionNote);
                  setRecording(null);
                  setCompletionNote('');
                }}>
                  <label htmlFor={`completion-${ch.id}`}>What did you complete?</label>
                  <textarea id={`completion-${ch.id}`} required value={completionNote} onChange={(e) => setCompletionNote(e.target.value)} rows={2} placeholder="Describe the activity you actually completed." />
                  <p className="muted-small">Record only completed work. Your completion will be self-reported.</p>
                  <div className="row-actions">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={!completionNote.trim()}>Confirm Completion</button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setRecording(null); setCompletionNote(''); }}>Cancel</button>
                  </div>
                </form>
              )}
              <div className="card-footer-actions">

                {ch.claimed ? (
                  <span className="badge badge-pink">Reward Claimed</span>
                ) : ch.eligible ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onClaimChallenge(ch.id)}
                  >
                    Claim +{ch.points} Points
                  </button>
                ) : actionPages[ch.id] ? (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate(actionPages[ch.id][0])}>
                    {actionPages[ch.id][1]}
                  </button>
                ) : null}
                {!ch.eligible && !ch.claimed && (
                  <button type="button" className="btn btn-primary btn-sm" disabled>Claim +{ch.points} Points</button>
                )}
                {!ch.eligible && !ch.claimed && recording !== ch.id && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setRecording(ch.id); setCompletionNote(''); }}>
                    Record Completion
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

