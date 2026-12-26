import {CHALLENGES_CATALOG} from '../data/sampleData.js';
import {getDefaultProgress} from './storage.js';
import {COLLEGES,reconcileActivityLog,computeLeaderboard,getLeaderboardDataset,updateRankingHistories} from './leaderboard.js';

// This is a fictional shared baseline for demonstration, not a copy of any
// student's private account. It contains no credentials or real email addresses.
export const DEMO_ACCOUNTS = [
  {id:'demo-raju',name:'Raju',college:COLLEGES.aloysius,department:'B.Sc. Computer Science',year:'2nd Year',preferredRole:'Frontend Developer',skills:['React','JavaScript','Figma'],interests:['Web Development','Hackathons']},
  {id:'demo-ashwini',name:'Ashwini Baliga',college:COLLEGES.ajiet,department:'Artificial Intelligence & Machine Learning (AIML)',year:'2nd Year',preferredRole:'UI/UX Designer',skills:['Figma','Python','UI/UX Design'],interests:['AI','Design','Hackathons']},
  {id:'demo-anushree',name:'Anushree Adyanthaya',college:COLLEGES.ajiet,department:'Engineering',year:'2nd Year',preferredRole:'Full-Stack Developer',skills:['React','JavaScript','Git'],interests:['Web Development','Gamification','Hackathons']},
];
const DEMO_PEERS = [
  {id:'demo-rohit',name:'Rohit',college:'SDM University',department:'Computer Science',year:'2nd Year',preferredRole:'Mobile Developer',skills:['React Native','Node.js','Firebase'],interests:['Mobile Apps','Hackathons']},
  {id:'demo-pratham',name:'Pratham',college:COLLEGES.aloysius,department:'Computer Science',year:'2nd Year',preferredRole:'Full-Stack Developer',skills:['React','Node.js','SQL'],interests:['Web Development','AI']},
];

export const DEMO_STORAGE_KEY='teamsync_demo_workspace_v2';
const DEMO_DATE='2026-12-20T09:00:00.000Z';
const profile=(p)=>({...p,email:'',experienceLevel:'Intermediate',availability:['Evenings','Weekends'],
  bio:'Interested in collaborating on student projects and hackathons.',isSample:false});
export function createDemoState(accountId='demo-raju') {
  const users=[...DEMO_ACCOUNTS,...DEMO_PEERS].map(profile);
  const ids=DEMO_ACCOUNTS.map(u=>u.id);
  const sessionUserId=ids.includes(accountId)?accountId:'demo-raju';
  const teamId='demo-teamsync-development';
  const teams=[{
    id:teamId,name:'TeamSync AI Development',description:'Build and review the student collaboration website, including matching, discovery, challenges and milestones.',
    neededSkills:['React','UI/UX Design','Testing','Git'],ownerId:'demo-raju',memberIds:ids,pendingInviteIds:[],
    completed:false,createdAt:DEMO_DATE,isStarter:true,isSample:false,
  }];
  const tasks=users.filter(u=>ids.includes(u.id)).flatMap(u=>[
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
  const state={users,sessionUserId,teams,tasks,connections:[],progressByUser,activityLog:[],workspaceCreditVersion:1};
  state.activityLog=reconcileActivityLog(state);
  state.progressByUser=updateRankingHistories(state.progressByUser,computeLeaderboard(getLeaderboardDataset(users,state.activityLog)),DEMO_DATE);
  return state;
}

export function loadDemoState(accountId, storage) {
  try {
    const saved=JSON.parse(storage.getItem(DEMO_STORAGE_KEY)||'null');
    if(saved && DEMO_ACCOUNTS.every(a=>saved.users?.some(u=>u.id===a.id))) {
      return {...saved,sessionUserId:DEMO_ACCOUNTS.some(a=>a.id===accountId)?accountId:'demo-raju'};
    }
  } catch {}
  return createDemoState(accountId);
}
export function saveDemoState(state,storage) {
  try {
    // No Firebase IDs, passwords or real account records are involved.
    const {sessionUserId,...data}=state;
    storage.setItem(DEMO_STORAGE_KEY,JSON.stringify({...data,users:data.users.map(({email,password,...u})=>({...u,email:''}))}));
  } catch {}
}
