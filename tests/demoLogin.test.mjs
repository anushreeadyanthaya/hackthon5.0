import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lookupDemoAccount} from '../api/demo-login.js';
test('server-only login accepts known exact demo values, rejects wrong or unknown values',()=>{
  const email='fixture@example.invalid', password='Fixture-demo-only';
  const key=createHash('sha256').update('teamsync-demo-v2\n'+email+'\n'+password).digest('hex');
  const config={[key]:'demo-raju'};
  assert.equal(lookupDemoAccount(config,email,password),'demo-raju');
  assert.equal(lookupDemoAccount(config,email.toUpperCase(),password),'demo-raju');
  assert.equal(lookupDemoAccount(config,email,password.toLowerCase()),null);
  assert.equal(lookupDemoAccount(config,'other@example.invalid',password),null);
  assert.equal(lookupDemoAccount({[key]:'admin'},email,password),null);
});
