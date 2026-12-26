import React,{useState,useEffect} from 'react';
import App from './App';
import AuthScreen from './components/AuthScreen';
import {loadDemoState,saveDemoState} from './utils/demoWorkspace';
import {getDemoAuth,workspaceProfile,authError} from './utils/demoAuth';

function DemoWorkspace({user,onExit}) {
  const profile=workspaceProfile(user);
  const [state,setState]=useState(()=>loadDemoState(profile.id,localStorage,profile));
  useEffect(()=>{saveDemoState(state,localStorage);},[state]);
  return <App state={state} setState={setState} onLogout={onExit} demoMode/>;
}

export default function DemoRoot() {
  const [backend,setBackend]=useState(null);
  const [user,setUser]=useState(undefined);
  const [registering,setRegistering]=useState(false);
  const [initialError,setInitialError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let cancelled=false,stop;
    setInitialError('');
    getDemoAuth().then(b=>{
      if(cancelled)return;
      setBackend(b);
      stop=b.a.onAuthStateChanged(b.auth,u=>setUser(u&&!u.isAnonymous?u:null),e=>{
        setInitialError(authError(e));setUser(null);
      });
    }).catch(e=>{if(!cancelled){setInitialError(authError(e));setUser(null);}});
    return ()=>{cancelled=true;stop?.();};
  },[retry]);

  async function login(email,password) {
    if(!backend)return {ok:false,error:'Sign-in is unavailable. Please reload and try again.'};
    try {
      await backend.a.signInWithEmailAndPassword(backend.auth,email,password);
      window.location.hash='#/dashboard';
      return {ok:true};
    } catch(e){return {ok:false,error:authError(e)};}
  }
  async function register(form) {
    if(!backend)return {ok:false,error:'Registration is unavailable. Please reload and try again.'};
    setRegistering(true);
    try {
      const {user:created}=await backend.a.createUserWithEmailAndPassword(backend.auth,form.email,form.password);
      const profile=workspaceProfile(created,form);
      // Never put passwords or email addresses in demonstration workspace storage.
      saveDemoState(loadDemoState(profile.id,localStorage,profile),localStorage);
      try{await backend.a.updateProfile(created,{displayName:form.name});}catch{}
      await backend.a.signOut(backend.auth);
      setUser(null);
      return {ok:true};
    } catch(e){return {ok:false,error:authError(e)};}
    finally{setRegistering(false);}
  }
  async function logout() {
    try {await backend.a.signOut(backend.auth);setUser(null);window.location.hash='#/login';}
    catch(e){setInitialError(authError(e));}
  }
  if(user===undefined)return <div className="auth-shell"><div className="auth-card" role="status">Loading TeamSync AI…</div></div>;
  if(user&&!registering)return <DemoWorkspace key={user.uid} user={user} onExit={logout}/>;
  return <>
    {initialError&&<div className="alert alert-error" role="alert">{initialError} <button className="link-btn" onClick={()=>{setUser(undefined);setRetry(n=>n+1);}}>Retry</button></div>}
    <AuthScreen simpleDemo onLogin={login} onRegister={register}/>
  </>;
}
