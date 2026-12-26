import {CHALLENGES_CATALOG} from '../data/sampleData.js';
import {getDefaultProgress} from './storage.js';
import {COLLEGES,reconcileActivityLog,computeLeaderboard,getLeaderboardDataset,updateRankingHistories} from './leaderboard.js';

// This is a fictional shared baseline for demonstration, not a copy of any
// student's private account. It contains no credentials or real email addresses.
export const DEMO_ACCOUNTS = [
  {id:'demo-raju',name:'Raju',college:COLLEGES.aloysius,department:'B.Sc. Computer Science',year:'2nd Year',preferredRole:'Frontend Developer',skills:['React','JavaScript','Figma'],interests:['Web Development','Hackathons']},
  {id:'demo-rohit',name:'Rohit',college:'SDM University',department:'Computer Science',year:'2nd Year',preferredRole:'Mobile Developer',skills:['React Native','Node.js','Firebase'],interests:['Mobile Apps','Hackathons']},
  {id:'demo-pratham',name:'Pratham',college:COLLEGES.aloysius,department:'Computer Science',year:'2nd Year',preferredRole:'Full-Stack Developer',skills:['React','Node.js','SQL'],interests:['Web Development','AI']},
  {id:'demo-ashwini',name:'Ashwini Baliga',college:COLLEGES.ajiet,department:'Artificial Intelligence & Machine Learning (AIML)',year:'2nd Year',preferredRole:'AI/ML Engineer',skills:['Python','Machine Learning','Figma'],interests:['AI','Hackathons','UI/UX Design']},
  {id:'demo-guest',name:'Guest Student',college:COLLEGES.ajiet,department:'Artificial Intelligence & Machine Learning (AIML)',year:'2nd Year',preferredRole:'AI/ML Engineer',skills:['Python','Data Analysis','Git'],interests:['AI','Hackathons']},
];

export const DEMO_STORAGE_KEY='teamsync_demo_workspace_v1';
const DEMO_DATE='2026-12-20T09:00:00.000Z';
const profile=(p)=>({...p,email:'',experienceLevel:'Intermediate',availability:['Evenings','Weekends'],
  bio:'Interested in collaborating on student projects and hackathons.',isSample:false});
export function createDemoState(accountId='demo-guest',studentProfile) {
  const users=DEMO_ACCOUNTS.map(profile);
  if(studentProfile && !users.some(u=>u.id===studentProfile.id)) users.push(profile(studentProfile));
  const ids=users.map(u=>u.id);
  const sessionUserId=ids.includes(accountId)?accountId:'demo-guest';
  const teamId='demo-teamsync-development';
  const teams=[{
    id:teamId,name:'TeamSync AI Development',description:'Build and review the student collaboration website, including matching, discovery, challenges and milestones.',
    neededSkills:['React','UI/UX Design','Testing','Git'],ownerId:'demo-raju',memberIds:ids,pendingInviteIds:[],
    completed:false,createdAt:DEMO_DATE,isStarter:true,isSample:false,
  }];
  const tasks=users.flatMap(u=>[
    {title:'Review teammate discovery',description:'Check relevant profiles and matching reasons.',status:'Completed'},
    {title:'Test challenge workflow',description:'Check reward eligibility and leaderboard updates.',status:'Completed'},
    {title:'Prepare the project walkthrough',description:'Review the final dashboard and demonstrate collaboration features.',status:'In Progress'},
  ].map((t,index)=>({...t,id:teamId+'-'+u.id+'-'+index,teamId,assigneeId:u.id,priority:'Medium',
    milestone:'Platform quality',deadline:'2026-12-30',createdAt:DEMO_DATE,
    ...(t.status==='Completed'?{completedAt:'2026-12-23T11:00:00.000Z'}:{}),isSample:false})));
  const progressByUser=Object.fromEntries(users.map(u=>[u.id,{
    ...getDefaultProgress(),learnedSkills:u.skills,skillGapChecksRun:1,starterTeamProvisioned:true,
    workspaceCompletedChallengeIds:CHALLENGES_CATALOG.map(ch=>ch.id),
    completedProjects:[{id:'demo-project-'+u.id,title:'Student collaboration prototype',summary:'Demo milestone for the TeamSync student workspace.',completedAt:'2026-12-22T09:00:00.000Z'}],
  }]));
  // These are simulated connections for demonstration, never actual messages.
  const connections=users.filter(u=>u.id!=='demo-raju').map(u=>({id:'demo-connection-'+u.id,fromId:'demo-raju',toId:u.id,status:'accepted',createdAt:DEMO_DATE}));
  const state={users,sessionUserId,teams,tasks,connections,progressByUser,activityLog:[],workspaceCreditVersion:1};
  state.activityLog=reconcileActivityLog(state);
  state.progressByUser=updateRankingHistories(state.progressByUser,computeLeaderboard(getLeaderboardDataset(users,state.activityLog)),DEMO_DATE);
  return state;
}

// Add missing demo accounts without resetting saved changes or claimed rewards.
export function loadDemoState(accountId, storage, studentProfile) {
  const baseline=createDemoState(accountId,studentProfile);
  try {
    const saved=JSON.parse(storage.getItem(DEMO_STORAGE_KEY)||'null');
    if(saved && Array.isArray(saved.users) && Array.isArray(saved.teams) && Array.isArray(saved.tasks)) {
      const existing=new Set(saved.users.map(u=>u.id));
      const added=baseline.users.filter(u=>!existing.has(u.id));
      const addedIds=new Set(added.map(u=>u.id));
      const users=[...saved.users,...added];
      let teams=saved.teams.map(t=>t.id==='demo-teamsync-development' && added.length
        ? {...t,memberIds:[...new Set([...t.memberIds,...addedIds])]}:t);
      if(!teams.some(t=>t.id==='demo-teamsync-development') && added.length) teams=[...teams,baseline.teams[0]];
      const tasks=[...saved.tasks,...baseline.tasks.filter(t=>addedIds.has(t.assigneeId))];
      let connections=Array.isArray(saved.connections)?saved.connections:[];
      if(!saved.demoConnectionsSeeded) connections=[...connections,...baseline.connections.filter(c=>!connections.some(v=>(v.fromId===c.fromId&&v.toId===c.toId)||(v.fromId===c.toId&&v.toId===c.fromId)))];
      else connections=[...connections,...baseline.connections.filter(c=>addedIds.has(c.toId))];
      let progressByUser={...baseline.progressByUser,...saved.progressByUser};
      let next={...baseline,...saved,users,teams,tasks,connections,progressByUser,demoConnectionsSeeded:true,sessionUserId:baseline.sessionUserId};
      next.activityLog=reconcileActivityLog(next);
      next.progressByUser=updateRankingHistories(next.progressByUser,computeLeaderboard(getLeaderboardDataset(users,next.activityLog)));
      return next;
    }
  } catch {}
  return {...baseline,demoConnectionsSeeded:true};
}

export function saveDemoState(state,storage) {
  try {
    // Only demo workspace records are saved here; no authentication tokens or passwords.
    const {sessionUserId,...data}=state;
    storage.setItem(DEMO_STORAGE_KEY,JSON.stringify(data));
  } catch {}
}
