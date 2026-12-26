import test from 'node:test';
import assert from 'node:assert/strict';
import { recoverOwnLegacyProfile } from '../src/utils/legacyMigration.js';
const legacy = {users: [
 {id:'a', name:'A', email:'a@example.com', password:'never-copy', skills:['React']},
 {id:'b', name:'B', email:'b@example.com', password:'never-copy-other'},
], progressByUser: {a:{claimedChallengeIds:['ch-team']},b:{claimedChallengeIds:['private']}}};
test('only verified identity can recover the matching own account', () => {
  assert.equal(recoverOwnLegacyProfile(legacy,{uid:'uid', email:'a@example.com',emailVerified:false}),null);
  assert.equal(recoverOwnLegacyProfile(legacy,{uid:'uid', email:'unknown@example.com',emailVerified:true}),null);
  const data = recoverOwnLegacyProfile(legacy,{uid:'uid', email:'A@EXAMPLE.COM',emailVerified:true});
  assert.equal(data.profile.id,'uid');
  assert.equal(data.profile.name,'A');
  assert.deepEqual(data.progress.claimedChallengeIds,['ch-team']);
  assert.equal(JSON.stringify(data).includes('never-copy'),false);
  assert.equal(JSON.stringify(data).includes('example.com'),false);
  assert.equal(JSON.stringify(data).includes('private'),false);
});
test('ambiguous email does not migrate records', () => {
  const duplicate = {...legacy, users:[...legacy.users,{...legacy.users[0],id:'c'}]};
  assert.equal(recoverOwnLegacyProfile(duplicate,{uid:'uid', email:'a@example.com',emailVerified:true}),null);
});
