import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoState,DEMO_ACCOUNTS,loadDemoState,saveDemoState} from '../src/utils/demoWorkspace.js';
import {CHALLENGES_CATALOG} from '../src/data/sampleData.js';
test('each demo account opens the same directory and populated team, tasks and claimable challenges',()=>{
  const a=createDemoState('demo-raju'), b=createDemoState('demo-pratham');
  assert.deepEqual(a.users,b.users);assert.deepEqual(a.teams,b.teams);assert.deepEqual(a.tasks,b.tasks);
  assert.equal(a.sessionUserId,'demo-raju');assert.equal(b.sessionUserId,'demo-pratham');
  for(const u of DEMO_ACCOUNTS) {
    assert.ok(a.teams.some(t=>t.memberIds.includes(u.id)&&!t.completed));
    assert.equal(a.progressByUser[u.id].workspaceCompletedChallengeIds.length,CHALLENGES_CATALOG.length);
    assert.equal(a.progressByUser[u.id].claimedChallengeIds.length,0);
    assert.ok(a.tasks.filter(t=>t.assigneeId===u.id&&t.status==='Completed').length>=2);
    assert.ok(a.users.find(x=>x.id===u.id).email==='');
  }
});
test('local demo changes survive switching identities without touching real storage',()=>{
  const store=new Map(), storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  store.set('teamsync_users_v1','private-do-not-change');
  const a=createDemoState('demo-raju');a.progressByUser['demo-raju'].claimedChallengeIds=['ch-profile'];saveDemoState(a,storage);
  const b=loadDemoState('demo-pratham',storage);
  assert.deepEqual(b.progressByUser['demo-raju'].claimedChallengeIds,['ch-profile']);
  assert.equal(b.sessionUserId,'demo-pratham');assert.equal(store.get('teamsync_users_v1'),'private-do-not-change');
});

test('newly registered accounts receive the populated workspace on any device',()=>{
  const newProfile={id:'student-test',name:'Test Student',college:'Canara Engineering College',department:'AIML',skills:['Git'],interests:['Hackathons']};
  for(const storage of [{getItem:()=>null},{getItem:()=>null}]) {
    const s=loadDemoState(newProfile.id,storage,newProfile);
    assert.equal(s.sessionUserId,newProfile.id);
    assert.equal(s.users.find(u=>u.id===newProfile.id).name,'Test Student');
    assert.ok(s.users.length>=6);
    assert.ok(s.teams.some(t=>t.memberIds.includes(newProfile.id)&&!t.completed));
    assert.equal(s.tasks.filter(t=>t.assigneeId===newProfile.id).length,3);
    assert.equal(s.progressByUser[newProfile.id].workspaceCompletedChallengeIds.length,CHALLENGES_CATALOG.length);
    assert.ok(s.connections.some(c=>c.toId===newProfile.id&&c.status==='accepted'));
    assert.ok(s.progressByUser[newProfile.id].rankingHistory.length>0);
  }
});
test('previous saved demo data is upgraded without erasing profile changes or claimed rewards',()=>{
  const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const old=createDemoState('demo-raju');
  old.users=old.users.filter(u=>u.id!=='demo-ashwini');
  old.teams=old.teams.map(t=>({...t,memberIds:t.memberIds.filter(id=>id!=='demo-ashwini')}));
  old.tasks=old.tasks.filter(t=>t.assigneeId!=='demo-ashwini');
  delete old.progressByUser['demo-ashwini'];
  old.connections=[];
  old.activityLog=old.activityLog.filter(e=>e.userId!=='demo-ashwini');
  old.users[0].bio='Saved edit';
  old.progressByUser['demo-raju'].claimedChallengeIds=['ch-profile'];
  saveDemoState(old,storage);
  const s=loadDemoState('demo-ashwini',storage);
  assert.equal(s.users.find(u=>u.id==='demo-raju').bio,'Saved edit');
  assert.deepEqual(s.progressByUser['demo-raju'].claimedChallengeIds,['ch-profile']);
  assert.equal(s.users.find(u=>u.id==='demo-ashwini').name,'Ashwini Baliga');
  assert.ok(s.teams.some(t=>t.memberIds.includes('demo-ashwini')));
  assert.ok(s.tasks.some(t=>t.assigneeId==='demo-ashwini'));
});
