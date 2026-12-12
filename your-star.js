(() => {
  const form=document.getElementById('star-controls');
  const preview=document.getElementById('star-preview');
  const status=document.getElementById('star-status');
  const colourButtons=form.querySelectorAll('[data-colour]');
  const storageKey='eas-your-star-v1';
  const defaults={shape:'regular',fill:'solid',edge:'bold',color:'#ff71ac',glasses:'none',marks:'none',piercing:'none',tip:'0',extra:'none',lighting:'none'};
  const shapes={
    regular:[[200,46],[242,146],[351,155],[268,222],[294,328],[200,268],[106,328],[132,222],[49,155],[158,146]],
    sketch:[[195,43],[242,144],[354,158],[267,222],[301,329],[199,265],[104,335],[135,226],[44,158],[159,141]],
    wonky:[[213,39],[244,147],[355,137],[271,219],[284,334],[195,265],[91,320],[129,209],[49,151],[159,148]],
    spiked:[[222,36],[233,135],[363,100],[273,205],[315,338],[197,258],[92,356],[124,225],[39,164],[156,143]]
  };
  const chromeTips=[[198,39],[239,112],[355,150],[315,194],[303,340],[197,302],[91,340],[91,195],[45,150],[150,124]];
  const glasses={
    aviator:'<path d="M129 163 Q160 155 189 169 L184 197 Q177 221 153 215 Q130 210 129 163Z M271 163 Q240 155 211 169 L216 197 Q223 221 247 215 Q270 210 271 163Z M187 174 Q200 162 213 174 M188 165 L212 165"/>',
    cat:'<path d="M127 158 Q153 169 189 168 Q188 202 169 208 Q140 208 127 158Z M273 158 Q247 169 211 168 Q212 202 231 208 Q260 208 273 158Z M188 177 Q200 171 212 177"/>',
    round:'<circle cx="158" cy="185" r="29"/><circle cx="242" cy="185" r="29"/><path d="M187 183 Q200 169 213 183"/>',
    heart:'<path d="M158 211 C149 202 128 192 129 175 C130 158 149 156 158 169 C168 156 188 159 188 176 C188 192 170 204 158 211Z M242 211 C233 202 212 192 213 175 C214 158 233 156 242 169 C252 156 272 159 272 176 C272 192 254 204 242 211Z M188 179 Q200 167 212 179"/>'
  };
  const piercing={
    hoop:'<ellipse cy="1" rx="5" ry="3.1" fill="#241729" stroke="#eacde5" stroke-width="1.2"/>'+
      '<path d="M-8 -23C-16 -15 -11 -2 0 1" fill="none" stroke="#261a30" stroke-width="8" stroke-linecap="round"/>'+
      '<path d="M-8 -23C-16 -15 -11 -2 0 1" fill="none" stroke="url(#star-metal)" stroke-width="5.3" stroke-linecap="round"/>'+
      '<path d="M-10 -17C-11 -12 -8 -7 -5 -5" fill="none" stroke="#fff" stroke-width="1.25" stroke-linecap="round"/>',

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
    if(value?.finish==='glitter'&&next.extra==='none') next.extra='glitter';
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
  function roundedOutline(points){
    const towards=(point,adjacent)=>point.map((coordinate,axis)=>coordinate+(adjacent[axis]-coordinate)*.15);
    const corners=points.map((point,index)=>({
      point,before:towards(point,points.at(index-1)),after:towards(point,points[(index+1)%points.length])
    }));
    return 'M'+corners.at(-1).after.join(',')+corners.map(({before,point,after})=>
      'L'+before.join(',')+'Q'+point.join(',')+' '+after.join(',')).join('')+'Z';
  }
  function mixColour(colour,target,amount){
    const channels=colour.slice(1).match(/../g).map(channel=>parseInt(channel,16));
    return '#'+channels.map(channel=>Math.round(channel+(target-channel)*amount).toString(16).padStart(2,'0')).join('');
  }
  function glitterPattern(colours){
    let seed=417;
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
    const flakes=Array.from({length:620},()=>{
      const x=(random()*104).toFixed(2),y=(random()*113).toFixed(2);
      const size=(.34+random()**2*1.85).toFixed(2);
      const turn=Math.round(random()*180);
      const colour=colours[Math.floor(random()*colours.length)];
      const opacity=(.44+random()*.54).toFixed(2);
      return `<rect x="-1" y="-0.6" width="2" height="1.2" transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" fill="${colour}" opacity="${opacity}"/>`;
    }).join('');
    return '<pattern id="star-glitter" width="104" height="113" patternUnits="userSpaceOnUse">'+flakes+'</pattern>';
  }
  function markup(animate=false){
    const chrome=design.shape==='chrome';
    const points=chrome?chromeTips:shapes[design.shape]||shapes.regular;
    const outline=pointsForOutline(points,design.edge==='jagged');
    const stroke=design.edge==='bold'?9:design.edge==='thin'?3:4;
    const hollow=design.fill==='hollow';
    const monochrome=design.fill==='monochrome';
    const lightTint=mixColour(design.color,255,.74);
    const paleTint=mixColour(design.color,255,.92);
    const darkTint=mixColour(design.color,0,.65);
    const ink=monochrome?darkTint:'#21172b';
    const highlight=monochrome?paleTint:'#fff';
    const markColour=hollow?'#e9c8dc':ink;
    const sketch=design.shape==='sketch';
    const glitter=design.extra==='glitter';
    const specular=(x,y,scale)=>`<g transform="translate(${x} ${y}) scale(${scale})"><circle r="21" fill="url(#star-specular)"/><path d="${sparkle}" fill="${highlight}"/></g>`;
    const shape=(design.shape==='rounded'||chrome)&&design.edge!=='jagged'?
      '<path d="'+roundedOutline(points)+'"':'<polygon points="'+outline+'"';
    const chromeImage='<use href="#star-chrome-image"/>';
    const chromeMask=chrome&&!hollow?' mask="url(#star-chrome-mask)"':'';
    const channels=design.color.slice(1).match(/../g).map(value=>parseInt(value,16)/255);
    const chromeDefinitions=chrome&&!hollow?`
      <image id="star-chrome-image" x="40" y="39" width="320" height="309" href="${chromeStarImage}"/>
      <mask id="star-chrome-mask" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="380">${chromeImage}</mask>
      <filter id="star-chrome-tint" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>${['R','G','B'].map((channel,i)=>{
          const tone=channels[i];
          return `<feFunc${channel} type="table" tableValues="0 ${.16+tone*.1} ${.24+tone*.23} ${.42+tone*.31} ${.67+tone*.24} 1"/>`;
        }).join('')}</feComponentTransfer>
      </filter>`:'';
    const sweepDefinitions=animate&&monochrome?
      `<clipPath id="star-sweep-clip">${shape}/></clipPath>
       <linearGradient id="star-sweep-tint">
         <stop stop-color="${paleTint}" stop-opacity="0"/>
         <stop offset=".5" stop-color="${paleTint}" stop-opacity=".42"/>
         <stop offset="1" stop-color="${paleTint}" stop-opacity="0"/>
       </linearGradient>`:'';
    const sweep=sweepDefinitions?
      '<g'+(chromeMask||' clip-path="url(#star-sweep-clip)"')+'><g class="star-mono-sweep" opacity="0"><rect x="-162" y="-28" width="130" height="436" transform="rotate(-15 -97 190)" fill="url(#star-sweep-tint)"/></g></g>':'';
    const actualTip=points[Number(design.tip)*2];
    const dx=actualTip[0]-200,dy=actualTip[1]-196;
    const tipLength=Math.hypot(dx,dy);
    const [tipX,tipY]=[actualTip[0]-dx/tipLength*17,actualTip[1]-dy/tipLength*17];
    const tipAngle=Math.atan2(dy,dx)*180/Math.PI+90;
    const transform='translate('+tipX+' '+tipY+') rotate('+tipAngle+')';
    const accents='<defs><linearGradient id="star-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".38" stop-color="#a9a5c0"/><stop offset=".68" stop-color="#fceff9"/><stop offset="1" stop-color="#8f7e9c"/></linearGradient>'+
      '<radialGradient id="star-light"><stop stop-color="'+design.color+'" stop-opacity=".7"/><stop offset=".43" stop-color="'+design.color+'" stop-opacity=".24"/><stop offset="1" stop-color="'+design.color+'" stop-opacity="0"/></radialGradient>'+
      `<linearGradient id="star-mono" x2=".82" y2="1"><stop stop-color="${lightTint}"/><stop offset=".48" stop-color="${design.color}"/><stop offset="1" stop-color="${darkTint}"/></linearGradient>`+
      `<linearGradient id="glitter-base" x2=".92" y2="1"><stop stop-color="${darkTint}"/><stop offset=".29" stop-color="${design.color}"/><stop offset=".44" stop-color="${lightTint}"/><stop offset=".58" stop-color="${design.color}"/><stop offset=".88" stop-color="${darkTint}"/><stop offset="1" stop-color="${lightTint}"/></linearGradient>`+
      `<radialGradient id="star-specular"><stop stop-color="${highlight}" stop-opacity=".88"/><stop offset=".29" stop-color="${lightTint}" stop-opacity=".62"/><stop offset="1" stop-color="${lightTint}" stop-opacity="0"/></radialGradient>`+
      `<radialGradient id="star-ring"><stop offset=".49" stop-color="${design.color}" stop-opacity="0"/><stop offset=".65" stop-color="${design.color}" stop-opacity=".45"/><stop offset=".71" stop-color="${lightTint}" stop-opacity=".93"/><stop offset=".78" stop-color="${design.color}" stop-opacity=".55"/><stop offset="1" stop-color="${design.color}" stop-opacity="0"/></radialGradient>`+
      `<linearGradient id="stage-beam" x2="0" y2="1"><stop stop-color="${lightTint}" stop-opacity=".84"/><stop offset="1" stop-color="${design.color}" stop-opacity="0"/></linearGradient>`+
      (glitter?glitterPattern([highlight,lightTint,'#fff8e2',darkTint,design.color,monochrome?lightTint:'#daf7ff']):'')+
      '<linearGradient id="star-trail"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="'+lightTint+'"/></linearGradient>'+
      chromeDefinitions+sweepDefinitions+'</defs>';
    const lighting={
      spotlight:'<ellipse cx="200" cy="200" rx="194" ry="176" fill="url(#star-light)"/>',
      halo:'<ellipse cx="200" cy="192" rx="184" ry="169" fill="url(#star-ring)"/>',
      beams:'<ellipse cx="200" cy="273" rx="182" ry="88" fill="url(#star-light)"/><path d="M44 20 60 10 348 314 168 362Z M340 10 356 20 232 362 52 314Z" fill="url(#stage-beam)" opacity=".69"/>',
      flash:'<ellipse cx="200" cy="187" rx="189" ry="161" fill="url(#star-specular)"/><path d="M25 186h350M64 306 336 66M52 85l296 207" stroke="${lightTint}" stroke-width="2" opacity=".56"/>'.replace('${lightTint}',lightTint)+specular(332,72,.78)+specular(62,267,.46)
    };
    const extras={
      stars:'<g fill="#ef9cc5" stroke="'+ink+'" stroke-width="2"><path d="M0 -15 4 -5 15 -4 7 3 9 14 0 8 -9 14 -7 3 -15 -4 -4 -5Z" transform="translate(79 101)"/><path d="M0 -15 4 -5 15 -4 7 3 9 14 0 8 -9 14 -7 3 -15 -4 -4 -5Z" transform="translate(332 249) scale(.85)"/></g>',
      glints:'<g fill="none" stroke="#96ebef" stroke-width="4" stroke-linecap="round"><path d="M85 98 70 82 M93 87 91 68 M313 253 333 247 M309 265 327 278 M296 271 302 290"/></g>',
      sparkles:'<g fill="#e8f578" stroke="'+ink+'" stroke-width="2"><path d="'+sparkle+'" transform="translate(85 92)"/><path d="'+sparkle+'" transform="translate(309 80) scale(.7)"/><path d="'+sparkle+'" transform="translate(322 272) scale(.82)"/></g>',
      shooting:`<g class="star-shooting"><path d="M34 115 Q81 96 139 72" fill="none" stroke="url(#star-trail)" stroke-width="4" stroke-linecap="round"/>${specular(143,70,.85)}</g>`,
      waves:`<g class="star-waves" fill="none" stroke-linecap="round">
        <path d="M18 256 C76 188 113 278 181 253 S283 156 386 226" stroke="${design.color}" stroke-width="5" opacity=".56"/>
        <path d="M22 280 C75 212 113 304 191 267 S297 198 380 244" stroke="${lightTint}" stroke-width="2" opacity=".72"/>
        <path d="M26 304 C90 246 130 306 211 294 S301 234 371 266" stroke="${design.color}" stroke-width="3" opacity=".42"/>
      </g>`
    };
    const extra=extras[design.extra];
    const extraLayer=extra?'<g'+(animate?' class="star-extra star-extra-'+design.extra+'"':'')+'>'+extra+'</g>':'';
    const backHoop=design.piercing==='hoop'?'<g transform="'+transform+'"><path d="M-8 -23C-2 -31 13 -29 15 -18" fill="none" stroke="#261a30" stroke-width="7" stroke-linecap="round"/><path d="M-8 -23C-2 -31 13 -29 15 -18" fill="none" stroke="url(#star-metal)" stroke-width="4.5" stroke-linecap="round"/></g>':'';
    const lineColor=hollow||sketch?design.color:ink;
    const fill=hollow?'none':glitter?'url(#glitter-base)':monochrome?'url(#star-mono)':design.color;
    const body=chromeMask?'<g filter="url(#star-chrome-tint)">'+chromeImage+'</g>':
      shape+' fill="'+fill+'" stroke="'+lineColor+'" stroke-width="'+stroke+'" stroke-linejoin="'+(design.edge==='jagged'?'bevel':'round')+'"/>';
    const scribble=sketch?'<g fill="none" stroke="'+(hollow?design.color:ink)+'" stroke-linecap="round" stroke-linejoin="round">'+
      '<path d="M198 43 300 324 46 159 352 154 102 332 195 48 295 332 54 152 350 161 109 328 197 60" stroke-width="'+Math.max(2,stroke*.56)+'"/>'+
      '<path d="M201 55 287 317 49 168 347 149 114 319 188 48 308 326 58 160 356 168 101 325" opacity=".77" stroke-width="2.1"/>'+
      '<path d="M114 315 345 157 62 156 M196 48 291 308 77 171" opacity=".55" stroke-width="2"/></g>':'';
    const border=design.shape==='double'?
      '<polygon points="'+outline+'" transform="translate(41 40) scale(.795)" fill="none" stroke="'+(hollow?design.color:monochrome?paleTint:'#fff3ee')+'" stroke-width="5" stroke-linejoin="round"/>':'';
    const shinePoints=hollow?points.filter((_,index)=>index%2===0).slice(0,4):[[200,104],[165,181],[235,182],[201,236]];
    const glitterSurface=chromeMask?'<rect width="400" height="380" fill="url(#star-glitter)" opacity=".7"'+chromeMask+'/>':
      shape+' fill="'+(hollow?'none':'url(#star-glitter)')+'" stroke="'+(hollow?'url(#star-glitter)':'none')+'" stroke-width="'+stroke+'" stroke-linejoin="round"/>';
    const glitterLayer=glitter?glitterSurface+
      '<g'+(animate?' class="star-glitter-glints"':'')+'>'+
      shinePoints.map(([x,y],index)=>specular(x,y,[.45,.8,.55,.38][index])).join('')+'</g>':'';
    const freckleDots=[[149,222],[158,226],[167,221],[233,221],[242,226],[251,222]];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 380" role="img" aria-label="Your custom star with selected colours and accessories">'+
      accents+(lighting[design.lighting]||'')+extraLayer+backHoop+body+glitterLayer+sweep+border+scribble+
      (design.glasses!=='none'?`<g fill="${monochrome?darkTint:'#362741'}" stroke="${monochrome?paleTint:'#f6ddee'}" stroke-width="4" stroke-linejoin="round">`+glasses[design.glasses]+'</g>':'')+
      (design.marks==='freckles'||design.marks==='both'?'<g fill="'+markColour+'">'+freckleDots.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.4"/>').join('')+'</g>':'')+
      (design.marks==='mole'||design.marks==='both'?'<circle cx="236" cy="240" r="4.4" fill="'+markColour+'"/>':'')+
      (design.piercing!=='none'?'<g transform="'+transform+'">'+piercing[design.piercing]+'</g>':'')+'</svg>';
  }
  function render(){
    preview.innerHTML=markup(true);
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
