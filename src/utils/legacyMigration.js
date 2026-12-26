// Migration preparation only. Never transfer browser-stored passwords,
// other students' private records, or the old local session to Firebase.
const normalizedEmail = (email) => String(email || '').trim().toLowerCase();
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const strings = (value, max = 40) => Array.isArray(value)
  ? [...new Set(value.filter(v => typeof v === 'string').map(v => text(v, 100)).filter(Boolean))].slice(0, max)
  : [];

export function recoverOwnLegacyProfile(legacy, identity) {
  if (!identity?.uid || identity.emailVerified !== true || !identity.email) return null;
  const matches = (legacy?.users || []).filter(user => !user.isSample &&
    normalizedEmail(user.email) === normalizedEmail(identity.email));
  if (matches.length !== 1) return null;
  const user = matches[0];
  const progress = legacy.progressByUser?.[user.id] || {};
  return {
    legacyId: user.id,
    profile: {
      id: identity.uid,
      name: text(user.name, 100),
      college: text(user.college, 200),
      department: text(user.department, 150),
      year: text(user.year, 50),
      preferredRole: text(user.preferredRole, 100),
      experienceLevel: text(user.experienceLevel, 50),
      skills: strings(user.skills),
      interests: strings(user.interests),
      availability: strings(user.availability),
      bio: text(user.bio, 2000),
    },
    // These are legacy self-reported records, not authoritative awarded points.
    progress: {
      claimedChallengeIds: strings(progress.claimedChallengeIds),
      manualCompletedChallengeIds: strings(progress.manualCompletedChallengeIds),
      workspaceCompletedChallengeIds: strings(progress.workspaceCompletedChallengeIds),
      learnedSkills: strings(progress.learnedSkills),
      exampleConnectionIds: strings(progress.exampleConnectionIds),
      skillGapChecksRun: Number.isSafeInteger(progress.skillGapChecksRun) &&
        progress.skillGapChecksRun > 0 ? Math.min(progress.skillGapChecksRun, 10000) : 0,
    },
  };
}
