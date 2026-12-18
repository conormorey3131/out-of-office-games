// Shared by the registration pages and the worker.
function registrationAddress(value){
 if(typeof value!=='string'||value.length>180||/[\s\x00-\x1f\x7f]/.test(value))return false
 const parts=value.split('@')
 if(parts.length!==2)return false
 const [local,domain]=parts
 if(local.length>64||!local.split('.').every(p=>/^[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+$/i.test(p)))return false
 const labels=domain.split('.')
 return labels.length>1&&/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i.test(labels.at(-1))&&
  labels.every(p=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(p))
}
function sameWorkAddress(email,confirmation){
 return typeof confirmation==='string'&&registrationAddress(confirmation.trim())&&email.trim().toLowerCase()===confirmation.trim().toLowerCase()
}
if(typeof document!=='undefined'){
 document.addEventListener('input',e=>{
  if(e.target.type!=='email')return
  e.target.setCustomValidity('')
  const confirm=e.target.form?.elements.confirmEmail
  if(confirm)confirm.setCustomValidity('')
 },true)
 document.addEventListener('submit',e=>{
  const f=e.target
  for(const field of f.querySelectorAll('input[type=email]:enabled')){
   const error=!registrationAddress(field.value.trim())?'Check the email address. Use a format like name@company.ie.':
    field.name==='confirmEmail'&&!sameWorkAddress(f.elements.email.value,field.value)?'The work email addresses don’t match. Check both entries.':''
   field.setCustomValidity(error)
   if(error){e.preventDefault();e.stopImmediatePropagation();field.reportValidity();return}
  }
 },true)
}
