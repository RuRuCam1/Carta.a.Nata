const app=el('app'),nav=el('nav');
const icons={
 home:'M3 11L12 3L21 11 M5 10V21H10V15H14V21H19V10',
 pause:'M8 6V18 M16 6V18',play:'M7 4L20 12L7 20Z',
 pen:'M4 20L9 19L21 7L17 3L5 15Z M14 6L18 10',
 bag:'M3 8H21V20H3Z M8 8V4H16V8 M8 9V19 M16 9V19',
 train:'M5 16V6Q5 3 9 3H15Q19 3 19 6V16Q19 18 17 18H7Q5 18 5 16Z M5 11H19 M12 4V11 M8 14.5H9 M15 14.5H16 M8 18L5 21 M16 18L19 21',
 next:'M3 12H20 M14 6L20 12L14 18',
 heart:'M12 21C2 14 1 9 4 5Q8 1 12 6Q16 1 20 5C23 9 22 14 12 21Z',
 lamp:'M6 8L12 4L18 8V17L12 20L6 17Z M4 8H20 M5 17H19 M12 4V1 M12 20V23 M10 11V14 M14 11V14'
}
const svg=(i,w=22)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[i]}"/></svg>`
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const names=['@@etiqueta_parada1@@','@@etiqueta_parada2@@','@@etiqueta_parada3@@'];
let story=JSON.parse(JSON.stringify(defaults)),working,screen='home',index=0,timer,toastId,activeFile=0,db,changed=false;
let progress=0;
try{progress=Math.min(3,Math.max(0,Number(localStorage.getItem('km'))||0))}catch{}
function saveProgress(n){progress=n;try{localStorage.setItem('km',n)}catch{}}
function toast(s){clearTimeout(toastId);el('msg').textContent=s;toastId=setTimeout(()=>el('msg').textContent='',4600)}
function storeData(x){
 return new Promise((resolve,reject)=>{
  if(!db)return reject();
  let tx=db.transaction('cartas','readwrite');tx.objectStore('cartas').put(x,'viaje');tx.oncomplete=resolve;tx.onabort=reject;tx.onerror=reject;
 })
}
function start(){
 const inicial=()=>desktop?album():home();
 try{
 const q=indexedDB.open(desktop?'@@etiqueta_db1@@':'@@etiqueta_db2@@',1);
 q.onupgradeneeded=()=>q.result.createObjectStore('cartas');
 q.onsuccess=()=>{db=q.result;let rd=db.transaction('cartas').objectStore('cartas').get('viaje');rd.onsuccess=()=>{if(rd.result&&valid(rd.result)&&rd.result.relatos)story=rd.result;inicial()};rd.onerror=inicial};
 q.onerror=inicial;q.onblocked=inicial;
 }catch{inicial()}
}
function paintNav(){
 nav.innerHTML=`<button id="back" aria-label="${screen==='home'?(desktop?'Editar la carta':'Importar la carta'):'Volver a la portada'}" title="${screen==='home'?(desktop?'Editar la carta':'Importar la carta'):'Portada'}">${svg(screen==='home'?(desktop?'pen':'bag'):'home')}</button><button id="motion" aria-label="${reduced?'Activar movimiento':'Pausar movimiento'}">${svg(reduced?'play':'pause')}</button>`;
 if(screen==='postal'){el('back').setAttribute('aria-label','Volver al álbum');el('back').title='Volver al álbum';el('back').innerHTML='←'}
 el('back').onclick=()=>{if(screen==='postal')return el('todas').click();if(screen==='home')edit();else if(screen==='edit'&&changed){if(confirm('¿Salir sin guardar tus últimos cambios?'))home()}else home()};
 el('motion').onclick=()=>{reduced=!reduced;paintNav();if(reduced&&travel)game(index)}
}
function show(name,html){
 clearTimeout(timer);screen=name;travel=name==='trip';stationary=name!=='home'&&name!=='trip';if(travel)tripStart=t;
 app.innerHTML=html;app.scrollTop=0;paintNav();frame();
}
function footer(n){return `<button class="ghost" id="skip">${n}</button>`}
function today(){
 const ds=new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()),v=Object.fromEntries(ds.map(o=>[o.type,o.value]));
 return {n:Date.UTC(+v.year,+v.month-1,+v.day),is28:+v.day===28}
}
function home(){
 changed=false;
 show('home',`<div class="hero"><div><div class="kicker">@@etiqueta_caratula@@</div><h1>Estación <em>28</em></h1><div class="hand">${today().is28?'@@etiqueta_fecha@@':'Dos boletos y una carta pendiente.'}</div></div>
 <div class="bottom"><button class="cta" id="go">${svg('train')} ${progress===3?'Viajar otra vez':progress?'Seguir el viaje':'Subir al tren'} ${svg('next',19)}</button><div class="accesos">${footer('Leer mi carta')}<button class="ghost" id="albumBtn">Nuestro álbum</button></div></div></div>`);
 el('albumBtn').onclick=()=>album();
 el('go').onclick=()=>trip(progress===3?0:progress);el('skip').onclick=letter
}
function trip(n){
 index=n;saveProgress(n);
 if(reduced)return game(n);
 show('trip',`<div class="trip"><div><div class="kicker">Próxima parada · 0${n+1}</div><h2>${names[n]}</h2><p class="hand">${['Guárdame el lugar junto a ti.','Quiero que veas lo que vi ese día.','Ya se ven las luces de casa.'][n]}</p></div>${footer('Llegar a la estación')}</div>`);
 timer=setTimeout(()=>game(n),5000);el('skip').onclick=()=>game(n)
}
const bosque='data:image/png;base64,@@bosque@@';
function foto(){
 show('game','<div class="stage"><article class="panel camera"><div class="kicker">Parada 02 de 03</div><h2>@@etiqueta_parada2@@</h2><p>Enfoca el recuerdo y toma la foto.</p><div class="finder"><img alt="@@etiqueta_apodoMay@@ en el bosque" id="picture"><i></i></div><input id="focal" type="range" min="0" max="100" value="12" aria-label="Enfoque del recuerdo"><div class="muted" role="status" id="hint">Desliza hacia la derecha.</div><button id="snap" class="cta">Tomar la foto</button>'+footer('Ir directo al recuerdo')+'</article></div>');
 const lens=el('picture'),range=el('focal');lens.src=verEnTren(1);
 range.oninput=()=>{const v=+range.value;lens.style.filter='blur('+Math.max(0,(86-v)/10)+'px)';el('hint').textContent=v>=86?'@@etiqueta_foco@@':'Un poquito más a la derecha…';el('picture').parentNode.classList.toggle('focused',v>=86)};
 range.oninput();
 el('snap').onclick=()=>{if(+range.value<86){el('hint').textContent='Te falta enfocar. Desliza hasta el final.';return}
 el('snap').textContent='Foto guardada en el recuerdo';el('snap').disabled=true;range.disabled=true;el('picture').parentNode.classList.add('snapped');timer=setTimeout(()=>memory(1),reduced?0:740)};
 el('skip').onclick=()=>memory(1)
}
function bouquet(){
 let stems='',flowers='';
 for(let j=0;j<28;j++){
 let a=j*2.39996,r=Math.sqrt(27-j)*9.7,x=105+r*Math.sin(a)*1.5,y=62+r*Math.cos(a);
 stems+='<path d="M'+x+' '+y+' Q105 124 '+(104-(x-105)*.25)+' 183" fill="none" stroke="#556747" stroke-width="1.7"/>';
 flowers+='<g transform="translate('+x+' '+y+') rotate('+j*17+')" fill="'+['#a72b3d','#dc4153','#c92238','#e9554d'][j%4]+'"><path stroke="#8a2135" stroke-width=".6" d="M0 -8C6 -16 16 -6 9 0C17 5 9 15 2 10C-2 18 -15 11 -9 3C-18 -2 -12 -13 -4 -8Z"/><circle r="3" fill="#ffc480"/></g>';
 }
 return '<svg class="flowers" aria-label="Veintiocho flores rojas" viewBox="0 0 210 190" width="185" height="171">'+stems+flowers+'<path d="M105 142C58 107 64 177 105 142C150 107 146 172 105 142L126 171 M105 142L88 173" fill="none" stroke="#ad3451" stroke-width="5"/></svg>'
}
function game(n){
 if(n===1)return foto();
 index=n;
 const questions=['¿Qué día del mes es nuestro? Marca el boleto.','Vamos a alumbrar la vía. Toca los faroles de izquierda a derecha.','Une los dos caminos. Toca cada tramo para girarlo hasta que la vía quede horizontal.'];
 const rails=`<svg viewBox="0 0 60 60" aria-hidden="true" stroke="currentColor" stroke-linecap="round"><path stroke-width="6" opacity=".6" d="M10 13V47 M30 13V47 M50 13V47"/><path stroke-width="3" d="M1 20H59 M1 40H59"/></svg>`;
 show('game',`<div class="stage"><article class="panel"><div class="kicker">Parada 0${n+1} de 03</div><h2>${names[n]}</h2><p>${questions[n]}</p>
 <div class="plays">${[0,1,2].map(i=>`<button class="tile" aria-label="${n===0?'Día '+(27+i):n===1?'Farol '+(i+1):'Girar tramo '+(i+1)}">${n===0?27+i:n===1?svg('lamp'):rails}</button>`).join('')}</div>
 <p class="muted" role="status" id="hint">${['Un boleto para dos.','Faltan tres luces.','@@etiqueta_pista@@'][n]}</p>${footer('Ir directo al recuerdo')}</article></div>`);
 const tiles=Array.from(document.querySelectorAll('.tile'));let lights=0,steps=[1,2,3],won=false;
 function turn(){tiles.forEach((b,j)=>{b.querySelector('svg').style.transform='rotate('+(45*steps[j])+'deg)';b.classList.toggle('on',steps[j]%4===0);b.setAttribute('aria-label','Tramo '+(j+1)+(steps[j]%4===0?' alineado':', toca para girar'))})}
 if(n===2)turn();
 function win(){won=true;el('hint').textContent=['@@etiqueta_cierre@@','¡Ya podemos seguir!','Llegamos a casa.'][n];for(const b of tiles)b.classList.add('done');timer=setTimeout(()=>memory(n),800)}
 tiles.forEach((b,i)=>b.onclick=()=>{
  if(won)return;
  if(n===0){if(i===1){b.classList.add('on');win()}else el('hint').textContent=i===0?'@@etiqueta_casi@@':'Un día antes, jajaja.'}
  if(n===1){if(i!==lights){el('hint').textContent='Sigue con el farol '+(lights+1)+'.';return}b.classList.add('on');lights++;el('hint').textContent=lights===1?'Dos más.':'¡Una más!';if(lights===3)win()}
  if(n===2){if(steps[i]%4===0)return;steps[i]++;turn();const left=steps.filter(k=>k%4).length;el('hint').textContent=left===1?'Falta un tramo.':'Faltan '+left+' tramos.';if(!left)win()}
 });
 el('skip').onclick=()=>memory(n)
}
function memory(n){
 show('memory',`<div class="stage"><article class="note"><div class="kicker">${names[n]} · 0${n+1}</div>
 <div class="hand">${['Ya casi, jajaja','La foto que elegí','Los dos árboles'][n]}</div>
 ${verEnTren(n)?`<img class="photo" alt="Nuestro recuerdo de ${names[n]}" src="${verEnTren(n)}">`:''}<p>${esc(story.recuerdos[n])}</p>
 <button id="more" class="cta">${n===2?'Recoger mi carta':'Siguiente parada'} ${svg('next',19)}</button></article></div>`);
 el('more').onclick=()=>n===2?envelope():trip(n+1)
}
function envelope(){
 saveProgress(3);
 show('envelope',`<div class="stage"><article class="panel"><div class="kicker">Entrega especial</div><h2>@@etiqueta_titulo@@</h2><button id="env" class="envelope" aria-label="Abrir mi carta"><b>28</b></button><p class="hand">@@etiqueta_sello@@</p></article></div>`);
 el('env').onclick=()=>{el('env').classList.add('open');el('env').disabled=true;timer=setTimeout(letter,reduced?0:790)}
}
function letter(){
 const d=today(),dias=Math.floor((d.n-Date.parse(story.fecha))/86400000);
 const tag=d.is28?'@@etiqueta_aniversario@@':dias>=0?(dias.toLocaleString('es-MX')+' días juntos'):'@@etiqueta_salida@@';
 show('letter',`<div class="stage"><article class="note letter"><div class="kicker">${tag}</div><small style="text-align:center;color:#834357">${story.fecha?("Desde el "+new Intl.DateTimeFormat("es-MX",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(story.fecha))):""}</small><h2>${esc(story.saludo)}</h2>
 ${story.voz?`<small>Un mensaje de voz para ti.</small><audio preload="metadata" controls src="${story.voz}"></audio>`:''}
 ${story.carta.split(/\n\s*\n/).map(v=>`<p>${esc(v)}</p>`).join('')}
 <div class="hand" style="white-space:pre-line">${esc(story.firma)}</div><hr><button id="hug" class="cta">${svg('heart',20)} Un abrazo</button>
 <div class="hand end" id="last" role="status"></div>
 <div class="acciones" style="color:#702f49"><button class="ghost" style="text-decoration-color:currentColor" id="finalAlbum">Nuestro álbum</button><button class="ghost" style="text-decoration-color:currentColor" id="end">Volver a la estación</button></div>
 </article></div>`)
 el('end').onclick=home;el('finalAlbum').onclick=()=>album();
 el('hug').onclick=()=>{el('last').innerHTML=bouquet()+'<br>@@etiqueta_ramo@@';el('hug').remove();el('last').scrollIntoView({block:'center',behavior:reduced?'auto':'smooth'})}
}
window.pauseJourney=()=>{const a=document.querySelector('audio');if(a)a.pause()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseJourney();if(desktop&&saveId)guardarAlbum(true)}});
window.volverEnAndroid=()=>{
 if(screen==='home')return false;
 if(screen==='postal'&&el('dorso')&&!el('dorso').hidden)el('girar').click();
 else el('back').click();
 return true;
};
const maxSize=24*1024*1024;
function valid(d){
 if(!d||d.version!==1||!['saludo','firma','carta'].every(k=>typeof d[k]==='string'&&d[k].trim()&&d[k].length<50000)||typeof d.fecha!=='string'||(d.fecha&&!/^\d{4}-\d\d-\d\d$/.test(d.fecha)))return false;
 if(d.fecha&&(!Number.isFinite(Date.parse(d.fecha))||new Date(d.fecha).toISOString().slice(0,10)!==d.fecha))return false;
 if(!Array.isArray(d.recuerdos)||d.recuerdos.length!==3||!d.recuerdos.every(v=>typeof v==='string'&&v.trim()&&v.length<8000))return false;
 if(!Array.isArray(d.fotos)||d.fotos.length!==3||!d.fotos.every(v=>v===''||(typeof v==='string'&&v.startsWith('data:image/jpeg;base64,')&&!/[^A-Za-z0-9+/=]/.test(v.slice(23)))))return false;
 if(!('relatos' in d)){d.relatos=story.relatos.slice();d.credencial=story.credencial;d.camara=story.camara}
 if(!Array.isArray(d.relatos)||d.relatos.length!==17||!d.relatos.every(v=>typeof v==='string'&&v.length<=5000))return false;
 if(![0,6].includes(d.camara)||typeof d.credencial!=='string'||(d.credencial&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(d.credencial)))return false;
 return d.voz===''||(typeof d.voz==='string'&&/^data:audio\/(mpeg|mp4|aac|ogg|webm|wav);base64,/.test(d.voz)&&!/[^A-Za-z0-9+/=]/.test(d.voz.split(',').slice(1).join(',')));
}
function readFile(f){return new Promise((ok,bad)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=bad;r.readAsDataURL(f)})}
async function imageData(f){
 const url=await readFile(f),im=new Image();im.src=url;await im.decode();
 const m=Math.min(1,1440/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=im.naturalWidth*m;c.height=im.naturalHeight*m;
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.84);
}
function edit(){
 working=JSON.parse(JSON.stringify(story));
 const field=(key,label,v,rows=0)=>`<label>${label}${rows?`<textarea id="${key}" rows="${rows}">${esc(v)}</textarea>`:`<input type="${key==='fecha'?'date':'text'}" id="${key}" value="${esc(v)}">`}</label>`;
 show('edit',`<div class="stage"><article class="panel form"><h2>${desktop?'@@etiqueta_editor@@':'Mi boleto'}</h2>
 <small>${desktop?'Edita la carta, las tres paradas y la voz. Las dedicatorias se escriben en «Nuestro álbum». La foto 06 ya viene en el visor del bosque.':'@@etiqueta_enviar@@, selecciónalo aquí. La carta incluida se puede leer sin importar nada.'}</small>
 <label>Abrir un viaje (.json)<input type="file" accept=".json,application/json" id="load"></label>
 <small>Este archivo puede incluir fotos y voz sin cifrar. Guárdalo en privado.</small>
 ${desktop?`<section>
 ${field('fecha','Fecha para el contador (opcional)',working.fecha)}
 ${names.map((v,i)=>`<section>${field('r'+i,'0'+(i+1)+' · '+v,working.recuerdos[i],4)}<label>Foto opcional<input id="f${i}" type="file" accept="image/jpeg,image/png,image/webp"></label><div id="v${i}"></div></section>`).join('')}
 </section><section>
 ${field('saludo','Saludo',working.saludo)}${field('carta','La carta',working.carta,12)}${field('firma','Firma',working.firma,2)}
 <label>Tu voz · M4A o MP3, hasta 12 MB<input id="voz" type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4"></label><div id="v3"></div>
 <small>Primero descarga una copia de tu viaje. La vista previa local puede perderse si borras los datos del navegador.</small>
 <button class="cta" id="pack">Descargar mi viaje</button><button class="ghost" id="preview">Guardar y ver la portada</button></section>`:''}
 <button class="ghost" id="reset">Restaurar carta incluida</button><br><button class="ghost" id="exit">Volver a la portada</button>
 </article></div>`);
 el('exit').onclick=()=>el('back').click();
 async function apply(d){
  if(!valid(d))return toast('Revisa el saludo, la firma, la carta y los tres recuerdos.');
  story=d;let persisted=true;try{await storeData(story)}catch{persisted=false}if(desktop)sessionOnly=!persisted;
  saveProgress(0);home();toast(persisted?'Viaje listo.':'Solo se guardó para esta sesión. Conserva el archivo del viaje.')
 }
 el('load').onchange=async e=>{
  try{const f=e.target.files[0];if(!f)return;if(f.size>maxSize)return toast('El archivo supera 24 MB.');
  let d=JSON.parse(await f.text());if(!valid(d))return toast('Elige un archivo de Estación 28 válido.');
  if(confirm('¿Reemplazar la edición actual por este viaje?'))await apply(d)}catch{toast('No se pudo abrir el archivo.')}
 };
 el('reset').onclick=()=>{if(confirm('¿Restaurar la carta inicial y quitar tus cambios de este dispositivo?'))apply(JSON.parse(JSON.stringify(defaults)))};
 if(!desktop)return;
 app.oninput=()=>{if(screen==='edit')changed=true};
 function media(i){
  const src=i===3?working.voz:working.fotos[i];
  el('v'+i).innerHTML=src?(i===3?`<audio controls src="${src}"></audio>`:`<img alt="Vista previa" src="${src}">`)+`<button class="ghost" id="del${i}">Quitar ${i===3?'voz':'foto'}</button>`:'';
  if(src)el('del'+i).onclick=()=>{changed=true;if(i===3)working.voz='';else working.fotos[i]='';el(i===3?'voz':'f'+i).value='';media(i)}
 }
 for(let i=0;i<4;i++){
  media(i);
  el(i===3?'voz':'f'+i).onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   if(f.size>(i===3?12:22)*1024*1024)return toast('Archivo demasiado grande.');
   const target=working;
   activeFile++;
   try{
    if(i===3){if(!/\.(mp3|m4a)$/i.test(f.name))throw Error();target.voz='data:audio/'+(/\.mp3$/i.test(f.name)?'mpeg':'mp4')+';base64,'+(await readFile(f)).split(',')[1]}
    else target.fotos[i]=await imageData(f);
    if(screen==='edit'&&target===working){changed=true;media(i)}
   }catch{toast('Prueba con JPG, PNG, M4A o MP3.')}finally{activeFile--}
  }
 }
 function gather(){
  if(activeFile){toast('Espera a que se cargue el archivo.');return}
  for(let k of ['saludo','carta','firma','fecha'])working[k]=el(k).value.trim();
  working.recuerdos=names.map((_,i)=>el('r'+i).value.trim());
  if(!valid(working)){toast('Revisa la fecha, el saludo, la firma, la carta y los tres recuerdos.');return}
  let b=new Blob([JSON.stringify(working)],{type:'application/json'});
  if(b.size>maxSize){toast('El viaje supera 24 MB. Acorta la nota de voz.');return}
  return b;
 }
 el('pack').onclick=()=>{const b=gather();if(!b)return;const a=document.createElement('a');a.download='@@etiqueta_doc@@';a.href=URL.createObjectURL(b);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),12000);toast('Importa el archivo en la tablet desde el maletín.')};
 el('preview').onclick=()=>{if(gather())apply(working)}
}
window.addEventListener('beforeunload',e=>{if(changed||(desktop&&(sessionOnly||escribiendo||saveId||activeFile))){e.preventDefault();e.returnValue=''}});
start();
