import React, {useEffect,useState,useRef,useCallback} from 'react';
import App from './App';
import AuthScreen from './components/AuthScreen';
import {loadAppState} from './utils/storage';
import {getCloud,ensureCloudProfile,readWorkspace,writeWorkspace,savePendingProfile} from './utils/cloud';

function message(e) {
  const map={
    'auth/invalid-credential':'Invalid email or password. If this is your first login since the update, use Activate existing account.',
    'auth/user-not-found':'No cloud account found. Create an account with your registered email.',
    'auth/email-already-in-use':'An account already exists. Sign in or use Forgot password.',
    'auth/weak-password':'Password must have at least six characters.',
    'auth/too-many-requests':'Too many requests. Please try again later.',
    'auth/operation-not-allowed':'Email/password login is not enabled in Firebase.',
    'auth/network-request-failed':'Network unavailable. Try again when connected.',
    'permission-denied':'Firebase denied access. The administrator must publish the TeamSync security rules.',
  };
  return map[e?.code] || 'Unable to connect to Firebase. Please try again.';
}
const failure=e=>({ok:false,error:message(e)});
function Panel({title,children}) {
  return <div className="auth-shell"><div className="auth-card" style={{maxWidth:520,margin:'10vh auto',padding:24}}><h2>{title}</h2>{children}</div></div>;
}
export default function CloudRoot() {
  const [cloud,setCloud]=useState(null),[user,setUser]=useState(undefined);
  const [state,setSnapshot]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const failedQueue=useRef(false);
  const [refreshKey,setRefreshKey]=useState(0);
  const stableSnapshot=(remote)=>{
    const prior=stateRef.current;
    if(!prior)return remote;
    const old=new Map(prior.users.map(p=>[p.id,p]));
    return {...remote,users:remote.users.map(p=>JSON.stringify(p)===JSON.stringify(old.get(p.id))?old.get(p.id):p)};
  };
  const stateRef=useRef(null), queue=useRef(Promise.resolve()), pending=useRef(0), active=useRef(null);
  const legacy=useRef(null);
  if(legacy.current===null) legacy.current=loadAppState();
  useEffect(()=>{
    let cancelled=false, stop;
    getCloud().then(c=>{
      if(cancelled)return;
      setCloud(c);
      stop=c.a.onAuthStateChanged(c.auth,u=>{setUser(u);setError('');setNotice('');});
    }).catch(e=>{if(!cancelled){setError(message(e));setUser(null);}});
    return ()=>{cancelled=true;stop?.();};
  },[]);
  useEffect(()=>{
    active.current=null;stateRef.current=null;setSnapshot(null);pending.current=0;failedQueue.current=false;queue.current=Promise.resolve();
    if(!cloud || !user?.emailVerified)return;
    const uid=user.uid; let cancelled=false, timer;
    const publish=s=>{if(!cancelled && active.current===uid){const next=stableSnapshot(s);stateRef.current=next;setSnapshot(next);}};
    active.current=uid;
    async function refresh() {
      if(cancelled || pending.current) return;
      try {const s=await readWorkspace(cloud,user);if(!pending.current)publish(s);}
      catch(e){if(!cancelled)setError(message(e));}
    }
    (async()=>{
      try {await ensureCloudProfile(cloud,user,legacy.current);await refresh();if(!cancelled)timer=setInterval(refresh,12000);}
      catch(e){if(!cancelled)setError(message(e));}
    })();
    return ()=>{cancelled=true;clearInterval(timer);active.current=null;};
  },[cloud,user,refreshKey]);

  const setState=useCallback(updater=>{
    const before=stateRef.current;
    if(!before || !cloud || !user || active.current!==user.uid)return;
    const next=typeof updater==='function'?updater(before):updater;
    if(next===before) return;
    // Cloud state is authoritative. Do not rewrite the original browser's data.
    stateRef.current=next;setSnapshot(next);
    const uid=user.uid;
    pending.current++;
    queue.current=queue.current.then(async()=>{
      if(active.current!==uid) return;
      try {if(!failedQueue.current){await writeWorkspace(cloud,user,before,next);setError('');}}
      catch(e){failedQueue.current=true;setError(message(e));}
      finally{
        if(active.current===uid){
          pending.current=Math.max(0,pending.current-1);
          if(!pending.current){
            failedQueue.current=false;
            try{const remote=await readWorkspace(cloud,user);
              if(active.current===uid&&!pending.current){const stable=stableSnapshot(remote);stateRef.current=stable;setSnapshot(stable);}}
            catch(e){setError(message(e));}
          }
        }
      }
    });
  },[cloud,user]);
  async function login(email,password) {
    if(!cloud)return {ok:false,error:'Firebase is loading. Try again.'};
    try{await cloud.a.signInWithEmailAndPassword(cloud.auth,email,password);return {ok:true};}
    catch(e){return failure(e);}
  }
  async function register(form) {
    if(!cloud)return {ok:false,error:'Firebase is loading. Try again.'};
    try{
      savePendingProfile(form);
      const credential=await cloud.a.createUserWithEmailAndPassword(cloud.auth,form.email,form.password);
      await cloud.a.updateProfile(credential.user,{displayName:form.name});
      await cloud.a.sendEmailVerification(credential.user);
      return {ok:true};
    }catch(e){return failure(e);}
  }
  async function activate(email,password) {
    if(!cloud)return {ok:false,error:'Firebase is loading. Try again.'};
    try {
      const credential=await cloud.a.createUserWithEmailAndPassword(cloud.auth,email,password);
      // The original local profile is recovered only after email ownership
      // is verified. No stored password or other student's data is imported.
      await cloud.a.sendEmailVerification(credential.user);
      return {ok:true};
    } catch(e) {return failure(e);}
  }
  async function reset(email) {
    if(!cloud)return {ok:false,error:'Firebase is loading. Try again.'};
    try{await cloud.a.sendPasswordResetEmail(cloud.auth,email);return {ok:true};}
    catch(e){return failure(e);}
  }
  async function logout() {
    await queue.current.catch(()=>{});
    try{await cloud.a.signOut(cloud.auth);}catch(e){setError(message(e));}
  }
  if(user===undefined)return <Panel title="Connecting to TeamSync AI"><p>Loading secure sign-in…</p></Panel>;
  if(!user) return <>{error&&<div className="alert alert-error" role="alert">{error}</div>}<AuthScreen cloudMode onLogin={login} onActivate={activate} onRegister={register} onResetPassword={reset}/></>;
  if(!user.emailVerified) return <Panel title="Verify your email"><p>Open the verification email sent to {user.email}. Then return here.</p>
    {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
    <div className="card-footer-actions"><button className="btn btn-primary" onClick={async()=>{try{await cloud.a.reload(user);await user.getIdToken(true);if(user.emailVerified){setRefreshKey(n=>n+1);setUser(user);setNotice('Email verified.');}else setNotice('Email is not verified yet.');}catch(e){setError(message(e));}}}>I verified my email</button>
    <button className="btn btn-secondary" onClick={async()=>{try{await cloud.a.sendEmailVerification(user);setNotice('Verification email sent.');}catch(e){setError(message(e));}}}>Resend email</button>
    <button className="btn btn-secondary" onClick={logout}>Sign out</button></div></Panel>;
  if(!state)return <Panel title={error?'Workspace unavailable':'Loading your workspace'}><p>{error || 'Connecting your shared student data…'}</p>
    <div className="card-footer-actions"><button className="btn btn-primary" onClick={()=>{setError('');setRefreshKey(n=>n+1);}}>Retry</button><button className="btn btn-secondary" onClick={logout}>Sign out</button></div></Panel>;
  return <App state={state} setState={setState} onLogout={logout} syncError={error}/>;
}
