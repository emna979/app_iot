(()=>{
const $=id=>document.getElementById(id);
const BLE={service:'12345678-1234-5678-1234-56789abcdef0',status:'12345678-1234-5678-1234-56789abcdef1',metrics:'12345678-1234-5678-1234-56789abcdef2',emergency:'12345678-1234-5678-1234-56789abcdef3',control:'12345678-1234-5678-1234-56789abcdef4'};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let contacts=store.get('sg_contacts',[]),history=store.get('sg_history',[]),filter='all',safeMode=false,pos=null,device=null,ctrl=null,monitoring=false;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2500)}
function beep(){if(!$('soundToggle').checked)return;try{const a=new AudioContext(),o=a.createOscillator();o.frequency.value=1000;o.connect(a.destination);o.start();setTimeout(()=>{o.stop();a.close()},300)}catch{}}
// navigation
function go(p){document.querySelectorAll('.page').forEach(e=>e.classList.toggle('active',e.id==='page-'+p));document.querySelectorAll('.nav-item').forEach(e=>e.classList.toggle('active',e.dataset.page===p));if(p==='alerts')$('navAlertDot').classList.add('hidden'),$('alertDot').classList.add('hidden');scrollTo(0,0)}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));
$('headerAlertButton').onclick=()=>go('alerts');$('bannerViewAlertBtn').onclick=()=>$('alertDialog').showModal();$('bannerEmergencyContactsBtn').onclick=()=>{renderModalContacts();$('alertDialog').showModal()};
// contacts
const sorted=()=>[...contacts].sort((a,b)=>a.priority-b.priority);
function smsLink(c){const m='SOS: '+(window.__me||'The driver')+' may be drowsy. Safe Drive Mode parked the car.'+(pos?' Location: https://maps.google.com/?q='+pos.lat+','+pos.lng:'');return 'sms:'+c.phone+'?body='+encodeURIComponent(m)}
function contactRow(c,edit){return `<div class="item"><div><strong>${esc(c.name)}</strong><br><small>${esc(c.phone)} · priority ${c.priority}</small></div><div>${edit?`<button class="text-button" data-edit="${c.id}">Edit</button><button class="text-button" data-del="${c.id}">Delete</button>`:`<a href="tel:${esc(c.phone)}">📞</a><a href="${esc(smsLink(c))}">SMS</a>`}</div></div>`}
function renderContacts(){const l=sorted();$('contactCount').textContent=l.length+' contacts';$('contactsEmpty').classList.toggle('hidden',l.length>0);$('contactsList').innerHTML=l.map(c=>contactRow(c,true)).join('')}
function renderModalContacts(){$('modalAlertContacts').innerHTML=sorted().map(c=>contactRow(c,false)).join('')||'<p class="muted">No contacts. Add some in Contacts.</p>'}
$('contactsList').onclick=e=>{const t=e.target;if(t.dataset.del){contacts=contacts.filter(c=>c.id!==t.dataset.del);store.set('sg_contacts',contacts);renderContacts()}if(t.dataset.edit){const c=contacts.find(x=>x.id===t.dataset.edit);$('contactId').value=c.id;$('contactName').value=c.name;$('contactPhone').value=c.phone;$('contactPriority').value=c.priority;$('contactDialogTitle').textContent='Edit contact';$('contactDialog').showModal()}};
const addC=()=>{$('contactForm').reset();$('contactId').value='';$('contactDialogTitle').textContent='Add contact';$('contactDialog').showModal()};
$('addContactButton').onclick=addC;$('emptyAddContact').onclick=addC;$('closeContactDialog').onclick=$('cancelContact').onclick=()=>$('contactDialog').close();
$('contactForm').onsubmit=()=>{const id=$('contactId').value||String(Date.now()),c={id,name:$('contactName').value.trim(),phone:$('contactPhone').value.trim(),priority:+$('contactPriority').value};contacts=contacts.filter(x=>x.id!==id).concat(c);store.set('sg_contacts',contacts);renderContacts()};
// history & alerts
function addEvent(sev,title,msg){history.unshift({id:Date.now(),sev,title,msg,t:new Date().toISOString()});history=history.slice(0,200);store.set('sg_history',history);renderHistory();renderAlerts();if(sev!=='info'){$('alertDot').classList.remove('hidden');$('navAlertDot').classList.remove('hidden')}}
const evRow=e=>`<div class="item ${e.sev}"><div><strong>${esc(e.title)}</strong><br><small>${esc(e.msg)}</small></div><small>${new Date(e.t).toLocaleTimeString()}</small></div>`;
function renderAlerts(){const l=history.filter(e=>filter==='all'||e.sev===filter);$('alertCount').textContent=history.length;$('alertsList').innerHTML=l.map(evRow).join('');$('alertsEmpty').classList.toggle('hidden',l.length>0)}
function renderHistory(){$('totalEvents').textContent=history.length;$('criticalEvents').textContent=history.filter(e=>e.sev==='critical').length;$('historyList').innerHTML=history.map(evRow).join('');$('historyEmpty').classList.toggle('hidden',history.length>0);const c=s=>history.filter(e=>e.sev===s).length,m=Math.max(1,c('critical'),c('warning'),c('info'));$('historyChart').innerHTML=history.length?['critical','warning','info'].map(s=>`<div style="height:${8+c(s)/m*80}px">${c(s)}<br>${s}</div>`).join(''):'<div class="chart-empty muted" style="background:none">No events yet</div>'}
$('alertFilters').onclick=e=>{const f=e.target.dataset.filter;if(!f)return;filter=f;document.querySelectorAll('.filter-chip').forEach(c=>c.classList.toggle('selected',c===e.target));renderAlerts()};
$('clearHistoryButton').onclick=()=>{history=[];store.set('sg_history',history);renderHistory();renderAlerts()};
$('exportHistoryButton').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(history,null,2)],{type:'application/json'}));a.download='smartdrive-history.json';a.click()};
// UI state
const step=(id,cls,txt,st)=>{$(id).className='pipe-step'+(cls?' '+cls:'');$(st).textContent=txt};
function setDriver(level,eye,state){$('drowsinessValue').innerHTML=level+'<span>%</span>';$('drowsinessMeter').style.width=level+'%';$('eyeStatus').textContent=eye;$('lastUpdated').textContent=new Date().toLocaleTimeString();const e=$('statusEmblem');e.className='status-emblem'+(state==='DROWSY'?' bad':state==='WARNING'?' warn':'');e.firstElementChild.textContent=state==='DROWSY'?'!':state==='WARNING'?'~':'✓';$('driverStatus').textContent={DROWSY:'Drowsiness detected',WARNING:'Warning',NORMAL:'All clear'}[state]||'All clear';$('driverDescription').textContent=state==='DROWSY'?'Safe Drive Mode engaged.':state==='WARNING'?'Signs of fatigue.':'No signs of drowsiness detected.'}
const CAR={DRIVING:['Driving','active'],CHECKING_RIGHT:['Checking right side (ultrasonic)',''],PARKING:['Moving to the right…',''],PARKED:['Parked safely ✓',''],BLOCKED:['Right side blocked – stopped','']};
function setCar(s){const [t,c]=CAR[s]||[s,''];step('stepCar',c,t,'pipeCarStatus');if(s==='PARKED')toast('Car parked safely')}
function engage(){if(safeMode)return;safeMode=true;$('safeDriveBanner').classList.remove('hidden');$('settingsSafeModeStatus').textContent='ACTIVE';step('stepModel','danger','DROWSY','pipeModelStatus');step('stepSafeMode','danger','Engaged','pipeSafeStatus');$('pipelineLiveTag').textContent='EMERGENCY';beep();navigator.vibrate&&navigator.vibrate([300,100,300]);
 navigator.geolocation&&navigator.geolocation.getCurrentPosition(p=>{pos={lat:p.coords.latitude.toFixed(5),lng:p.coords.longitude.toFixed(5)};renderModalContacts()},()=>{});
 addEvent('critical','Drowsiness detected','Safe Drive Mode engaged – car moving to the right');renderModalContacts();$('alertDialog').showModal();
 if('Notification' in window&&Notification.permission==='granted')new Notification('SmartDrive: drowsiness detected',{body:'Emergency contacts ready to notify.'})}
function disengage(){safeMode=false;$('safeDriveBanner').classList.add('hidden');$('settingsSafeModeStatus').textContent='READY';step('stepModel','','Standby','pipeModelStatus');step('stepSafeMode','','Standby','pipeSafeStatus');$('pipelineLiveTag').textContent='READY';setDriver(12,'OPEN','NORMAL')}
$('deactivateSafeModeBtn').onclick=()=>{disengage();send({command:'RESUME'});addEvent('info','Safe Drive Mode deactivated','Driver confirmed')};
$('ackAlertButton').onclick=()=>{$('alertDialog').close();$('deactivateSafeModeBtn').click()};$('closeAlertDialog').onclick=()=>$('alertDialog').close();
// message handler (BLE + simulation)
function handle(m){if(m.type==='driver_status'){setDriver(m.drowsiness_level??0,m.eye_status||'OPEN',m.status);monitoring=!!m.monitoring;if(m.status==='DROWSY')engage();else if(m.status==='NORMAL'&&safeMode&&m.car_state==='DRIVING')disengage()}
 else if(m.type==='car_state')setCar(m.state);
 else if(m.type==='emergency'){engage();addEvent('critical','Emergency',m.reason||'')}
 if(m.car_state)setCar(m.car_state)}
// simulation
let timers=[];
const later=(f,t)=>timers.push(setTimeout(f,t));
$('simCarMoveBtn').onclick=()=>{setCar('DRIVING');step('stepModel','active','Monitoring','pipeModelStatus')};
$('simDrowsyBtn').onclick=()=>{handle({type:'driver_status',status:'DROWSY',drowsiness_level:92,eye_status:'CLOSED',monitoring:true});later(()=>setCar('CHECKING_RIGHT'),1000);later(()=>setCar('PARKING'),3000);later(()=>setCar('PARKED'),5500)};
$('simResetBtn').onclick=()=>{timers.forEach(clearTimeout);timers=[];disengage();setCar('PARKED');$('pipeCarStatus').textContent='Stationary'};
// Web Bluetooth
const parse=ev=>{try{return JSON.parse(new TextDecoder().decode(ev.target.value))}catch{return null}};
async function connect(){if(device?.gatt.connected){device.gatt.disconnect();return}
 if(!navigator.bluetooth)return toast('Web Bluetooth needs Chrome on Android (HTTPS)');
 try{device=await navigator.bluetooth.requestDevice({filters:[{services:[BLE.service]}]});device.addEventListener('gattserverdisconnected',()=>ui(false));
  const s=await (await device.gatt.connect()).getPrimaryService(BLE.service);
  for(const u of [BLE.status,BLE.metrics,BLE.emergency]){const c=await s.getCharacteristic(u);await c.startNotifications();c.addEventListener('characteristicvaluechanged',e=>{const m=parse(e);m&&handle(m)})}
  ctrl=await s.getCharacteristic(BLE.control);ui(true);send({command:'START_MONITORING',timestamp:Date.now()})}catch(e){toast('Connection failed: '+e.message)}}
const send=async o=>{try{ctrl&&await ctrl.writeValueWithoutResponse(new TextEncoder().encode(JSON.stringify(o)))}catch{}};
function ui(on){const n=on?device.name||'SmartDrive':'No device connected';$('deviceName').textContent=n;$('connectionPill').classList.toggle('on',on);$('connectionPill').lastElementChild.textContent=on?'Connected':'Demo mode';$('connectButton').textContent=$('settingsConnectButton').textContent=on?'Disconnect':'Connect';$('settingsDeviceStatus').textContent=on?'Connected':'Not connected';$('settingsMonitoringTag').textContent=on?'ONLINE':'OFFLINE';$('monitoringLabel').textContent=on?'LIVE DATA':'SIMULATED DATA'}
$('connectButton').onclick=$('settingsConnectButton').onclick=connect;
$('monitoringButton').onclick=()=>{monitoring=!monitoring;$('monitoringButton').textContent=monitoring?'Stop':'Start';$('aiStatus').textContent=monitoring?'Running':'Ready';send({command:monitoring?'START_MONITORING':'STOP_MONITORING',timestamp:Date.now()})};
$('locationButton').onclick=()=>{navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{pos={lat:p.coords.latitude.toFixed(5),lng:p.coords.longitude.toFixed(5)};$('locationButton').textContent='Enabled';toast('Location enabled')},()=>toast('Location denied')):toast('Not supported');'Notification' in window&&Notification.requestPermission()};
renderContacts();renderHistory();renderAlerts();
if('serviceWorker' in navigator)navigator.serviceWorker.register('service-worker.js').catch(()=>{});
})();
