import React,{useState,useEffect} from 'react';
import App from './App';
import CloudRoot from './CloudRoot';
import {LogoMark} from './components/Icons';
import {DEMO_ACCOUNTS,loadDemoState,saveDemoState} from './utils/demoWorkspace';

const SESSION='teamsync_demo_session_v1';
const initial=()=>{try{const id=sessionStorage.getItem(SESSION);return DEMO_ACCOUNTS.some(a=>a.id===id)?id:null;}catch{return null;}};
function DemoWorkspace({accountId,onExit}) {
  const [state,setState]=useState(()=>loadDemoState(accountId,localStorage));
  useEffect(()=>{saveDemoState(state,localStorage);},[state]);
  return <App state={state} setState={setState} onLogout={onExit} demoMode/>;
}

export default function DemoRoot() {
  const [accountId,setAccountId]=useState(initial);
  const [privateMode,setPrivateMode]=useState(false);
  const [selected,setSelected]=useState('demo-guest');
  function open(id) {
    try{sessionStorage.setItem(SESSION,id);}catch{}
    setAccountId(id);window.location.hash='#/dashboard';
  }
  function exit() {
    try{sessionStorage.removeItem(SESSION);}catch{}
    setAccountId(null);window.location.hash='#/login';
  }
  if(accountId)return <DemoWorkspace key={accountId} accountId={accountId} onExit={exit}/>;
  if(privateMode)return <><div style={{padding:'8px 16px',background:'#fff',textAlign:'right'}}>
    <button type="button" className="btn btn-secondary btn-sm" onClick={()=>setPrivateMode(false)}>Return to demo access</button></div><CloudRoot/></>;
  return <div className="auth-shell">
    <div className="auth-layout">
      <section className="auth-brand-panel" aria-label="Platform overview">
        <div className="brand-lockup"><LogoMark size={34}/><div><span className="brand-name">TeamSync AI</span><span className="brand-tag">Student Collaboration Platform</span></div></div>
        <div className="auth-hero"><h1>Find Your People. Build Something Great.</h1><p>Explore teammates, cross-college discovery, project teams, challenges and rankings in a populated student workspace.</p></div>
      </section>
      <section className="auth-form-panel" aria-label="Demo access"><div className="auth-card">
        <div className="auth-card-header"><div className="auth-mobile-brand"><LogoMark size={28}/><span className="brand-name">TeamSync AI</span></div>
          <h2>Enter your workspace</h2><p>Access the same prepared demo data with any demo account. No registration, password or email verification required.</p></div>
        <div className="auth-form">
          <div className="field"><label htmlFor="demo-account">Choose demo account</label>
            <select id="demo-account" value={selected} onChange={e=>setSelected(e.target.value)}>
              {DEMO_ACCOUNTS.map(a=><option key={a.id} value={a.id}>{a.id==='demo-guest'?'Anonymous guest':a.name}</option>)}</select></div>
          <button type="button" className="btn btn-primary btn-full" onClick={()=>open(selected)}>Enter workspace</button>
          <button type="button" className="btn btn-secondary btn-full" onClick={()=>open('demo-guest')}>Continue anonymously</button>
          <p className="muted-small">Demo data is separate from private student accounts. Changes made during a demonstration are saved in this browser.</p>
          <p className="auth-switch-text">Have a verified private account? <button type="button" className="link-btn" onClick={()=>setPrivateMode(true)}>Private account login</button></p>
        </div>
      </div></section>
    </div>
  </div>;
}
