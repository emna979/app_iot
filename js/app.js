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
function smsLink(c){const m='SOS: '+('SmartDrive')+' ALERT: drowsiness detected, the car is pulling over and stopping.'+(pos?' Location: https://maps.google.com/?q='+pos.lat+','+pos.lng:'');return 'sms:'+c.phone+'?body='+encodeURIComponent(m)}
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
const CAR={SURVEILLANCE:['Driving – monitoring',''],ATTENTE_VOIE:['Slowing down – waiting for right lane (ultrasonic)',''],DEPORT:['Steering into the right lane…',''],ARRETE:['Stopped – hazards on, state locked','']};
let isLocked=false;
function setCar(k){const [t,c]=CAR[k]||[k,''];step('stepCar',c,t,'pipeCarStatus')}
const desc=()=>$('safeDriveBanner').querySelector('.safe-banner-desc');
const DESC0='Drowsiness confirmed. Buzzer on, hazard lights on, car slowing and pulling over to the right.';
async function dispatchAlert(){const t=$('modalAlertTime');t.textContent='Getting GPS location…';
 pos=await new Promise(r=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>r({lat:p.coords.latitude.toFixed(5),lng:p.coords.longitude.toFixed(5)}),()=>r(null),{enableHighAccuracy:true,timeout:8000,maximumAge:5000}):r(null));
 const link=pos?'https://maps.google.com/?q='+pos.lat+','+pos.lng:'location unavailable';
 t.textContent=pos?'Location: '+link:'GPS unavailable';renderModalContacts();
 const tg=store.get('sg_tg',null);
 if(!tg){addEvent('warning','Alert not sent yet','Tap SMS on a contact, or set up auto-send in Settings');return}
 try{const r=await fetch('https://api.telegram.org/bot'+tg.token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:tg.chat,text:'🚨 SmartDrive ALERT: driver drowsiness detected. The car is pulling over and stopping.\nLocation: '+link})});if(!r.ok)throw 0;addEvent('info','Alert + location sent','Emergency contact notified (Telegram)');toast('Alert sent to emergency contact')}
 catch{addEvent('warning','Automatic send failed','Use the SMS button on a contact')}}
function engage(){if(safeMode)return;safeMode=true;$('safeDriveBanner').classList.remove('hidden');$('deactivateSafeModeBtn').classList.add('hidden');desc().textContent=DESC0;$('settingsSafeModeStatus').textContent='ACTIVE';step('stepModel','danger','ALERT sent','pipeModelStatus');step('stepSafeMode','danger','Maneuver','pipeSafeStatus');$('pipelineLiveTag').textContent='EMERGENCY';beep();navigator.vibrate&&navigator.vibrate([300,100,300]);
 addEvent('critical','Drowsiness ALERT','Persistent anomaly – maneuver started');renderModalContacts();$('alertDialog').showModal();dispatchAlert()}
function lock(){if(isLocked)return;isLocked=true;$('settingsSafeModeStatus').textContent='LOCKED';step('stepSafeMode','danger','Locked','pipeSafeStatus');desc().textContent='Car stopped and locked. Turn the power switch off and on to restart the Raspberry Pi.';addEvent('critical','Car stopped','Vehicle parked on the right. Restart with the power switch.');toast('Car stopped safely')}
function disengage(){safeMode=false;isLocked=false;$('safeDriveBanner').classList.add('hidden');$('settingsSafeModeStatus').textContent='READY';step('stepModel','','Standby','pipeModelStatus');step('stepSafeMode','','Standby','pipeSafeStatus');$('pipelineLiveTag').textContent='READY';setDriver(12,'OPEN','NORMAL')}
$('ackAlertButton').onclick=$('closeAlertDialog').onclick=()=>$('alertDialog').close();
const TOK={ALERT:'ALERTE',DROWSY:'ALERTE',WARNING:'AVERTISSEMENT',NORMAL:'SURVEILLANCE',MONITORING:'SURVEILLANCE',MANEUVER:'MANOEUVRE',STOPPED:'ARRETE',PARKED:'ARRETE',ATTENTE_VOIE:'MANOEUVRE',DEPORT:'MANOEUVRE',CHECKING_RIGHT:'MANOEUVRE',PARKING:'MANOEUVRE'};
function apply(s,ph){s=String(s||'').toUpperCase();ph=String(ph||'').toUpperCase();if(!ph&&(s==='ATTENTE_VOIE'||s==='DEPORT'))ph=s;if(!ph&&s==='PARKING')ph='DEPORT';s=TOK[s]||s;
 if(s==='SURVEILLANCE'){if(safeMode)disengage();setDriver(12,'OPEN','NORMAL');step('stepModel','active','Monitoring','pipeModelStatus');setCar('SURVEILLANCE')}
 else if(s==='AVERTISSEMENT'){if(!safeMode){setDriver(55,'CLOSING','WARNING');step('stepModel','warn','Warning – timer running','pipeModelStatus')}}
 else if(s==='ALERTE'){engage();setDriver(92,'CLOSED','DROWSY');setCar('ATTENTE_VOIE')}
 else if(s==='MANOEUVRE'){engage();setDriver(92,'CLOSED','DROWSY');setCar(ph==='DEPORT'?'DEPORT':'ATTENTE_VOIE')}
 else if(s==='ARRETE'){engage();setDriver(92,'CLOSED','DROWSY');setCar('ARRETE');lock()}}
function handle(m){const s=m.state||m.car_state||m.status||(m.type==='emergency'?'ALERTE':'');
 if(isLocked&&(TOK[String(s).toUpperCase()]||s)==='SURVEILLANCE'&&m.state!=='SURVEILLANCE')return;
 if(m.type==='driver_status'&&m.drowsiness_level!=null&&!safeMode)setDriver(m.drowsiness_level,m.eye_status||'OPEN',m.drowsiness_level>=50?'WARNING':'NORMAL');
 if(s)apply(s,m.phase)}
let timers=[];const later=(f,t)=>timers.push(setTimeout(f,t));
$('simCarMoveBtn').onclick=()=>apply('SURVEILLANCE');
$('simDrowsyBtn').onclick=()=>[[0,'AVERTISSEMENT'],[1500,'ALERTE'],[3500,'MANOEUVRE','ATTENTE_VOIE'],[7000,'MANOEUVRE','DEPORT'],[10000,'ARRETE']].forEach(([t,x,p])=>later(()=>apply(x,p),t));
$('simResetBtn').onclick=()=>{timers.forEach(clearTimeout);timers=[];if(safeMode)disengage();apply('SURVEILLANCE')};
// Web Bluetooth
const parse=ev=>{const t=new TextDecoder().decode(ev.target.value).trim();try{const j=JSON.parse(t);return typeof j==='object'?j:{state:String(j)}}catch{return t?{state:t}:null}};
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
(()=>{const g=$('locationButton').closest('.settings-group')||$('page-settings'),r=document.createElement('article');r.className='setting-row';r.innerHTML='<div class="setting-icon">✈</div><div class="setting-copy"><strong>Auto-send alert + location</strong><small id="tgStatus"></small></div><button class="button button-outline button-small" id="tgBtn">Setup</button>';g.appendChild(r);
const st=()=>$('tgStatus').textContent=store.get('sg_tg',null)?'Telegram configured':'Telegram not configured (SMS buttons only)';st();
$('tgBtn').onclick=()=>{const token=prompt('Telegram bot token (from @BotFather). Leave empty to disable:');if(!token){store.set('sg_tg',null);return st()}const chat=prompt('Chat ID of the emergency contact (or group):');if(chat)store.set('sg_tg',{token:token.trim(),chat:chat.trim()});st()}})();
renderContacts();renderHistory();renderAlerts();
if('serviceWorker' in navigator)navigator.serviceWorker.register('service-worker.js').catch(()=>{});
})();
