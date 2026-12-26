// Login checks happen server-side using Vercel's private configuration.
// No username, email, password or password hash is bundled in the client.
export async function authenticateDemo(email,password) {
  if(typeof email!=='string'||typeof password!=='string'||!email.trim()||!password)return null;
  const response=await fetch('/api/demo-login',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email:email.trim(),password})});
  if(response.status===401)return null;
  if(!response.ok)throw new Error('Demo login service is not configured or temporarily unavailable.');
  const result=await response.json();
  return ['demo-raju','demo-ashwini','demo-anushree'].includes(result.accountId)?result.accountId:null;
}
