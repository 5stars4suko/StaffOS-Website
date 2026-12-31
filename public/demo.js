'use strict';
// Every record is fictional. The demo has no network transport or persistent storage.
(function(root){
const guild='900000000000000001',ids=['900000000000000010','900000000000000011','900000000000000012'],roles=['900000000000000020','900000000000000021','900000000000000022'];
const date=(days=0)=>new Date(Date.now()+days*86400000).toISOString().slice(0,10);
const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
const metricLabels={days:'Active days',manual:'Verified manual credits',tasks:'Verified tasks',tickets:'Resolved tickets',applications:'Applications reviewed',voice:'Voice minutes',shifts:'Shift minutes'};
const modules=Object.fromEntries(['quotas','applications','tickets','tasks','discipline','reviews','leave','training','reports','audit','voice','shifts'].map(k=>[k,!['voice','shifts'].includes(k)]));
function initial(){
 const roleList=['Administrator','Moderator','Helper'].map((name,i)=>({id:roles[i],name,rank:30-i*10,department:'Community',manager:i===0,trial:i===2,target:1,responsibilities:['Lead the team and review incidents.','Handle reports and moderate discussions.','Welcome members and assist moderators.'][i],quotas:{tasks:2}}));
 const staff=['Alex Morgan','Jamie Lee','Riley Chen'].map((name,i)=>({uid:ids[i],name,role:roles[i],active:true,joined:date(-90+i*20),notes:[],strikes:[],evaluations:[],history:[],training:[],trial:i===2?{status:'active',due:date(10)}:null,streak:i===2?0:2,strikeCount:0,quota:{applicable:true,met:i!==2,leaveDays:0,quotas:[{metric:'tasks',label:'Verified tasks',actual:i===2?1:2,target:2,met:i!==2}]}}));
 return {guild:{id:guild,name:'Nova Community'},actor:{uid:'900000000000000099',name:'Demo manager',owner:true,staffActive:true,scope:'Owner access - demo'},configured:true,
 config:{modules:{...modules},promotionWeeks:3,strikeLimit:3,trialDays:14,reportHour:9,alerts:true,handbook:'Be respectful, document your work and escalate incidents when appropriate.',reportsChannel:'',ticketCategory:'',publicPanel:'',lastRosterSync:now()},
 roles:roleList,staff,metrics:metricLabels, tasks:[
 {id:'task-1',uid:ids[2],name:staff[2].name,title:'Check staff reports',details:'Review the incident queue and submit evidence of your checks.',due:date(-1),status:'submitted',submission:'I reviewed the fictional report queue and logged the outcome.',history:[{at:now(),action:'submitted',detail:'Evidence attached'}]},
 {id:'task-2',uid:ids[1],name:staff[1].name,title:'Update staff guide',details:'Review the onboarding steps and update outdated information.',due:date(3),status:'open',history:[]},
 {id:'task-3',uid:ids[0],name:staff[0].name,title:'Welcome new staff',details:'Complete the introductory meeting.',due:date(-5),status:'completed',submission:'Introductory meeting notes',history:[{at:now(),action:'completed',detail:'Verified by demo manager'}]}],
 recurring:[],applications:[{id:'app-1',uid:'900000000000000033',name:'Jordan Taylor',role:roles[1],position:'Moderator',created:date(-1),status:'pending',questions:['Why do you want to join?','What experience do you have?'],answers:['I want to keep the community welcoming.','I have moderated two small fictional communities.'],roleAssigned:false}],
 openings:[{id:'opening-1',role:roles[1],title:'Moderator',description:'Help moderate the community and review reports.',questions:['Why do you want to join?','What experience do you have?'],open:true}],
 leave:[],reports:[],tickets:[],training:[],weekly:[{week:date(-7),people:staff.map((s,i)=>({uid:s.uid,name:s.name,role:s.role,applicable:true,met:i!==2}))}],
 inbox:[],guildRoles:[...roleList,{id:'900000000000000023',name:'Event Coordinator',rank:5}],guildChannels:[{id:'900000000000000030',name:'staff-reports',type:0,private:true},{id:'900000000000000031',name:'support-tickets',type:4,private:true},{id:'900000000000000032',name:'apply',type:0,private:false}],
 setup:{validRoles:3,managers:1,responsibilities:3,goals:3,missingRoles:[],channels:{}},smart:{scanId:'demo-scan',fresh:[{id:'900000000000000023',name:'Event Coordinator',rank:5,members:2,manager:false}],channels:{reportsChannel:{id:'900000000000000030',name:'staff-reports'},publicPanel:{id:'900000000000000032',name:'apply'}}},audit:[]};
}
function createDemo(){
 let s=initial();const seen=new Map();
 const lookup=(list,id)=>{const v=list.find(x=>x.id===id||x.uid===id);if(!v)throw Error('This demo record is no longer available.');return v;};
 const required=(v,label)=>{if(!String(v??'').trim())throw Error(label+' is required.');return String(v).trim();};
 const number=(v,min,max)=>{const n=Number(v);if(!Number.isInteger(n)||n<min||n>max)throw Error('Enter a whole number from '+min+' to '+max+'.');return n;};
 const taskHistory=(t,action,detail='')=>{(t.history??=[]).push({at:now(),action,detail});};
 function update(){
 s.inbox=[...s.tasks.filter(t=>t.status==='submitted').map(t=>({kind:'task',id:t.id,label:t.title,detail:t.name+' submitted evidence'})),...s.applications.filter(a=>['pending','interview','evaluated'].includes(a.status)).map(a=>({kind:'app',id:a.id,label:a.name+' - '+a.position,detail:a.status})),...s.leave.filter(a=>a.status==='pending').map(a=>({kind:'leave',id:a.id,label:a.name,detail:a.reason})),...s.reports.filter(a=>a.status==='pending').map(a=>({kind:'report',id:a.id,label:a.subjectName,detail:'Confidential report'}))];
 s.setup={validRoles:s.roles.length,managers:s.roles.filter(r=>r.manager).length,responsibilities:s.roles.filter(r=>r.responsibilities).length,goals:s.roles.filter(r=>Object.values(r.quotas||{}).some(n=>n>0)).length,missingRoles:[],channels:Object.fromEntries(['reportsChannel','ticketCategory','publicPanel'].map(k=>[k,{valid:!!s.config[k],reason:s.config[k]?'Configured':'Not configured'}]))};
 for(const x of s.staff){x.strikeCount=x.strikes.filter(t=>!t.revoked).length;x.quota.met=x.quota.quotas.length>0&&x.quota.quotas.every(q=>q.actual>=q.target);for(const q of x.quota.quotas)q.met=q.actual>=q.target;}
 }
 function action(b){
 const person=()=>lookup(s.staff,b.uid),task=()=>lookup(s.tasks,b.id),app=()=>lookup(s.applications,b.id),role=()=>lookup(s.roles,b.role),lesson=()=>lookup(s.training,b.id);
 const note=()=>required(b.reason,'Reason');
 switch(b.action){
 case 'create_task':{const p=person();if(!p.active)throw Error('Choose an active member.');const t={id:uid(),uid:p.uid,name:p.name,title:required(b.title,'Title'),details:required(b.details,'Instructions'),due:required(b.due,'Deadline'),status:'open',history:[]};if(t.due<date())throw Error('Choose today or a future date.');if(b.repeat&&b.repeat!=='once'){t.recurringId=uid();s.recurring.push({...t,id:t.recurringId,repeat:b.repeat,nextDue:t.due,active:true});}taskHistory(t,'assigned');s.tasks.unshift(t);break;}
 case 'task_decision':{const t=task();if(!['open','submitted'].includes(t.status))throw Error('This task is closed.');if(b.result==='approve'&&t.status!=='submitted')throw Error('Evidence must be submitted first.');t.note=note();t.status={approve:'completed',return:'open',cancel:'cancelled'}[b.result];if(!t.status)throw Error('Invalid decision.');if(t.status==='completed'){const p=lookup(s.staff,t.uid),q=p.quota.quotas.find(x=>x.metric==='tasks');if(q)q.actual++;}taskHistory(t,t.status,t.note);break;}
 case 'task_reassign':{const t=task(),p=person();if(!p.active||!['open','submitted'].includes(t.status))throw Error('Task or staff is ineligible.');t.uid=p.uid;t.name=p.name;t.status='open';delete t.submission;taskHistory(t,'reassigned',p.name);break;}
 case 'recurrence':lookup(s.recurring,b.id).active=b.result==='resume';break;
 case 'create_opening':role();{const questions=required(b.questions,'Questions').split('\n').filter(Boolean);if(questions.length>5||questions.some(x=>x.length>45))throw Error('Use 1-5 questions of 45 characters or fewer.');s.openings.unshift({id:uid(),role:b.role,title:required(b.title,'Position'),description:required(b.description,'Description'),questions,open:true});break;}
 case 'toggle_opening':{const a=lookup(s.openings,b.id);a.open=!a.open;break;}
 case 'interview':{const a=app();a.status='interview';a.interview={when:required(b.when,'Date and time'),notes:required(b.notes,'Instructions')};break;}
 case 'score':{const a=app();a.status='evaluated';a.review={score:number(b.score,0,10),notes:required(b.notes,'Feedback')};break;}
 case 'application_decision':{const a=app();if(!['pending','interview','evaluated'].includes(a.status))throw Error('Application already decided.');if(!['accepted','denied'].includes(b.result))throw Error('Invalid decision.');a.status=b.result;a.decision={reason:note(),at:now()};break;}
 case 'assign_applicant':{if(!b.confirm)throw Error('Confirm onboarding first.');const a=app();if(a.status!=='accepted'||a.roleAssigned)throw Error('Applicant is not eligible.');a.roleAssigned=true;s.staff.push({uid:a.uid,name:a.name,role:a.role,active:true,joined:date(),notes:[],strikes:[],evaluations:[],history:[],training:[],trial:{status:'active',due:date(s.config.trialDays)},streak:0,strikeCount:0,quota:{applicable:true,met:false,quotas:[],leaveDays:0}});break;}
 case 'note':person().notes.push({body:required(b.body,'Note'),at:now()});break;
 case 'credit':{const p=person(),n=number(b.amount,1,10000);note();const q=p.quota.quotas.find(x=>x.metric===b.metric);if(q)q.actual+=n;else p.notes.push({body:'Demo credit: '+n+' '+b.metric+' - '+b.reason,at:now()});break;}
 case 'evaluate':person().evaluations.push({score:number(b.score,0,10),notes:required(b.notes,'Feedback'),at:now()});break;
 case 'role_change':{const p=person();role();if(!b.confirm)throw Error('Confirm the change first.');p.history.push({from:p.role,to:b.role,at:now()});p.role=b.role;break;}
 case 'offboard':{const p=person();if(!b.confirm)throw Error('Confirm offboarding first.');note();p.active=false;break;}
 case 'strike':person().strikes.push({id:uid(),at:now(),reason:note(),revoked:false});break;
 case 'revoke':lookup(person().strikes,b.id).revoked=true;note();break;
 case 'trial':person().trial={status:b.result==='extended'?'active':b.result,due:date(number(b.days,1,365)),reason:note()};break;
 case 'set_quota':{const r=role(),target=number(b.target,0,10000);if(!s.metrics[b.metric])throw Error('Invalid metric.');if(target)r.quotas[b.metric]=target;else delete r.quotas[b.metric];for(const p of s.staff.filter(x=>x.role===r.id)){let q=p.quota.quotas.find(x=>x.metric===b.metric);if(!target)p.quota.quotas=p.quota.quotas.filter(x=>x.metric!==b.metric);else if(q)q.target=target;else p.quota.quotas.push({metric:b.metric,label:s.metrics[b.metric],actual:0,target,met:false});p.quota.applicable=p.quota.quotas.length>0;}break;}
 case 'activate':if(!s.roles.length)throw Error('Configure a staff role first.');s.configured=true;break;
 case 'sync':s.config.lastRosterSync=now();break;
 case 'smart':if(!b.confirm)throw Error('Confirm the reviewed suggestions first.');if(b.scanId!==s.smart.scanId)throw Error('Scan expired.');for(const r of s.smart.fresh){if(!s.roles.some(x=>x.id===r.id))s.roles.push({...r,manager:false,department:'Community',trial:false,target:0,responsibilities:'',quotas:{}});}for(const [k,v] of Object.entries(s.smart.channels))if(!s.config[k])s.config[k]=v.id;s.smart.fresh=[];s.smart.channels={};break;
 case 'add_roles':for(const id of b.roles){const r=lookup(s.guildRoles,id);if(!s.roles.some(x=>x.id===id))s.roles.push({...r,manager:false,department:'Community',trial:false,target:0,responsibilities:'',quotas:{}});}break;
 case 'remove_role':if(!b.confirm)throw Error('Confirm the change first.');s.roles=s.roles.filter(r=>r.id!==b.role);for(const p of s.staff.filter(x=>x.role===b.role))p.active=false;break;
 case 'edit_role':Object.assign(role(),{rank:number(b.rank,0,10000),department:required(b.department,'Department'),manager:!!b.manager,trial:!!b.trial,target:number(b.target,0,10000),responsibilities:b.responsibilities});break;
 case 'toggle_module':if(!(b.module in modules))throw Error('Unknown feature.');s.config.modules[b.module]=!!b.enabled;break;
 case 'preset':if(!b.confirm)throw Error('Confirm the preset first.');for(const k of Object.keys(modules))s.config.modules[k]=b.preset==='full'?k!=='voice':['quotas','tasks','leave','reviews','reports'].includes(k);break;
 case 'set_channel':if(!['reportsChannel','ticketCategory','publicPanel'].includes(b.key))throw Error('Unknown setting.');if(b.channel)lookup(s.guildChannels,b.channel);s.config[b.key]=b.channel;break;
 case 'post_panel':if(!s.config.publicPanel)throw Error('Choose a public panel channel first.');break;
 case 'rules':Object.assign(s.config,{promotionWeeks:number(b.promotionWeeks,1,52),strikeLimit:number(b.strikeLimit,1,100),trialDays:number(b.trialDays,1,365),reportHour:number(b.reportHour,0,23),alerts:!!b.alerts,handbook:b.handbook});break;
 case 'create_training':role();s.training.push({id:uid(),role:b.role,title:required(b.title,'Title'),lesson:required(b.lesson,'Lesson'),question:required(b.question,'Question'),answer:required(b.answer,'Answer'),active:true});break;
 case 'toggle_training':lesson().active=!lesson().active;break;
 case 'leave_decision':{const a=lookup(s.leave,b.id);a.note=note();a.status=b.result;break;}
 case 'report_resolve':{const a=lookup(s.reports,b.id);a.note=note();a.status='resolved';break;}
 case 'ticket_claim':lookup(s.tickets,b.id).claimed=s.actor.uid;break;
 case 'ticket_resolve':{const t=lookup(s.tickets,b.id);t.resolution=note();t.status='resolved';break;}
 case 'snapshot':throw Error('A fictional snapshot already exists for last week.');
 default:throw Error('This action is not available in the fictional demo.');
 }
 s.audit.unshift({action:b.action,at:now(),actor:'Demo manager',detail:'Demo action only'});update();
 return {message:b.action==='post_panel'?'Demo panel published locally. No Discord message was sent.':'Demo changes saved. No Discord data was changed.'};
 }
 return {reset(){s=initial();seen.clear();},async request(path,body,requestId){if(path==='/api/session')return {authenticated:true,user:{name:'Demo manager'},csrf:'demo-only'};if(path==='/api/guilds')return {guilds:[{id:guild,name:s.guild.name,owner:true}]};if(path==='/api/logout')return {ok:true};if(path==='/api/guild/'+guild+'/state'){update();return structuredClone(s);}if(path==='/api/guild/'+guild+'/action'&&body){if(requestId&&seen.has(requestId))return seen.get(requestId);const before=structuredClone(s);try{const result=action(body);if(requestId)seen.set(requestId,result);return result;}catch(e){s=before;throw e;}}throw Error('Unknown demo route.');}};
}
if(typeof module!=='undefined')module.exports={createDemo,guild};
if(root?.location?.pathname==='/demo')root.staffosDemo=createDemo();
})(typeof window==='undefined'?null:window);
