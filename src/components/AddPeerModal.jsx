import React, { useEffect, useRef, useState } from 'react';
import {
  ROLE_OPTIONS,
  YEAR_OPTIONS,
  EXPERIENCE_OPTIONS,
  AVAILABILITY_OPTIONS,
} from '../data/sampleData';
import { parseCommaInput } from '../utils/matching';
import { Icon } from './Icons';

export default function AddPeerModal({ open, onClose, onAddStudent }) {
  const dialogRef = useRef(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('2nd Year');
  const [preferredRole, setPreferredRole] = useState('Backend Developer');
  const [experienceLevel, setExperienceLevel] = useState('Intermediate');
  const [skillsText, setSkillsText] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [availability, setAvailability] = useState(['Evenings', 'Weekends']);
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function toggleAvail(slot) {
    setAvailability((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password || !college.trim() || !department.trim()) {
      setError('Name, email, password, college, and department are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    const res = onAddStudent({
      name: name.trim(),
      email: email.trim(),
      password,
      college: college.trim(),
      department: department.trim(),
      year,
      preferredRole,
      experienceLevel,
      skills: parseCommaInput(skillsText),
      interests: parseCommaInput(interestsText),
      availability,
      bio: bio.trim(),
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setName('');
    setEmail('');
    setPassword('');
    setCollege('');
    setDepartment('');
    setSkillsText('');
    setInterestsText('');
    setBio('');
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-label="Add student profile"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>Add Student Profile</h2>
            <p className="muted-text">
              Register another student account locally so you can test matching, teams, and rankings.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={onClose}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="peer-name">Full Name</label>
              <input
                id="peer-name"
                type="text"
                placeholder="Jordan Lee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="peer-email">Student Email</label>
              <input
                id="peer-email"
                type="email"
                placeholder="jordan@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="peer-password">Account Password</label>
              <input
                id="peer-password"
                type="password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="peer-college">College / University</label>
              <input
                id="peer-college"
                type="text"
                placeholder="Metro Engineering College"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="peer-dept">Department</label>
              <input
                id="peer-dept"
                type="text"
                placeholder="Computer Science"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="peer-year">Year</label>
              <select id="peer-year" value={year} onChange={(e) => setYear(e.target.value)}>
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="peer-role">Preferred Role</label>
              <select
                id="peer-role"
                value={preferredRole}
                onChange={(e) => setPreferredRole(e.target.value)}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="peer-exp">Experience</label>
              <select
                id="peer-exp"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
              >
                {EXPERIENCE_OPTIONS.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="peer-skills">Skills (comma-separated)</label>
            <input
              id="peer-skills"
              type="text"
              placeholder="Node.js, PostgreSQL, Docker, REST APIs"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="peer-interests">Interests (comma-separated)</label>
            <input
              id="peer-interests"
              type="text"
              placeholder="AI Tools, EdTech, Hackathons"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
            />
          </div>

          <div className="field">
            <span className="field-heading">Availability</span>
            <div className="choice-pills">
              {AVAILABILITY_OPTIONS.map((slot) => {
                const active = availability.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    className={`choice-pill ${active ? 'is-active' : ''}`}
                    onClick={() => toggleAvail(slot)}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <label htmlFor="peer-bio">Bio (optional)</label>
            <input
              id="peer-bio"
              type="text"
              placeholder="Short summary of experience or hackathon goals"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Register Student Profile
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
