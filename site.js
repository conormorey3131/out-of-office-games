// A meeting invitation is scoped to this browsing session. Only registration
// links on the known booking host receive the invitation, always as a fragment.
const meetingStore='ooog.meeting.2026-12-17'
const meetingEnd=Date.parse('2026-12-18T12:00:00Z')
const registrationUrl='reserve/' // local mirror: registration page is now inside this site, resolved against the site root
const siteRoot=new URL(document.currentScript.src).href.replace(/site\.js.*$/,'')
let meetingCode='',meetingVersion=0
function registrationHref(href){
 const u=new URL(href)
 if(u.origin===location.origin&&u.pathname===new URL(registrationUrl,siteRoot).pathname){
  u.hash=meetingCode&&Date.now()<meetingEnd?'demo='+meetingCode:''
 }
 return u.href
}
async function refreshMeeting(){
 const version=++meetingVersion
 const supplied=new URLSearchParams(location.hash.slice(1)).get('demo')
 let code=supplied
 try{if(code===null)code=sessionStorage.getItem(meetingStore)}catch{}
 if(code&&Date.now()<meetingEnd&&/^[a-f0-9-]{36}$/.test(code)){
  const input=new TextEncoder().encode(JSON.stringify(['meeting',code]))
  const digest=await crypto.subtle.digest('SHA-256',input)
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!=='e302814d831526f061c69928086cdb5bd7ba74d513d0008f68d4000fad2285b7')code=''
 }else code=''
 if(version!==meetingVersion)return
 meetingCode=code||''
 try{
  if(meetingCode)sessionStorage.setItem(meetingStore,meetingCode)
  else sessionStorage.removeItem(meetingStore)
 }catch{}
 document.querySelectorAll('a[href]').forEach(a=>{const u=new URL(a.href);if(!(u.origin===location.origin&&u.pathname===new URL(registrationUrl,siteRoot).pathname))return;a.href=registrationHref(a.href)});
}
window.addEventListener('pageshow',refreshMeeting)
window.addEventListener('hashchange',refreshMeeting)
if(Date.now()<meetingEnd)setTimeout(refreshMeeting,Math.min(2147483647,meetingEnd-Date.now()+100))
refreshMeeting()

const menu=document.querySelector('#menu'),links=document.querySelector('nav');
function toggle(open){links.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.textContent=open?'×':'☰'}
menu.onclick=()=>toggle(!links.classList.contains('open'));links.onclick=()=>toggle(false);document.onkeydown=e=>{if(e.key==='Escape')toggle(false)};

const challenges=document.querySelectorAll('.challengebuttons button');
challenges.forEach(btn=>btn.onclick=()=>challenges.forEach(b=>{
 b.setAttribute('aria-pressed',String(btn===b));
 document.getElementById(b.getAttribute('aria-controls')).hidden=btn!==b;
}));

const companyCount=document.getElementById('companyCount')
if(companyCount){
 const book=document.getElementById('companyBook'),target=book.href
 function setPlaces(){
  const n=Number(companyCount.value)
  document.getElementById('placeCount').textContent=n?(6*n)+' places':'Choose on the form'
  book.href=registrationHref(target+(n>1?'?teams='+n:n?'':'?multiple=1'))
  book.querySelector('span').textContent=n>1?'Register '+n+' teams →':n?'Register a team →':'Choose team count →'
  document.querySelectorAll('a[href]').forEach(link=>{
   const u=new URL(link.href);if(!(u.origin===location.origin&&u.pathname===new URL(registrationUrl,siteRoot).pathname))return
   if(link===book)return
   link.href=book.href
   const label=link.querySelector('span')
   if(label)label.textContent=n>1?'Register '+n+' teams':n?'Register a team':'Choose team count'
  })
 }
 document.getElementById('moreTeams').ontoggle=e=>{
  if(!e.target.open){companyCount.value='1';setPlaces()}
 }
 companyCount.onchange=setPlaces
 setPlaces()
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}},true)
document.addEventListener('click',e=>{if(!e.target.closest('header'))toggle(false)})
