// Local calendar dates are the keys. Day arithmetic uses calendar fields, including across DST.
export const KEY='offering:ritual:v2'
export function day(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function midnight(d=new Date()){
 return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)
}
export const gap=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
export const format=n=>n.toLocaleString('en-US')
export function blank(){
 return {version:2,currentStreak:0,longestStreak:0,totalAttempts:0,totalSuccesses:0,totalFailures:0,totalTokensOffered:0,lastAttempt:null,lastSuccessDate:null,lastAttemptDate:null,dailyChallenge:null,missed:0}
}
export function challenge(date,rng=Math.random){
 const low=1+Math.floor(rng()*10)
 const min=low*1000
 return {date,min,max:min+2000,hint:low>7||low>=4&&rng()<.5?'lower':'upper'}
}
export function allowed(ch,n){
 return Number.isInteger(n)&&n>=1&&n<=12&&(ch.hint==='lower'?n>3:n<10)
}
export function validChallenge(ch){
 return ch&&ch.min>=1000&&ch.min<=10000&&ch.min%1000===0&&ch.max===ch.min+2000&&
 ((ch.hint==='lower'&&ch.min>=4000)||(ch.hint==='upper'&&ch.max<=9000))&&Number.isFinite(Date.parse(ch.date))
}
export function unpack(raw){
 try{
  const s=JSON.parse(raw)
  if(s?.version!==2||!validChallenge(s.dailyChallenge))return blank()
  for(const k in blank())if(typeof blank()[k]==='number'&&(!Number.isSafeInteger(s[k])||s[k]<0))return blank()
  const a=s.lastAttempt
  if(s.totalAttempts&&(!validChallenge(a)||!allowed(a,a.amount/1000)||a.date!==s.lastAttemptDate||!Number.isInteger(a.before)||!Number.isInteger(a.after)||!['accepted','low','high'].includes(a.outcome)))return blank()
  if(!s.totalAttempts&&a)return blank()
  return s
 }catch{return blank()}
}
export function roll(s,date,rng=Math.random){
 if(s.dailyChallenge?.date===date)return s
 if(s.lastAttemptDate&&gap(date,s.lastAttemptDate)>1&&s.currentStreak){s.missed=s.currentStreak;s.currentStreak=0}
 s.dailyChallenge=challenge(date,rng)
 return s
}
export function commit(s,date,n,rng=Math.random){
 const ch=s.dailyChallenge
 if(!ch||date!==ch.date||s.lastAttemptDate===date||!allowed(ch,n))return false
 const amount=1000*n,before=s.currentStreak
 const outcome=amount<ch.min?'low':amount>ch.max?'high':'accepted'
 const ok=outcome==='accepted'
 const after=ok?before+1:0
 const variants={low:[9,10,11,26],high:[12,13,14,27],accepted:[16,17,18,28]}
 s.lastAttempt={...ch,amount,before,after,outcome,line:variants[outcome][Math.floor(rng()*4)],cry:Math.floor(rng()*2),cinematicCompleted:false}
 s.currentStreak=after;s.longestStreak=Math.max(after,s.longestStreak);s.missed=0
 s.lastAttemptDate=date;s.totalAttempts++;s.totalTokensOffered+=amount
 if(ok){s.lastSuccessDate=date;s.totalSuccesses++}else s.totalFailures++
 return true
}
export function greeting(s){
 if(s.missed)return 3
 if(!s.totalAttempts)return 0
 if(s.lastAttempt.outcome!=='accepted')return 2
 return ({3:4,6:5,7:23,14:24})[s.currentStreak]??(s.currentStreak>=5&&s.currentStreak===s.longestStreak?25:1)
}
export function storage(onError){
 let memory=blank(),offline=false
 function fail(){if(!offline){offline=true;onError()}}
 function read(){
  try{if(!offline)memory=unpack(localStorage.getItem(KEY))}catch{fail()}
  return structuredClone(memory)
 }
 function write(s){
  memory=structuredClone(s)
  if(!offline)try{localStorage.setItem(KEY,JSON.stringify(s))}catch{fail()}
 }
 function update(fn){
  const run=()=>{
   const s=read(),prev=JSON.stringify(s)
   roll(s,day())
   const changed=fn?.(s)
   if(JSON.stringify(s)!==prev)write(s)
   return {state:s,changed}
  }
  return navigator.locks?.request?navigator.locks.request(KEY,run):Promise.resolve(run())
 }
 return {read,update}
}
