import React,{useState,useEffect} from 'react';
import App from './App';
import {LogoMark,Icon} from './components/Icons';
import {DEMO_ACCOUNTS,loadDemoState,saveDemoState} from './utils/demoWorkspace';
import {authenticateDemo} from './utils/demoLogin';

const SESSION='teamsync_demo_session_v2';
const initial=()=>{
  try{
    const session=JSON.parse(sessionStorage.getItem(SESSION)||'null');
    return DEMO_ACCOUNTS.some(a=>a.id===session?.id)&&typeof session.email==='string'?session:null;
  }catch{return null;}
};
function DemoWorkspace({session,onExit}) {
  const [state,setState]=useState(()=>{
    const data=loadDemoState(session.id,localStorage);
    return {...data,users:data.users.map(u=>u.id===session.id?{...u,email:session.email}:u)};
  });
  useEffect(()=>{saveDemoState(state,localStorage);},[state]);
  return <App state={state} setState={setState} onLogout={onExit} demoMode/>;
}

export default function DemoRoot() {
  const [session,setSession]=useState(initial);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [showPassword,setShowPassword]=useState(false);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function login(e) {
    e.preventDefault();setError('');
    if(!email.trim()||!password){setError('Please enter your email and password.');return;}
    setBusy(true);
    try{
      const id=await authenticateDemo(email,password);
      if(!id){setError('Invalid email or password.');return;}
      const next={id,email:email.trim().toLowerCase()};
      try{sessionStorage.setItem(SESSION,JSON.stringify(next));}catch{}
      setSession(next);setPassword('');window.location.hash='#/dashboard';
    }catch{setError('Unable to check your login. Refresh this page and try again.');}
    finally{setBusy(false);}
  }
  function exit() {
    try{sessionStorage.removeItem(SESSION);}catch{}
    setSession(null);setEmail('');setPassword('');setShowPassword(false);setError('');window.location.hash='#/login';
  }
  if(session)return <DemoWorkspace key={session.id} session={session} onExit={exit}/>;
  return <div className="auth-shell">
    <div className="auth-layout">
      <section className="auth-brand-panel" aria-label="Platform overview">
        <div className="brand-lockup"><LogoMark size={34}/><div><span className="brand-name">TeamSync AI</span><span className="brand-tag">Student Collaboration Platform</span></div></div>
        <div className="auth-hero"><span className="pill-badge">Built for College Innovators</span><h1>Find Your People. Build Something Great.</h1><p>Match with compatible student teammates across colleges, organize projects and milestones, and track your progress.</p></div>
        <div className="auth-highlights">
          <div className="auth-highlight-card"><strong>Rule-Based AI Matching</strong><span>Compatibility scores based on skills, interests, roles, and availability.</span></div>
          <div className="auth-highlight-card"><strong>Skill Gap Detection</strong><span>Find teammates who complement your project skills.</span></div>
          <div className="auth-highlight-card"><strong>Cross-College Teams</strong><span>Connect with students, manage milestones, and earn rewards.</span></div>
        </div>
      </section>
      <section className="auth-form-panel" aria-label="Sign in"><div className="auth-card">
        <div className="auth-card-header"><div className="auth-mobile-brand"><LogoMark size={28}/><span className="brand-name">TeamSync AI</span></div>
          <h2>Sign in to your account</h2><p>Welcome back. Enter your registered email and password to continue.</p></div>
        {error&&<div className="alert alert-error" role="alert">{error}</div>}
        <form className="auth-form" onSubmit={login} noValidate>
          <div className="field"><label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" autoComplete="username" placeholder="Enter your email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
          <div className="field"><label htmlFor="login-password">Password</label>
            <div className="password-wrap"><input id="login-password" type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)} required/>
              <button type="button" className="icon-toggle-btn" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'}><Icon name={showPassword?'eye-off':'eye'} size={17}/></button></div>
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>{busy?'Signing in…':'Login'}</button>
          <p className="muted-small">Demo workspace. Use only the supplied demo credentials, not personal passwords.</p>
        </form>
      </div></section>
    </div>
  </div>;
}
