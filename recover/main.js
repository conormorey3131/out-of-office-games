// Local mirror: resolve site-internal paths relative to this script.
const OOOG_ROOT=new URL('./',document.currentScript.src)
const get=s=>document.querySelector(s),form=get('form'),button=get('button'),statusLine=get('#status')
const qr=new URLSearchParams(location.search).get('type')==='qr'
if(qr){
 get('#role').textContent='Participant'
 get('h1').textContent='Team QR code'
 get('#help').textContent='Enter the email you used to join your team. We’ll send you a link to your shared team registration code.'
 button.textContent='Email the team code →'
 if(document.documentElement.dataset.qr!=='open'){
  form.hidden=true
  get('#help').textContent='Team codes are available from noon on Thursday 29 April until the end of Friday 30 April 2027, Dublin time. Everyone registered gets the same code for their team. Only one teammate needs to register the team on arrival.'
 }
 get('#switch').href=new URL('./',OOOG_ROOT).pathname+'?type=booking'
 get('#switch').textContent='Manage a company booking'
}
form.onsubmit=async e=>{
 e.preventDefault()
 const email=get("#email").value.trim()
 button.disabled=true
 statusLine.textContent='Checking request…'
 try{
  const res=await fetch(new URL('../api/recover',OOOG_ROOT).href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:document.documentElement.dataset.mode,type:qr?'qr':'booking',email}),signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(data.preview)get('section > p:not([id])')?.setAttribute('hidden','')
  get('h1').textContent=data.locked?'Team QR code':data.preview?'Preview complete':'Check your inbox'
  statusLine.textContent=data.locked?'Team codes are available from noon on 29 April through 30 April 2027, Dublin time.':data.preview?'Preview only · Request checked. No email was sent.':
   (qr?'If you joined a team with '+email+', we’ll send your shared team code there.':'If you booked with '+email+', we’ll send a private link there. Select “Manage my booking” in the email within 24 hours. Keep this link private.')+' If it doesn’t arrive, check your spam folder or contact Redline.'
  get('#again').hidden=!!data.locked
  form.hidden=true
  get('#help').hidden=true
 }catch{statusLine.textContent='Unable to process your request. Please try again or contact Redline.';button.disabled=false}
}
