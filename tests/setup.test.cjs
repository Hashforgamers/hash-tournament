const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const vm=require('node:vm');
const load=(file,require)=>{const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports,require,Date});return exports;};
const setup=load('lib/tournament-setup.ts');
const o=load('lib/setup.ts',()=>setup);
const plain=(value)=>JSON.parse(JSON.stringify(value));
const now=new Date(2026,9,1,12);
const form=(values={})=>({...o.emptyHostForm(),title:'Night Raid Cup',start:new Date(2026,9,10,18),end:new Date(2026,9,10,23),...values});

test('a complete form is ready to publish, and a fee with a prize is refused',()=>{
 assert.deepEqual(plain(o.hostErrors(form(),now,true,true)),{});
 assert.match(o.hostErrors(form({charge:true,fee:'100',prizes:['5000']}),now,true,true).fee,/free/);
 assert.equal(o.hostErrors(form({charge:true,fee:'100',prizes:['5000']}),now,true,true,['bgmi']).fee,undefined);
 assert.deepEqual(plain(o.hostErrors(form({charge:true,fee:'100'}),now,true,true)),{});
 assert.equal(o.hostErrors(form({teams:'512'}),now,true,true).teams,undefined);
 assert.ok(o.hostErrors(form({teams:'513'}),now,true,true).teams);
});
test('rules and the address are only needed to publish',()=>{
 const f=form({rules:'',venueType:'venue'});
 assert.deepEqual(plain(o.hostErrors(f,now,true,false)),{});
 assert.deepEqual(Object.keys(o.hostErrors(f,now,true,true)).sort(),['rules','venue']);
});
test('the payload never asks for the cafe fee notice and names the organizer as prize source',()=>{
 const p=o.hostPayload(form({prizes:['5000','mouse']}));
 assert.equal(p.prize_source,'organizer');assert.equal('accept_fee_with_prize' in p,false);
 assert.deepEqual(plain(p.points_system),{placement:[10,6,5,4,3,2,1,1],kill:1});
 assert.equal('points_system' in o.hostPayload(form({format:'single_elimination'})),false);
 // The QR of a college comes from Hash, and sponsors have their own calls.
 assert.equal('qr_code_url' in p,false);assert.equal('sponsors' in p,false);
});
test('points tables are read from text and must not rise',()=>{
 assert.deepEqual(plain(o.parsePoints({placement:'12 9, 8',kill:'1'})),{placement:[12,9,8],kill:1});
 for(const placement of ['','a','5, 10','-1']) assert.equal(o.parsePoints({placement,kill:'1'}),null);
});
test('match results: gaps are fine, doubles and missing placements are not',()=>{
 const names={a:'A',b:'B',c:'C'},row=(placement,kills='',penalty='')=>({placement,kills,penalty});
 assert.deepEqual(plain(o.lobbyResults({a:row('1','7'),b:row('3'),c:row('')},names).rows),
  [{registration_id:'a',placement:1,kills:7,penalty:0},{registration_id:'b',placement:3,kills:0,penalty:0}]);
 assert.match(o.lobbyResults({a:row('1'),b:row('1'),c:row('')},names).error,/A and B both/);
 assert.match(o.lobbyResults({a:row('1'),b:row('','4'),c:row('')},names).error,/no placement/);
 assert.match(o.lobbyResults({a:row('4'),b:row('1'),c:row('')},names).error,/1 to 3/);
 assert.match(o.lobbyResults({a:row('2'),b:row(''),c:row('')},names).error,/came first/);
 assert.equal(o.matchPoints({placement:[10,6],kill:1},2,4,1),9);
 assert.equal(o.matchPoints({placement:[10,6],kill:1},5,4,0),4);
});
test('teams go through by rank, only when they played, and a tied cut is named',()=>{
 const r=(id,rank,played=1)=>({registration_id:id,rank,played});
 const stage={groups:[{name:'Group A',standings:[r('a',1),r('b',2),r('c',2)]},{name:'Group B',standings:[r('d',1),r('e',2,0)]}]};
 assert.deepEqual(plain(o.qualifiers(stage,2)),['a','b','d']);
 assert.deepEqual(plain(o.tiedCuts(stage,2)),['Group A']);assert.deepEqual(plain(o.tiedCuts(stage,1)),[]);
});
test('pasted teams: comma or sheet columns, and names with commas or numbers survive',()=>{
 assert.deepEqual(plain(o.parseTeamLines('Alpha, 9876543210\nBravo\t+91 98765 43210\n\nTeam 12345, X\r\nSolo,')).map((t)=>[t.name,t.phone]),
  [['Alpha','9876543210'],['Bravo','+91 98765 43210'],['Team 12345, X',''],['Solo','']]);
});
test('only https links are opened',()=>{
 assert.equal(o.safeLink('https://a.b/c'),'https://a.b/c');
 for(const bad of ['http://a.b','javascript:alert(1)','https://a b','',null]) assert.equal(o.safeLink(bad),null);
});
test('the next step follows the tournament from draft to paid prizes',()=>{
 const event={status:'published',format:'points_table',start_at:new Date(2026,9,2).toISOString()};
 const d=(v={})=>({event:{...event,...v.event},registrations:v.registrations||[],matches:v.matches||[],stages:v.stages||[],standings:[],winners:v.winners||[],disputes:v.disputes||[],platform:v.platform||{fee:0,paid:0,due:0}});
 const team=(status='confirmed')=>({status,payment_status:'pending'});
 assert.equal(o.hostNextStep(d({event:{status:'draft'}}),now).action,'publish');
 assert.match(o.hostNextStep(d({event:{status:'draft'},platform:{fee:299,paid:0,due:299}}),now).hint,/platform fee/);
 assert.equal(o.hostNextStep(d({winners:[{prize:{},prize_paid_at:null}],disputes:[{status:'open'}]}),now).tab,'disputes');
 assert.equal(o.hostNextStep(d(),now).tab,'updates');
 assert.match(o.hostNextStep(d({registrations:[team('pending')]}),now).title,/1 team is waiting/);
 assert.equal(o.hostNextStep(d({registrations:[team(),team()]}),now).action,'Draw groups');
 const stage=(results_at,group_count=1)=>({name:'Finals',group_count,groups:[{lobbies:[{results_at}]}]});
 assert.match(o.hostNextStep(d({stages:[stage(null)]}),now).title,/1 match to play/);
 assert.equal(o.hostNextStep(d({stages:[stage('x')]}),now).action,'Publish results');
 assert.equal(o.hostNextStep(d({stages:[stage('x',2)]}),now).action,'Next stage');
 assert.match(o.hostNextStep(d({matches:[{disputes:[{}],winner_team_id:null}],event:{format:'single_elimination'}}),now).title,/needs your decision/);
 assert.match(o.hostNextStep(d({winners:[{prize:{},prize_paid_at:null}]}),now).title,/1 prize to pay/);
 assert.equal(o.hostNextStep(d({winners:[{prize:{},prize_paid_at:'x'}]}),now).title,'All done');
});
test('the run sheet has exactly one open step until the prizes are paid',()=>{
 const states=(v={})=>o.runSheet({event:{status:'published',format:'points_table',capacity_team:20,prize_breakdown:[{rank:1}],...v.event},registrations:v.registrations||[],matches:[],stages:v.stages||[],standings:[],winners:v.winners||[],disputes:[],platform:{due:0}}).map((s)=>`${s.id}:${s.state}`).join(' ');
 const stage=(results_at)=>[{groups:[{lobbies:[{results_at}]}]}];
 assert.equal(states({event:{status:'draft'}}),'publish:now entries:later matches:later results:later prizes:later');
 assert.equal(states(),'publish:done entries:now matches:later results:later prizes:later');
 assert.equal(states({stages:stage(null)}),'publish:done entries:done matches:now results:later prizes:later');
 assert.equal(states({stages:stage('x')}),'publish:done entries:done matches:done results:now prizes:later');
 assert.equal(states({stages:stage('x'),winners:[{prize:{},prize_paid_at:null}]}),'publish:done entries:done matches:done results:done prizes:now');
 assert.equal(states({stages:stage('x'),winners:[{prize:{},prize_paid_at:'x'}]}),'publish:done entries:done matches:done results:done prizes:done');
 assert.equal(states({event:{status:'canceled'}}).includes('now'),false);
});
test('the platform fee follows the size and the kind of entry',()=>{
 const rules={platform_fees:[{teams:16,free:0,paid:499},{teams:32,free:299,paid:999},{teams:512,free:1999,paid:6999}]};
 assert.equal(o.platformFee(rules,16,false),0);assert.equal(o.platformFee(rules,17,true),999);assert.equal(o.platformFee(rules,900,false),1999);
});
test('the UPI link carries the account of the college and nothing breaks out of it',()=>{
 assert.equal(o.upiLink({name:'A & B College',upi:'fees@bank'},250,'Owls 1A2B'),'upi://pay?pa=fees%40bank&pn=A%20%26%20B%20College&am=250.00&cu=INR&tn=Owls%201A2B');
});

test('the end and the entry deadline follow the start',()=>{
  const at=(text)=>new Date(`2026-12-${text}:00`), now=at('25T17:00');
  const show=(s)=>[s.end,s.deadline].map((d)=>d.getTime());
  const first=setup.movedSchedule(at('25T19:10'),null,{end:null,deadline:null},now);
  assert.deepEqual(show(first),[at('26T00:10'),at('25T18:10')].map(Number));
  // moved six days: both move too, also when the host set them
  assert.deepEqual(show(setup.movedSchedule(at('31T19:10'),at('25T19:10'),first,now)),[at('31T19:10').getTime()+5*3600e3,at('31T18:10').getTime()]);
  assert.deepEqual(show(setup.movedSchedule(at('31T19:10'),at('25T19:10'),{end:at('25T22:00'),deadline:at('24T12:00')},now)),[at('31T22:00'),at('30T12:00')].map(Number));
  // a deadline that would be over already is suggested again
  assert.deepEqual(show(setup.movedSchedule(at('25T20:00'),at('31T19:00'),{end:at('31T22:00'),deadline:at('30T12:00')},now)),[at('25T23:00'),at('25T19:00')].map(Number));
});
