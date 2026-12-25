/**
 * Deterministic rule-based AI matching and skill gap analysis utilities.
 * All scores and explanations are computed from real profile attributes.
 */

export function normalizeList(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of items) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export function parseCommaInput(value) {
  if (Array.isArray(value)) return normalizeList(value);
  return normalizeList(String(value || '').split(','));
}

const COMPLEMENTARY_ROLE_PAIRS = {
  'Frontend Developer': ['Backend Developer', 'UI/UX Designer', 'Full-Stack Developer', 'Product Manager'],
  'Backend Developer': ['Frontend Developer', 'UI/UX Designer', 'AI/ML Engineer', 'Mobile Developer'],
  'Full-Stack Developer': ['UI/UX Designer', 'AI/ML Engineer', 'Data Analyst', 'Product Manager'],
  'UI/UX Designer': ['Frontend Developer', 'Full-Stack Developer', 'Mobile Developer', 'Product Manager'],
  'AI/ML Engineer': ['Full-Stack Developer', 'Backend Developer', 'Frontend Developer', 'Data Analyst'],
  'Data Analyst': ['Backend Developer', 'AI/ML Engineer', 'Frontend Developer', 'Product Manager'],
  'Mobile Developer': ['Backend Developer', 'UI/UX Designer', 'AI/ML Engineer', 'Product Manager'],
  'Product Manager': ['Full-Stack Developer', 'Frontend Developer', 'Backend Developer', 'UI/UX Designer'],
};

const EXPERIENCE_LEVELS = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

/**
 * Computes a deterministic 0-100 compatibility score between the current student
 * and a candidate student, along with transparent, data-backed matching reasons.
 */
export function calculateCompatibility(currentUser, candidate) {
  if (!currentUser || !candidate) {
    return { score: 0, reasons: [], sharedSkills: [], complementarySkills: [], sharedInterests: [] };
  }

  const reasons = [];
  let score = 0;
  const name = String(candidate.name || '').trim() || 'This student';
  const list = (items) => normalizeList(items);
  const key = (value) => String(value || '').trim().toLowerCase();
  const describe = (items) => items.join(', ');
  const overlap = (a, b) => {
    const keys = new Set(a.map(key));
    return b.filter((value) => keys.has(key(value)));
  };

  const userSkills = list(currentUser.skills);
  const candSkills = list(candidate.skills);
  const sharedSkills = overlap(userSkills, candSkills);
  const userSkillSet = new Set(userSkills.map(key));
  const complementarySkills = candSkills.filter((skill) => !userSkillSet.has(key(skill)));

  // Shared skills and possible new skills are different signals. Never infer
  // that a listed skill is verified, or that an unlisted skill is absent.
  if (userSkills.length && candSkills.length) {
    if (sharedSkills.length) {
      score += Math.round(Math.min(1, sharedSkills.length / userSkills.length) * 15);
      reasons.push(`You and ${name} both list ${describe(sharedSkills)}.`);
    }
    if (complementarySkills.length) {
      score += Math.round(Math.min(1, complementarySkills.length / 4) * 20);
      reasons.push(`${name} lists ${describe(complementarySkills)}, which are not listed on your profile. These could broaden your team's skill set.`);
    }
  } else if (candSkills.length) {
    reasons.push(`${name} lists ${describe(candSkills)}. Add your own skills to compare technical fit.`);
  }

  const userInterests = list(currentUser.interests);
  const candInterests = list(candidate.interests);
  const sharedInterests = overlap(userInterests, candInterests);
  if (sharedInterests.length) {
    const unionSize = new Set([...userInterests, ...candInterests].map(key)).size;
    score += Math.round(sharedInterests.length / unionSize * 25);
    reasons.push(`You both identify ${describe(sharedInterests)} as interests, giving you a shared project direction.`);
  }

  const userRole = String(currentUser.preferredRole || '').trim();
  const candRole = String(candidate.preferredRole || '').trim();
  if (userRole && candRole) {
    const canonical = Object.keys(COMPLEMENTARY_ROLE_PAIRS).find((role) => key(role) === key(userRole));
    const knownPairs = COMPLEMENTARY_ROLE_PAIRS[canonical] || [];
    if (knownPairs.some((role) => key(role) === key(candRole))) {
      score += 20;
      reasons.push(`Your preferred role is ${userRole}, while ${name} prefers ${candRole}. These roles are complementary for project collaboration.`);
    } else if (key(userRole) === key(candRole)) {
      score += 8;
      reasons.push(`You both prefer the ${userRole} role, a possible fit for parallel work or peer learning.`);
    }
  }

  const userAvail = list(currentUser.availability);
  const candAvail = list(candidate.availability);
  const sharedAvail = overlap(userAvail, candAvail);
  if (sharedAvail.length) {
    score += Math.min(12, sharedAvail.length * 6);
    reasons.push(`Your profiles both list ${describe(sharedAvail)} as available, which may make scheduling easier.`);
  } else if (userAvail.length && candAvail.length && (userAvail.some((a) => key(a) === 'flexible') || candAvail.some((a) => key(a) === 'flexible'))) {
    score += 8;
    reasons.push(`Your listed availability is ${describe(userAvail)}; ${name}'s is ${describe(candAvail)}. A flexible schedule may help coordinate.`);
  }

  const userExp = EXPERIENCE_LEVELS[currentUser.experienceLevel] || 0;
  const candExp = EXPERIENCE_LEVELS[candidate.experienceLevel] || 0;
  if (userExp && candExp) {
    const diff = Math.abs(userExp - candExp);
    score += diff === 0 ? 8 : diff === 1 ? 6 : 3;
    reasons.push(diff === 0
      ? `Both profiles list the ${candidate.experienceLevel.toLowerCase()} experience level.`
      : `You list ${currentUser.experienceLevel.toLowerCase()} experience and ${name} lists ${candidate.experienceLevel.toLowerCase()} experience. Consider how to divide work and support learning.`);
  }

  if (!reasons.length) {
    reasons.push('No shared skills, interests, compatible roles or availability are evident from the listed profile details yet.');
  }

  return { score: Math.min(100, Math.max(0, score)), reasons, sharedSkills, complementarySkills, sharedInterests };
}

/**
 * Compares required project skills against a list of team members and finds
 * covered skills, missing skills, and candidate students who can fill gaps.
 */
export function analyzeSkillGap(requiredSkills, teamMembers, allOtherStudents) {
  const cleanRequired = normalizeList(requiredSkills);
  const covered = [];
  const missing = [];

  for (const reqSkill of cleanRequired) {
    const reqLower = reqSkill.toLowerCase();
    const providers = teamMembers.filter((member) =>
      normalizeList(member.skills).some((s) => {
        const sLower = s.toLowerCase();
        return sLower === reqLower || sLower.includes(reqLower) || reqLower.includes(sLower);
      })
    );

    if (providers.length > 0) {
      covered.push({
        skill: reqSkill,
        coveredBy: providers.map((p) => p.name),
      });
    } else {
      missing.push(reqSkill);
    }
  }

  const coveragePercent =
    cleanRequired.length > 0 ? Math.round((covered.length / cleanRequired.length) * 100) : 0;

  // Recommend registered students who possess one or more missing skills
  const missingLower = missing.map((m) => m.toLowerCase());
  const teamMemberIds = new Set(teamMembers.map((m) => m.id));

  const recommendations = allOtherStudents
    .filter((student) => !teamMemberIds.has(student.id))
    .map((student) => {
      const studentSkills = normalizeList(student.skills);
      const fillsSkills = missing.filter((req) => {
        const r = req.toLowerCase();
        return studentSkills.some((s) => {
          const sl = s.toLowerCase();
          return sl === r || sl.includes(r) || r.includes(sl);
        });
      });
      return {
        student,
        fillsSkills,
        matchCount: fillsSkills.length,
      };
    })
    .filter((rec) => rec.matchCount > 0 || (missingLower.length === 0 && false))
    .sort((a, b) => b.matchCount - a.matchCount);

  return {
    requiredSkills: cleanRequired,
    covered,
    missing,
    coveragePercent,
    recommendations,
  };
}

export function getProfileCompleteness(student) {
  if (!student) return 0;
  const checks = [
    Boolean(student.name?.trim()),
    Boolean(student.college?.trim()),
    Boolean(student.department?.trim()),
    Boolean(student.year?.trim()),
    Boolean(student.preferredRole?.trim()),
    Boolean(student.experienceLevel?.trim()),
    normalizeList(student.skills).length > 0,
    normalizeList(student.interests).length > 0,
    normalizeList(student.availability).length > 0,
    Boolean(student.bio?.trim()),
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}

