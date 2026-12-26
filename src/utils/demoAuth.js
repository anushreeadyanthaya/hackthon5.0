// Firebase Authentication only. No Firestore or Realtime Database access.
import { firebaseConfig } from './firebaseConfig.js';
const version='11.10.0';
const sdk=name=>import(/* @vite-ignore */ `https://www.gstatic.com/firebasejs/${version}/firebase-${name}.js`);
let authPromise;
export function getDemoAuth() {
  if (!authPromise) authPromise=Promise.all([sdk('app'),sdk('auth')]).then(([app,a])=>{
    const firebaseApp=app.getApps().length?app.getApp():app.initializeApp(firebaseConfig);
    return {a,auth:a.getAuth(firebaseApp)};
  }).catch(error=>{authPromise=null;throw error;});
  return authPromise;
}
// UID is an identifier, not a password. Only Firebase-authenticated users enter.
export function workspaceProfile(user,details={}) {
  if(user.uid==='IBiTs4hmbDXbCGiNvK6HTfi5P202') return {id:'demo-ashwini'};
  if(user.uid==='eWxKSxFWk0QhxjEas4nF1VHgop43') return {id:'demo-raju'};
  return {
    id:'student-'+user.uid,
    name:details.name||user.displayName||'Student',
    college:details.college||'',
    department:details.department||'',
    year:details.year||'2nd Year',
    preferredRole:details.preferredRole||'Full-Stack Developer',
    skills:['Git','Problem Solving','Team Collaboration'],
    interests:['Hackathons','Student Projects'],
  };
}
export function authError(error) {
  return ({
    'auth/invalid-credential':'Invalid email or password.',
    'auth/wrong-password':'Invalid email or password.',
    'auth/user-not-found':'Invalid email or password.',
    'auth/email-already-in-use':'This email is already registered. Please log in.',
    'auth/invalid-email':'Please enter a valid email address.',
    'auth/weak-password':'Password must have at least six characters.',
    'auth/too-many-requests':'Too many attempts. Please try again later.',
    'auth/operation-not-allowed':'Email/password login is not enabled.',
    'auth/network-request-failed':'Network unavailable. Please try again.',
  })[error?.code]||'Unable to sign in. Please try again.';
}
