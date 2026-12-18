// Local mirror: resolve site-internal paths relative to this script, so they work at / and under a subpath.
const OOOG_ROOT=new URL('./',document.currentScript.src)
const el=id=>document.getElementById(id), f=el('signup'), fields=f.elements
const money=n=>'€'+n.toLocaleString('en-IE')+' + 23% VAT · €'+(n*123/100).toLocaleString('en-IE',{minimumFractionDigits:2})+' total'
const describe=n=>n+' team'+(n===1?'':'s')+' · '+6*n+' participants'
const params=new URLSearchParams(location.search)
const storageSuffix=document.documentElement?.dataset?.mode==='live'?'-live':''
const meeting=new URLSearchParams(location.hash?.slice(1)).get('demo')
if(meeting){
 if(storageSuffix){location.replace(new URL('registered/',OOOG_ROOT).href);throw Error('Demo unavailable')}
 for(const input of [fields.email,fields.confirmEmail,fields.accounts]){
  input.value='hello@redlineevents.ie'
  input.readOnly=true
 }
 document.querySelector('.test').textContent='Meeting demo · Use fictional details. Only the Redline demo inbox receives confirmations.'
 document.querySelector('.workNote').textContent='Your demo team sheet opens on the next screen. No live booking or invoice.'
}
const fresh=params.get('new')==='1'
if(/^(?:[1-9][0-9]?|100)$/.test(params.get('teams')))fields.teams.value=params.get('teams')
function showTeamCount(expand){
 el('oneTeam').hidden=expand
 el('countEdit').hidden=!expand
}
showTeamCount(fields.teams.valueAsNumber!==1||params.get('multiple')==='1')
el('multi').onclick=()=>{showTeamCount(true);fields.teams.focus();fields.teams.select()}
window.addEventListener('pageshow',()=>{if(fields.teams.valueAsNumber!==1)showTeamCount(true);update()})
let useBookingEmail=false
el('useContact').onclick=()=>{
 fields.accounts.value=fields.email.value.trim()
 fields.accounts.dispatchEvent(new Event('input',{bubbles:true}))
 useBookingEmail=true
 fields.accounts.focus()
}
let key=crypto.randomUUID()
try{
 const last=sessionStorage.getItem('lastPilot'+storageSuffix)
 if(last&&!fresh&&!meeting){el('resume').href=new URL('manage/',OOOG_ROOT).href+'#'+last;el('resume').hidden=false}
 if(fresh){sessionStorage.removeItem('pilotPending'+storageSuffix);history.replaceState(null,'',new URL('reserve/',OOOG_ROOT).pathname)}
 key=sessionStorage.getItem('pilotPending'+storageSuffix)||key
 sessionStorage.setItem('pilotPending'+storageSuffix,key)
}catch{}
function update(){
 const n=fields.teams.valueAsNumber
 if(n!==1)showTeamCount(true)
 el('teamHint').textContent=fields.teams.validity.valid?6*n+' participants · '+n+(n===1?' team link':' team links'):'Choose 1 to '+fields.teams.max+' teams'
 el('less').disabled=n<=1
 el('more').disabled=n>=Number(fields.teams.max)
 el('summary').innerHTML=fields.teams.validity.valid?`<span><b>${describe(n)}</b><br>€2,250 per team + 23% VAT</span><strong>€${(2250*n).toLocaleString('en-IE')} ex VAT<small>${(2767.5*n).toLocaleString('en-IE',{style:'currency',currency:'EUR'})} incl. VAT</small></strong>`:'Enter 1 to '+fields.teams.max+' whole teams'
 fields.entity.disabled=el('same').checked
 el('entityLabel').hidden=fields.entity.disabled
}
for(const id of ['less','more'])el(id).onclick=()=>{
 fields.teams[id==='less'?'stepDown':'stepUp']()
 fields.teams.dispatchEvent(new Event('input',{bubbles:true}))
}
f.oninput=e=>{if(!['agree','privacy'].includes(e.target.name)){fields.agree.checked=false;fields.privacy.checked=false}
 e.target.setCustomValidity('');update()}
function updateInvoiceCopy(){
 const email=fields.email.value.trim()
 el('invoiceCopy').textContent=sameWorkAddress(email,fields.accounts.value)
  ?'Same address for both contacts · One copy to '+email
  :'Copy to '+email
}
fields.accounts.addEventListener('input',()=>{useBookingEmail=false;updateInvoiceCopy()})
function billing(on){
 if(on&&useBookingEmail)fields.accounts.value=fields.email.value.trim()
 if(on)updateInvoiceCopy()
 el('companyFields').disabled=el('companyFields').hidden=on
 el('billing').disabled=el('billing').hidden=!on
 el('back').hidden=!on
 f.classList.toggle('isBilling',on)
 el('findBooking').hidden=true
 el('progress').textContent=on?'Step 2 of 2':'Step 1 of 2'
 el('heading').textContent=on?'Billing details':'Company details'
 el('review').textContent=fields.company.value+' · '+describe(fields.teams.valueAsNumber)+' · One invoice for this booking'
 el('next').textContent=on?'Confirm team registration':'Continue to billing →'
 el('problem').textContent=''
 el('heading').focus({preventScroll:true})
 f.scrollIntoView({block:'start'})
}
el('back').onclick=()=>billing(false)
update()
f.onsubmit=async e=>{
 e.preventDefault()
 for(const input of f.querySelectorAll('input:enabled,textarea:enabled')){
  if(input.required&&!input.value.trim())input.setCustomValidity('Enter a value.')

  if(input.type==='tel'&&(!/^[-+()\d .]+$/.test(input.value)||input.value.replace(/\D/g,'').length<7))input.setCustomValidity('Enter a valid phone number.')
  if(!input.reportValidity())return
 }
 if(el('billing').hidden)return billing(true)
 const data={mode:document.documentElement?.dataset?.mode||"test",key,agree:fields.agree.checked,privacy:fields.privacy.checked,version:5,teams:fields.teams.valueAsNumber}
 for(const k of ['company','sector','contact','email','phone','entity','address','accounts','po'])data[k]=fields[k].value.trim()
 if(!sameWorkAddress(data.email,fields.confirmEmail.value)){
  billing(false)
  fields.confirmEmail.setCustomValidity('Check that both work email addresses match.')
  fields.confirmEmail.reportValidity()
  return
 }
 if(meeting)data.meeting=meeting
 data.confirmEmail=fields.confirmEmail.value.trim()
 if(el('same').checked)data.entity=data.company
 const btn=f.querySelector('[type=submit]')
 if(btn.disabled)return
 el('findBooking').hidden=true
 el('problem').textContent=''
 btn.disabled=el('back').disabled=el('billing').disabled=true
 el('next').textContent='Saving…'
 try{
  const res=await fetch(new URL('api/register',OOOG_ROOT).href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
  const result=await res.json()
  if(!res.ok||!result.ref){el('findBooking').hidden=!/booking already exists/i.test(result.error||'');if(res.status===409){key=crypto.randomUUID();try{sessionStorage.setItem('pilotPending'+storageSuffix,key)}catch{}}el('problem').textContent=result.error||'Please retry.';return}
  el('reference').textContent='Reference '+result.ref
  el('receipt').textContent=data.company+' · '+describe(result.teams)+' · '+money(result.subtotal)
  const recipients=data.accounts+(sameWorkAddress(data.email,data.accounts)?'':' and '+data.email)
  el('destination').textContent=(storageSuffix?'We’ll send one invoice to ':'Test only · Invoice recipients would be ')+recipients+'. Complete your line-up by '+result.until+'.'
  if(meeting)el('destination').textContent=result.demoSent?'Confirmation queued for hello@redlineevents.ie.':'Test saved. Email delivery unconfirmed. Open your team sheet above.'
  const one=result.teams===1
  el('manage').firstElementChild.textContent=one?'Manage your team →':'Manage your teams →'
  el('nextStep').textContent=one?'Next, send your team link to all six participants.':'Next, share a separate registration link with each team of six.'
  if(result.emailQueued===false&&!meeting)el('nextStep').textContent='Your booking is saved. Email delivery is unconfirmed. Save your reference and bookmark the private team page below. Please don’t book again. '+el('nextStep').textContent
  el('manage').href=new URL('manage/',OOOG_ROOT).href+'#'+key
  try{sessionStorage.setItem('lastPilot'+storageSuffix,key);sessionStorage.removeItem('pilotPending'+storageSuffix)}catch{}
  f.hidden=true
  document.querySelector('#entry').classList.add('confirmed')
  el('done').hidden=false
  el('done').focus()
  document.querySelector('.booking').scrollIntoView()
 }catch{el('problem').textContent='We couldn’t verify the booking. Retry with the same details.'}
 finally{btn.disabled=el('billing').disabled=el('back').disabled=false;el('next').textContent='Confirm team registration'}
}
el('print').onclick=()=>window.print()
