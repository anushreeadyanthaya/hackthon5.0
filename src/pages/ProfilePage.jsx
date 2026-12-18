import React, { useState, useEffect } from 'react';
import {
  ROLE_OPTIONS,
  YEAR_OPTIONS,
  EXPERIENCE_OPTIONS,
  AVAILABILITY_OPTIONS,
} from '../data/sampleData';
import { getProfileCompleteness, normalizeList, parseCommaInput } from '../utils/matching';

export default function ProfilePage({ currentUser, onSaveProfile }) {
  const [name, setName] = useState(currentUser.name || '');
  const [college, setCollege] = useState(currentUser.college || '');
  const [department, setDepartment] = useState(currentUser.department || '');
  const [year, setYear] = useState(currentUser.year || '2nd Year');
  const [preferredRole, setPreferredRole] = useState(
    currentUser.preferredRole || 'Full-Stack Developer'
  );
  const [experienceLevel, setExperienceLevel] = useState(
    currentUser.experienceLevel || 'Intermediate'
  );
  const [skills, setSkills] = useState(normalizeList(currentUser.skills));
  const [skillInput, setSkillInput] = useState('');
  const [interests, setInterests] = useState(normalizeList(currentUser.interests));
  const [interestInput, setInterestInput] = useState('');
  const [availability, setAvailability] = useState(normalizeList(currentUser.availability));
  const [bio, setBio] = useState(currentUser.bio || '');
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(currentUser.name || '');
    setCollege(currentUser.college || '');
    setDepartment(currentUser.department || '');
    setYear(currentUser.year || '2nd Year');
    setPreferredRole(currentUser.preferredRole || 'Full-Stack Developer');
    setExperienceLevel(currentUser.experienceLevel || 'Intermediate');
    setSkills(normalizeList(currentUser.skills));
    setInterests(normalizeList(currentUser.interests));
    setAvailability(normalizeList(currentUser.availability));
    setBio(currentUser.bio || '');
  }, [currentUser]);

  function addSkillTag() {
    const incoming = parseCommaInput(skillInput);
    if (incoming.length === 0) return;
    setSkills((prev) => normalizeList([...prev, ...incoming]));
    setSkillInput('');
  }

  function removeSkillTag(skill) {
    setSkills((prev) => prev.filter((item) => item !== skill));
  }

  function addInterestTag() {
    const incoming = parseCommaInput(interestInput);
    if (incoming.length === 0) return;
    setInterests((prev) => normalizeList([...prev, ...incoming]));
    setInterestInput('');
  }

  function removeInterestTag(interest) {
    setInterests((prev) => prev.filter((item) => item !== interest));
  }

  function toggleAvailability(slot) {
    setAvailability((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSavedNotice('');

    if (!name.trim() || !college.trim() || !department.trim()) {
      setError('Name, college, and department are required.');
      return;
    }

    const finalSkills = normalizeList([...skills, ...parseCommaInput(skillInput)]);
    const finalInterests = normalizeList([...interests, ...parseCommaInput(interestInput)]);
    setSkills(finalSkills);
    setInterests(finalInterests);
    setSkillInput('');
    setInterestInput('');

    onSaveProfile({
      name: name.trim(),
      college: college.trim(),
      department: department.trim(),
      year,
      preferredRole,
      experienceLevel,
      skills: finalSkills,
      interests: finalInterests,
      availability,
      bio: bio.trim(),
    });
    setSavedNotice('Profile saved. Teammate matching scores now reflect your updated details.');
  }

  const draftCompleteness = getProfileCompleteness({
    name,
    college,
    department,
    year,
    preferredRole,
    experienceLevel,
    skills,
    interests,
    availability,
    bio,
  });

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>My Profile</h1>
          <p className="page-subtitle">
            Keep your skills, interests, and schedule up to date for accurate teammate matching.
          </p>
        </div>
        <div className="completeness-pill">
          <span>Profile Completeness</span>
          <strong>{draftCompleteness}%</strong>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="alert alert-success" role="status">
          {savedNotice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card form-stack">
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="prof-email">Account Email</label>
            <input id="prof-email" type="email" value={currentUser.email} disabled />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="prof-college">College / University</label>
            <input
              id="prof-college"
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="e.g. State Institute of Technology"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="prof-dept">Department / Major</label>
            <input
              id="prof-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="prof-year">Academic Year</label>
            <select id="prof-year" value={year} onChange={(e) => setYear(e.target.value)}>
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="prof-role">Preferred Team Role</label>
            <select
              id="prof-role"
              value={preferredRole}
              onChange={(e) => setPreferredRole(e.target.value)}
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="prof-exp">Experience Level</label>
            <select
              id="prof-exp"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
            >
              {EXPERIENCE_OPTIONS.map((exp) => (
                <option key={exp} value={exp}>
                  {exp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="prof-skill-input">Skills (add one or comma-separated)</label>
          <div className="inline-input-group">
            <input
              id="prof-skill-input"
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkillTag();
                }
              }}
              placeholder="React, Python, Figma, SQL..."
            />
            <button type="button" className="btn btn-secondary" onClick={addSkillTag}>
              Add Skill
            </button>
          </div>
          {skills.length > 0 && (
            <div className="tag-list">
              {skills.map((skill) => (
                <span key={skill} className="tag-chip">
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => removeSkillTag(skill)}
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor="prof-interest-input">Project Interests (add one or comma-separated)</label>
          <div className="inline-input-group">
            <input
              id="prof-interest-input"
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addInterestTag();
                }
              }}
              placeholder="AI Tools, EdTech, Sustainability, Hackathons..."
            />
            <button type="button" className="btn btn-secondary" onClick={addInterestTag}>
              Add Interest
            </button>
          </div>
          {interests.length > 0 && (
            <div className="tag-list">
              {interests.map((interest) => (
                <span key={interest} className="tag-chip tag-chip-pink">
                  {interest}
                  <button
                    type="button"
                    aria-label={`Remove ${interest}`}
                    onClick={() => removeInterestTag(interest)}
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <span className="field-heading">Weekly Availability</span>
          <div className="choice-pills">
            {AVAILABILITY_OPTIONS.map((slot) => {
              const active = availability.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  className={`choice-pill ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleAvailability(slot)}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label htmlFor="prof-bio">Short Experience &amp; Project Bio</label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share past coursework, hackathons, or what you want to build next."
          />
        </div>

        <div className="form-footer">
          <button type="submit" className="btn btn-primary">
            Save Profile Changes
          </button>
        </div>
      </form>
    </div>
  );
}
