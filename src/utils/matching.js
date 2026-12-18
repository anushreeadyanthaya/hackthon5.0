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

  const userSkills = normalizeList(currentUser.skills);
  const candSkills = normalizeList(candidate.skills);
  const userSkillSet = new Set(userSkills.map((s) => s.toLowerCase()));
  const candSkillSet = new Set(candSkills.map((s) => s.toLowerCase()));

  const sharedSkills = candSkills.filter((s) => userSkillSet.has(s.toLowerCase()));
  const complementarySkills = candSkills.filter((s) => !userSkillSet.has(s.toLowerCase()));

  // 1. Skills Synergy (up to 35 points): rewards both common technical ground and new complementary skills
  let skillPoints = 0;
  if (candSkills.length > 0 && userSkills.length > 0) {
    const overlapRatio = Math.min(sharedSkills.length / Math.max(userSkills.length, 1), 1);
    const newSkillBonus = Math.min(complementarySkills.length / 4, 1);
    skillPoints = Math.round(overlapRatio * 15 + newSkillBonus * 20);
    if (sharedSkills.length > 0 && complementarySkills.length > 0) {
      reasons.push(
        `Shared foundation (${sharedSkills.slice(0, 3).join(', ')}) plus new skills (${complementarySkills.slice(0, 3).join(', ')})`
      );
    } else if (complementarySkills.length > 0) {
      reasons.push(`Brings complementary skills: ${complementarySkills.slice(0, 4).join(', ')}`);
    } else if (sharedSkills.length > 0) {
      reasons.push(`Shared skills: ${sharedSkills.slice(0, 4).join(', ')}`);
    }
  } else if (candSkills.length > 0) {
    skillPoints = 10;
    reasons.push(`Lists skills: ${candSkills.slice(0, 3).join(', ')}`);
  }
  score += skillPoints;

  // 2. Shared Interests (up to 25 points)
  const userInterests = normalizeList(currentUser.interests);
  const candInterests = normalizeList(candidate.interests);
  const userInterestSet = new Set(userInterests.map((i) => i.toLowerCase()));
  const sharedInterests = candInterests.filter((i) => userInterestSet.has(i.toLowerCase()));

  let interestPoints = 0;
  if (userInterests.length > 0 && candInterests.length > 0) {
    const unionSize = new Set([
      ...userInterests.map((i) => i.toLowerCase()),
      ...candInterests.map((i) => i.toLowerCase()),
    ]).size;
    const jaccard = unionSize > 0 ? sharedInterests.length / unionSize : 0;
    interestPoints = Math.round(jaccard * 25);
    if (sharedInterests.length > 0) {
      reasons.push(`Shared interests: ${sharedInterests.slice(0, 3).join(', ')}`);
    }
  }
  score += interestPoints;

  // 3. Role Synergy (up to 20 points)
  const userRole = currentUser.preferredRole || '';
  const candRole = candidate.preferredRole || '';
  let rolePoints = 0;
  if (userRole && candRole) {
    const idealPairs = COMPLEMENTARY_ROLE_PAIRS[userRole] || [];
    if (idealPairs.includes(candRole)) {
      rolePoints = 20;
      reasons.push(`Complementary role: ${candRole} pairs well with ${userRole}`);
    } else if (userRole !== candRole) {
      rolePoints = 14;
      reasons.push(`Different role focus: ${candRole}`);
    } else {
      rolePoints = 8;
      reasons.push(`Same preferred role (${candRole})`);
    }
  } else if (candRole) {
    rolePoints = 6;
  }
  score += rolePoints;

  // 4. Availability Match (up to 12 points)
  const userAvail = normalizeList(currentUser.availability);
  const candAvail = normalizeList(candidate.availability);
  const userAvailSet = new Set(userAvail.map((a) => a.toLowerCase()));
  const sharedAvail = candAvail.filter((a) => userAvailSet.has(a.toLowerCase()));
  let availPoints = 0;
  if (sharedAvail.length > 0) {
    availPoints = Math.min(12, sharedAvail.length * 6);
    reasons.push(`Matching availability: ${sharedAvail.join(', ')}`);
  } else if (
    userAvail.some((a) => a.toLowerCase() === 'flexible') ||
    candAvail.some((a) => a.toLowerCase() === 'flexible')
  ) {
    availPoints = 8;
    reasons.push('Flexible schedule alignment');
  }
  score += availPoints;

  // 5. Experience Compatibility (up to 8 points)
  const userExp = EXPERIENCE_LEVELS[currentUser.experienceLevel] || 0;
  const candExp = EXPERIENCE_LEVELS[candidate.experienceLevel] || 0;
  let expPoints = 0;
  if (userExp && candExp) {
    const diff = Math.abs(userExp - candExp);
    if (diff === 0) {
      expPoints = 8;
      reasons.push(`Same experience level (${candidate.experienceLevel})`);
    } else if (diff === 1) {
      expPoints = 6;
      reasons.push(`Compatible experience level (${candidate.experienceLevel})`);
    } else {
      expPoints = 3;
    }
  }
  score += expPoints;

  if (reasons.length === 0) {
    reasons.push('Complete both profiles with skills and interests for stronger matching signals.');
  }

  return {
    score: Math.min(100, Math.max(0, score)),
    reasons,
    sharedSkills,
    complementarySkills,
    sharedInterests,
  };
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
