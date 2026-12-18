const f=document.querySelector('form'),btn=f.querySelector('button'),mode=document.documentElement.dataset.mode,msg=document.getElementById('status')
if(mode==='test')btn.textContent='Preview the info pack →'
btn.disabled=false
f.onsubmit=async e=>{
 e.preventDefault()
 if(btn.disabled)return
 btn.disabled=true
 msg.textContent='One moment…'
 try{
  const res=await fetch(new URL('../api/info-pack',document.currentScript.src).href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:f.person.value.trim(),email:f.email.value.trim(),website:f.website.value,mode}),signal:AbortSignal.timeout(14000)})
  const r=await res.json()
  if(!res.ok){btn.disabled=false;msg.textContent=r.error;if(res.status<429)return}
  else{
   f.hidden=true
   msg.textContent=r.preview?'Test saved. No email sent. Open your PDFs below.':r.queued?'Your pack is on its way. You can also open it here.':'Email unconfirmed. Download your pack here.'
  }
 }catch{btn.disabled=false;msg.textContent='Request unconfirmed. You can open both PDFs here.'}
 document.getElementById('files').hidden=false
}
