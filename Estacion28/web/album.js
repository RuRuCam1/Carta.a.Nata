const fotosAlbum=@@album@@;
const numero=n=>String(n).padStart(2,'0');
const fuente=n=>n===17?story.credencial:fotosAlbum[n-1].src;
const total=()=>desktop||story.credencial?17:16;
const verEnTren=n=>story.fotos[n]||(n===1?(story.camara?fuente(story.camara):bosque):'');
let alturaAlbum=0,saveId,sessionOnly=false;
function descargar(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function viajeCompleto(){
 if(activeFile){toast('Espera a que termine de cargar la imagen.');return false}
 if(!valid(story)){toast('Revisa los textos y las imágenes del viaje.');return false}
 if(new Blob([JSON.stringify(story)]).size>maxSize){toast('El viaje supera 24 MB. Usa una nota de voz más corta.');return false}
 return true
}
function copiaViaje(){
 if(viajeCompleto()){
  descargar(new Blob([JSON.stringify(story)],{type:'application/json'}),'@@etiqueta_doc@@');
  toast('Para abrirlo en la app, usa el maletín de la portada.')
 }
}
function regalo(){
 if(!viajeCompleto())return;
 const carga=JSON.parse(JSON.stringify(story));if(!carga.credencial)carga.relatos[16]='';
 const payload=JSON.stringify(carga).replaceAll('<','\\u003c');
 const html=plantilla.replace('const desktop=true;', 'const desktop=false;')
  .replace(/\/\*CARTA_INICIO\*\/[\s\S]*?\/\*CARTA_FIN\*\//,()=> 'const defaults='+payload+';');
 descargar(new Blob([html],{type:'text/html;charset=utf-8'}),'@@etiqueta_html@@');
 toast('Abre tu copia sin conexión para revisar la sorpresa.')
}
function album(restore=false){
 const blocks=[[1,3,'@@etiqueta_carpeta1@@'],[4,8,'@@etiqueta_carpeta2@@'],[9,14,'@@etiqueta_carpeta3@@'],[15,total(),'@@etiqueta_carpeta4@@']];
 const visibles=story.relatos.slice(0,story.credencial?17:16);
 const escritos=visibles.filter(s=>s.trim()).length;
 const siguiente=visibles.findIndex(s=>!s.trim())+1;
 const tarjeta=n=>{
  const f=fotosAlbum[n-1],src=fuente(n);
  return `<button class="print ${src?'':'reservada'}" data-id="${n}" aria-label="Foto ${numero(n)} · ${esc(f.caption)}${story.relatos[n-1].trim()?', con dedicatoria':''}"><span class="fotograma">${src?`<img loading="lazy" decoding="async" src="${f.thumb||src}" alt="${esc(f.caption)}">`:'<span class="carnet">@@etiqueta_carnet@@<br><b>@@etiqueta_socio@@</b><br>＋</span>'}</span><span class="pie"><b>${numero(n)}</b>${f.day||(!src?'Añadir credencial':n===17?'Credencial':n===15?'@@etiqueta_detalle1@@':'@@etiqueta_detalle2@@')}${story.relatos[n-1].trim()?'<span class="sello" aria-label="Con dedicatoria">♥</span>':''}</span></button>`
 };
 show('album',`<div class="archivo"><div class="rollo"><header><div class="kicker">Estación 28 · @@etiqueta_equipo@@</div><h2>${desktop?'Detrás de cada foto':'Nuestro álbum'}</h2>
 ${desktop?`<div class="avance"><span>${escritos} de ${visibles.length} fotos con dedicatoria</span>
 ${siguiente?`<button class="pill" id="continuar">Seguir con la ${numero(siguiente)} →</button>`:'<span>♥</span>'}</div>
 <div class="acciones"><button id="json" class="pill">Guardar viaje (.json)</button><button id="wr" class="pill principal">@@etiqueta_exportar@@</button><button id="carta" class="ghost">Editar carta o importar</button></div>
 <small>Elige una foto para escribir al reverso. Guarda el viaje antes de cerrar.${story.credencial?'':' La 17 espera la @@etiqueta_credencial@@.'}</small>`:'<div class="hand">Para volver a verte como te vi ese día.</div>'}
 </header>${blocks.map(([a,b,label])=>`<section class="grupo"><div class="fechador"><h3>${label}</h3><span>${numero(a)} — ${numero(b)}</span></div><div class="cuadros">${Array.from({length:b-a+1},(_,i)=>tarjeta(i+a)).join('')}</div></section>`).join('')}
 <div class="acciones"><button class="pill" id="volver">Volver a la estación</button>${desktop?'<button class="pill principal" id="copia">Guardar viaje (.json)</button>':'<button class="pill principal" id="leer">Leer mi carta</button>'}</div>
 </div></div>`);
 document.querySelectorAll('.print').forEach(node=>node.onclick=()=>{alturaAlbum=app.scrollTop;postal(+node.dataset.id)});
 el('volver').onclick=home;
 if(desktop){
  if(siguiente)el('continuar').onclick=()=>document.querySelector('[data-id="'+siguiente+'"]').click();
  el('json').onclick=el('copia').onclick=copiaViaje;el('wr').onclick=regalo;el('carta').onclick=edit}
 else el('leer').onclick=letter;
 if(restore)app.scrollTop=alturaAlbum;
}
async function guardarAlbum(silencio=false){
 if(!desktop)return;
 clearTimeout(saveId);saveId=null;const intento=++guardo;escribiendo=true;
 try{await storeData(story);sessionOnly=false}
 catch{sessionOnly=true}
 if(intento!==guardo)return;escribiendo=false;
 const sitio=el('estado');
 const aviso=sessionOnly?'Solo en esta sesión. Descarga el viaje antes de cerrar.':'Guardado en este navegador.';
 if(sitio)sitio.textContent=aviso;
 if(sessionOnly&&!silencio&&!sitio)toast(aviso);
}
let guardo=0,escribiendo=false;
function postal(n){
 const src=fuente(n),f=fotosAlbum[n-1],relato=story.relatos[n-1].trim(),puedeGirar=!desktop&&relato;
 const text=desktop?`<div class="escribe form">
 <label for="relato">@@etiqueta_titulo@@, al reverso de la ${numero(n)}</label>
 <textarea id="relato" rows="6" maxlength="5000" placeholder="${esc(f.prompt)}">${esc(story.relatos[n-1])}</textarea>
 <small class="cuenta"><span id="largo">${story.relatos[n-1].length}</span> / 5000</small>
 <small id="estado" role="status">${sessionOnly?'Solo en esta sesión. Descarga tu viaje.':'Tu dedicatoria aparecerá al tocar la foto.'}</small>
 ${n===17?`<label>${src?'Cambiar':'Añadir'} @@etiqueta_credencial@@<input type="file" id="@@etiqueta_idTarjeta@@" accept="image/jpeg,image/png,image/webp"></label>
 <small>Tapa antes el QR y el número de socio. @@etiqueta_destinatario@@</small>
 ${src?'<button class="ghost" id="quitar">Quitar la credencial</button>':''}`:''}
 ${n===6?`<label class="opcion"><input type="checkbox" id="esBosque" ${story.camara===6?'checked':''}> Usar esta foto en el @@etiqueta_parada2@@</label><small>Si subes otra imagen para la segunda parada, tendrá prioridad.</small>`:''}
 <div class="acciones"><button class="pill principal" id="listo">Guardar y volver</button><button id="backup" class="ghost">Descargar viaje</button></div>
 </div>`:'';
 show('postal',`<div class="archivo sola"><section class="visor"><div class="pasos">
 <button class="pill" id="antes" aria-label="Foto anterior">←</button>
 <button id="todas" class="ghost">${numero(n)} / ${total()} · Ver todas</button>
 <button class="pill" id="luego" aria-label="Foto siguiente">→</button></div>
 <div class="pliego ${desktop?'doble':''}">
 <div class="sobreFoto"><div class="frente" id="frente">${src?`<img id="vista" src="${src}" alt="${esc(f.caption)}">`:'<span class="carnet">@@etiqueta_carnet@@<br><b>@@etiqueta_socio@@</b><br>Tu lugar está reservado</span>'}
 <div class="firmaFoto">${esc(f.day?f.day+(desktop?' · '+f.time:''):f.caption)}</div></div>
 ${puedeGirar?`<article class="dorso" id="dorso" hidden><div class="kicker">@@etiqueta_reverso@@ · ${numero(n)}</div><p>${esc(relato)}</p><div class="hand">@@etiqueta_autor@@</div></article><button id="girar" class="pill principal">Leer el reverso</button>`:''}
 </div>${text}</div>
 </section></div>`);
 const salir=fn=>{if(activeFile)return toast('Espera a que termine de cargar la imagen.');if(desktop)guardarAlbum();fn()};
 el('antes').onclick=()=>salir(()=>postal(n===1?total():n-1));
 el('luego').onclick=()=>salir(()=>postal(n===total()?1:n+1));
 el('todas').onclick=()=>salir(()=>album(true));
 if(puedeGirar){
  el('girar').onclick=()=>{let b=el('dorso'),v=el('frente');b.hidden=!b.hidden;v.hidden=!b.hidden;
   el('girar').textContent=b.hidden?'Leer el reverso':'Volver a la foto';app.scrollTop=0};
  el('vista').onclick=()=>el('girar').click();el('vista').style.cursor='pointer'
 }
 if(!desktop)return;
 const guardar=()=>{clearTimeout(saveId);el('estado').textContent='Guardando…';saveId=setTimeout(()=>guardarAlbum(true),280)};
 el('relato').oninput=e=>{story.relatos[n-1]=e.target.value;el('largo').textContent=e.target.value.length;guardar()};
 el('listo').onclick=()=>el('todas').click();el('backup').onclick=copiaViaje;
 if(el('esBosque'))el('esBosque').onchange=e=>{story.camara=e.target.checked?6:0;guardar()};
 if(n===17){
  el('@@etiqueta_idTarjeta@@').onchange=async e=>{
   const file=e.target.files[0];if(!file||activeFile)return;
   if(file.size>22*1024*1024)return toast('Elige una imagen de menos de 22 MB.');
   activeFile++;
   try{const jpg=await imageData(file);
    if(new Blob([JSON.stringify({...story,credencial:jpg})]).size>maxSize)return toast('El viaje supera 24 MB. Reduce la nota de voz.');
    story.credencial=jpg;postal(17);await guardarAlbum()
   }catch{toast('Elige una imagen JPG, PNG o WebP.')}finally{activeFile--}
  };
  if(el('quitar'))el('quitar').onclick=()=>{if(confirm('¿Quitar la credencial y conservar tu dedicatoria?')){story.credencial='';postal(17);guardarAlbum()}}
 }
}

