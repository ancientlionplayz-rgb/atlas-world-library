// Single-edition player. The catalog and globe are never requested on this page.
const {id,commit,sha,length:size}=document.body.dataset;
const frame=document.querySelector('iframe');
const opening=document.querySelector('#opening');
const errorPanel=document.querySelector('#problem');
const percent=document.querySelector('#percent');
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const repo='ancientlionplayz-rgb/atlas-world-library';
let lastURL,timeout;
function progress(f){
  const value=Math.min(1,f);
  document.body.style.setProperty('--fraction',String(value));
  percent.textContent=Math.floor(value*100)+'%';
}
function failed(){
  clearTimeout(timeout);frame.hidden=true;opening.hidden=true;errorPanel.hidden=false;
}
errorPanel.querySelector('button').onclick=()=>location.reload();

// Keep expressive lettering in the artwork. Apply the new text face to controls,
// captions and small labels without changing the original page's interactions.
async function typography(){
  const r=await fetch('../fonts/manrope.woff2');
  if(!r.ok)return '';
  const bytes=new Uint8Array(await r.arrayBuffer());
  const font=btoa(String.fromCharCode(...bytes));
  return '<style>@font-face{font-family:EditionText;src:url(data:font/woff2;base64,'+font+') format("woff2");font-weight:200 800;font-display:swap}html{font-kerning:normal;text-rendering:optimizeLegibility}button,input,select,.kicker,.hint,.caption,.label,.counter,.date,.credit{font-family:EditionText,system-ui,sans-serif}h1,h2,blockquote{font-kerning:normal;font-optical-sizing:auto}p{ text-wrap:pretty }</style>';
}
async function start(){
  if(!/^[a-z0-9-]+$/.test(id)||!/^[a-f0-9]{40}$/.test(commit)||!/^[a-f0-9]{64}$/.test(sha))throw Error();
  progress(.01);
  const styles=typography().catch(()=>'');
  const request=await fetch('https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+id+'.bin',
    {credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(120000)});
  if(!request.ok)throw Error();
  const bytes=new Uint8Array(Number(size));
  const reader=request.body.getReader();
  let count=0;
  for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    bytes.set(value,count);count+=value.byteLength;progress(.02+.93*count/bytes.byteLength);
  }
  if(count!==bytes.byteLength)throw Error();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==sha)throw Error();
  // Insert the typesetting stylesheet only after the pinned source is verified.
  const source=new TextDecoder().decode(bytes),cut=source.indexOf('</head>');
  if(cut<0)throw Error();
  const innerCSP='<meta http-equiv="Content-Security-Policy" content="default-src \'none\';base-uri \'none\';form-action \'none\';script-src \'unsafe-inline\' blob: data:;style-src \'unsafe-inline\' data: blob:;img-src data: blob:;font-src data: blob:;media-src data: blob:;connect-src data: blob:;worker-src blob:">';
  const extra=await styles;
  let head=source.slice(0,cut);
  // Some originals pin their style blocks. Add only our exact font stylesheet
  // to that policy and keep the original script and network rules intact.
  if(extra&&head.includes("style-src 'sha256-")){
    const css=extra.slice('<style>'.length,-'</style>'.length);
    const sum=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(css));
    const fingerprint=btoa(String.fromCharCode(...new Uint8Array(sum)));
    head=head.replace("style-src 'sha256-","style-src 'sha256-"+fingerprint+"' 'sha256-");
  }
  const file=new Blob([head,innerCSP,extra,source.slice(cut)],{type:'text/html;charset=utf-8'});
  lastURL=URL.createObjectURL(file);progress(.98);
  timeout=setTimeout(failed,45000);
  frame.addEventListener('load',()=>{
    clearTimeout(timeout);progress(1);errorPanel.hidden=true;
    document.body.classList.add('on');
    setTimeout(()=>{opening.hidden=true},lowMotion?0:730);
  },{once:true});
  frame.src=lastURL;frame.hidden=false;
}
addEventListener('pagehide',e=>{if(lastURL&&!e.persisted)URL.revokeObjectURL(lastURL)});
start().catch(failed);
