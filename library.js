import catalog from './catalog.json';
import {editionPath} from './editions.mjs';
import {watchPath} from './video-path.mjs';
import {createScene} from './scene.js';

// Use a pinned copy for previews and permanent release links for downloads.
const repo='ancientlionplayz-rgb/atlas-world-library';
const revision='5aee7ada0c7a049972b06a8ef4b5ca61fb8c580c';
const downloadURL=item=>'https://github.com/'+repo+'/releases/download/editions-1/'+encodeURIComponent(item.name);
const previewURL=item=>'https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+encodeURIComponent(item.id)+'.bin';
const by=id=>document.getElementById(id);
const names=['Birthday','Stories','Cinema','Friends','Studio'];
const colors=['#ffd098','#a9dbff','#dbacff','#8ffbd5','#ffc099'];
const cards=[],pins=[],group=by('group'),query=by('query'),format=by('format');
const viewer=by('viewer'),body=by('body'),results=by('results');
const base=new URL(location.href);base.hash='';base.search='';
const groupTag=name=>name?'#collection/'+name.toLowerCase():'#library';
const fileTag=item=>'#file/'+item.id;
const sharePath=item=>editionPath(item)||fileTag(item);
const files=n=>n+' file'+(n===1?'':'s');
let filtered=[],selected=null,job,blobURL='',timer;
function bytes(n){
  const k=Math.max(0,Math.min(3,Math.floor(Math.log10(Math.max(n,1))/3)));
  return +(n/1000**k).toFixed(k===3?2:1)+' '+['B','KB','MB','GB'][k];
}
function el(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!=null)node.textContent=text;
  return node;
}
function icon(id){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
  use.setAttribute('href','#'+id);svg.setAttribute('aria-hidden','true');svg.append(use);
  return svg;
}
function label(btn,name){
  btn.setAttribute('aria-label',name);btn.title=name;
  return btn;
}
function type(item){
  const m=item.mime;
  return m==='text/html'?['Website','globe','Open']:m.startsWith('video/')?['Video','movie','Play']:
    m.startsWith('image/')?['Image','doc','View']:m==='text/plain'?['Document','doc','Read']:
    m.endsWith('package-archive')?['App','box','Details']:['Archive','box','Details'];
}
function download(item){
  const a=label(el('a','mini'),'Download '+item.title);
  a.href=downloadURL(item);a.target='_blank';a.rel='noopener noreferrer';a.append(icon('download'));
  return a;
}
async function copy(tag){
  const url=new URL(tag,base).href;
  try{
    await navigator.clipboard.writeText(url);
    const toast=by('toast');
    (viewer.open?viewer:document.body).append(toast);
    toast.textContent='Link copied';toast.hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,1750);
  }catch{prompt('Copy this link',url)}
}
by('size').textContent=files(catalog.length);
by('weight').textContent=bytes(catalog.reduce((n,item)=>n+item.bytes,0));
by('groups').textContent=names.length+' collections';
names.forEach((name,i)=>{
  const card=el('button','destination'),image=el('img');
  image.src='art/'+name.toLowerCase()+'.webp';image.alt='';
  card.append(image,el('strong',null,name),el('span','count',files(catalog.filter(item=>item.category===name).length)));
  const pin=label(el('button','pin'),'Open '+name);
  pin.style.setProperty('--tone',colors[i]);pin.append(el('i'),el('em',null,name));
  pin.onclick=card.onclick=()=>choose(name);
  card.onmouseenter=card.onfocus=()=>pin.classList.add('chosen');
  card.onmouseleave=card.onblur=()=>pin.classList.remove('chosen');
  group.add(new Option(name,name));cards.push(card);pins.push(pin);
});
by('destinations').append(...cards);by('pins').append(...pins);
createScene(pins,cards);

function render(){
  by('category').textContent=group.value||'All files';
  cards.forEach((card,i)=>card.setAttribute('aria-pressed',String(group.value===names[i])));
  const term=query.value.toLowerCase().trim(),rows=document.createDocumentFragment();
  filtered=catalog.filter(item=>(!group.value||group.value===item.category)&&(!format.value||type(item)[0]===format.value)&&
    (!term||[item.title,item.category,item.note,item.name,type(item)[0]].join(' ').toLowerCase().includes(term)));
  for(const item of filtered){
    const [kind,glyph,action]=type(item);
    const row=el('article','row'),tile=el('span','tile'),text=el('div'),tag=el('span','tag'),actions=el('span','actions');
    tile.style.setProperty('--tone',colors[names.indexOf(item.category)]);tile.append(icon(glyph));
    text.append(el('h3',null,item.title),el('p',null,item.note));tag.append(el('b',null,kind),bytes(item.bytes));
    const open=label(el('a','mini'),action+' '+item.title);
    open.href=sharePath(item);open.append(el('span',null,action));
    const link=label(el('button','mini'),'Copy link to '+item.title);
    link.append(icon('link'));link.onclick=()=>copy(watchPath(item)||sharePath(item));
    actions.append(open,link,download(item));
    row.append(tile,text,tag,actions);rows.append(row);
  }
  results.replaceChildren(rows);
  by('empty').hidden=!!filtered.length;by('tally').textContent=files(filtered.length);
}
function choose(name,push=true){
  if(push&&location.hash!==groupTag(name))history.pushState(null,'',groupTag(name));
  group.value=name;query.value='';format.value='';render();
  by('library').scrollIntoView();
}
by('shareGroup').onclick=()=>copy(groupTag(group.value));
by('clear').onclick=()=>choose('');
query.oninput=format.onchange=render;
group.onchange=()=>{history.replaceState(null,'',groupTag(group.value));render()};
for(const a of document.querySelectorAll('a[href="#library"]'))a.onclick=e=>{e.preventDefault();choose('')};
by('surprise').onclick=()=>{
  const options=catalog.filter(item=>['Website','Video'].includes(type(item)[0]));
  location.hash=fileTag(options[Math.floor(Math.random()*options.length)]);
};
function clearMedia(){
  job?.abort();
  const video=body.querySelector('video');
  if(video){video.onerror=null;video.pause();video.removeAttribute('src');video.load()}
  body.replaceChildren();
  if(blobURL){URL.revokeObjectURL(blobURL);blobURL=''}
}
function details(item,failed=false){
  const panel=el('div','details');
  panel.append(icon(type(item)[1]),el('h2',null,item.title),el('p',null,failed?'Preview unavailable. Download this file to open it on your device.':item.note));
  const a=download(item);a.className='primary';a.textContent='Download · '+bytes(item.bytes);
  panel.append(a);body.replaceChildren(panel);
}
async function present(item){
  clearMedia();selected=item;
  if(!filtered.includes(item)){group.value=item.category;query.value='';format.value='';render()}
  const position=filtered.indexOf(item);
  by('place').textContent=(position+1)+' / '+filtered.length;
  by('mediaTitle').textContent=item.title;
  by('save').href=downloadURL(item);by('copy').onclick=()=>copy(watchPath(item)||sharePath(item));
  if(!viewer.open)viewer.showModal();
  const kind=type(item)[0];job=new AbortController();const signal=job.signal;
  if(['App','Archive'].includes(kind))return details(item);
  if(kind==='Video'){
    const video=el('video');video.controls=true;video.playsInline=true;
    video.preload='metadata';video.src=downloadURL(item);
    video.onerror=()=>{if(!signal.aborted)details(item,true)};
    body.append(video);return;
  }
  body.append(el('p',null,'Opening '+bytes(item.bytes)+'…'));
  try{
    const response=await fetch(previewURL(item),{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('Missing file');
    const data=await response.arrayBuffer();
    if(data.byteLength!==item.bytes)throw Error('Size mismatch');
    if(crypto.subtle){
      const h=await crypto.subtle.digest('SHA-256',data);
      const hex=Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('');
      if(hex!==item.digest)throw Error('Integrity check failed');
    }
    if(signal.aborted)return;
    const blob=new Blob([data],{type:item.mime});
    if(kind==='Document'){body.replaceChildren(el('pre',null,new TextDecoder().decode(data)));return}
    if(kind==='Image'){
      const photo=el('img');photo.alt=item.title;photo.src=blobURL=URL.createObjectURL(blob);
      body.replaceChildren(photo);return;
    }
    const frame=el('iframe');frame.title=item.title;frame.setAttribute('sandbox','allow-scripts');
    frame.onload=()=>{if(!signal.aborted)frame.contentWindow?.postMessage(blob,'*')};
    frame.src='preview.html';body.replaceChildren(frame);
  }catch{if(!signal.aborted)details(item,true)}
}
function step(offset){
  const index=(filtered.indexOf(selected)+offset+filtered.length)%filtered.length;
  const item=filtered[index];history.replaceState(null,'',fileTag(item));present(item);
}
by('previous').onclick=()=>step(-1);by('next').onclick=()=>step(1);
viewer.querySelector('.close').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{
  const r=viewer.getBoundingClientRect();
  if(e.target===viewer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))viewer.close();
});
viewer.onclose=()=>{
  // A new deep link can open before the previous dialog's close event fires.
  if(viewer.open)return;
  clearMedia();
  if(selected&&location.hash===fileTag(selected)){
    history.replaceState(null,'',groupTag(group.value));
    if(scrollY<by('collections').offsetTop-80)by('library').scrollIntoView();
  }
  selected=null;
};
function route(){
  const item=catalog.find(f=>fileTag(f)===location.hash);
  if(item)return present(item);
  if(viewer.open)viewer.close();
  const name=names.find(n=>groupTag(n)===location.hash);
  if(name||location.hash==='#library')choose(name||'',false);
}
addEventListener('hashchange',route);render();route();
