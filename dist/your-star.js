(() => {
  const form=document.getElementById('star-controls');
  const preview=document.getElementById('star-preview');
  const status=document.getElementById('star-status');
  const colourButtons=form.querySelectorAll('[data-colour]');
  const storageKey='eas-your-star-v1';
  const defaults={shape:'regular',fill:'solid',edge:'bold',color:'#ff71ac',glasses:'none',marks:'none',piercing:'none',tip:'0',extra:'none'};
  const shapes={
    regular:[[200,46],[242,146],[351,155],[268,222],[294,328],[200,268],[106,328],[132,222],[49,155],[158,146]],
    sketch:[[195,43],[242,144],[354,158],[267,222],[301,329],[199,265],[104,335],[135,226],[44,158],[159,141]],
    wonky:[[213,39],[244,147],[355,137],[271,219],[284,334],[195,265],[91,320],[129,209],[49,151],[159,148]]
  };
  const glasses={
    aviator:'<path d="M129 163 Q160 155 189 169 L184 197 Q177 221 153 215 Q130 210 129 163Z M271 163 Q240 155 211 169 L216 197 Q223 221 247 215 Q270 210 271 163Z M187 174 Q200 162 213 174 M188 165 L212 165"/>',
    cat:'<path d="M127 158 Q153 169 189 168 Q188 202 169 208 Q140 208 127 158Z M273 158 Q247 169 211 168 Q212 202 231 208 Q260 208 273 158Z M188 177 Q200 171 212 177"/>',
    round:'<circle cx="158" cy="185" r="29"/><circle cx="242" cy="185" r="29"/><path d="M187 183 Q200 169 213 183"/>',
    heart:'<path d="M158 211 C149 202 128 192 129 175 C130 158 149 156 158 169 C168 156 188 159 188 176 C188 192 170 204 158 211Z M242 211 C233 202 212 192 213 175 C214 158 233 156 242 169 C252 156 272 159 272 176 C272 192 254 204 242 211Z M188 179 Q200 167 212 179"/>'
  };
  const piercing={
    hoop:'<ellipse cx="0" cy="-2" rx="10" ry="17" fill="none" stroke="#271e30" stroke-width="9"/><ellipse cx="0" cy="-2" rx="10" ry="17" fill="none" stroke="#f9edf8" stroke-width="4"/><circle cx="8" cy="9" r="3" fill="#d7b7ec"/>',
    stud:'<path d="M0 -13 3 -4 13 -4 5 2 8 12 0 6 -8 12 -5 2 -13 -4 -3 -4Z" fill="#f9edf8" stroke="#271e30" stroke-width="3"/>',
    barbell:'<path d="M-10 8 10 -8" stroke="#271e30" stroke-width="8"/><path d="M-10 8 10 -8" stroke="#f9edf8" stroke-width="4"/><circle cx="-10" cy="8" r="6" fill="#f9edf8" stroke="#271e30" stroke-width="3"/><circle cx="10" cy="-8" r="6" fill="#f9edf8" stroke="#271e30" stroke-width="3"/>'
  };
  const sparkle='M0 -17 Q3 -3 17 0 Q3 3 0 17 Q-3 3 -17 0 Q-3 -3 0 -17Z';
  function readDesign(value){
    const next={...defaults};
    for(const [key,initial] of Object.entries(defaults)){
      const field=form.elements.namedItem(key);
      const option=value?.[key];
      const valid=key==='color'?typeof option==='string'&&/^#[0-9a-f]{6}$/i.test(option):
        [...field.options].some(item=>item.value===option);
      next[key]=valid?option.toLowerCase():initial;
    }
    return next;
  }
  let design;
  try{design=readDesign(JSON.parse(localStorage.getItem(storageKey)||'null'));}
  catch{design={...defaults};}
  function syncFields(){
    for(const [key,value] of Object.entries(design)) form.elements.namedItem(key).value=value;
  }
  function pointsForOutline(points,jagged){
    if(!jagged) return points.map(point=>point.join(',')).join(' ');
    return points.flatMap(([x,y],index)=>{
      const [x2,y2]=points[(index+1)%points.length];
      const distance=Math.hypot(x2-x,y2);
      const count=Math.max(6,Math.round(distance/9));
      return Array.from({length:count},(_,segment)=>{
        const t=segment/count;
        const bump=segment%2?3.7:0;
        return [(x+(x2-x)*t+(y2-y)/distance*bump).toFixed(1),(y+(y2-y)*t-(x2-x)/distance*bump).toFixed(1)].join(',');
      });
    }).join(' ');
  }
  function markup(){
    const points=shapes[design.shape];
    const outline=pointsForOutline(points,design.edge==='jagged');
    const stroke=design.edge==='bold'?9:design.edge==='thin'?3:4;
    const hollow=design.fill==='hollow';
    const ink='#21172b';
    const markColour=hollow?'#e9c8dc':ink;
    const actualTip=points[Number(design.tip)*2];
    const dx=actualTip[0]-200,dy=actualTip[1]-196;
    const tipLength=Math.hypot(dx,dy);
    const [tipX,tipY]=[actualTip[0]-dx/tipLength*14,actualTip[1]-dy/tipLength*14];
    const tipAngle=Math.atan2(dy,dx)*180/Math.PI+90;
    const extras=design.extra==='sparkles'?'<g fill="#e8f578" stroke="'+ink+'" stroke-width="2"><path d="'+sparkle+'" transform="translate(85 92)"/><path d="'+sparkle+'" transform="translate(309 80) scale(.7)"/><path d="'+sparkle+'" transform="translate(322 272) scale(.82)"/></g>':
      design.extra==='bolt'?'<path d="M196 218 219 218 203 239 221 237 190 272 197 248 181 250Z" fill="#e8f578" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/>':'';
    const freckleDots=[[149,222],[158,226],[167,221],[233,221],[242,226],[251,222]];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 380" role="img" aria-label="Your custom star with selected colours and accessories">'+
      (design.shape==='sketch'?'<polygon points="'+outline+'" transform="translate(4 -3) rotate(-1 200 190)" fill="none" stroke="'+design.color+'" opacity=".55" stroke-width="2" stroke-linejoin="round"/>':'')+
      '<polygon points="'+outline+'" fill="'+(hollow?'none':design.color)+'" stroke="'+(hollow?design.color:ink)+'" stroke-width="'+stroke+'" stroke-linejoin="'+(design.edge==='jagged'?'bevel':'round')+'"/>'+
      (design.glasses!=='none'?'<g fill="#362741" stroke="#f6ddee" stroke-width="4" stroke-linejoin="round">'+glasses[design.glasses]+'</g>':'')+
      (design.marks==='freckles'||design.marks==='both'?'<g fill="'+markColour+'">'+freckleDots.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.4"/>').join('')+'</g>':'')+
      (design.marks==='mole'||design.marks==='both'?'<circle cx="236" cy="240" r="4.4" fill="'+markColour+'"/>':'')+
      extras+(design.piercing!=='none'?'<g transform="translate('+tipX+' '+tipY+') rotate('+tipAngle+')">'+piercing[design.piercing]+'</g>':'')+'</svg>';
  }
  function render(){
    preview.innerHTML=markup();
    form.elements.namedItem('tip').disabled=design.piercing==='none';
    for(const button of colourButtons) button.setAttribute('aria-pressed',String(button.dataset.colour===design.color));
  }
  function commit(){
    render();
    status.textContent='';
    try{localStorage.setItem(storageKey,JSON.stringify(design));}
    catch{status.textContent='This browser could not remember your design. You can still download it.';}
  }
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('input',event=>{
    if(!Object.hasOwn(defaults,event.target.name)) return;
    design=readDesign({...design,[event.target.name]:event.target.value});
    commit();
  });
  form.addEventListener('click',event=>{
    const button=event.target.closest('[data-colour]');
    if(!button) return;
    design.color=button.dataset.colour;
    form.elements.namedItem('color').value=design.color;
    commit();
  });
  document.getElementById('star-reset').addEventListener('click',()=>{
    design={...defaults};
    syncFields();
    commit();
    status.textContent='Design reset.';
  });
  document.getElementById('star-download').addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([markup()],{type:'image/svg+xml;charset=utf-8'}));
    const source=new Image();
    const failed=()=>{status.textContent='The PNG could not be created in this browser.';};
    source.onload=()=>{
      URL.revokeObjectURL(url);
      try{
        const canvas=document.createElement('canvas');
        canvas.width=1200;
        canvas.height=1140;
        canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
        canvas.toBlob(blob=>{
          if(!blob){failed();return;}
          const png=URL.createObjectURL(blob);
          const link=document.createElement('a');
          link.download='your-star.png';
          link.href=png;
          link.click();
          setTimeout(()=>URL.revokeObjectURL(png),30000);
          status.textContent='Your star is ready.';
        },'image/png');
      }catch{failed();}
    };
    source.onerror=()=>{URL.revokeObjectURL(url);failed();};
    source.src=url;
  });
  syncFields();
  render();
})();
