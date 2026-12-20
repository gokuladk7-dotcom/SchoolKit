const $ = s => document.querySelector(s), view = $('#view')
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tr = (en,ml) => localStorage.lang==='ml' && ml ? ml : en
function theme(){
  document.documentElement.classList.toggle('dark',localStorage.theme==='dark')
  $('#theme').textContent=localStorage.theme==='dark'?tr('Light mode','ലൈറ്റ് മോഡ്'):tr('Dark mode','ഡാർക്ക് മോഡ്')
}
$('#theme').onclick=()=>{localStorage.theme=localStorage.theme==='dark'?'light':'dark';theme()}
theme()
function message(s='',error=false){
  $('#msg').className=error?'error':''
  $('#msg').textContent=s
}
window.onunhandledrejection=e=>message(e.reason.message||'Please try again',true)
async function api(op,params={}){
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...params})})
  const result=await r.json()
  if(!r.ok) throw Error(result.error)
  return result
}
function saveFile(name,content){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content]))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
const stats=items=>'<div class="stats">'+items.map(([title,n])=>`<article><small>${title}</small><strong>${n}</strong></article>`).join('')+'</div>'
const table=(head,rows)=>`<div class="scroll"><table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
let page=0
function nav(names){
  $('nav').innerHTML=names.map((n,i)=>`<button data-page="${i}" class="${i===page?'active':''}">${n}</button>`).join('')
  $('nav').onclick=e=>{if(e.target.dataset.page!==undefined){page=+e.target.dataset.page;message();render()}}
}
const t=tr, grades=['LKG','UKG',...Array.from({length:12},(_,i)=>String(i+1))]
const labels=[t('Overview','അവലോകനം'),t('Classes','ക്ലാസുകൾ'),t('Daily register','ദിനരേഖ'),t('Reports','റിപ്പോർട്ടുകൾ'),t('Settings','ക്രമീകരണങ്ങൾ')]
const cls=t('Class','ക്ലാസ്'), boys=t('Boys','ആൺകുട്ടികൾ'), girls=t('Girls','പെൺകുട്ടികൾ'), total=t('Total','ആകെ')
const food=[t('Noon meal','ഉച്ചഭക്ഷണം'),t('Milk','പാൽ'),t('Egg','മുട്ട'),t('Banana','പഴം')]
const present=t('Present','ഹാജർ'),save=t('Save','സൂക്ഷിക്കുക'), empty=t('Add your first division in Classes to begin.','ആരംഭിക്കാൻ ക്ലാസുകളിൽ ഡിവിഷൻ ചേർക്കുക.')
const today=new Date(), iso=new Date(+today-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
let state,year,day,scope=0
const options=(list,current)=>list.map(x=>`<option ${x===current?'selected':''}>${x}</option>`).join('')
function choose(y){
  year=y
  day=iso>=y+'-06-01'&&iso<= (+y+1)+'-05-31'?iso:y+'-06-01'
}
async function commit(edit){
  const data=structuredClone(state.data)
  edit(data[year],data)
  state=await api('save',{data,rev:state.rev})
  if(!state.data[year])choose(Object.keys(state.data).at(-1))
  render()
  message(t('Saved on this computer','സൂക്ഷിച്ചു'))
}
function render(){
  nav(labels)
  const s=state.data[year], keys=Object.keys(s.classes).sort((a,b)=>grades.indexOf(a.split(' ')[0])-grades.indexOf(b.split(' ')[0])||a.localeCompare(b))
  const sums=[0,1].map(i=>keys.reduce((a,k)=>a+s.classes[k][i],0))
  const daily=s.days[day], dateField=`<input aria-label="${t('Date','തീയതി')}" type="date" id="date" min="${year}-06-01" max="${+year+1}-05-31" value="${day}">`
  view.innerHTML=`<div class="row hide"><h1>${labels[page]}</h1><div><select aria-label="${t('Academic year','അധ്യയന വർഷം')}" id="year">${Object.keys(state.data).map(y=>`<option value="${y}" ${y===year?'selected':''}>${y} – ${+y+1}</option>`).join('')}</select> ${[0,2,3].includes(page)?dateField:''}</div></div><div id="body"></div>`
  $('#year').onchange=e=>{choose(e.target.value);render()}
  if($('#date'))$('#date').onchange=e=>{if(e.target.value&&e.target.validity.valid){day=e.target.value;render()}}
  const body=$('#body')
  if(page<2){
    const rows=keys.map(k=>[esc(k),...s.classes[k],s.classes[k][0]+s.classes[k][1]])
    if(page===0){
      const sum=i=>Object.values(daily||{}).reduce((a,v)=>a+v[i],0)
      body.innerHTML=stats([[t('Enrolled','വിദ്യാർത്ഥികൾ'),sums[0]+sums[1]],[boys,sums[0]],[girls,sums[1]],[present,daily?sum(2)+sum(3):'—'],[food[0],daily?sum(4):'—']])+
      `<section><div class="row"><h2>${t('School strength','വിദ്യാർത്ഥികളുടെ എണ്ണം')}</h2><span class="tag">${keys.length} ${t('divisions','ഡിവിഷനുകൾ')}</span></div>${keys.length?table([cls,boys,girls,total],rows):'<p>'+empty+'</p>'}</section>`
      const grouped=grades.map(g=>{
        const group=keys.filter(k=>k.startsWith(g+' '))
        const values=[0,1].map(i=>group.reduce((n,k)=>n+s.classes[k][i],0))
        return [g,group.length,...values,values[0]+values[1]]
      }).filter(r=>r[1])
      if(keys.length)body.innerHTML+='<section><h2>'+t('Grade totals','ക്ലാസ് ആകെ')+'</h2>'+table([cls,t('Divisions','ഡിവിഷനുകൾ'),boys,girls,total],grouped)+'</section>'
    }else{
      body.innerHTML=`<section><form><label>${cls}<select id="grade">${options(grades)}</select></label><label>${t('Division','ഡിവിഷൻ')}<input required maxlength="12" id="div" size="8" value="A"></label>${[boys,girls].map((n,i)=>`<label>${n}<input required type="number" id="n${i}" min="0" max="9999" value="0"></label>`).join('')}<button class="primary">${t('Add or update','ചേർക്കുക / മാറ്റുക')}</button></form></section>`+
      table([cls,boys,girls,total,''],rows.map((r,i)=>[...r,`<button data-edit="${i}">${t('Edit','തിരുത്തുക')}</button><button class="danger" data-remove="${i}">${t('Remove','നീക്കുക')}</button>`]))
      $('form').onsubmit=e=>{
        e.preventDefault()
        const key=$('#grade').value+' '+$('#div').value.trim()
        if(!s.classes[key]||confirm(t('Update this division?','ഡിവിഷൻ മാറ്റണോ?')))commit(d=>d.classes[key]=[+$('#n0').value,+$('#n1').value])
      }
      body.onclick=e=>{
        const {edit,remove}=e.target.dataset
        if(edit!==undefined){
          const k=keys[edit]
          ;[$('#grade').value,$('#div').value]=k.split(' ')
          ;[$('#n0').value,$('#n1').value]=s.classes[k]
        }
        if(remove!==undefined&&confirm(t('Remove from future registers?','പുതിയ ദിനരേഖകളിൽ നിന്ന് നീക്കണോ?')))commit(d=>delete d.classes[keys[remove]])
      }
    }
  }
  if(page===2){
    const entries=Object.entries(daily||s.classes), weekday=(new Date(day).getUTCDay()+6)%7
    const scheduled=food.filter((_,i)=>s.schedule[i].includes(weekday))
    const rows=entries.map(([k,[b,g,...values]])=>[esc(k),b+' / '+g,...[b,g,...food.map(()=>b+g)].map((max,j)=>`<input aria-label="${esc(k)} ${[boys,girls,...food][j]}" type="number" required min="0" max="${max}" value="${values[j]??(j<2?'':0)}">`)])
    body.innerHTML=entries.length?`<section><p>${t('Scheduled today','ഇന്നത്തെ പട്ടിക')} · ${scheduled.join(', ')||'—'}</p><form>${table([cls,t('Roll B/G','ആൺ / പെൺ'),present+' ♂',present+' ♀',...food],rows)}<button class="primary">${save}</button></form></section>`:empty
    if(entries.length)$('form').onsubmit=e=>{
      e.preventDefault()
      const records={}
      document.querySelectorAll('tbody tr').forEach((r,i)=>{
        const [key,v]=entries[i]
        records[key]=[...v.slice(0,2),...Array.from(r.querySelectorAll('input'),x=>+x.value)]
      })
      if(Object.values(records).some(v=>Math.max(...v.slice(4))>v[2]+v[3]))return message(t('Servings cannot exceed attendance','ഭക്ഷണ എണ്ണം ഹാജരിൽ കൂടരുത്'),true)
      commit(d=>d.days[day]=records)
    }
  }
  if(page===3){
    const types=[t('Daily','ദിവസം'),t('Monthly','മാസം'),t('Annual','വർഷം')]
    const prefix=[day,day.slice(0,7),''][scope],title='SchoolKit · '+types[scope]+' · '+(prefix||year+'–'+(+year+1))
    const head=[cls,t('Class days','ക്ലാസ് ദിനങ്ങൾ'),t('Roll','എണ്ണം'),boys,girls,present,t('Absent','ഹാജരില്ല'),...food]
    body.innerHTML=`<section><h2>${title}</h2><div class="row hide"><select aria-label="Period" id="scope">${options(types,types[scope])}</select><button id="excel">Excel</button><button id="print">${t('Print / Save PDF','പ്രിന്റ് / PDF')}</button></div><p>${t('Counts are student-days. Boys and girls show attendance.','ആൺ, പെൺ നിരകളിൽ ഹാജർ. ദിവസങ്ങളിലെ എണ്ണത്തിന്റെ തുകയാണ് കാണിക്കുന്നത്.')}</p><div id="report">…</div></section>`
    $('#scope').onchange=e=>{scope=e.target.selectedIndex;render()}
    const dest=$('#report')
    api('report',{year,prefix}).then(r=>dest.innerHTML=r.rows.length?table(head,[...r.rows,[total,...r.total]]):t('No entries for this period','രേഖകളില്ല'))
    $('#print').onclick=()=>print()
    $('#excel').onclick=async()=>saveFile('SchoolKit-'+(prefix||year)+'.xlsx',Uint8Array.from(atob(await api('xlsx',{year,prefix,title,head,total})),c=>c.charCodeAt(0)))
  }
  if(page===4){
    const days=t('Mon Tue Wed Thu Fri Sat Sun','തിങ്കൾ ചൊവ്വ ബുധൻ വ്യാഴം വെള്ളി ശനി ഞായർ').split(' ')
    body.innerHTML=`<section><h2>${t('Meal schedule','ഭക്ഷണ പട്ടിക')}</h2>${table(['',...days],food.map((f,i)=>[f,...days.map((d,j)=>`<input type="checkbox" aria-label="${f} ${d}" ${s.schedule[i].includes(j)?'checked':''}>`)]))}<button id="schedule">${save}</button></section>
    <section><form><label>${t('New academic year starting June','ജൂണിൽ തുടങ്ങുന്ന അധ്യയന വർഷം')}<input type="number" required min="1900" max="2199" id="next" value="${+year+1}"></label><button>${t('Create year','വർഷം ചേർക്കുക')}</button></form></section>
    <section><h2>${t('All years','എല്ലാ വർഷങ്ങളും')}</h2><button id="backup">${t('Back up','പകർപ്പ് എടുക്കുക')}</button> <label>${t('Restore backup','പകർപ്പ് തുറക്കുക')}<input id="restore" type="file" accept=".json"></label></section>`
    $('#schedule').onclick=()=>commit(d=>d.schedule=Array.from(document.querySelectorAll('tbody tr'),r=>days.map((_,i)=>i).filter(i=>r.querySelectorAll('input')[i].checked)))
    $('form').onsubmit=async e=>{
      e.preventDefault()
      const y=$('#next').value
      if(!state.data[y])await commit((_,data)=>data[y]={classes:{},days:{},schedule:s.schedule})
      choose(y);page=1;render()
    }
    $('#backup').onclick=()=>saveFile('SchoolKit-'+iso+'.json',JSON.stringify(state.data))
    $('#restore').onchange=async e=>{
      const file=e.target.files[0]
      if(!file||!confirm(t('Replace ALL years? Back up first.','എല്ലാ വർഷങ്ങളും മാറ്റണോ? ആദ്യം പകർപ്പ് എടുക്കുക.')))return
      if(file.size>5000000)throw Error('5 MB maximum')
      const data=JSON.parse(await file.text())
      state=await api('save',{data,rev:state.rev})
      choose(Object.keys(data).at(-1));render();message(save+' ✓')
    }
  }
}
document.documentElement.lang=localStorage.lang||'en'
$('#local').textContent=t('Offline • Local records','ഓഫ്‌ലൈൻ • പ്രാദേശിക രേഖകൾ')
$('#options').innerHTML='<button>'+t('മലയാളം','English')+'</button>'
$('#options button').onclick=()=>{localStorage.lang=t('ml','en');location.reload()}
api('load').then(r=>{state=r;choose(Object.keys(r.data).at(-1));message();render()})

