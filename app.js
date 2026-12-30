const KEY='resof_v2',DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],PORTAL='https://www.andcollege.du.ac.in/smartprof/index.php';
const empty=()=>({courses:[],classes:[],resources:[],faculty:[],depts:[],societies:[],places:[],holidays:[],notices:[],socEvents:[],socWins:[],socLinks:[]});
let D=empty(),TOKEN='';
let admin=false,view='overview',F={};
const YEARS=['1st year','2nd year','3rd year','4th year'];
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
let P=null,PIN=null,swallow=false;try{P=JSON.parse(ls.get('resof_student')||'null')}catch(e){}
function setTheme(t){document.documentElement.dataset.theme=t;ls.set('resof_theme',t);window.rsLabels=()=>document.querySelectorAll('[data-theme-toggle]').forEach(b=>b.textContent=document.documentElement.dataset.theme=='dark'?'☀ Light theme':'☾ Dark theme');window.rsLabels()}
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api=async(m,p,b)=>{const r=await fetch(p,{method:m,headers:{'Content-Type':'application/json',...(TOKEN&&{Authorization:'Bearer '+TOKEN})},body:b&&JSON.stringify(b)});if(!r.ok)throw r.status;return r.json()};
async function load(){const j=await api('GET','/api/data'),ch=JSON.stringify(j)!=JSON.stringify(D);D=Object.assign(empty(),j);return ch}
async function save(){try{await api('PUT','/api/data',D)}catch(e){toast(e==401?'Session expired — please log in again':'Could not save to the server');try{await load()}catch(x){}render();if(e==401){TOKEN='';admin=false;gate('login')}}}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}
/* what each admin-editable list contains: [key,label,type] */
const S={
courses:['Course',[['name','Course / programme']]],
classes:['Class',[['course','Course','course'],['year','Year','year'],['subject','Subject'],['day','Day',DAYS],['start','Start time','time'],['end','End time','time'],['room','Room'],['teacher','Teacher']]],
resources:['Resource',[['title','Title'],['course','Course (blank = all)','course*'],['year','Year','year'],['type','Type',['Notes','Book','Question paper','Video','Website','Other']],['link','Link (https://…)'],['desc','Description','area']]],
faculty:['Faculty member',[['name','Name'],['role','Designation'],['dept','Department','dept'],['email','Email'],['office','Office / room'],['photo','Face photograph','media']]],
depts:['Department',[['name','Department name'],['tip','Department TIP','area']]],
societies:['Society',[['name','Society name'],['desc','Description','area']]],
places:['Location',[['name','Location name'],['info','Description (floor, directions, details)','area'],['media','Pictures & videos','media']]],
notices:['Notice',[['title','Title'],['course','Course (blank = all)','course*'],['year','Year','year'],['date','Date','date'],['note','Details','area'],['media','Workshop image / pictures (optional)','media'],['important','Administrative notice','check']]],
holidays:['Date',[['date','Date','date'],['title','Title'],['note','Note']]]};
const opts=(a,v,b)=>['<option value="">'+(b||'— select —')+'</option>'].concat(a.map(x=>`<option ${x==v?'selected':''}>${esc(x)}</option>`)).join('');
function openForm(k,id,extra){const [t,fs]=S[k],it=D[k].find(x=>x.id==id)||{};
 const inp=([n,l,ty])=>{const v=it[n]??'',full=ty=='area'||ty=='media'||ty=='check'||n=='name'||n=='title'?' full':'';let h;
  if(ty=='media')h=`<textarea name="${n}" rows="3" placeholder="One link per line (image, mp4 or YouTube), or use Upload">${esc(v)}</textarea><label class="button subtle up-btn">⬆ Upload photo / video<input type="file" accept="image/*,video/*" multiple hidden data-up="${n}"></label><small class="up-note"></small>`;
  else if(ty=='check')h=`<label class="chk"><input type="checkbox" name="${n}" ${v?'checked':''}> Important notice for ALL students (highlighted)</label>`;
  else if(ty=='time')h=timeField(n,v);
  else if(ty=='soc')h=`<select name="${n}">${opts(D.societies.map(c=>c.name),v)}</select>`;
  else if(ty=='area')h=`<textarea name="${n}">${esc(v)}</textarea>`;
  else if(ty=='course'||ty=='course*')h=`<select name="${n}">${opts(D.courses.map(c=>c.name),v,ty=='course*'?'All courses':'')}</select>`;
  else if(ty=='year')h=`<select name="${n}">${opts(YEARS,v,'All years')}</select>`;
  else if(ty=='dept')h=`<select name="${n}">${opts(D.depts.map(c=>c.name),v)}</select>`;
  else if(Array.isArray(ty))h=`<select name="${n}">${opts(ty,v)}</select>`;
  else h=`<input name="${n}" type="${ty||'text'}" value="${esc(v)}">`;
  return `<div class="field${full}"><label>${l}</label>${h}</div>`};
 $('#modalRoot').innerHTML=`<div class="modal-backdrop"><form class="modal" id="mf"><div class="modal-head"><h2>${id?'Edit':'Add'} ${t.toLowerCase()}</h2><button type="button" class="modal-close" data-x>×</button></div><div class="form-grid">${fs.map(inp).join('')}</div><div class="modal-actions"><button type="button" class="button subtle" data-x>Cancel</button><button class="button primary">Save</button></div></form></div>`;
 $('#mf').onsubmit=e=>{e.preventDefault();const o=Object.assign(Object.fromEntries(new FormData(e.target)),extra||{});fs.forEach(f=>{if(f[2]=='check')o[f[0]]=e.target.elements[f[0]].checked});
  if(!o[fs[0][0]].trim())return toast('Please fill in the '+fs[0][1].toLowerCase());
  if(id)Object.assign(it,o);else D[k].push({id:Date.now()+''+Math.random().toString(36).slice(2,5),...o});
  save();$('#modalRoot').innerHTML='';render();toast('Saved — visible on the student side')}}
const acts=(k,id)=>admin?`<div class="faculty-actions"><button data-e="${k}:${id}">Edit</button><button class="delete-btn" data-d="${k}:${id}">Delete</button></div>`:'';
const add=(k,l)=>admin?`<button class="button primary" data-add="${k}">＋ ${l}</button>`:'';
const none=m=>`<div class="panel empty-state">${m}</div>`;
const match=(q,...a)=>!q||a.join(' ').toLowerCase().includes(q.toLowerCase());
const head=(e,h,s,btns='')=>`<div class="page-heading"><div><p class="eyebrow">${e}</p><h1>${h}</h1><p class="subhead">${s}</p></div><div class="button-row">${btns}</div></div>`;
const sel=(f,all,vals)=>`<select data-f="${f}"><option value="">${all}</option>${vals.map(v=>`<option ${F[f]==v?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
const search=(f,p)=>`<div class="search-wrap wide"><span>⌕</span><input data-f="${f}" value="${esc(F[f]||'')}" placeholder="${p}"></div>`;
const hdate=d=>{const x=new Date(d+'T00:00');return isNaN(x)?['–','']:[x.getDate(),x.toLocaleString('en',{month:'short'})]};
const cn=()=>D.courses.map(c=>c.name);
const stu=()=>!admin&&P;
/* what shows for the current visitor: a student sees only their own course + year (blank = everyone); admin can filter */
const mine=x=>stu()?((!x.course||x.course==P.course)&&(!x.year||x.year==P.year)):((!F.course||x.course==F.course)&&(!F.year||!x.year||x.year==F.year));
const noticesPanel=()=>{const n=D.notices.filter(mine).sort((a,b)=>(b.date||'')>(a.date||'')?1:-1);
 return `<article class="panel" style="margin-bottom:18px"><div class="panel-heading"><div><p class="eyebrow">${stu()?'FOR YOUR COURSE & YEAR':'ALL NOTICES'}</p><h2>Notices</h2></div></div><div class="holiday-list">${n.map(x=>`<div class="holiday-row"><div style="flex:1"><b>${esc(x.title)}</b><p class="pre">${esc(x.note)}</p><p>${esc([x.course||'All courses',x.year||'All years',x.date].filter(Boolean).join(' · '))}</p></div>${acts('notices',x.id)}</div>`).join('')||'<div class="empty-state">No notices yet.</div>'}</div></article>`};
/* views: V = page shell, L = the filterable list part */
const V={
overview(){const st=[['mint','▦',stu()?'Classes this week':'Courses',stu()?D.classes.filter(mine).length:D.courses.length,'academics'],['peach','▤','Study resources',D.resources.filter(mine).length,'library'],['lilac','♧','Faculty profiles',D.faculty.length,'faculties'],['butter','✿','Societies',D.societies.length,'societies']];
 return head(stu()?esc(P.course)+' · '+esc(P.year):'YOUR COLLEGE COMPANION',stu()?'Hi '+esc(P.name.split(' ')[0])+', <em>here’s your campus.</em>':'Campus life, <em>made simpler.</em>',stu()?'Your timetable, resources and notices for '+esc(P.course)+', '+esc(P.year)+'.':'Find your classes, discover learning resources, and get to know your campus.',add('notices','Add notice'))+
 `<div class="quick-stats">${st.map(s=>`<button class="stat-card ${s[0]}" data-go="${s[4]}"><span class="stat-icon">${s[1]}</span><span class="stat-number">${s[3]}</span><span class="stat-caption">${s[2]}</span><span class="stat-arrow">↗</span></button>`).join('')}</div>
 <div class="content-grid"><article class="panel"><div class="panel-heading"><div><p class="eyebrow">STAY ON TRACK</p><h2>Today's classes</h2></div><button class="text-link" data-go="academics">View timetable ↗</button></div><div class="schedule-list" id="list"></div></article>
 ${noticeTitles()}</div>
 <article class="panel portal-card portal-wide"><div class="portal-icon">↗</div><p class="eyebrow">OFFICIAL STUDENT SERVICES</p><h2>Need your personal college details?</h2><p>Use the official ANDC student portal for your individual academic and account information.</p><a class="button dark" href="${PORTAL}" target="_blank" rel="noopener">Open college portal ↗</a></article><div class="footer-note">A student-built campus guide · Resof is an independent project, not an official ANDC service.</div>`},
academics(){const dated=[...D.holidays].sort((a,b)=>a.date>b.date?1:-1);
 return head('PLAN YOUR STUDY WEEK','Academic <em>planner.</em>','Browse the timetable by course and keep track of class dates and holidays.',add('classes','Add class')+add('holidays','Add holiday / date'))+
 `<div class="filter-bar">${stu()?`<span class="map-chip">${esc(P.course)} · ${esc(P.year)}</span>`:`<label>Course / programme ${sel('course','All courses',cn())}</label><label>Year ${sel('year','All years',YEARS)}</label>`}</div><div id="list"></div>
 <div class="panel holidays-panel"><div class="panel-heading"><div><p class="eyebrow">IMPORTANT DATES</p><h2>Holidays & notices</h2></div></div><div class="holiday-list">${dated.map(h=>{const [d,m]=hdate(h.date);return `<div class="holiday-row"><div class="date-badge"><b>${d}</b><span>${m}</span></div><div style="flex:1"><b>${esc(h.title)}</b><p>${esc(h.note)}</p></div>${acts('holidays',h.id)}</div>`}).join('')||'<div class="empty-state">No dates added yet.</div>'}</div></div>`},
map(){return head('GET TO KNOW YOUR CAMPUS','Find your <em>place.</em>','Browse the campus map and the list of locations.',add('places','Add location')+(admin?`<button class="button dark" data-pin="new">⌖ Add pin on map</button>`:''))+
 `<div class="map-layout"><div class="panel map-panel"><div class="map-topline"><span class="map-chip">CAMPUS MAP</span><span class="map-hint">GF = ground floor · FF = first floor · SF = second floor</span></div>${admin?'<div class="pin-banner" id="pinBanner"></div>':''}<div class="map-wrap" id="mapWrap"><img class="map-img" alt="ANDC campus map" src="campus-map.png" draggable="false"><div id="pins"></div></div></div>
 <aside class="panel location-panel"><div class="panel-heading"><div><p class="eyebrow">LOCATION DIRECTORY</p><h2>Campus places</h2></div><span class="count-pill">${D.places.length}</span></div>${search('q','Search locations…')}<div id="list" class="location-list"></div></aside></div>`},
library(){return head('NOTES, BOOKS & LINKS','Resource <em>library.</em>','A growing collection of study material, organised by course.',add('resources','Add resource'))+
 `<div class="library-toolbar">${search('q','Search title, subject or course…')}${stu()?'':sel('course','All courses',cn())+sel('year','All years',YEARS)}${sel('type','All types',S.resources[1].find(f=>f[0]=='type')[2])}</div><div class="resource-grid" id="list"></div>`},
faculties(){return head('MEET THE PEOPLE WHO TEACH','Our <em>faculties.</em>','Faculty details, plus a tip from each department.',add('faculty','Add faculty')+add('depts','Add department'))+
 `<h3 class="sub-h">Department TIPs</h3><div class="tip-grid">${D.depts.map(d=>`<div class="tip-card"><span class="department-tag">${esc(d.name)}</span><p>${esc(d.tip)||'<i>No tip added yet.</i>'}</p>${acts('depts',d.id)}</div>`).join('')||none('No departments yet.'+(admin?' Use “Add department” to create one and write its TIP.':''))}</div>
 <h3 class="sub-h">Faculty directory</h3><div class="faculty-toolbar">${search('q','Search name, department or designation…')}${sel('dept','All departments',D.depts.map(d=>d.name))}</div><div class="faculty-grid" id="list"></div>`},
societies(){return head('CLUBS & COMMUNITIES','College <em>societies.</em>','Everything happening outside the classroom.',add('societies','Add society'))+`<div class="faculty-grid" id="list"></div>`},
manage(){const b=(k,l)=>`<article class="panel manage-card"><h2>${l}</h2><p>${D[k].length} saved</p><button class="button subtle" data-add="${k}">＋ Add</button></article>`;
 return head('ADMIN TOOLS','Manage <em>Resof.</em>','')+
 `
 <div class="manage-grid">${b('courses','Courses')}<article class="panel manage-card"><h2>Backup & restore</h2><p>Download everything as a file, or restore one.</p><div class="button-row"><button class="button dark" id="exp">Export backup</button><label class="button subtle file-button">Import<input type="file" id="imp" accept=".json" hidden></label></div></article></div>
 <h3 class="sub-h" style="margin-top:22px">Courses</h3><div class="faculty-grid">${D.courses.map(c=>`<div class="faculty-card"><b>${esc(c.name)}</b>${acts('courses',c.id)}</div>`).join('')||none('No courses yet. Add courses first — classes and resources pick from this list.')}</div>`}};
const L={
overview(){const d=DAYS[(new Date().getDay()+6)%7],r=D.classes.filter(c=>c.day==d&&mine(c)).sort((a,b)=>a.start>b.start?1:-1);
 $('#list').innerHTML=r.map(c=>`<div class="schedule-row"><div class="schedule-time">${t12(c.start)}<br>${t12(c.end)}</div><div class="schedule-bar"></div><div><div class="schedule-title">${esc(c.subject)}</div><div class="schedule-meta">${esc(c.course)} · ${esc(c.room)}</div></div><span class="tag">${esc(c.teacher)}</span></div>`).join('')||'<div class="empty-state">No classes listed for today.</div>'},
academics(){const r=D.classes.filter(mine);
 $('#list').innerHTML=r.length?`<div class="timetable-wrap"><table class="timetable"><tr><th>Day</th><th>Classes</th></tr>${DAYS.map(d=>{const x=r.filter(c=>c.day==d).sort((a,b)=>a.start>b.start?1:-1);return x.length?`<tr><td><b>${d}</b></td><td style="display:flex;gap:8px;flex-wrap:wrap">${x.map(c=>`<div class="class-block"><b>${esc(c.subject)}</b><span>${t12(c.start)}–${t12(c.end)} · ${esc(c.room)}</span><span>${esc(c.course)}${c.year?' · '+esc(c.year):''} · ${esc(c.teacher)}</span>${acts('classes',c.id)}</div>`).join('')}</td></tr>`:''}).join('')}</table></div>`:none(stu()?'No classes added for your course and year yet.':'No classes added yet.')},
map(){const r=D.places.filter(p=>match(F.q,p.name,p.info)),pinned=p=>p.x!=null&&p.y!=null;
 $('#list').innerHTML=r.map(p=>`<div class="location-item${F.sel==p.id?' selected':''}" data-sel="${p.id}"><span class="loc-dot">⌖</span><div style="flex:1"><b>${esc(p.name)}</b><small class="pre">${esc(p.info)}</small>${admin?`<div class="faculty-actions"><button data-pin="${p.id}">${pinned(p)?'Move pin':'Place pin'}</button>${pinned(p)?`<button data-pin="rm:${p.id}">Remove pin</button>`:''}<button data-e="places:${p.id}">Edit</button><button class="delete-btn" data-d="places:${p.id}">Delete</button></div>`:''}</div></div>`).join('')||'<div class="empty-state">No locations yet.</div>';
 $('#pins').innerHTML=r.filter(pinned).map(p=>`<button class="pin${F.sel==p.id?' on':''}${admin?' drag':''}" style="left:${p.x}%;top:${p.y}%" data-sel="${p.id}" data-id="${p.id}" aria-label="${esc(p.name)}"><svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20 12 32 12 32s12-12 12-20.3C24 5.2 18.6 0 12 0z"/><circle cx="12" cy="11.5" r="4.2"/></svg><span class="pin-tip">${esc(p.name)}</span></button>`).join('');
 $('#mapWrap').classList.toggle('placing',!!PIN);
 const b=$('#pinBanner');if(b)b.innerHTML=PIN?`<span>Click on the map to drop the pin${PIN.new?' for a new location':' for “'+esc((D.places.find(p=>p.id==PIN.id)||{}).name)+'”'}.</span><button class="button subtle" data-pin="cancel">Cancel</button>`:'<span>Admin: use “Add pin on map” or “Place pin”, then click the map. Drag any pin to move it.</span>'},
library(){const r=D.resources.filter(x=>match(F.q,x.title,x.course,x.desc)&&mine(x)&&(!F.type||x.type==F.type));
 $('#list').innerHTML=r.map(x=>`<div class="resource-card"><div class="resource-top"><span class="resource-icon mint">▤</span><span class="resource-type">${esc(x.type)}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.desc)}</p>${x.course?`<span class="resource-course">${esc(x.course)}${x.year?' · '+esc(x.year):''}</span>`:''}<div class="resource-actions">${/^https?:\/\//i.test(x.link)?`<a href="${esc(x.link)}" target="_blank" rel="noopener">Open ↗</a>`:''}</div>${acts('resources',x.id)}</div>`).join('')||none('No resources found.')},
faculties(){const r=D.faculty.filter(f=>match(F.q,f.name,f.dept,f.role)&&(!F.dept||f.dept==F.dept));
 $('#list').innerHTML=r.map(f=>`<div class="faculty-card"><div class="faculty-head">${photoFrame(f)}<div><h3>${esc(f.name)}</h3><div class="designation">${esc(f.role)}</div></div></div>${f.dept?`<span class="department-tag">${esc(f.dept)}</span>`:''}<div class="faculty-detail">${esc(f.email)}</div><div class="faculty-detail">${esc(f.office)}</div>${acts('faculty',f.id)}</div>`).join('')||none('No faculty added yet.')},
societies(){$('#list').innerHTML=D.societies.map(s=>`<div class="faculty-card soc-card" data-go="soc:${s.id}" style="cursor:pointer"><h3>${esc(s.name)}</h3><p class="faculty-detail pre">${esc(s.desc)||'<i>Description coming soon.</i>'}</p>${acts('societies',s.id)}</div>`).join('')||none('No societies listed yet.'+(admin?' Use “Add society”.':''))}};
const NAV=[['overview','⌂','Overview'],['notices','❖','Notices'],['academics','▦','Academics'],['holidays','☷','Holidays'],['map','⌖','Campus map & locations'],['library','▤','Resource library'],['faculties','♧','Faculties'],['societies','✿','Societies']];
let socOpen=false;   // is the Societies folder expanded in the sidebar?
function render(){if(view.startsWith('soc:'))socOpen=true;const n=NAV.concat(socOpen?D.societies.map(x=>['soc:'+x.id,'•',x.name,1]):[],admin?[['manage','⚙','Admin tools']]:[]);
 $('#nav').innerHTML=n.map(x=>`<button class="nav-item ${x[0]==view?'active':''}${x[3]?' sub':''}" data-go="${x[0]}"${x[0]=='societies'?' data-tree':''}><span>${x[1]}</span> ${x[3]?esc(x[2]):x[2]}${x[0]=='societies'?`<i class="chev${socOpen?' open':''}">›</i>`:''}</button>`).join('')+`<a class="nav-item" href="${PORTAL}" target="_blank" rel="noopener"><span>↗</span> College portal</a>`;
 $('#crumb').textContent=(n.find(x=>x[0]==view)||[])[2];if(view.startsWith('soc:')&&!D.societies.some(x=>'soc:'+x.id==view))view='societies';
 $('#content').innerHTML=(view.startsWith('soc:')?()=>socPage(view.slice(4)):V[view])();if(L[view])L[view]();
 $('#role').textContent=admin?'Admin':'Student';const w=$('#who');w.hidden=admin||!P;if(!w.hidden)w.innerHTML=`<i>${esc((P.name.trim()[0]||'?').toUpperCase())}</i><span><b>${esc(P.name)}</b><small>${esc(P.year)} · ${esc(P.course)}</small></span>`;$('#role').className='role-pill'+(admin?'':' stu');
 const e=$('#exp');if(e){e.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D,null,1)],{type:'application/json'}));a.download='resof-backup.json';a.click()};
  $('#imp').onchange=ev=>{const r=new FileReader();r.onload=()=>{try{D=Object.assign(empty(),JSON.parse(r.result));save();render();toast('Backup restored')}catch(x){toast('Not a valid backup file')}};r.readAsText(ev.target.files[0])}}}
function gate0(step){$('#gate').style.display='grid';
 $('#gate').innerHTML=step=='login'?`<form class="modal" id="lf"><h2>Admin login</h2><div class="form-grid" style="margin-top:18px"><div class="field full"><label>Username</label><input name="u" autocomplete="username"></div><div class="field full"><label>Password</label><input name="p" type="password" autocomplete="current-password"></div></div><div class="err" id="err"></div><div class="modal-actions"><button type="button" class="button subtle" data-gate="">Back</button><button class="button primary">Log in</button></div></form>`
 :`<div class="modal"><div class="brand-mark" style="margin:0 auto 14px">r.</div><h1 style="font-size:28px">Welcome to <em>Resof</em></h1><p class="subhead" style="margin:0 auto">Who is visiting today?</p><div class="pick"><button class="button primary" data-role="student">I'm a student</button><button class="button subtle" data-gate="login">I'm an admin</button></div></div>`;
 const f=$('#lf');if(f)f.onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(f));api('POST','/api/login',{u:o.u,p:o.p}).then(r=>{TOKEN=r.token;enter(true)}).catch(x=>$('#err').textContent=x==401?'Incorrect username or password.':x==429?'Too many attempts. Try again in a few minutes.':'Cannot reach the server. Start it with: node server.js')}}
function gate(step){if(step!='profile')return gate0(step);
 const inApp=$('#gate').style.display=='none';$('#gate').style.display='grid';
 $('#gate').innerHTML=`<form class="modal" id="pf"><h2>Tell us about you</h2><p class="subhead" style="margin-top:6px">Resof will show the timetable, resources and notices for your course and year.</p><div class="form-grid" style="margin-top:18px"><div class="field full"><label>Your name</label><input name="name" maxlength="40" autocomplete="name" value="${esc(P&&P.name)}"></div><div class="field full"><label>Course</label><select name="course">${opts(cn(),P&&P.course)}</select></div><div class="field full"><label>Year</label><select name="year">${opts(YEARS,P&&P.year)}</select></div></div><div class="err" id="err"></div><div class="modal-actions"><button type="button" class="button subtle" data-gate="${inApp?'close':''}">${inApp?'Cancel':'Back'}</button><button class="button primary">Continue</button></div></form>`;
 $('#pf').onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target)),name=o.name.trim();
  if(!name||!o.course||!o.year)return $('#err').textContent='Please enter your name and choose your course and year.';
  P={name,course:o.course,year:o.year};ls.set('resof_student',JSON.stringify(P));
  if(inApp){$('#gate').style.display='none';render()}else enter(false)}}
async function startStudent(){try{await load()}catch(e){toast('Cannot reach the server. Start it with: node server.js')}gate('profile')}
async function enter(a){admin=a;view='overview';F={};PIN=null;try{await load()}catch(e){toast('Cannot reach the server. Start it with: node server.js')}$('#gate').style.display='none';render()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-go],[data-add],[data-e],[data-d],[data-x],[data-role],[data-gate],[data-pin],[data-sel],[data-profile],[data-theme-toggle]');if(!t||swallow)return;const d=t.dataset;
 if('go'in d){if('tree'in d)socOpen=(view=='societies'||view.startsWith('soc:'))?!socOpen:true;view=d.go;F={};PIN=null;render()}else if('add'in d)openForm(d.add);else if('e'in d)openForm(...d.e.split(':'));
 else if('d'in d){const[k,id]=d.d.split(':');if(confirm('Delete this entry?')){D[k]=D[k].filter(x=>x.id!=id);if(k=='societies'){['socEvents','socWins','socLinks'].forEach(z=>D[z]=D[z].filter(x=>x.sid!=id));if(view=='soc:'+id)view='societies'}save();render();toast('Deleted')}}
 else if('x'in d)$('#modalRoot').innerHTML='';else if('role'in d)startStudent();
 else if('gate'in d){if(d.gate=='close')$('#gate').style.display='none';else gate(d.gate)}
 else if('pin'in d){const v=d.pin;if(v=='cancel')PIN=null;else if(v.startsWith('rm:')){const it=D.places.find(p=>p.id==v.slice(3));delete it.x;delete it.y;save();toast('Pin removed')}else{PIN=v=='new'?{new:1}:{id:v};toast('Click on the map to drop the pin')}render()}
 else if('sel'in d){F.sel=F.sel==d.sel?'':d.sel;L.map();const s=document.querySelector('.location-item.selected');if(s)s.scrollIntoView({block:'nearest'})}
 else if('profile'in d)gate('profile');
 else if('themeToggle'in d)setTheme(document.documentElement.dataset.theme=='dark'?'light':'dark')});
/* admin: drop a pin by clicking the map, drag pins to move them */
const mapXY=(e,r)=>[+Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100)).toFixed(2),+Math.min(100,Math.max(0,(e.clientY-r.top)/r.height*100)).toFixed(2)];
document.addEventListener('click',e=>{const w=PIN&&admin&&e.target.closest('#mapWrap');if(!w||e.target.closest('.pin'))return;
 const[x,y]=mapXY(e,w.getBoundingClientRect()),p=PIN;PIN=null;
 if(p.new){render();openForm('places',null,{x,y})}else{const it=D.places.find(q=>q.id==p.id);if(it){it.x=x;it.y=y;save();toast('Pin placed')}render()}});
document.addEventListener('pointerdown',e=>{const p=admin&&!PIN&&e.target.closest('.pin');if(!p)return;const w=$('#mapWrap'),id=p.dataset.id;let moved=false,xy;
 const mv=ev=>{moved=true;xy=mapXY(ev,w.getBoundingClientRect());p.style.left=xy[0]+'%';p.style.top=xy[1]+'%'};
 const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(!moved)return;const it=D.places.find(q=>q.id==id);if(it){it.x=xy[0];it.y=xy[1];save();toast('Pin moved')}swallow=true;setTimeout(()=>swallow=false,60)};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);e.preventDefault()});
document.addEventListener('input',e=>{const f=e.target.dataset.f;if(f){F[f]=e.target.value;L[view]&&L[view]()}});
$('#switch').onclick=()=>{if(TOKEN)api('POST','/api/logout').catch(()=>{});TOKEN='';admin=false;gate('')};
$('#today').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'});
setTheme(document.documentElement.dataset.theme||'light');gate('');
setInterval(async()=>{if(!admin&&$('#gate').style.display=='none'&&!$('#modalRoot').innerHTML){try{if(await load())render()}catch(e){}}},20000);


/* ===== Resof visual polish (added): login branding + page animations.
   Nothing above this line was changed; this block only adds on top. ===== */
(function () {
  var lastView = null, timer;

  /* 1. Logo + title on the start screen and on the admin login form */
  var gateEl = document.getElementById('gate');
  var addBrand = function () {
    lastView = null;                                   // after the start screen, the next page animates in
    var box = gateEl && gateEl.querySelector('.modal');
    if (!box || box.querySelector('.gate-brand')) return;
    var b = document.createElement('div');
    b.className = 'gate-brand';
    b.innerHTML = '<div class="brand-mark gate-logo">r.</div>' +
                  '<h1 class="gate-title"><em>Resof</em> - Smart College Resource Finder</h1>';
    box.insertBefore(b, box.firstChild);
    var tb = document.createElement('button'); tb.type = 'button'; tb.className = 'button subtle gate-theme'; tb.setAttribute('data-theme-toggle', ''); box.appendChild(tb); if (window.rsLabels) window.rsLabels();
  };
  if (gateEl) {
    new MutationObserver(addBrand).observe(gateEl, { childList: true });   // runs whenever the gate is redrawn
    addBrand();
  }

  /* 2. When the visitor opens a different section: stagger the blocks in, count the numbers up */
  var content = document.getElementById('content');
  var countUp = function () {
    document.querySelectorAll('#content .stat-number').forEach(function (el) {
      var to = parseInt(el.textContent, 10);
      if (!(to > 0)) return;
      var t0 = performance.now();
      var step = function (now) {
        var p = Math.min((now - t0) / 700, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    });
  };
  if (content) {
    new MutationObserver(function () {
      if (view === lastView) return;                   // same page redrawn (after a save, a search...): stay calm
      lastView = view;
      content.classList.remove('rs-in');
      void content.offsetWidth;                        // restart the animation
      ['', ' #list', ' .quick-stats', ' .tip-grid', ' .manage-grid'].forEach(function (sel) {
        document.querySelectorAll('#content' + sel + ' > *').forEach(function (el, i) {
          el.style.setProperty('--i', Math.min(i, 14));
        });
      });
      content.classList.add('rs-in');
      countUp();
      clearTimeout(timer);
      timer = setTimeout(function () { content.classList.remove('rs-in'); }, 1500);
    }).observe(content, { childList: true });
  }
})();


/* ===== Resof v3 additions: notices, holidays calendar, map cards, faculty photos, society sections, uploads ===== */
const mlist=s=>String(s||'').split('\n').map(x=>x.trim()).filter(x=>/^(https?:\/\/|\/uploads\/)/i.test(x));
const ytId=u=>(u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)||[])[1];
const isVid=u=>/\.(mp4|webm|ogg|mov)(\?|$)/i.test(u);
const gallery=s=>{const m=mlist(s);return m.length?`<div class="gallery">${m.map(u=>ytId(u)?`<iframe src="https://www.youtube.com/embed/${ytId(u)}" allowfullscreen loading="lazy" title="Video"></iframe>`:isVid(u)?`<video src="${esc(u)}" controls preload="metadata"></video>`:`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" loading="lazy"></a>`).join('')}</div>`:''};
function photoFrame(f){const p=mlist(f.photo).find(u=>!isVid(u)&&!ytId(u));return `<div class="faculty-photo">${p?`<img src="${esc(p)}" alt="${esc(f.name)}" loading="lazy">`:`<span>${esc((f.name||'?').replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i,'').split(' ').map(w=>w[0]).slice(0,2).join(''))}</span>`}</div>`}

/* --- Notices --- */
const nmine=x=>x.important||mine(x);
const nsort=a=>[...a].sort((x,y)=>(!!y.important-!!x.important)||((y.date||'')>(x.date||'')?1:-1));
function noticeTitles(){const n=nsort(D.notices.filter(nmine)).slice(0,6);
 return `<article class="panel"><div class="panel-heading"><div><p class="eyebrow">${stu()?'FOR YOU':'LATEST'}</p><h2>Notices</h2></div><button class="text-link" data-go="notices">All notices ↗</button></div><div class="notice-titles">${n.map(x=>`<button class="nt${x.important?' imp':''}" data-go="notices"><span class="nt-dot"></span><b>${esc(x.title)}</b>${x.important?'<em>Important</em>':''}</button>`).join('')||'<div class="empty-state">No notices yet.</div>'}</div></article>`}
V.notices=()=>head('LATEST UPDATES','College <em>notices.</em>','Announcements from the college. Important notices for all students are highlighted.',add('notices','Add notice'))+'<div id="list" class="notice-list"></div>';
L.notices=()=>{$('#list').innerHTML=nsort(D.notices.filter(nmine)).map(x=>`<article class="notice-card${x.important?' imp':''}"><div class="notice-top">${x.important?'<span class="imp-badge">Important · for all students</span>':'<span></span>'}<span class="notice-date">${esc(x.date)}</span></div><h3>${esc(x.title)}</h3><p class="pre">${esc(x.note)}</p>${gallery(x.media)}<p class="notice-meta">${x.important?'Everyone':esc((x.course||'All courses')+' · '+(x.year||'All years'))}</p>${acts('notices',x.id)}</article>`).join('')||none('No notices yet.')};

/* --- Holidays calendar --- */
V.holidays=()=>{const n=new Date(),pad=v=>String(v).padStart(2,'0'),k=F.cal||(F.cal=n.getFullYear()+'-'+pad(n.getMonth()+1)),[y,m]=k.split('-').map(Number),
 first=(new Date(y,m-1,1).getDay()+6)%7,days=new Date(y,m,0).getDate(),today=n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate()),
 hs=D.holidays.filter(h=>(h.date||'').startsWith(k)).sort((a,b)=>a.date>b.date?1:-1),mn=new Date(y,m-1,1);
 let cells=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="cal-h">${d}</div>`).join('')+'<div></div>'.repeat(first);
 for(let i=1;i<=days;i++){const ds=`${k}-${pad(i)}`,h=hs.filter(x=>x.date==ds);cells+=`<div class="cal-d${h.length?' hol':''}${(first+i-1)%7==6?' sun':''}${ds==today?' today':''}"${h.length?` title="${esc(h.map(x=>x.title).join(', '))}"`:''}><b>${i}</b>${h.map(x=>`<small>${esc(x.title)}</small>`).join('')}</div>`}
 return head('DATES TO REMEMBER','College <em>holidays.</em>','Every date of the month is shown. Holidays are highlighted.',add('holidays','Add holiday'))+
 `<div class="panel"><div class="cal-nav"><button class="button subtle" data-cal="-1">‹ Prev</button><h2>${mn.toLocaleString('en',{month:'long',year:'numeric'})}</h2><button class="button subtle" data-cal="1">Next ›</button><button class="button subtle" data-cal="0">Today</button></div><div class="cal-grid">${cells}</div><p class="cal-legend"><span><i class="lg hol"></i>Holiday</span><span><i class="lg sun"></i>Sunday</span><span><i class="lg today"></i>Today</span></p></div>
 <div class="panel" style="margin-top:18px"><div class="panel-heading"><div><p class="eyebrow">THIS MONTH</p><h2>Holidays in ${mn.toLocaleString('en',{month:'long'})}</h2></div></div><div class="holiday-list">${hs.map(h=>{const[d,mo]=hdate(h.date);return `<div class="holiday-row"><div class="date-badge"><b>${d}</b><span>${mo}</span></div><div style="flex:1"><b>${esc(h.title)}</b><p>${esc(h.note)}</p></div>${acts('holidays',h.id)}</div>`}).join('')||'<div class="empty-state">No holidays this month.</div>'}</div></div>`};

/* --- Map: a pin opens a pop-up card over a blurred background --- */
function openPlace(id){const p=D.places.find(q=>q.id==id);if(!p)return;
 $('#modalRoot').innerHTML=`<div class="modal-backdrop place-bd"><div class="modal place-modal" role="dialog" aria-modal="true" aria-label="${esc(p.name)}"><div class="modal-head"><div><span class="map-chip">LOCATION</span><h2>${esc(p.name)}</h2></div><button type="button" class="modal-close" data-x aria-label="Close">×</button></div><p class="pre place-info">${esc(p.info)||'<i>No description added yet.</i>'}</p>${gallery(p.media)}${admin?`<div class="modal-actions"><button type="button" class="button subtle" data-e="places:${p.id}">Edit details &amp; media</button></div>`:''}</div></div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-go],[data-add],[data-e],[data-d],[data-x],[data-role],[data-gate],[data-pin],[data-sel],[data-profile],[data-theme-toggle]');
 if(t&&'sel'in t.dataset&&!swallow&&!PIN&&$('#mapWrap')){F.sel=t.dataset.sel;L.map();openPlace(F.sel)}
 else if(e.target.classList.contains('place-bd'))$('#modalRoot').innerHTML=''});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&$('#modalRoot .place-bd'))$('#modalRoot').innerHTML=''});

/* --- Societies: events & workshops / achievements / social media --- */
const PL={Instagram:['#d6366f','<rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="16.8" cy="7.2" r="1.1" fill="#fff"/>'],
LinkedIn:['#0a66c2','<rect x="5" y="9.5" width="3" height="9" fill="#fff"/><circle cx="6.5" cy="6.3" r="1.8" fill="#fff"/><path d="M10.5 9.5h2.9v1.3c.5-.9 1.5-1.5 2.9-1.5 2.6 0 3.2 1.7 3.2 4v5.2h-3v-4.6c0-1.1-.1-2-1.3-2s-1.7.9-1.7 2v4.6h-3z" fill="#fff"/>'],
Facebook:['#1877f2','<path d="M13.4 20v-6.6h2.2l.4-2.6h-2.6V9.2c0-.8.3-1.3 1.4-1.3H16V5.6c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5v1.8H8.4v2.6h2.2V20z" fill="#fff"/>'],
Twitter:['#111','<path d="M5.5 5.5l13 13M18.5 5.5l-13 13" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'],
Others:['#6b7a72','<circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M5 12h14M12 5c2.5 2.5 2.5 11.5 0 14M12 5c-2.5 2.5-2.5 11.5 0 14" fill="none" stroke="#fff" stroke-width="1.5"/>']};
S.socWins=['Achievement',[['media','Pictures & videos','media']]];
S.socEvents=['Event / workshop',[['media','Pictures & videos','media']]];
S.socLinks=['Social media handle',[['url','Profile link (https://…)'],['platform','Platform',Object.keys(PL)],['username','Username shown (blank = taken from the link)']]];
function platOf(s){if(PL[s.platform])return s.platform;let h='';try{h=new URL(s.url).hostname}catch(e){}return /instagram/.test(h)?'Instagram':/linkedin/.test(h)?'LinkedIn':/facebook|fb\.com/.test(h)?'Facebook':/(^|\.)x\.com$|twitter/.test(h)?'Twitter':'Others'}
function uname(s){if(s.username)return s.username.replace(/^@/,'');try{const u=new URL(s.url);return u.pathname.split('/').filter(Boolean).pop()||u.hostname}catch(e){return s.url||''}}
function socChip(s){const p=platOf(s),u=uname(s),inner=`<span class="soc-ico" style="background:${PL[p][0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${PL[p][1]}</svg></span><span class="soc-txt"><b>${p=='Others'?'Website / other':p}</b><small>${esc(u)}</small></span>`;
 return `<div class="soc-chipwrap">${/^https?:\/\//i.test(s.url||'')?`<a class="soc-chip" href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="${p}: ${esc(u)}">${inner}</a>`:`<span class="soc-chip">${inner}</span>`}${acts('socLinks',s.id)}</div>`}
/* --- One page per society: Achievements, then Events & workshops, then Social media (media only; description lives on the Societies page) --- */
function socPage(id){const s=D.societies.find(x=>x.id==id);if(!s)return none('This society no longer exists.');
 const of=k=>D[k].filter(x=>x.sid==id).reverse();   // newest entry first
 const zone=(k,eyebrow,title,lbl,body)=>`<section class="soc-block" id="zone-${k}"><div class="soc-head"><div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></div>${admin?`<button class="button primary" data-addsoc="${k}:${id}">＋ ${lbl}</button>`:''}</div>${body}</section>`;
 const media=k=>{const it=of(k);return it.length?`<div class="soc-items">${it.map(x=>`<article class="soc-item">${gallery(x.media)}${acts(k,x.id)}</article>`).join('')}</div>`:'<p class="soc-empty">Nothing added yet.</p>'};
 const links=of('socLinks');
 return head('SOCIETY',esc(s.name),'Achievements, events and social media.','<button class="button subtle" data-go="societies">‹ All societies</button>')+
  zone('socWins','FIRST','Achievements','Add achievement',media('socWins'))+
  zone('socEvents','SECOND','Events &amp; workshops','Add event / workshop',media('socEvents'))+
  zone('socLinks','THIRD','Social media','Add social media handle',links.length?`<div class="soc-chips">${[...links].sort((a,b)=>Object.keys(PL).indexOf(platOf(a))-Object.keys(PL).indexOf(platOf(b))).map(socChip).join('')}</div>`:'<p class="soc-empty">No social media handles added yet.</p>')}
document.addEventListener('click',e=>{const c=e.target.closest('[data-addsoc]');if(!c||!admin)return;const[k,sid]=c.dataset.addsoc.split(':');openForm(k,null,{sid})});

/* --- Clicks for the new parts, and photo/video upload in the admin forms --- */
document.addEventListener('click',e=>{const t=e.target;let c;
 if(c=t.closest('[data-cal]')){const n=new Date(),[y,m]=(F.cal||'').split('-').map(Number),d=c.dataset.cal=='0'?new Date(n.getFullYear(),n.getMonth(),1):new Date(y,m-1+ +c.dataset.cal,1);F.cal=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render();return}
});
document.addEventListener('change',async e=>{const i=e.target.closest('[data-up]');if(!i)return;const ta=i.form.elements[i.dataset.up],note=i.form.querySelector('.up-note');
 for(const f of i.files){try{note.textContent='Uploading '+f.name+'…';
  const r=await fetch('/api/upload?name='+encodeURIComponent(f.name),{method:'POST',headers:{Authorization:'Bearer '+TOKEN,'Content-Type':f.type||'application/octet-stream'},body:f});
  if(!r.ok)throw r.status;const j=await r.json();ta.value=(ta.value.trim()?ta.value.trim()+'\n':'')+j.url;note.textContent='Uploaded: '+f.name}
 catch(x){note.textContent=x==413?'That file is too large (max 3 GB).':x==415?'Use JPG, PNG, WebP, GIF, MP4 or WebM files.':x==401?'Session expired. Log in again.':'Upload failed.'}}
 i.value=''});

/* --- 12-hour clock: times are stored as 24h (13:00) but always shown and entered as 1:00 PM --- */
const t12=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||'');if(!m)return esc(s);const h=+m[1];return `${h%12||12}:${m[2]} ${h>=12?'PM':'AM'}`};
function timeField(n,v){const m=/^(\d{1,2}):(\d{2})/.exec(v||''),h=m?(+m[1]%12||12):'',mi=m?m[2]:'',p=m?(+m[1]>=12?'PM':'AM'):'';
 const o=(a,x)=>'<option value="">–</option>'+a.map(y=>`<option ${y==x?'selected':''}>${y}</option>`).join('');
 return `<div class="t12"><select aria-label="Hour">${o([...Array(12)].map((_,i)=>i+1),h)}</select><span>:</span><select aria-label="Minute">${o([...Array(60)].map((_,i)=>String(i).padStart(2,'0')),mi)}</select><select aria-label="AM or PM">${o(['AM','PM'],p)}</select><input type="hidden" name="${n}" value="${esc(v)}"></div>`}
document.addEventListener('change',e=>{const w=e.target.closest('.t12');if(!w)return;const[h,m,p]=[...w.querySelectorAll('select')].map(x=>x.value);
 w.querySelector('input').value=h&&p?String((+h%12)+(p=='PM'?12:0)).padStart(2,'0')+':'+(m||'00'):''});
