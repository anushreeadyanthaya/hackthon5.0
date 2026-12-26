import React, { useState } from 'react';
import { Icon, LogoMark } from './Icons';
import { YEAR_OPTIONS, ROLE_OPTIONS } from '../data/sampleData';

export default function AuthScreen({
  onLogin,
  onActivate,
  onRegister,
  onResetPassword,
  registeredCount,
  cloudMode = false,
  simpleDemo = false,
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('2nd Year');
  const [preferredRole, setPreferredRole] = useState('Full-Stack Developer');

  // Forgot password fields
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
    setShowPassword(false);
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setBusy(true);
    const res = await onLogin(email.trim(), password).finally(() => setBusy(false));
    if (!res.ok) {
      setError(res.error);
    }
  }

  async function handleActivate() {
    setError('');
    setNotice('');
    if (!email.trim() || !email.includes('@') || password.length < 6) {
      setError('Enter your previous registered email and a password of at least 6 characters, then activate.');
      return;
    }
    setBusy(true);
    const res = await onActivate(email.trim(), password).finally(() => setBusy(false));
    if (!res.ok) setError(res.error);
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!name.trim() || !regEmail.trim() || !regPassword || !college.trim() || !department.trim()) {
      setError('Please fill in all required student details.');
      return;
    }
    if (!regEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const cleanEmail = regEmail.trim();
    setBusy(true);
    const res = await onRegister({
      name: name.trim(),
      email: cleanEmail,
      password: regPassword,
      college: college.trim(),
      department: department.trim(),
      year,
      preferredRole,
    }).finally(() => setBusy(false));
    if (!res.ok) {
      setError(res.error);
      return;
    }

    // Redirect back to login without auto-logging in
    setName('');
    setRegEmail('');
    setRegPassword('');
    setConfirmPassword('');
    setCollege('');
    setDepartment('');
    setEmail(cleanEmail);
    setPassword('');
    setShowPassword(false);
    setMode('login');
    setNotice(cloudMode ? 'Account created. Open the verification email and then sign in.' : 'Registration successful. Please log in with your registered email and password.');
  }

  async function handleForgotSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!resetEmail.trim() || (!cloudMode && !newPassword)) {
      setError('Enter your registered email and a new password.');
      return;
    }
    if (!cloudMode && newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    const res = await onResetPassword(resetEmail.trim(), newPassword).finally(() => setBusy(false));
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(cloudMode ? 'If an account exists, a password reset email has been sent.' : 'Your local password has been updated. You can log in now.');
    setEmail(resetEmail.trim());
    setPassword('');
    setResetEmail('');
    setNewPassword('');
    setMode('login');
  }

  return (
    <div className="auth-shell">
      <div className="auth-layout">
        <section className="auth-brand-panel" aria-label="Platform overview">
          <div className="brand-lockup">
            <LogoMark size={34} />
            <div>
              <span className="brand-name">TeamSync AI</span>
              <span className="brand-tag">Student Collaboration Platform</span>
            </div>
          </div>

          <div className="auth-hero">
            <span className="pill-badge">Built for College Innovators</span>
            <h1>Find Your People. Build Something Great.</h1>
            <p>
              Match with compatible student teammates across colleges, spot team skill gaps before
              hackathon day, organize milestones, and track your project growth in one workspace.
            </p>
          </div>

          <div className="auth-highlights">
            <div className="auth-highlight-card">
              <strong>Rule-Based AI Matching</strong>
              <span>Transparent compatibility scores based on real skills, interests, roles, and schedule.</span>
            </div>
            <div className="auth-highlight-card">
              <strong>Skill Gap Detection</strong>
              <span>Compare project requirements against your team and discover peers who fill missing roles.</span>
            </div>
            <div className="auth-highlight-card">
              <strong>Cross-College Teams</strong>
              <span>Connect beyond one campus, manage tasks with deadlines, and earn collaboration rewards.</span>
            </div>
          </div>
        </section>

        <section className="auth-form-panel" aria-label="Authentication">
          <div className="auth-card">
            <div className="auth-card-header">
              <div className="auth-mobile-brand">
                <LogoMark size={28} />
                <span className="brand-name">TeamSync AI</span>
              </div>

              {mode === 'login' && (
                <>
                  <h2>Sign in to your account</h2>
                  <p>Welcome back. Enter your registered email and password to continue.</p>
                </>
              )}
              {mode === 'register' && (
                <>
                  <h2>Create a student account</h2>
                  <p>Register your student profile, then sign in on the login screen.</p>
                </>
              )}
              {mode === 'forgot' && (
                <>
                  <h2>{cloudMode ? "Reset your password" : "Reset local password"}</h2>
                  <p>{cloudMode ? "Enter your registered email to receive a secure reset link." : "Enter the email you registered with to set a new password in this browser."}</p>
                </>
              )}
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}
            {notice && (
              <div className="alert alert-success" role="status">
                {notice}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="auth-form" noValidate>
                <div className="field">
                  <label htmlFor="login-email">Email</label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <div className="field-label-row">
                    <label htmlFor="login-password">Password</label>
                    {onResetPassword && <button
                      type="button"
                      className="link-btn"
                      onClick={() => switchMode('forgot')}
                    >
                      Forgot password?
                    </button>}
                  </div>
                  <div className="password-wrap">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="icon-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Icon name={showPassword ? 'eye-off' : 'eye'} size={17} />
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={busy} className="btn btn-primary btn-full">
                  {busy ? "Signing in…" : "Login"}
                </button>

                {cloudMode && onActivate && (
                  <div style={{borderTop:'1px solid var(--border, #e5e7eb)',paddingTop:12}}>
                    <button type="button" disabled={busy} className="btn btn-secondary btn-full" onClick={handleActivate}>
                      Activate existing account
                    </button>
                    <p className="muted-small" style={{marginTop:8}}>
                      Used TeamSync before the update? Enter your existing email and a password, activate, then verify your email. Your saved profile is recovered from your original browser.
                    </p>
                  </div>
                )}

                <p className="auth-switch-text">
                  New to TeamSync AI?{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchMode('register')}
                  >
                    Register
                  </button>
                </p>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="auth-form" noValidate>
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="reg-name">Full Name</label>
                    <input
                      id="reg-name"
                      type="text"
                      placeholder="Alex Rivera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-email">Student Email</label>
                    <input
                      id="reg-email"
                      type="email"
                      placeholder="alex@college.edu"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="reg-college">College / University</label>
                    <input
                      id="reg-college"
                      type="text"
                      placeholder="State Institute of Technology"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="reg-dept">Department</label>
                    <input
                      id="reg-dept"
                      type="text"
                      placeholder="Computer Science"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="reg-year">Academic Year</label>
                    <select id="reg-year" value={year} onChange={(e) => setYear(e.target.value)}>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="reg-role">Preferred Role</label>
                    <select
                      id="reg-role"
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
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="reg-password">Password</label>
                    <div className="password-wrap">
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min. 6 characters"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="icon-toggle-btn"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <Icon name={showPassword ? 'eye-off' : 'eye'} size={17} />
                      </button>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="reg-confirm">Confirm Password</label>
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button type="submit" disabled={busy} className="btn btn-primary btn-full">
                  {busy ? "Creating account…" : "Create Account"}
                </button>

                <p className="auth-switch-text">
                  Already registered?{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchMode('login')}
                  >
                    Back to Login
                  </button>
                </p>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="auth-form" noValidate>
                <div className="field">
                  <label htmlFor="reset-email">Registered Email</label>
                  <input
                    id="reset-email"
                    type="email"
                    placeholder="you@college.edu"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                  />
                </div>
                {!cloudMode && <div className="field">
                  <label htmlFor="reset-password">New Password</label>
                  <div className="password-wrap">
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min. 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="icon-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Icon name={showPassword ? 'eye-off' : 'eye'} size={17} />
                    </button>
                  </div>
                </div>}

                <button type="submit" disabled={busy} className="btn btn-primary btn-full">
                  {cloudMode ? "Send reset link" : "Update Password"}
                </button>

                <p className="auth-switch-text">
                  Remembered it?{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => switchMode('login')}
                  >
                    Return to Login
                  </button>
                </p>
              </form>
            )}

            <div className="auth-prototype-note">
              {simpleDemo ? "Demonstration workspace. Login is registered securely; workspace activity is stored on this browser." : cloudMode ? "Secure Firebase sign-in. Your email must be verified. Existing students can activate their account above without filling in the registration form again." : "Prototype authentication stored locally in this browser."}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

