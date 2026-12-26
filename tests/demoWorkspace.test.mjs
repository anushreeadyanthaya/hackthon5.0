import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemoState,DEMO_ACCOUNTS,loadDemoState,saveDemoState} from '../src/utils/demoWorkspace.js';
import {CHALLENGES_CATALOG} from '../src/data/sampleData.js';
test('each demo account opens the same directory and populated team, tasks and claimable challenges',()=>{
  const a=createDemoState('demo-raju'), b=createDemoState('demo-ashwini');
  assert.deepEqual(a.users,b.users);assert.deepEqual(a.teams,b.teams);assert.deepEqual(a.tasks,b.tasks);
  assert.equal(a.sessionUserId,'demo-raju');assert.equal(b.sessionUserId,'demo-ashwini');
  assert.equal(DEMO_ACCOUNTS.find(a=>a.id==='demo-ashwini').name,'Ashwini Baliga');
  assert.match(DEMO_ACCOUNTS.find(a=>a.id==='demo-ashwini').department,/AIML/);
  assert.match(DEMO_ACCOUNTS.find(a=>a.id==='demo-ashwini').college,/AJIET/);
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
  const b=loadDemoState('demo-ashwini',storage);
  assert.deepEqual(b.progressByUser['demo-raju'].claimedChallengeIds,['ch-profile']);
  assert.equal(b.sessionUserId,'demo-ashwini');assert.equal(store.get('teamsync_users_v1'),'private-do-not-change');
});
