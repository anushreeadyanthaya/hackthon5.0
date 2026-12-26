// The versioned official Firebase web modules load at runtime, avoiding a
// dependency installation in restricted build environments.
import { firebaseConfig } from './firebaseConfig.js';
import { getDefaultProgress } from './storage.js';
import { recoverOwnLegacyProfile } from './legacyMigration.js';
import { reconcileActivityLog } from './leaderboard.js';

const version = '11.10.0';
const sdk = name => import(/* @vite-ignore */ `https://www.gstatic.com/firebasejs/${version}/firebase-${name}.js`);
let backend;
export async function getCloud() {
  if (!backend) backend = Promise.all([sdk('app'), sdk('auth'), sdk('firestore')]).then(([appSdk, a, f]) => {
    const app = appSdk.initializeApp(firebaseConfig);
    return { a, f, auth: a.getAuth(app), db: f.getFirestore(app) };
  });
  return backend;
}
const clean = (v, n = 100) => typeof v === 'string' ? v.trim().slice(0, n) : '';
const list = (v, n = 15, len = 100) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string').map(x => clean(x,len)).filter(Boolean))].slice(0,n) : [];
const profileFields = p => ({
  name: clean(p.name,100), college: clean(p.college,200), department: clean(p.department,150),
  year: clean(p.year,50), preferredRole: clean(p.preferredRole,100),
  experienceLevel: clean(p.experienceLevel,50), skills:list(p.skills), interests:list(p.interests),
  availability:list(p.availability,4,50), bio:clean(p.bio,2000),
});
const progressData = p => {const payload=JSON.stringify({...getDefaultProgress(),...p}); if(payload.length>60000) throw new Error('Progress storage limit exceeded'); return {payload};};
const readProgress = v => {
  try { return {...getDefaultProgress(),...JSON.parse(v?.payload || '{}')}; }
  catch { return getDefaultProgress(); }
};
const dateText = v => v?.toDate ? v.toDate().toISOString() : typeof v === 'string' ? v : '';
const readRow = snapshot => {
  const data=snapshot.data();
  return {...data,id:snapshot.id, ...(data.createdAt ? {createdAt:dateText(data.createdAt)}:{}),
    ...(data.completedAt ? {completedAt:dateText(data.completedAt)}:{})};
};
const distinct = groups => [...new Map(groups.flat().map(item=>[item.id,item])).values()];
const rowMap = rows => new Map(rows.map(x=>[x.id,x]));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const pointValues = {project:100,challenge:30,collaboration:20,task:10,skill:15};
const eventLabels = {project:'Completed project',challenge:'Claimed challenge',collaboration:'Team contribution',task:'Completed task',skill:'Learned skill'};
const pendingKey = email => 'teamsync_pending_profile_'+email.toLowerCase();
export function savePendingProfile(form) {
  try { localStorage.setItem(pendingKey(form.email),JSON.stringify(profileFields(form))); } catch {}
}
function pendingProfile(email) {
  try { return JSON.parse(localStorage.getItem(pendingKey(email)) || 'null'); } catch { return null; }
}
export function publicEvent(userId, event) {
  if (event.userId !== userId || !pointValues[event.type] || !event.activityKey) return null;
  const key=encodeURIComponent(event.activityKey);
  if (key.length>500) return null;
  return {id:userId+'_'+key, userId, key, type:event.type, points:pointValues[event.type]};
}
export function decodeEvent(row) {
  let key; try { key=decodeURIComponent(row.key); } catch {return null;}
  return {id:row.id,userId:row.userId,activityKey:key,type:row.type,points:pointValues[row.type]||0,
    label:eventLabels[row.type]||'Activity',timestamp:dateText(row.timestamp),isSample:false};
}
export async function ensureCloudProfile(cloud, user, legacy) {
  const {f,db}=cloud, uid=user.uid;
  const pRef=f.doc(db,'profiles',uid), progressRef=f.doc(db,'progress',uid);
  const old=recoverOwnLegacyProfile(legacy,user);
  // No data from a local browser is trusted as identity. The verified email
  // selects just the student's own old record; old passwords are never copied.
  const pending=pendingProfile(user.email || '');
  const profile=profileFields(old?.profile || pending || {
    name:user.displayName || 'Student', college:'',department:'',year:'2nd Year',
    preferredRole:'Full-Stack Developer',experienceLevel:'Intermediate',availability:['Evenings','Weekends'],
  });
  const previous=old ? legacy.progressByUser?.[old.legacyId] || {} : {};
  const migrated=old ? {...getDefaultProgress(),...old.progress,
    challengeCompletionNotes:previous.challengeCompletionNotes || {},
    completedProjects:Array.isArray(previous.completedProjects)?previous.completedProjects:[],
    rankingHistory:Array.isArray(previous.rankingHistory)?previous.rankingHistory:[],
    starterTeamProvisioned:true} : getDefaultProgress();
  // Never overwrite an existing cloud record, even when two devices sign in.
  await f.runTransaction(db,async tx=>{
    const p=await tx.get(pRef), q=await tx.get(progressRef);
    const current=q.exists()?readProgress(q.data()):getDefaultProgress();
    if (!p.exists()) tx.set(pRef,profile);
    else if(old && !current.legacyProfileImported) {
      const existing=p.data();
      // Keep current cloud edits. Recover only missing fields and union public
      // skill/interest lists if the original browser becomes available later.
      tx.set(pRef,profileFields({...profile,...existing,
        name:existing.name==='Student'?(profile.name||existing.name):existing.name,
        college:existing.college||profile.college,department:existing.department||profile.department,
        bio:existing.bio||profile.bio,skills:[...existing.skills,...profile.skills],
        interests:[...existing.interests,...profile.interests],availability:[...existing.availability,...profile.availability]}));
    }
    if (old && !current.legacyProfileImported) {
      const merged={...migrated,...current,legacyProfileImported:true};
      for(const key of ['claimedChallengeIds','manualCompletedChallengeIds','workspaceCompletedChallengeIds','learnedSkills','exampleConnectionIds'])
        merged[key]=[...new Set([...(migrated[key]||[]),...(current[key]||[])])];
      merged.challengeCompletionNotes={...migrated.challengeCompletionNotes,...current.challengeCompletionNotes};
      merged.skillGapChecksRun=Math.max(migrated.skillGapChecksRun||0,current.skillGapChecksRun||0);
      for(const key of ['completedProjects','rankingHistory'])
        merged[key]=[...new Map([...(migrated[key]||[]),...(current[key]||[])].map(x=>[x.id,x])).values()];
      tx.set(progressRef,progressData(merged));
    } else if (!q.exists()) tx.set(progressRef,progressData(migrated));
  });
  // Recover owned teams and tasks assigned to the verified owner. Other
  // members must accept a new invitation; old local membership is not proof
  // of authorization. Persist a one-time marker to avoid resurrecting deletions.
  const migrationProgress=readProgress((await f.getDoc(progressRef)).data());
  if(old && !migrationProgress.legacyTeamsImported) {
    for(const team of legacy.teams.filter(t=>!t.isSample && t.ownerId===old.legacyId && t.memberIds.includes(old.legacyId))) {
      const teamId=uid+'_legacy_'+encodeURIComponent(team.id);
      const ref=f.doc(db,'teams',teamId);
      const createdTeam = await f.runTransaction(db,async tx=>{
        if ((await tx.get(ref)).exists()) return false;
        tx.set(ref,teamData({...team,id:teamId,ownerId:uid,memberIds:[uid],pendingInviteIds:[],completed:false},f));
        return true;
      });
      for(const task of legacy.tasks.filter(t=>t.teamId===team.id && t.assigneeId===old.legacyId)) {
        const taskId=uid+'_legacy_'+encodeURIComponent(task.id);
        const taskRef=f.doc(db,'tasks',taskId);
        const createdTask = await f.runTransaction(db,async tx=>{
          if((await tx.get(taskRef)).exists()) return false;
          tx.set(taskRef,taskData({...task,id:taskId,teamId,assigneeId:uid,status:'To Do'},f));
          return true;
        });
        if(createdTask && task.status==='Completed') await f.updateDoc(taskRef,{status:'Completed',completedAt:f.serverTimestamp()});
        else if(createdTask && task.status==='In Progress') await f.updateDoc(taskRef,{status:'In Progress'});
      }
      if(createdTeam && team.completed) await f.updateDoc(ref,{completed:true,completedAt:f.serverTimestamp()});
    }
    await f.runTransaction(db,async tx=>{
      const snapshot=await tx.get(progressRef);
      tx.set(progressRef,progressData({...readProgress(snapshot.data()),legacyTeamsImported:true}));
    });
  }
  const existingTeams=await f.getDocs(f.query(f.collection(db,'teams'),f.where('memberIds','array-contains',uid)));
  if(existingTeams.empty) {
    const id=uid+'_starter', ref=f.doc(db,'teams',id);
    await f.runTransaction(db,async tx=>{
      if(!(await tx.get(ref)).exists())tx.set(ref,teamData({
        name:'TeamSync AI Development',description:'Plan improvements to TeamSync AI and review student collaboration workflows.',
        neededSkills:['React','UI/UX Design','Testing','Git'],ownerId:uid,memberIds:[uid],pendingInviteIds:[],isStarter:true
      },f));
    });
  }
  try {localStorage.removeItem(pendingKey(user.email||''));} catch {}
}
export async function readWorkspace(cloud,user) {
  const {f,db}=cloud, uid=user.uid;
  const read=(path,...constraints)=>f.getDocs(f.query(f.collection(db,path),...constraints)).then(s=>s.docs.map(readRow));
  const [profiles,from,to,member,invited,events,progress] = await Promise.all([
    read('profiles'),read('connections',f.where('fromId','==',uid)),read('connections',f.where('toId','==',uid)),
    read('teams',f.where('memberIds','array-contains',uid)),read('teams',f.where('pendingInviteIds','array-contains',uid)),
    read('activity'),f.getDoc(f.doc(db,'progress',uid))
  ]);
  const teams=distinct([member,invited]);
  const tasks=(await Promise.all(member.map(t=>read('tasks',f.where('teamId','==',t.id))))).flat();
  return {users:profiles.map(p=>p.id===uid?{...p,email:user.email}:p),sessionUserId:uid,
    connections:distinct([from,to]),teams,tasks,activityLog:events.map(decodeEvent).filter(Boolean),
    progressByUser:{[uid]:readProgress(progress.data())},workspaceCreditVersion:1};
}
function teamData(t,f) {
  return {name:clean(t.name,150),description:clean(t.description,2000),neededSkills:list(t.neededSkills),
    ownerId:t.ownerId,memberIds:list(t.memberIds,20,128),pendingInviteIds:list(t.pendingInviteIds,20,128),
    completed:false,isStarter:Boolean(t.isStarter),createdAt:f.serverTimestamp()};
}
function taskData(t,f) {
  return {teamId:t.teamId,title:clean(t.title,150),description:clean(t.description,2000),assigneeId:t.assigneeId,
    deadline:clean(t.deadline,10),priority:t.priority||'Medium',milestone:clean(t.milestone,150),
    status:'To Do',createdAt:f.serverTimestamp()};
}
export async function writeWorkspace(cloud,user,before,after) {
  const {f,db}=cloud,uid=user.uid;
  const batch=f.writeBatch(db);
  let writes=0;
  const put=(path,id,data)=>{batch.set(f.doc(db,path,id),data);writes++;};
  const patch=(path,id,data)=>{batch.update(f.doc(db,path,id),data);writes++;};
  const del=(path,id)=>{batch.delete(f.doc(db,path,id));writes++;};
  const oldProfile=before.users.find(p=>p.id===uid), newProfile=after.users.find(p=>p.id===uid);
  if(newProfile && !same(profileFields(oldProfile||{}),profileFields(newProfile))) put('profiles',uid,profileFields(newProfile));
  if(!same(before.progressByUser[uid],after.progressByUser[uid])) put('progress',uid,progressData(after.progressByUser[uid]));
  for(const [path,oldRows,newRows] of [['connections',before.connections,after.connections],['teams',before.teams,after.teams],['tasks',before.tasks,after.tasks]]) {
    const old=rowMap(oldRows), next=rowMap(newRows);
    for(const x of newRows) {
      const prev=old.get(x.id);
      if(!prev) {
        if(path==='connections') put(path,x.id,{fromId:x.fromId,toId:x.toId,status:'pending',createdAt:f.serverTimestamp()});
        if(path==='teams') put(path,x.id,teamData(x,f));
        if(path==='tasks') put(path,x.id,taskData(x,f));
      } else if(!same(prev,x)) {
        if(path==='connections' && prev.status!==x.status) patch(path,x.id,{status:x.status});
        if(path==='teams') {
          const data={};
          for(const field of ['memberIds','pendingInviteIds']) if(!same(prev[field],x[field])) data[field]=list(x[field],20,128);
          if(!prev.completed && x.completed) Object.assign(data,{completed:true,completedAt:f.serverTimestamp()});
          if(Object.keys(data).length) patch(path,x.id,data);
        }
        if(path==='tasks' && prev.status!==x.status) patch(path,x.id,{status:x.status,...(x.status==='Completed'&&!prev.completedAt?{completedAt:f.serverTimestamp()}:{})});
      }
    }
    if(path!=='teams') for(const x of oldRows) if(!next.has(x.id)) del(path,x.id);
  }
  if(writes) await batch.commit();
  // Activity events are append-only and keyed deterministically for idempotent
  // reward activity across devices. Only generic labels are public.
  const oldKeys=new Set(before.activityLog.filter(e=>e.userId===uid).map(e=>e.activityKey));
  const events=reconcileActivityLog(after).filter(e=>e.userId===uid && !oldKeys.has(e.activityKey));
  for(const e of events) {
    const data=publicEvent(uid,e); if(!data) continue;
    const {id,...doc}=data, ref=f.doc(db,'activity',id);
    await f.runTransaction(db,async tx=>{
      if(!(await tx.get(ref)).exists()) tx.set(ref,{...doc,timestamp:f.serverTimestamp()});
    });
  }
}
