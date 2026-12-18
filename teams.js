// Local mirror: resolve site-internal paths relative to this script, so they work at / and under a subpath.
const OOOG_ROOT=new URL('./',document.currentScript.src)
const view=document.querySelector('#view'),issue=document.querySelector('#issue')
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const manager=/\/manage\/(index\.html)?$/.test(location.pathname)
const key=location.hash.slice(1)
const [ref,n,g,token]=key.split('.')
const link=manager?{key}:{ref,team:Number(n),gen:Number(g),token}
let records,request=crypto.randomUUID()
window.addEventListener('hashchange',()=>location.reload())
async function api(action,data={}){
 issue.textContent=''
 const response=await fetch(new URL(manager?'api/manage':'api/join',OOOG_ROOT).href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,...link,action,mode:document.documentElement?.dataset?.mode||"test"}),signal:AbortSignal.timeout(15000)})
 const result=await response.json().catch(()=>{throw Error('Unable to load your team. Refresh and try again.')})
 if(!response.ok)throw Object.assign(Error(result.error||'Please retry.'),{status:response.status})
 return result
}
function notice(e){const issue=document.querySelector('#error')||document.querySelector('#issue');issue.textContent=e.name==='TimeoutError'?'No response yet. Refresh your team list before retrying.':e.message;issue.scrollIntoView({block:'nearest'})}
function teamURL(r,t){
 return new URL('join/',OOOG_ROOT).href+'#'+[r.ref,t.team,t.gen,t.token].join('.')
}
function requirements(t){
 return [!t.woman&&'one woman',!t.man&&'one man',!t.older&&'one person aged 45+'].filter(Boolean)
}
function invitation(r,t){
 if(!t||t.window.locked||t.count>=6||!t.token)return ''
 const test=r.live?'':'TEST ONLY · Please use fictional details. No place will be booked.\n\n'
 return test+'Want to join '+r.company+' at the Out of Office Games? We’re getting six people together for Team '+t.team+' to raise funds for LauraLynn, Ireland’s Children’s Hospice. Extra fundraising is optional.\n\n'+
 'Friday 30 April 2027 · 12:00–16:30\nAviva Stadium, Dublin\n\n'+
 'Please register yourself by '+t.window.until+'. Have your T-shirt size ready. Your company covers the entry fee.\n\n'+
 'Register for Team '+t.team+' here\n'+teamURL(r,t)+'\n\nPlease keep this link within Team '+t.team+'. See you at the Aviva!'
}
let teamFilter='all',changing=false
function filterTeams(){
 if(!view.querySelectorAll)return
 for(const card of view.querySelectorAll('[data-state]'))card.hidden=teamFilter!=='all'&&card.dataset.state!==teamFilter
 for(const button of view.querySelectorAll('[data-act="filter"]'))button.setAttribute('aria-pressed',String(button.dataset.filter===teamFilter))
}
function page(r){
 records=r
 if(r.ref==='OOOG-FLOW-01'){
  const t=r.teams[0]
  view.innerHTML=`<small>Automated test · Read only</small><h1>${esc(r.company)}</h1><section class="panel"><h2>Team 1 · ${t.count}/6 registered</h2><p>${t.members.map(m=>esc(m.name)).join(', ')||'Registration pending'}</p><p>This sample uses no event places. No payment is due.</p><div class="actions"><button data-act="refresh" class="outline">Refresh line-up</button><a class="button primary" href="/join/#${r.ref}.1.${t.gen}.${t.token}">View team link</a></div></section>`
  return
 }
 if(r.released){try{if(sessionStorage.getItem('lastPilot')===key)sessionStorage.removeItem('lastPilot')}catch{};view.innerHTML='<h2>Test places released</h2><p>All links for this booking are now closed.</p><a href="'+new URL('reserve/',OOOG_ROOT).href+'?new=1">Start another test →</a>';return}
 const many=r.teams.length>1,total=r.teams.length*6,joined=r.teams.reduce((sum,t)=>sum+t.count,0)
 const open=r.teams.filter(t=>!t.window.locked&&t.count<6)
 const complete=r.teams.filter(t=>t.count===6).length
 const closed=r.teams.length-open.length-complete
 const common=open.length&&open.every(t=>t.window.end===open[0].window.end)
 const groups=[['all','All teams',r.teams.length],['open','Places left',open.length],['full','Full',complete],['closed','Closed',closed]].filter(g=>g[2])
 if(!many||groups.length<=2||!groups.some(g=>g[0]===teamFilter))teamFilter='all'
 const payment=r.payment
 const paid=payment.state==='Paid'
 const due=paid?'':payment.immediate?' · Due immediately':payment.due?' · Due '+new Date(payment.due+'T12:00:00Z').toLocaleDateString('en-IE',{dateStyle:'long',timeZone:'Europe/Dublin'}):' · Due within 30 days of invoicing or by 16 April 2027, whichever comes first.'
 const heading=joined===total?'You’re all set!':open.length?joined?'Fill your remaining places':'Invite your colleagues':'Registration closed'
 const help=joined===total?'Everyone is registered. Your line-up is below.':open.length?'Copy an invitation into Outlook or Teams. '+(many?'Send each link only to its own team of six.':'Send it to the six people on your team.'):'Contact Redline if you need to change your line-up.'
 view.innerHTML=`<div class="topline"><small>Private organiser page</small><span>${esc(r.ref)}</span></div>
 <div class="row heading"><h1>${esc(r.company)}</h1><button class="outline" data-act="refresh">↻ Refresh list</button></div>
 <div class="brief"><div><h2>${heading}</h2><p>${help}</p>
 ${common?`<p class="deadline">Register by ${esc(open[0].window.until)}.</p>`:''}</div>
 <div class="score"><strong>${joined}<span> / ${total}</span></strong>registered</div></div>
 ${many&&groups.length>2?`<div class="filters" role="group" aria-label="Filter teams">${groups.map(([id,text,count])=>`<button data-act="filter" data-filter="${id}" aria-pressed="${id===teamFilter}">${text} · ${count}</button>`).join('')}</div>`:''}
 <div class="cards">${r.teams.map(t=>{
 const locked=t.window.locked,full=t.count===6,left=6-t.count
 const missing=requirements(t)
 const url=teamURL(r,t)
 return `<section class="card" data-state="${full?'full':locked?'closed':'open'}" id="team${t.team}"><div class="row"><h2>${many?'Team '+String(t.team).padStart(2,'0'):'Your team'}</h2><b class="chip ${full?'ready':''}">${t.count}/6 ${full?'ready':locked?'closed':'joined'}</b></div>
 <div class="slots" aria-hidden="true">${Array.from({length:6},(_,i)=>`<i class="${i<t.count?'filled':''}"></i>`).join('')}</div>
 ${locked?'<p>Changes closed. <a href="mailto:info@redlineevents.ie">Contact Redline</a> for help.</p>':full?'<p class="ready">✓ All six places filled</p>':`
 <p class="remaining"><strong>${left} ${left===1?'place':'places'} left</strong>${missing.length?' · '+(t.count?'Still needed':'Include')+' '+missing.join(', '):' · Team requirements met'}</p>
 ${common?'':'<p>Register by '+esc(t.window.until)+'.</p>'}
 <button class="primary" data-act="invite" data-n="${t.team}" aria-label="Invite colleagues to Team ${t.team}">Invite colleagues →</button>
 <div class="shareRow"><button class="link" data-act="share" data-url="${url}" data-n="${t.team}">Copy Team ${t.team} link</button>
 <a href="${url}" target="_blank" rel="noopener">Open form ↗</a></div>`}
 ${t.count?`<details class="members" ${r.teams.length<=3?'open':''}><summary>Who's registered (${t.count})</summary>
 ${t.members.map(s=>`<div class="row item"><b>${esc(s.name)}</b>${locked?'':`<button data-act="remove" data-id="${esc(s.id)}" data-n="${t.team}" class="link">Replace</button>`}</div>`).join('')}</details>`:''}
 ${!locked&&!full?`<details class="options"><summary>Link settings</summary><p>Reset only if you need to stop the old link working.</p><button class="link" data-act="rotate" data-n="${t.team}">Reset link</button></details>`:''}</section>`
 }).join('')}</div>
 <p class="rules">Each team needs at least one woman, one man and one person aged 45+. One person can meet two requirements.</p>
 <details class="admin"><summary>Booking &amp; payment</summary><p>${r.teams.length} team${many?'s':''} · ${(r.subtotal*1.23).toLocaleString('en-IE',{style:'currency',currency:'EUR'})} incl. VAT</p><p>${r.review?'Invoice under review':paid?'Payment recorded':payment.state==='Sent'?'Invoice sent':'Awaiting invoice'}${r.review?'':esc(due)}</p><p>${r.live?'Please refer to your invoice for payment details.':'Test booking only. No payment is requested.'}</p></details>
 <details class="admin"><summary>Private link &amp; booking settings</summary><p>This link lets you view names and edit your booking. Save it for yourself. Share only the individual team links above.</p><button class="outline" data-act="own">Copy private management link</button>
 ${r.releaseAllowed?'<p>Finished testing? Releasing your places closes all links.</p><button class="link" data-act="release">Release test booking</button>':''}</details>`
 filterTeams()
}
view.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled||changing)return
 const {act,id,n,url}=b.dataset
 const t=records.teams.find(x=>x.team===Number(n))
 if(act==='filter'){teamFilter=b.dataset.filter;filterTeams();return}
 if(act==='invite'){
  const body=invitation(records,t)
  if(!body)return
  const dialog=document.querySelector('#invitation')
  dialog.querySelector('h2').textContent='Invite Team '+n
  dialog.querySelector('textarea').value=body
  dialog.querySelector('[role=status]').textContent=''
  const copy=dialog.querySelector('button.primary')
  copy.textContent='Copy invitation'
  copy.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(body)
    copy.textContent='✓ Invitation copied'
    dialog.querySelector('[role=status]').textContent='Paste into Outlook or Teams and send to Team '+n+'.'
   }catch{
    const area=dialog.querySelector('textarea')
    area.focus();area.select()
    dialog.querySelector('[role=status]').textContent='Copy the selected message, then paste it into Outlook or Teams.'
   }
  }
  dialog.showModal()
  return
 }
 if(act==='share'||act==='own'){
  const value=act==='own'?location.href:url
  if(!value||act==='share'&&!records.teams.some(team=>!team.window.locked&&team.count<6&&team.token&&teamURL(records,team)===value))return
  try{
   await navigator.clipboard.writeText(value)
   if(view.querySelectorAll){
    view.querySelectorAll('[data-copied]').forEach(x=>{x.innerHTML=x.dataset.copied;delete x.dataset.copied})
    b.dataset.copied=b.innerHTML
   }
   b.textContent=n?'✓ Team '+n+' link copied':'✓ Copied'
  }catch{prompt('Copy this link',value)}
  return
 }
 if(act==='release'&&!confirm('Close this test booking and all links?'))return
 if(act==='remove'){
  const member=t?.members.find(m=>m.id===id)
  if(!member)return
  const notice=records.cancellationEmails?'They will receive a cancellation email.':'No email will go to the participant.'
  if(!confirm('Remove '+member.name+' from Team '+t.team+'? '+notice+' The old team link will close. Share the new link with the replacement.'))return
 }
 if(act==='rotate'&&!confirm('Stop the previous team link working? Existing registrations stay in place.'))return
 changing=true
 b.disabled=true
 try{
  const fresh=await api(act,{id,team:t?.team,gen:t?.gen,confirm:records.ref})
  if(t)teamFilter='all'
  page(fresh)
  if(t){const panel=document.querySelector('#team'+n);panel.insertAdjacentHTML('beforeend','<p role="status">Old link closed. Use Invite colleagues to share the new link.</p>');panel.scrollIntoView({block:'center'})}
 }catch(err){notice(err)}finally{changing=false;b.disabled=false}
})
function invite(r){
 return `<div class="poster"><div><small>Out of Office Games 2027</small><h1>Join<br><em>Team ${String(r.team).padStart(2,'0')}.</em></h1><h2>${esc(r.company)}</h2><p>Friday 30 April · 12:00–16:30 · Aviva Stadium, Dublin</p></div></div>`
}
function placeRule(r){
 const rule=r.place
 if(rule==='pair')return 'The last two places need one woman and one man.'
 const need={woman:'a woman',man:'a man',older:'someone aged 45+',woman45:'a woman aged 45+',man45:'a man aged 45+'}[rule]
 return need?'The last place needs '+need+'.':'Open to all participants aged 18 or over.'
}
function placeConflict(r,age,gender){
 if(age==='Under 18')return 'You must be 18 or over on 30 April 2027 to take part.'
 const rule=r.place
 const mismatch=gender&&(rule==='pair'?gender==='Other':rule?.startsWith('woman')?gender!=='Woman':rule?.startsWith('man')?gender!=='Man':false)
 const ageMismatch=age&&(rule==='older'||rule?.endsWith('45'))&&age!=='45+'
 return mismatch||ageMismatch?placeRule(r)+' Ask your company contact about another team.':''
}
function join(r){
 const closed=ref==='OOOG-FLOW-01'?'This automated test is read-only.':r.window.locked?'Registration has closed. Ask your organiser to contact Redline for changes.':r.count===6?'All six places are filled. Contact your organiser about substitutions.':''
 view.innerHTML=`<div class="invite">${invite(r)}<section class="formbox">
 ${closed?`<h2>Team ${r.team}</h2><p>${closed}</p>`:`<small>Participant registration</small><h2>Count me in!</h2><p>Join your colleagues to raise funds for <strong>LauraLynn, Ireland’s Children’s Hospice.</strong> Your company covers the fee. Extra fundraising is optional.</p><p class="joinDate">Register by ${esc(r.window.until)}.</p>
 ${r.demo?'<p><strong>Meeting demo</strong> · Use a fictional name and a different example.org address for each teammate. Confirmations go only to Redline.</p>':''}
 <div id="availability"  role="status"></div>`}</section></div>`
 if(closed)return
 view.querySelector('.formbox').append(document.querySelector('#form').content.cloneNode(true))
 const f=document.querySelector('#personal')
 const details=f.querySelector('#joinDetails'),hint=f.querySelector('#fit'),submit=f.querySelector('button')
 const {age,gender}=f.elements
 let sequence=0,saving=false
 function showPlaces(){
  const left=6-r.count
  const box=document.querySelector('#availability')
  box.className=r.place?'restricted':''
  box.innerHTML=`<div class="row"><strong>${left} ${left===1?'place':'places'} left</strong><span>${r.count}/6 joined</span></div>
  <div class="slots" aria-hidden="true">${Array.from({length:6},(_,i)=>'<i class="'+(i<r.count?'filled':'')+'"></i>').join('')}</div>
  <p>${placeRule(r)}</p>`
 }
 function stage(allowed,msg,warning=false){
  details.hidden=details.disabled=!allowed
  hint.className=warning?'problem':allowed?'fits':''
  hint.textContent=msg
 }
 async function check(){
  const seq=++sequence
  if(saving)return
  const reason=placeConflict(r,age.value,gender.value)
  if(reason)return stage(false,reason,true)
  if(!age.value||!gender.value)return stage(false,'Choose both options to continue.')
  stage(false,'Checking the latest places…')
  try{
   const fresh=await api('show')
   if(seq!==sequence||!f.isConnected)return
   if(fresh.count>=6||fresh.window.locked||fresh.window.end!==r.window.end){join(fresh);return}
   r=fresh;showPlaces()
   const conflict=placeConflict(r,age.value,gender.value)
   stage(!conflict,conflict||'You can join. Add your details below to finish.',!!conflict)
  }catch(err){
   if(seq!==sequence)return
   stage(false,err.status===410?err.message:'Couldn’t check your place. Refresh this page to try again.',true)
  }
 }
 age.onchange=gender.onchange=check
 showPlaces()
 check()
 f.onsubmit=async e=>{
  e.preventDefault()
  if(details.disabled||saving||placeConflict(r,age.value,gender.value))return
  const payload={...Object.fromEntries(new FormData(f)),request,version:2,declaration:f.elements.declaration.checked,privacy:f.elements.privacy.checked}
  saving=true
  submit.disabled=age.disabled=gender.disabled=true
  try{
   f.querySelector("#error").textContent=""
   const saved=await api('save',payload)
   view.innerHTML=`<section class="ticket"><div class="celebrate"><img src="'+new URL('badge.png',OOOG_ROOT).href+'" alt="" width="90"><small>${saved.live?'Entry confirmed':'Test entry confirmed'}</small><h1>You're <em>in!</em></h1></div>
   <div class="ticketBody"><small>Team ${String(r.team).padStart(2,'0')}</small><h2>${esc(r.company)}</h2>
   <p>Friday 30 April 2027 · 12:00–16:30<br>Aviva Stadium, Dublin</p><p class="thanks">Thanks for playing for LauraLynn.</p>
   ${saved.demoSent===true?'<p>Confirmation queued for the Redline demo inbox.</p>':saved.demoSent===false?'<p>Test entry saved. Email delivery unconfirmed.</p>':''}
   ${saved.live&&saved.emailQueued===false?'<p role="status"><strong>Your place is saved.</strong> Email delivery is unconfirmed. Please don’t register again. Contact info@redlineevents.ie if you need help.</p>':saved.live?'<p>Check <strong>'+esc(payload.email)+'</strong> for your confirmation.</p>':''}
   <div class="pass"><h3>On the day</h3><p>${saved.qrReleased?'Look out for your shared team QR code in a separate email.':'Everyone on your team will receive the same QR code at noon on Thursday 29 April, Dublin time.'}</p>
   <p>One teammate must show the code to register your team on arrival and collect the bag with all six T-shirts.</p>${saved.live?'':'<small>Preview only · No live team code will be sent</small>'}</div></div></section>`
   const ticket=view.querySelector?.('.ticket')
   if(ticket){ticket.tabIndex=-1;ticket.focus({preventScroll:true})}
   window.scrollTo(0,0)
  }catch(err){
   if(err.status===410||err.status===423){
    stage(false,err.message,true)
    hint.scrollIntoView({block:'center'})
   }else if(err.status===409){
    try{
     const fresh=await api('show')
     if(fresh.count===6||fresh.window.locked){join(fresh);window.scrollTo(0,0);return}
     r=fresh;showPlaces()
     const conflict=placeConflict(r,age.value,gender.value)
     if(conflict){
      stage(false,'The line-up just changed. '+conflict,true)
      hint.scrollIntoView({block:'center'})
     }else notice(Error('No place added. Check your work email. If you already registered, use “Team QR code” below. Otherwise ask your company contact for the latest link.'))
    }catch(updateError){notice(updateError)}
   }else notice(err)
  }finally{saving=false;submit.disabled=age.disabled=gender.disabled=false}
 }
}
function unavailable(){
 view.innerHTML='<section class="panel missingBooking"><small>Company contact</small><h1>Manage your teams</h1><p>Open the private link in your booking email or get a new link using the same email address.</p><a class="primary" href="'+new URL('recover/',OOOG_ROOT).href+'?type=booking">Get a new booking link →</a><p>Joining a team? Ask your company contact for your team’s invitation.</p></section>'
 document.querySelector('#recoverBooking').hidden=true
}
if(manager&&!key)unavailable()
else api('show').then(manager?page:join).catch(e=>{if(manager){unavailable();notice(e)}else{
 view.innerHTML='<section class="panel missingBooking"><small>Participant registration</small><h1>Can’t open your invitation?</h1><p>'+(e.status===410?'Ask your company organiser for the latest link to your team.':'Reopen the full link from your invitation. If your connection dropped, try again.')+'</p>'+(e.status===410?'':'<button class="primary" id="retryJoin">Try again</button>')+'<p><a href="'+new URL('registered/',OOOG_ROOT).href+'">Already registered? Get help →</a></p></section>'
 const retry=document.querySelector('#retryJoin')
 if(retry)retry.onclick=()=>location.reload()
}})
