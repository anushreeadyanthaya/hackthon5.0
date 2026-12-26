import test from 'node:test';
import assert from 'node:assert/strict';
import {publicEvent,decodeEvent,writeWorkspace} from '../src/utils/cloud.js';
const profile={id:'a',name:'A',email:'a@example.com',password:'never-send',college:'St Aloysius',skills:['React']};
const blank={users:[profile,{id:'b',name:'B'}],teams:[],tasks:[],connections:[],activityLog:[],progressByUser:{a:{},b:{}},sessionUserId:'a'};
test('public event has fixed points, generic label and no other student write',()=>{
  assert.equal(publicEvent('a',{userId:'b',type:'challenge',activityKey:'challenge:ch-profile'}),null);
  const e=publicEvent('a',{userId:'a',type:'challenge',activityKey:'challenge:ch-profile',points:9999,label:'private'});
  assert.equal(e.points,30);assert.equal(e.id,'a_challenge%3Ach-profile');
  assert.equal(decodeEvent(e).label,'Claimed challenge');
  assert.equal(JSON.stringify(e).includes('private'),false);
});
test('only own profile and progress are written, with no passwords or emails',async()=>{
  const writes=[];
  const f={doc:(_,p,id)=>p+'/'+id,serverTimestamp:()=>'<server-time>',
    writeBatch:()=>({set:(...args)=>writes.push(args),update:(...args)=>writes.push(args),delete:(...args)=>writes.push(args),commit:async()=>{}}),
    runTransaction:async(_,fn)=>fn({get:async()=>({exists:()=>false}),set:(...args)=>writes.push(args)})};
  const after={...blank,users:[{...profile,name:'Updated A'},{id:'b',name:'Changed B'}],
    progressByUser:{a:{claimedChallengeIds:['ch-profile']},b:{claimedChallengeIds:['ch-team']}}};
  await writeWorkspace({f,db:{}},{uid:'a'},blank,after);
  assert.deepEqual(writes.map(w=>w[0]).sort(),['activity/a_challenge%3Ach-profile','profiles/a','progress/a']);
  assert.equal(JSON.stringify(writes).includes('never-send'),false);
  assert.equal(JSON.stringify(writes).includes('example.com'),false);
  assert.equal(JSON.stringify(writes).includes('Changed B'),false);
});
