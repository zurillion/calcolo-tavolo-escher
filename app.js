'use strict';
const $=id=>document.getElementById(id);
const paths={
link:'M9 15l6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2m-7 3-2 2a5 5 0 0 1-7-7l2-2',
box:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5M12 12v10',
chart:'M3 3v18h18M8 16v-5m5 5V6m5 10V9',
book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
chev:'M6 9l6 6 6-6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
image:'M3 3h18v18H3zM3 16l5-5 4 4 4-6 5 6M8 7h1',
table:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',
code:'M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
path:'M6 5a2 2 0 1 0-4 0 2 2 0 1 0 4 0M6 5h11.5a3.5 3.5 0 1 1 0 7h-11a3.5 3.5 0 1 0 0 7H18m4 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
layers:'M12 2 2 7l10 5 10-5z M2 12l10 5 10-5M2 17l10 5 10-5',
expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
close:'M5 5l14 14M5 19 19 5',
orbit:'M18 7c7 3 5 9-6 9S-1 10 6 7M7 17c3 7 9 5 9-5S10-1 7 7M12 11v2',
home:'M3 11l9-8 9 8v10h-6v-7H9v7H3z',
reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
glass:'M2 9l10-6 10 6-10 6zM2 9v5l10 6 10-6V9M12 15v5',
wave:'M2 5h20M2 11q10 16 20 0',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
hand:'M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7q0 7-6 7H9c-2 0-4-4-7-9q0-3 3-1l2 2z',
pin:'M12 22S4 15 4 10a8 8 0 0 1 16 0c0 5-8 12-8 12zM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
stress:'M2 12h5l3-9 4 18 3-9h5',deflect:'M2 6h4m4 0h4m4 0h4M2 11q10 14 20 0M2 16v4m20-4v4'
};
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
const cv=$('cv'),ctx=cv.getContext('2d',{willReadFrequently:true}),opt={az:54,el:30,zoom:1,mode:2,step:0,bend:false,glass:false,ortho:false};
const fmt=(x,n=1)=>x.toLocaleString('it-IT',{minimumFractionDigits:n,maximumFractionDigits:n});
const val=(x,unit)=>fmt(x)+' <small>'+unit+'</small>';
const buttons=[...$('modes').children],sections=[...$('navigation').children];
let geo,data,list,index=5,queued=false,drag=false,tab='simulazione',lastControl='';
const stressOf=d=>Math.max(...d.S);
function draw(){
 queued=false;
 const w=cv.clientWidth,h=cv.clientHeight;
 if(!w||!h)return;
 const scale=drag?Math.min(1,930/w):Math.min(2.2,2150/w,1650/h);
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
 frame(ctx,cv.width,cv.height,geo,data,{...opt,shadow:!drag});
}
function queue(){if(!queued){queued=true;requestAnimationFrame(draw)}}
function track(input){input.style.setProperty('--progress',100*(input.value-input.min)/(input.max-input.min)+'%')}
function paint(){
 const base=$('base').value,rig=$('kind').value=='rigid';
 geo=db['geom'+base];list=db[base+$('kind').value];data=list[index];
 $('load').value=data.p;$('load').setAttribute('aria-valuetext',data.p+' newton');
 $('less').disabled=!index;$('more').disabled=index==list.length-1;
 opt.step=+$('step').value;
 if(!rig&&$('glass').checked&&$('bend').checked)$(lastControl==='glass'?'bend':'glass').checked=false;
 opt.glass=$('glass').checked;opt.bend=$('bend').checked;
 const msg=rig?'Discesa al centro della lastra di '+fmt(-data.plate[0])+' mm.'+(opt.mode===2?' I cerchi bianchi indicano i contatti.':''):opt.glass||opt.bend?'Per vedere la lastra inclinata insieme al telaio, scegli “Lastra rigida appoggiata”.':'';
 $('info').textContent=msg;$('info').hidden=!msg;
 const max=stressOf(data);
 $('force').innerHTML=fmt(data.p,0)+' N <small>≈ '+fmt(data.p/9.81)+' kgf</small>';
 $('disp').innerHTML=val(data.peak,'mm');$('stress').innerHTML=val(max,'MPa');
 $('critical').innerHTML=data.ix+' <small>su 18</small>';$('mass').textContent=fmt(geo.mass,2)+' kg';
 const danger=max>=235,large=data.p>=1000;
 $('warning').textContent=danger?'Snervamento nominale raggiunto. Il modello elastico perde validità.':large?'Grandi spostamenti. La stima lineare perde affidabilità.':'Misure indicative. La simulazione non certifica la portata del tavolo.';
 $('warning').parentElement.classList.toggle('high',large||danger);
 ['steel','path','legend'].forEach((id,i)=>{$(id).hidden=opt.mode!==i;buttons[i].classList.toggle('active',opt.mode===i);buttons[i].setAttribute('aria-pressed',String(opt.mode===i))});
 $('scale').innerHTML=[0,.25,.5,.75,1].map(f=>'<span>'+fmt(f*max,f?1:0)+'</span>').join('');
 const a=geo.X[geo.corners[opt.step]],b=geo.X[geo.corners[(opt.step+1)%18]];
 $('part').textContent='Tratto '+(opt.step+1)+' di 18 · '+fmt(Math.hypot(...sub(a,b)),0)+' mm';
 $('prev').disabled=opt.step===0;$('next').disabled=opt.step===17;
 track($('load'));track($('step'));
 if(tab==='risultati')results();
 queue()
}
function selectIndex(i){index=Math.max(0,Math.min(list.length-1,i));paint()}
$('load').oninput=e=>{
 const p=+e.target.value;
 selectIndex(list.reduce((i,d,j)=>Math.abs(p-d.p)<Math.abs(p-list[i].p)?j:i,0))
};
$('load').onkeydown=e=>{
 let shift={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageUp:3,PageDown:-3,Home:-16,End:16}[e.key];
 if(shift){e.preventDefault();selectIndex(index+shift)}
};
$('more').onclick=()=>selectIndex(index+1);$('less').onclick=()=>selectIndex(index-1);
for(const id of ['step','kind','base','glass','bend'])$(id).onchange=$(id).oninput=()=>{lastControl=id;paint()};
buttons.forEach((b,i)=>b.onclick=()=>{opt.mode=i;paint()});
$('prev').onclick=()=>{$('step').value=opt.step-1;paint()};$('next').onclick=()=>{$('step').value=opt.step+1;paint()};
function view(i=0){
 const [az,el,ortho=false]=[[54,30],[30,32],[90,90,true],[90,0,true],[226,28]][i];
 Object.assign(opt,{az,el,ortho,zoom:1});$('angle').value=i;queue()
}
$('angle').onchange=()=>view(+$('angle').value);
$('reset').onclick=()=>{index=5;$('base').value='0';$('kind').value='line';$('glass').checked=$('bend').checked=false;opt.mode=2;$('step').value=0;view();paint()};
$('home').onclick=()=>view();
function zoom(v){opt.zoom=Math.max(.55,Math.min(2.8,v));queue()}
$('zoomIn').onclick=()=>zoom(opt.zoom*1.16);$('zoomOut').onclick=()=>zoom(opt.zoom/1.16);
function rotate(az,el){opt.az=az;opt.el=Math.max(-85,Math.min(90,el));$('angle').value='5';queue()}
const pointers=new Map();
let start;
function gesture(){
 const pts=[...pointers.values()];
 if(!pts.length){drag=false;queue();return}
 drag=true;start={pos:pts[0],az:opt.az,el:opt.el,zoom:opt.zoom,len:pts.length>1?Math.max(1,Math.hypot(...sub(...pts.slice(0,2)))):0}
}
cv.onpointerdown=e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);gesture()};
cv.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(start.len)zoom(start.zoom*Math.hypot(...sub(...[...pointers.values()].slice(0,2)))/start.len);
 else rotate(start.az-(e.clientX-start.pos[0])*.42,start.el+(e.clientY-start.pos[1])*.35)
};
cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{if(pointers.delete(e.pointerId))gesture()};
cv.onkeydown=e=>{
 let step={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];
 if(step){e.preventDefault();rotate(opt.az+step[0],opt.el+step[1])}
 if(['+','='].includes(e.key))zoom(opt.zoom*1.15);
 if(e.key==='-')zoom(opt.zoom/1.15);
 if(e.key==='Home')view();
};
function expand(){
 let full=$('stage').classList.toggle('expanded'),b=$('full');b.firstChild.innerHTML=icon(full?'close':'expand');
 b.title=full?'Riduci il modello':'Espandi il modello';b.setAttribute('aria-label',b.title);
 for(let el of [document.querySelector('header'),$('metrics'),$('panel')])el.inert=full;
 queue()
}
$('full').onclick=expand;
function route(){
 tab=sections.some(b=>b.dataset.go===location.hash.slice(1))?location.hash.slice(1):'simulazione';
 for(let b of sections){let show=b.dataset.go===tab;b.classList.toggle('selected',show);$(b.dataset.go).hidden=!show;if(show)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 document.body.dataset.tab=tab;paint();window.scrollTo(0,0)
}
sections.forEach(b=>b.onclick=()=>location.hash=b.dataset.go);
window.addEventListener('hashchange',route);
function results(){
 let rigid=!!data.plate;
 $('summary').textContent=$('kind').selectedOptions[0].text+' · Tubolari '+$('base').selectedOptions[0].text.toLowerCase()+'.';
 $('plateColumn').hidden=!rigid;
 $('rows').innerHTML=list.map((d,i)=>'<tr class="'+(i===index?'current':'')+'"><td><button data-row="'+i+'">'+fmt(d.p,0)+'</button></td><td>'+fmt(d.peak,2)+'</td>'+(rigid?'<td>'+fmt(-d.plate[0],2)+'</td>':'')+'<td>'+fmt(stressOf(d),2)+'</td><td>'+d.ix+'</td></tr>').join('');
 $('rows').querySelectorAll('button').forEach(b=>b.onclick=()=>{index=+b.dataset.row;location.hash='simulazione'});
 plot()
}
function plot(){
 const svg=$('chart'),tension=$('quantity').value==='1',small=svg.clientWidth<540;
 const w=small?400:760,base=222,X=p=>47+(w-78)*p/2000;
 const vals=list.map(d=>tension?stressOf(d):d.peak),max=Math.ceil(Math.max(...vals)/40)*40,Y=v=>base-190*v/max;
 svg.setAttribute('viewBox','0 0 '+w+' 270');
 const labels=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="'+(small?15:16)+'" fill="#435873" text-anchor="'+anchor+'">'+s+'</text>';
 let bits='<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#2464e7" stop-opacity=".18"/><stop offset="1" stop-color="#2464e7" stop-opacity=".02"/></linearGradient></defs>';
 for(let i=0;i<5;i++){
  const y=Y(i*max/4);bits+='<path d="M47 '+y+'H'+(w-31)+'" stroke="#dce4ef"/>'+labels(38,y+5,i*max/4,'end')+labels(X(i*500),249,fmt(i*500,0)+(i===4?' N':''));
 }
 let pts=list.map((d,i)=>X(d.p)+','+Y(vals[i])).join(' ');
 bits+='<polygon points="'+X(100)+','+base+' '+pts+' '+X(2000)+','+base+'" fill="url(#shade)"/><polyline points="'+pts+'" fill="none" stroke="#245add" stroke-width="3"/>';
 for(let i=0;i<list.length;i++){
  let selected=i===index,x=X(list[i].p),y=Y(vals[i]);
  if(selected)bits+='<path d="M'+x+' '+y+'V'+base+'" stroke="#245add" stroke-dasharray="4 4"/>'+labels(x,y-14,fmt(vals[i]),x<w/3?'start':x>w*.74?'end':'middle');
  bits+='<circle fill="'+(selected?'#1643bb':'#fff')+'" stroke="#245add" stroke-width="2" cx="'+x+'" cy="'+y+'" r="'+(selected?5.5:3)+'"><title>'+list[i].p+' N · '+fmt(vals[i],2)+(tension?' MPa':' mm')+'</title></circle>'
 }
 svg.innerHTML=bits
}
$('quantity').onchange=plot;
function menu(show){$('menu').hidden=!show;$('downloads').setAttribute('aria-expanded',String(show))}
$('downloads').onclick=()=>menu($('menu').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#downloads'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu(false);if($('stage').classList.contains('expanded'))expand()}});
function download(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000)
}
$('csv').onclick=$('export').onclick=()=>{
 const rows=[['Forza (N)','Bordo max (mm)','Centro lastra (mm)','Tensione max (MPa)','Tratto critico','Carico','Tubolari inferiori']];
 for(let d of list)rows.push([d.p,fmt(d.peak,3),d.plate?fmt(-d.plate[0],3):'',fmt(stressOf(d),3),d.ix,$('kind').selectedOptions[0].text,$('base').selectedOptions[0].text]);
 download(new Blob(['\ufeff'+rows.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'Risultati-telaio.csv')
};
$('png').onclick=()=>{
 const c=document.createElement('canvas'),out=document.createElement('canvas');c.width=out.width=2000;c.height=1400;out.height=1610;
 frame(c.getContext('2d'),2000,1400,geo,data,{...opt,zoom:1});
 let g=out.getContext('2d');g.fillStyle='#f6f9ff';g.fillRect(0,0,2000,1610);g.drawImage(c,0,55);
 g.fillStyle='#192940';g.font='600 42px sans-serif';g.fillText('Telaio continuo   ·   '+data.p+' N   ·   '+$('kind').selectedOptions[0].text,60,74);
 g.font='32px sans-serif';g.fillText('Tubolari '+$('base').selectedOptions[0].text.toLowerCase()+'   ·   Discesa max. '+fmt(data.peak)+' mm   ·   Tensione max. '+fmt(stressOf(data))+' MPa',60,1490);
 if(opt.mode===2){let gradient=g.createLinearGradient(115,0,825,0);for(let i=0;i<5;i++)gradient.addColorStop(i/4,'rgb('+ramp(i/4).map(Math.round).join(',')+')');g.fillStyle=gradient;g.fillRect(115,1547,710,20);g.fillStyle='#192940';g.fillText('0',65,1566);g.fillText(fmt(stressOf(data))+' MPa',850,1566)}
 else g.fillText(opt.mode===1?$('part').textContent:'Acciaio S235 · 40 × 40 × 2 mm',60,1566);
 out.toBlob(b=>download(b,'Telaio-'+data.p+'N.png'))
};
new ResizeObserver(queue).observe(cv);
window.addEventListener('resize',()=>{if(tab==='risultati')plot()});
function stateURL(){
 const url=new URL(location.pathname,location.origin);
 url.search=new URLSearchParams({N:data.p,base:$('base').value,carico:$('kind').value,vista:opt.mode,tratto:opt.step+1,lastra:+opt.glass,deformata:+opt.bend,angolo:[opt.az.toFixed(1),opt.el.toFixed(1),+opt.ortho,opt.zoom.toFixed(2)].join(',')});
 if(tab!=='simulazione')url.hash=tab;
 return url.href
}
function restore(){
 const pars=new URLSearchParams(location.search);
 const ix=db['0line'].findIndex(d=>d.p===Number(pars.get('N')));
 if(ix>=0)index=ix;
 if(pars.get('base')==='1')$('base').value='1';
 if(pars.get('carico')==='rigid')$('kind').value='rigid';
 if(['0','1','2'].includes(pars.get('vista')))opt.mode=+pars.get('vista');
 if(+pars.get('tratto')>=1&&+pars.get('tratto')<=18)$('step').value=Math.floor(+pars.get('tratto'))-1;
 $('glass').checked=pars.get('lastra')==='1';$('bend').checked=pars.get('deformata')==='1';
 const angles=(pars.get('angolo')||'').split(',').map(Number);
 if(angles.length===4&&angles.every(Number.isFinite)){
  const [az,el,ortho,z]=angles;
  Object.assign(opt,{az:az%360,el:Math.max(-85,Math.min(90,el)),ortho:ortho===1,zoom:Math.min(2.8,Math.max(.55,z))});
  $('angle').value='5'
 }
}
let timer;
$('share').onclick=async()=>{
 if (location.protocol==='file:'){
 $('toast').textContent='Il link sarà disponibile dopo la pubblicazione.';
 $('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3200);return
 }
 const url=stateURL();
 try{await navigator.clipboard.writeText(url);$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2600)}
 catch{window.prompt('Copia il link alla simulazione',url)}
};
restore();
route();
