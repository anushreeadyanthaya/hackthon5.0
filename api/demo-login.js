import { createHash, timingSafeEqual } from 'node:crypto';

const ids = new Set(['demo-raju','demo-ashwini','demo-anushree']);
export function lookupDemoAccount(config,email,password) {
  if(typeof email!=='string'||typeof password!=='string'||email.length>320||password.length>256||!email.trim()||!password)return null;
  if(!config||typeof config!=='object'||Array.isArray(config))return null;
  const digest=createHash('sha256').update('teamsync-demo-v2\n'+email.trim().toLowerCase()+'\n'+password).digest();
  let found=null;
  for(const [key,id] of Object.entries(config)){
    if(!/^[a-f0-9]{64}$/.test(key)||!ids.has(id))continue;
    if(timingSafeEqual(Buffer.from(key,'hex'),digest))found=id;
  }
  return found;
}
export default function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  let config;
  try{config=JSON.parse(process.env.DEMO_LOGIN_DIGESTS||'null');}catch{}
  if(!config||Object.keys(config).length!==3)return res.status(503).json({error:'Demo login is not configured yet.'});
  let body=req.body;
  if(typeof body==='string'){try{body=JSON.parse(body);}catch{return res.status(400).json({error:'Invalid request.'});}}
  const accountId=lookupDemoAccount(config,body?.email,body?.password);
  if(!accountId)return res.status(401).json({error:'Invalid email or password.'});
  // The workspace contains only fictional demo data; no private account data
  // or privileged capability is exposed by the returned identifier.
  return res.status(200).json({accountId});
}
