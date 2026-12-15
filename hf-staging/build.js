// Builds browser-held dataset CSVs from window.__inbox and commits datasets to Hugging Face.
(function(){
const SN={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',PR:'Puerto Rico',GU:'Guam',VI:'U.S. Virgin Islands',AS:'American Samoa',MP:'Northern Mariana Islands',US:'United States'};
const page=st=>(st in SN && st.length===2 && !['PR','GU','VI','AS','MP','US'].includes(st))?'https://loanrates.fyi/mortgage-rates/'+SN[st].toLowerCase().replace(/ /g,'-'):(st==='US'?'https://loanrates.fyi/report':'');
function parseCSV(t){const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!=='\r')f+=c}if(f||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.length>1)}
const esc=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const toCSV=(h,rows)=>[h.join(',')].concat(rows.map(r=>r.map(esc).join(','))).join('\n')+'\n';
const sec=(t,name)=>{const i=t.indexOf('@@'+name+'\n');if(i<0)return null;const s=i+name.length+3;const j=t.indexOf('\n@@',s);return t.slice(s,j<0?undefined:j)};
const I=window.__inbox, OUT={};
// FHFA
{const num=s=>+String(s).replace(/[$, ]/g,'');
 const load=y=>{const R=parseCSV(sec(I.fhfa,y));const h=R[0].map(s=>s.replace(/\s+/g,' ').trim());const ix=n=>h.findIndex(x=>x.toLowerCase().startsWith(n));const m={};for(const r of R.slice(1)){const f=r[ix('fips state')].padStart(2,'0')+r[ix('fips county')].padStart(3,'0');m[f]={st:r[ix('state')],name:r[ix('county name')],cbsa:r[ix('cbsa')],u:[ix('one-unit'),ix('two-unit'),ix('three-unit'),ix('four-unit')].map(k=>num(r[k]))}}return m};
 const a=load('2027'),b=load('2026');const rows=[];
 for(const f of Object.keys(a).sort()){const x=a[f],p=b[f];const ch=p?x.u[0]-p.u[0]:'';rows.push([x.st,SN[x.st]||'',f,x.name,x.cbsa==='99999'?'':x.cbsa,...x.u,p?p.u[0]:'',ch,p?(100*ch/p.u[0]).toFixed(1):'',x.u[0]>855400?'yes':'no',page(x.st)])}
 OUT['us-conforming-loan-limits-by-county-2027']={'conforming_loan_limits_by_county_2027.csv':toCSV(['state','state_name','county_fips','county_name','cbsa','one_unit_limit_2027','two_unit_limit_2027','three_unit_limit_2027','four_unit_limit_2027','one_unit_limit_2026','one_unit_change_usd','one_unit_change_pct','high_cost_area','loanrates_page'],rows)};}
// NY Fed state history
{const L=I.nyfed.split('\n');const S={};let sh=null;for(const l of L){if(l.startsWith('#')){sh=l.slice(1).split(' ')[0];S[sh]={};continue}if(!l.trim()||!sh)continue;const p=l.replace(/,$/,'').split(',');S[sh][p[0]==='allUS'||p[0]==='allus'?'US':p[0]]=p.slice(1)}
 const sts=Object.keys(S.total).sort((x,y)=>x==='US'?1:y==='US'?-1:x<y?-1:1);const r1=[],r2=[];
 for(const s of sts)for(let k=0;k<23;k++){const y=2003+k,g=n=>(S[n][s]||[])[k]??'';r1.push([s,SN[s]||s,y,g('auto'),g('creditcard'),g('mortgage'),g('studentloan'),g('total'),page(s)]);r2.push([s,SN[s]||s,y,g('auto_delinq'),g('creditcard_delinq'),g('mortgage_delinq'),g('studentloan_delinq'),page(s)])}
 OUT['us-household-debt-per-person-by-state-2003-2025']={'debt_per_person_by_state_2003_2025.csv':toCSV(['state','state_name','year','auto_loan_usd','credit_card_usd','mortgage_usd','student_loan_usd','total_debt_usd','loanrates_page'],r1)};
 OUT['us-debt-delinquency-by-state-2003-2025']={'debt_90plus_delinquent_by_state_2003_2025.csv':toCSV(['state','state_name','year','auto_loan_90plus_pct','credit_card_90plus_pct','mortgage_90plus_pct','student_loan_90plus_pct','loanrates_page'],r2)};}
// CFPB
{const o={};for(const n of ['complaints_by_company.csv','complaints_by_state.csv','complaints_by_issue.csv','company_responses.csv'])o[n]=sec(I.cfpb,n).trim()+'\n';OUT['us-lender-complaints-cfpb-2025']=o;}
// HPI
{const R=parseCSV(sec(I.hpi,'hpi'));const h=R[0];OUT['us-house-price-index-by-state-1991-2026']={'house_price_index_by_state_quarterly.csv':toCSV(['state','state_name',...h.slice(1),'loanrates_page'],R.slice(1).map(r=>[r[0],SN[r[0]]||r[0],...r.slice(1),page(r[0])]))};}
// NY Fed national quarterly
{const rows=sec(I.nyq,'nyq').trim().split('\n').map(l=>l.split(','));OUT['us-household-debt-and-delinquency-quarterly-2003-2026']={'household_debt_and_delinquency_quarterly.csv':toCSV(['quarter','mortgage_trillion_usd','home_equity_revolving_trillion_usd','auto_loan_trillion_usd','credit_card_trillion_usd','student_loan_trillion_usd','other_trillion_usd','total_trillion_usd','mortgage_90plus_pct','home_equity_revolving_90plus_pct','auto_loan_90plus_pct','credit_card_90plus_pct','student_loan_90plus_pct','other_90plus_pct','all_debt_90plus_pct'],rows)};}
window.__built=OUT;
const b64s=s=>btoa(unescape(encodeURIComponent(s)));
const b64b=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
window.__publish=async function(name,raw,summary){
  const files={...(OUT[name]||{})};
  const man=await (await fetch(raw+name+'/files.txt')).text();
  for(const f of man.trim().split('\n')){const r=await fetch(raw+name+'/'+f);if(!r.ok)throw new Error('fetch '+f+' '+r.status);files[f]=f.endsWith('.png')?{b:b64b(await r.arrayBuffer())}:await r.text()}
  const cr=await fetch('/api/repos/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'dataset',name,private:false})});
  const lines=[JSON.stringify({key:'header',value:{summary,description:''}})];
  for(const [p,c] of Object.entries(files))lines.push(JSON.stringify({key:'file',value:{path:p,content:typeof c==='string'?b64s(c):c.b,encoding:'base64'}}));
  const r=await fetch('/api/datasets/LoanRates/'+name+'/commit/main',{method:'POST',headers:{'Content-Type':'application/x-ndjson'},body:lines.join('\n')});
  return name+' create:'+cr.status+' commit:'+r.status+' files:'+Object.keys(files).join('|')+(r.ok?'':' '+(await r.text()).slice(0,200));
};
return Object.fromEntries(Object.entries(OUT).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([f,c])=>[f,c.length]))]));
})();
