import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
// Evaluate only the dashboard's real navigation/capability functions in isolation.
// This verifies presentation rules without claiming browser or API integration.
const source=await fs.readFile(new URL('../public/dashboard.js',import.meta.url),'utf8');
function ui(actor,modules={applications:true,quotas:true,tasks:true},roles=[]){
 const nav=source.match(/const navItems=\[[^\n]+;/u)?.[0];
 const allowed=source.match(/function allowed\(key\)\{[\s\S]*?\n\}/u)?.[0];
 const configure=source.match(/const canConfigure=.+;/u)?.[0];
 const manage=source.match(/const canManage=.+;/u)?.[0];
 const roleChoices=source.match(/const roleChoices=.+;/u)?.[0];
 const context=vm.createContext({state:{actor,config:{modules},roles}});
 vm.runInContext([nav,configure,manage,roleChoices,'const opt=(value,label)=>({value,label});','const on=k=>state.config.modules[k]===true;',allowed,'globalThis.result={allowed,roleChoices};'].join('\n'),context);
 return context.result;
}
test('configuration-only developer sees settings, role policies, goals and openings but not private management views',()=>{
 const {allowed}=ui({owner:false,developer:true,canConfigure:true,management:false});
 assert(allowed('settings'));assert(allowed('policies'));assert(allowed('goals'));assert(allowed('recruit'));
 for(const page of ['activity','overview','staff','inbox','tasks','reports','discipline','tickets','training'])assert.equal(!!allowed(page),false,page);
});
test('owner and manager retain old API compatibility; feature toggles are respected',()=>{
 const owner=ui({owner:true});assert(owner.allowed('settings'));assert(owner.allowed('activity'));assert(owner.allowed('tasks'));
 const manager=ui({owner:false});assert(!manager.allowed('settings'));assert(manager.allowed('staff'));
 const developer=ui({owner:false,developer:true,canConfigure:true,management:false},{applications:false,quotas:false});assert(!developer.allowed('recruit'));assert(!developer.allowed('goals'));assert(developer.allowed('settings'));
});
test('role options for operational actions remain scoped while configuration choices can include all tracked roles',()=>{
 const {roleChoices}=ui({developer:true,canConfigure:true,management:true},undefined,[{id:'a',name:'Senior',manageable:false},{id:'b',name:'Helper',manageable:true}]);
 assert.equal(roleChoices().map(r=>r.value).join(','),'b');assert.equal(roleChoices(true).map(r=>r.value).join(','),'a,b');
});
