const pastShows = pastEvents.filter(event => event.kind !== 'Afterparty');
const futureShows = TOUR.upcoming;
const allShows = [...pastShows, ...futureShows];
const tourPercent = Math.round(100 * pastShows.length / allShows.length);
$('tour-progress').value = tourPercent;
$('progress-pct').textContent = tourPercent + '%';
$('progress-label').textContent = pastShows.length + ' / ' + allShows.length + ' shows played · ' +
  futureShows.length + ' upcoming · 2026–27';
function showSummary(element, label, show) {
  element.innerHTML = '<small>' + label + '</small><strong>' + escapeHTML(show.city) + '</strong><span>' +
    fullDate(show.date) + ' · ' + escapeHTML(show.festival || show.venue) + '</span>' +
    (show.surprise.length ? '<span>Surprise song · ' + escapeHTML(show.surprise.join(' + ')) + '</span>' : '');
}
const activeShow=()=>futureShows.find(item=>!isPast(item));
function renderNextStop(){
  const next=$('next-show');
  const today=localDay();
  const show=activeShow();
  if(!show){next.innerHTML='<div class="ticket-body"><small>NEXT STOP</small><strong>No upcoming shows</strong></div>';return;}
  const days=Math.max(0,Math.round((Date.parse(show.date)-today)/86400000));
  next.innerHTML='<div class="ticket-body"><small>✈ &nbsp; NEXT STOP</small><strong>'+escapeHTML(show.city)+'</strong><span>'+
    (show.end?dateLabel(show.date)+' – '+fullDate(show.end):fullDate(show.date))+' · '+escapeHTML(show.festival||show.venue)+
    '</span></div><div class="ticket-stub"><strong>'+(days||'Today')+'</strong><span>'+
    (days===1?'day to go':days>1?'days to go':'show day')+'</span></div>';
}
showSummary($('last-show'),'LAST SHOW',pastShows.at(-1));

const map = $('world-map');
const mapViews = {world:[0,0,900,350],americas:[125,34,235,322],europe:[408,34,126,104],asia:[565,81,335,238]};
const countryGroups = [
 ['United Kingdom','europe',55,-5,'Belfast|Glasgow|Birmingham, UK|London|Manchester|Cardiff|Donington Park|Halifax|Newport, Isle of Wight|Cornwall'],
 ['Ireland','europe',52,-12,'Dublin'],
 ['Belgium','europe',49,1,'Antwerp|Werchter'],
 ['Netherlands','europe',54,5,'Amsterdam|Landgraaf'],
 ['France','europe',46,1,'Paris'],
 ['Germany','europe',51,12,'Cologne|Hamburg|Berlin|Munich|Mainz'],
 ['Norway','europe',62,8,'Oslo (Bærum)'],
 ['Sweden','europe',62,21,'Stockholm'],
 ['Denmark','europe',57,10,'Copenhagen'],
 ['Poland','europe',53,23,'Łódź|Gdynia'],
 ['Czechia','europe',49,17,'Ostrava'],
 ['Austria','europe',46,14,'Graz|Vienna'],
 ['Hungary','europe',46,23,'Budapest|Debrecen'],
 ['Romania','europe',49,28,'Bonțida'],
 ['Bulgaria','europe',42,23,'Sofia'],
 ['Türkiye','europe',39,34,'Istanbul'],
 ['Italy','europe',42,13,'Assago (Milan)|Mantova|Rome'],
 ['Spain','europe',40,-2,'Madrid|Valencia'],
 ['Portugal','europe',37,-10,'Lisbon|Oeiras'],
 ['Canada','americas',59,-105,'Hamilton|Montreal|Vancouver|Calgary|Toronto'],
 ['United States','americas',36,-101,''],
 ['Mexico','americas',21,-100,'Mexico City|Guadalajara (Zapopan)'],
 ['Colombia','americas',6,-72,'Bogotá'],
 ['Peru','americas',-11,-67,'Lima'],
 ['Brazil','americas',-14,-49,'São Paulo|Belo Horizonte'],
 ['Chile','americas',-39,-78,'Santiago'],
 ['Argentina','americas',-42,-61,'Buenos Aires'],
 ['India','asia',24,79,'Mumbai'],
 ['Thailand','asia',18,99,'Bangkok'],
 ['Malaysia','asia',6,100,'Kuala Lumpur'],
 ['Singapore','asia',-2,106,'Singapore'],
 ['Indonesia','asia',-10,116,'Jakarta'],
 ['Philippines','asia',12,128,'Manila (Pasay)'],
 ['South Korea','asia',38,123,'Seoul (Goyang)'],
 ['Japan','asia',41,145,'Tokyo'],
 ['Taiwan','asia',27,124,'Taipei'],
 ['Hong Kong','asia',24,109,'Hong Kong'],
 ['Australia','asia',-27,133,'Brisbane|Sydney|Melbourne|Adelaide|Perth'],
 ['New Zealand','asia',-44,168,'Auckland']
];
const countryByCity = new Map(countryGroups.flatMap(([country,,,,cities])=>cities?cities.split('|').map(city=>[city,country]):[]));
const countryFor = city => countryByCity.get(city)||'United States';
const playedCities = new Set(pastShows.map(cityName));
const upcomingCities = new Set(futureShows.map(cityName));
const project = ([lat,lon]) => [(lon+180)*2.5,(83-lat)*2.5];
const coordinates = event => project(TOUR.locations[cityName(event)]);
function route(shows){
  return shows.slice(1).map((show,index)=>{
    const [x,y]=coordinates(shows[index]);
    const [nx,ny]=coordinates(show);
    if(Math.abs(nx-x)<=450) return 'M'+x+','+y+'L'+nx+','+ny;
    const wrap=nx>x?-900:900;
    return 'M'+x+','+y+'L'+(nx+wrap)+','+ny+'M'+(x-wrap)+','+y+'L'+nx+','+ny;
  }).join('');
}
const mapBackground='<title>5SOS world tour stops</title><path class="land" fill-rule="evenodd" d="'+TOUR.land+'"/>'+
  '<path class="route-played" d="'+route(pastShows)+'"/><path class="route-upcoming" d="'+route([pastShows.at(-1),...futureShows])+'"/>';
const mapDots=[...new Set([...playedCities,...upcomingCities])].map(city=>{
  const [x,y]=project(TOUR.locations[city]);
  const played=playedCities.has(city);
  return (upcomingCities.has(city)?'<circle class="map-dot-upcoming" cx="'+x+'" cy="'+y+'" r="'+(played?3.4:2.2)+'"/>':'')+
    (played?'<circle class="map-dot-played" cx="'+x+'" cy="'+y+'" r="1.7"/>':'');
}).join('');
let currentMap='world';
function renderMap(region){
  currentMap=region;
  map.setAttribute('viewBox',mapViews[region].join(' '));
  map.setAttribute('data-region',region);
  const labels=countryGroups.filter(([,area])=>area===region).map(([name,,lat,lon])=>{
    const [x,y]=project([lat,lon]);
    return '<text class="map-label" x="'+x+'" y="'+y+'">'+escapeHTML(name)+'</text>';
  });
  const active=activeShow();
  let marker='';
  if(active){
    const [x,y]=coordinates(active);
    const [left,top,width,height]=mapViews[region];
    if(x>=left&&x<=left+width&&y>=top&&y<=top+height){
      const nearRight=x>left+width*.74;
      const font=region==='world'?12:region==='europe'?3.8:7;
      marker='<circle class="map-current" cx="'+x+'" cy="'+y+'" r="'+font*.52+'"/>'+
        '<text class="map-city-label" x="'+(x+(nearRight?-1:1)*font*.7)+'" y="'+Math.max(top+font,y-font*.42)+
        '" font-size="'+font+'" text-anchor="'+(nearRight?'end':'start')+'">'+escapeHTML(cityName(active))+'</text>';
    }
  }
  map.innerHTML=mapBackground+mapDots+labels.join('')+marker;
}
renderMap(currentMap);
renderTour();
renderNextStop();
let lastCalendarDay=localDay();
window.setInterval(()=>{
  if(lastCalendarDay===localDay()) return;
  lastCalendarDay=localDay();
  renderNextStop();
  renderMap(currentMap);
  renderTour();
  renderStampOptions();
},60000);
$('map-controls').addEventListener('click',event=>{
  const button=event.target.closest('[data-map]');
  if(!button) return;
  renderMap(button.dataset.map);
  $('map-controls').querySelectorAll('button').forEach(control=>control.setAttribute('aria-pressed',String(control===button)));
});


const stampKey = event => event.date + '|' + event.city;
const stampable = new Map(allShows.map(event=>[stampKey(event),event]));
const passportStorage='eas-passport-v1';
const passportPrefix='5SOS-';
const stampsPerPage=4;
let chosenStamps=[];
let stampPositions=Object.create(null);
let passportPage=0;
let editingPassport=false;
let selectedStamp=null;
let passportId;
function validStamps(values) {
  if(!Array.isArray(values) || values.some(value=>typeof value!=='string'||!stampable.has(value))) {
    throw new Error('Invalid show stamp');
  }
  return [...new Set(values)].sort();
}
function readPassport(value){
  const stamps=validStamps(Array.isArray(value)?value:value?.stamps);
  const positions=Object.create(null);
  for(const id of stamps){
    const point=value?.positions?.[id];
    if(Array.isArray(point)&&point.length===2&&point.every(n=>Number.isFinite(n)&&n>=0&&n<=1)) positions[id]=point;
  }
  return {stamps,positions,id:/^[A-Z0-9]{6}$/.test(value?.id||'')?value.id:null};
}
try {
  const saved=readPassport(JSON.parse(localStorage.getItem(passportStorage)||'[]'));
  chosenStamps=saved.stamps;
  stampPositions=saved.positions;
  passportId=saved.id;
}catch { chosenStamps=[]; }
const idAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
if(!passportId) passportId=Array.from(crypto.getRandomValues(new Uint8Array(6)),byte=>idAlphabet[byte%idAlphabet.length]).join('');
const idText=()=> '5SOSFam - '+passportId;
const passportState=()=>({stamps:chosenStamps,positions:stampPositions,id:passportId});
try{localStorage.setItem(passportStorage,JSON.stringify(passportState()));}catch{}
if(chosenStamps.length) passportPage=1;
const stampColors=['#ff84b4','#e6fa7b','#7edee4','#ffac72','#c3a5ff','#f8d887','#9ce5b0','#f3a4df'];
function stampColor(show){
  const country=countryFor(cityName(show));
  let hash=2166136261;
  for(const char of country) hash=Math.imul(hash^char.codePointAt(0),16777619);
  return stampColors[(hash>>>0)%stampColors.length];
}
const stampPosition=(id,index)=>stampPositions[id]||[index%2,Math.floor(index/2)];
function renderStampOptions(){
  const picker=$('stamp-date');
  const selected=picker.value;
  picker.innerHTML=allShows.filter(isPast).map(show=>'<option value="'+escapeHTML(stampKey(show))+'">'+
    escapeHTML(cityName(show)+' · '+fullDate(show.date))+'</option>').join('');
  if(stampable.has(selected)&&isPast(stampable.get(selected))) picker.value=selected;
}
renderStampOptions();
function makeCode(){
  const bytes=new TextEncoder().encode(JSON.stringify(passportState()));
  return passportPrefix+btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join(''));
}
function passportPages(){return Math.max(1,Math.ceil(chosenStamps.length/stampsPerPage));}
function pageStamps(page){return chosenStamps.slice((page-1)*stampsPerPage,page*stampsPerPage).map(id=>stampable.get(id));}
function passportSheet(page,editable){
  const shows=pageStamps(page);
  return '<div class="book-page"><h3>Tour stamps · '+page+'</h3>'+(shows.length?
    '<div class="stamp-paper"><div class="stamp-field">'+shows.map((show,index)=>{
      const id=stampKey(show);
      const [x,y]=stampPosition(id,index);
      const name=escapeHTML(cityName(show));
      return '<div class="star-stamp'+(id===selectedStamp&&editable?' selected-stamp':'')+'" style="left:'+x*100+'%;top:'+y*100+'%;--stamp-color:'+stampColor(show)+'" '+
        (editable?'data-stamp="'+escapeHTML(id)+'" tabindex="0" aria-label="Move '+name+' stamp"':'')+
        '><div class="star-face"><strong>'+name+'</strong><small>5SOS World Tour</small></div>'+
        '</div>';
    }).join('')+'</div></div>':'<p>Your concert stamps will appear here.</p>')+'</div>';
}
function updatePassport(){
  passportPage=Math.max(0,Math.min(passportPage,passportPages()));
  $('passport-book').innerHTML=passportPage===0?
    '<div class="book-cover"><b aria-hidden="true">★</b><h3>5SOS PASSPORT</h3><p>EVERYONE’S A STAR! WORLD TOUR<br>'+idText()+'</p></div>':
    passportSheet(passportPage,editingPassport);
  $('passport-id').value=idText();
  $('passport-edit').textContent=editingPassport?'Done':'Edit passport';
  $('stamp-editor').hidden=!editingPassport;
  $('stamp-help').hidden=!editingPassport;
  $('stamp-delete').disabled=!selectedStamp||!editingPassport;
  $('page-prev').disabled=passportPage===0;
  $('page-next').disabled=passportPage===passportPages();
  $('page-next').textContent=passportPage===0?'Open passport':'Next';
  $('page-label').textContent=passportPage===0?chosenStamps.length+' stamps':passportPage+' / '+passportPages();
  $('passport-code').value=makeCode();
}
$('passport-edit').addEventListener('click',()=>{
  editingPassport=!editingPassport;
  selectedStamp=null;
  if(editingPassport&&passportPage===0) passportPage=1;
  updatePassport();
});
function savePassport(message){
  try { localStorage.setItem(passportStorage,JSON.stringify(passportState())); }
  catch { message+=' Browser storage is unavailable. Copy your passport code to keep your stamps.'; }
  $('passport-note').textContent=message;
  updatePassport();
}
$('page-prev').addEventListener('click',()=>{passportPage--;selectedStamp=null;updatePassport();});
$('page-next').addEventListener('click',()=>{passportPage++;selectedStamp=null;updatePassport();});
$('stamp-add').addEventListener('click',()=>{
  const id=$('stamp-date').value;
  if(!editingPassport||!stampable.has(id)||!isPast(stampable.get(id))) return;
  if(chosenStamps.includes(id)){
    $('passport-note').textContent='This show already has a stamp.';
    return;
  }
  chosenStamps=validStamps([...chosenStamps,id]);
  passportPage=Math.floor(chosenStamps.indexOf(id)/stampsPerPage)+1;
  selectedStamp=id;
  savePassport('Stamp added.');
});
$('stamp-delete').addEventListener('click',()=>{
  if(!editingPassport||!selectedStamp) return;
  chosenStamps=chosenStamps.filter(stamp=>stamp!==selectedStamp);
  delete stampPositions[selectedStamp];
  selectedStamp=null;
  savePassport('Stamp removed.');
});
const passportBook=$('passport-book');
function selectStamp(stamp){
  selectedStamp=stamp.dataset.stamp;
  passportBook.querySelectorAll('[data-stamp]').forEach(item=>item.classList.toggle('selected-stamp',item===stamp));
  $('stamp-delete').disabled=false;
}
passportBook.addEventListener('focusin',event=>{
  if(editingPassport&&event.target.dataset.stamp) selectStamp(event.target);
});
const clampStamp=value=>Math.max(0,Math.min(1,value));
let dragStamp=null;
function placeStamp(stamp,x,y){
  const point=[clampStamp(x),clampStamp(y)];
  stampPositions[stamp.dataset.stamp]=point;
  stamp.style.left=point[0]*100+'%';
  stamp.style.top=point[1]*100+'%';
}
function commitStampPosition(){
  try {localStorage.setItem(passportStorage,JSON.stringify(passportState()));}
  catch {$('passport-note').textContent='Browser storage unavailable. Copy your updated passport code.';}
  $('passport-code').value=makeCode();
}
passportBook.addEventListener('pointerdown',event=>{
  const stamp=event.target.closest('[data-stamp]');
  if(!editingPassport||!stamp||event.target.closest('button')||event.button!==0||dragStamp) return;
  const field=stamp.parentElement.getBoundingClientRect();
  if(!field.width||!field.height) return;
  const rect=stamp.getBoundingClientRect();
  dragStamp={stamp,field,pointer:event.pointerId,dx:event.clientX-(rect.left+rect.width/2),dy:event.clientY-(rect.top+rect.height/2)};
  selectStamp(stamp);
  stamp.focus({preventScroll:true});
  stamp.setPointerCapture(event.pointerId);
});
passportBook.addEventListener('pointermove',event=>{
  if(dragStamp?.pointer!==event.pointerId) return;
  const {stamp,field,dx,dy}=dragStamp;
  placeStamp(stamp,(event.clientX-field.left-dx)/field.width,(event.clientY-field.top-dy)/field.height);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  passportBook.addEventListener(type,event=>{
    if(dragStamp?.pointer!==event.pointerId) return;
    dragStamp=null;
    commitStampPosition();
  });
}
passportBook.addEventListener('keydown',event=>{
  const shift={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[event.key];
  const stamp=event.target;
  if(!editingPassport||!shift||!stamp.dataset.stamp) return;
  event.preventDefault();
  placeStamp(stamp,parseFloat(stamp.style.left)/100+shift[0],parseFloat(stamp.style.top)/100+shift[1]);
  commitStampPosition();
});
$('passport-copy').addEventListener('click',async ()=>{
  try { await navigator.clipboard.writeText($('passport-code').value);$('passport-note').textContent='Passport code copied.'; }
  catch { $('passport-code').select();$('passport-note').textContent='Select and copy your passport code.'; }
});
$('passport-restore').addEventListener('click',()=>{
  try{
    const code=$('passport-import').value.trim();
    if(!code.startsWith(passportPrefix)||code.length>20000) throw new Error('Invalid passport code');
    const bytes=Uint8Array.from(atob(code.slice(passportPrefix.length)),ch=>ch.charCodeAt(0));
    const imported=readPassport(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
    chosenStamps=validStamps([...chosenStamps,...imported.stamps]);
    Object.assign(stampPositions,imported.positions);
    if(imported.id) passportId=imported.id;
    selectedStamp=null;
    passportPage=1;
    savePassport('Passport stamps restored.');
  }catch{$('passport-note').textContent='That passport code could not be restored.';}
});
function drawPassportPage(page){
  const canvas=document.createElement('canvas');
  canvas.width=1200;
  canvas.height=720;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=page?'#faf0d9':'#30223e';ctx.fillRect(0,0,1200,720);
  ctx.textAlign='center';
  ctx.fillStyle=page?'#30223e':'#e6fa7b';ctx.font='bold 58px sans-serif';
  ctx.fillText(page?'TOUR STAMPS · '+page:'★ 5SOS PASSPORT ★',600,105);
  ctx.fillStyle=page?'#49354c':'#faf7ee';ctx.font='26px sans-serif';
  ctx.fillText(idText(),600,153);
  if(!page){
    ctx.fillStyle='#e6fa7b';ctx.font='bold 210px sans-serif';ctx.fillText('★',600,423);
    ctx.font='bold 36px sans-serif';ctx.fillText('EVERYONE’S A STAR! WORLD TOUR',600,565);
  }else{
    pageStamps(page).forEach((show,index)=>{
      const [px,py]=stampPosition(stampKey(show),index);
      const x=180+840*px,y=285+300*py;
      ctx.beginPath();
      for(let i=0;i<10;i++){
        const angle=-Math.PI/2+i*Math.PI/5;
        const radius=i%2?68:116;
        ctx.lineTo(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
      }
      ctx.closePath();
      ctx.fillStyle=stampColor(show);ctx.fill();
      ctx.fillStyle='#251b2b';ctx.font='bold 21px sans-serif';ctx.fillText(cityName(show),x,y+5,128);
      ctx.font='16px sans-serif';ctx.fillText('5SOS World Tour',x,y+27,125);
    });
  }
  return canvas;
}
function exportPages(){
  return chosenStamps.length ? Array.from({length:passportPages()},(_,index)=>index+1) : [0];
}
function downloadPassport(blob,extension){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.download='5SOSFam-'+passportId+'.'+extension;
  link.href=url;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('passport-png').addEventListener('click',()=>{
  const pages=exportPages();
  const sheet=document.createElement('canvas');
  sheet.width=1200;
  sheet.height=720*pages.length;
  const context=sheet.getContext('2d');
  pages.forEach((page,index)=>context.drawImage(drawPassportPage(page),0,index*720));
  sheet.toBlob(blob=>{
    if(blob) downloadPassport(blob,'png');
    else $('passport-note').textContent='Could not export the image in this browser.';
  },'image/png');
});
function makePassportPDF(canvases){
  // Use one JPEG image per PDF page to preserve the same stamp positions as the PNG.
  const encoder=new TextEncoder();
  const parts=[];
  const offsets=[0];
  let size=0;
  const write=value=>{
    const bytes=typeof value==='string'?encoder.encode(value):value;
    parts.push(bytes);
    size+=bytes.length;
  };
  const object=(id,...contents)=>{
    offsets[id]=size;
    write(id+' 0 obj\n');
    contents.forEach(write);
    write('\nendobj\n');
  };
  write('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+canvases.length+' /Kids ['+canvases.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
  canvases.forEach((canvas,index)=>{
    const page=3+3*index;
    const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.9).split(',')[1]),char=>char.charCodeAt(0));
    const drawing='q 600 0 0 360 0 0 cm /Image Do Q\n';
    object(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 360] /Resources << /XObject << /Image '+(page+1)+' 0 R >> >> /Contents '+(page+2)+' 0 R >>');
    object(page+1,'<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream');
    object(page+2,'<< /Length '+drawing.length+' >>\nstream\n'+drawing+'endstream');
  });
  const xref=size;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(offset=>write(String(offset).padStart(10,'0')+' 00000 n \n'));
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
$('passport-print').addEventListener('click',()=>{
  try{downloadPassport(makePassportPDF(exportPages().map(drawPassportPage)),'pdf');}
  catch{$('passport-note').textContent='Could not export the PDF in this browser.';}
});
updatePassport();


const stars=['#ff6da9','#e6fa7b','#7edee4','#ff965c'];
const effects=window.matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
let lastStar=0;
document.addEventListener('pointermove',event=>{
  if(!effects.matches || event.pointerType!=='mouse' || performance.now()-lastStar<45) return;
  lastStar=performance.now();
  const star=document.createElement('span');
  const color=stars[Math.floor(Math.random()*stars.length)];
  star.className='trail-star';
  star.setAttribute('aria-hidden','true');
  star.textContent='✦';
  star.style.cssText='left:'+event.clientX+'px;top:'+event.clientY+'px;color:'+color+';--drift:'+(Math.random()*24-12)+'px;';
  const parent=dialog.open?dialog:document.body;
  parent.append(star);
  setTimeout(()=>star.remove(),600);
},{passive:true});
