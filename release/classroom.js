const busy=false,data={admin:false,training:{Progress:{}}};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const el=id=>document.getElementById(id);
el('logo').src=mark;
function showPackets(on=true){
 el('host').hidden=on;el('packets').hidden=!on;
 el('inspect').classList.toggle('on',on);el('learn').classList.toggle('on',!on);window.scrollTo(0,0)
}
el('learn').onclick=()=>showPackets(false);el('inspect').onclick=()=>showPackets();
el('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{alert('Use the browser full-screen command instead.')}};
document.onfullscreenchange=()=>el('full').textContent=document.fullscreenElement?'Exit full screen':'Full screen';
const box=document.querySelector('article'),detail=document.querySelector('aside');
function pick(r,b){
 box.querySelector('.on')?.classList.remove('on');b.classList.add('on');
 const fields={'Time (s)':r.time,'Source':r.src,'Destination':r.dst,'Frame bytes':r.len,Transport:r.transport,'Source port':r.sport,'Destination port':r.dport,...r.info,...r.app};
 detail.innerHTML='<h2>Frame '+r.num+' · '+esc(r.label)+'</h2><dl>'+Object.entries(fields).filter(([k,v])=>v!=null).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><h3>Captured bytes · ASCII</h3><pre>'+esc(Array.from(r.bytes,n=>n>=32&&n<=126?String.fromCharCode(n):'.').join(''))+'</pre>';detail.scrollTop=0
}
function changeTrace(){
 const rows=parsePcap(Uint8Array.from(atob(samples[el('trace').selectedIndex]),c=>c.charCodeAt(0)).buffer);
 rows.forEach((r,i)=>{classify(r,rules);r.num=i+1;if(r.web)r.label=r.web});
 const f=el('filter');f.replaceChildren(new Option('All protocols',''),...Array.from(new Set(rows.map(r=>r.label)),s=>new Option(s,s)));
 f.onchange=()=>{
 box.replaceChildren();const visible=rows.filter(r=>!f.value||r.label===f.value);
 el('count').textContent=visible.length+' frames';
 visible.forEach(r=>{const b=document.createElement('button');b.textContent='#'+r.num+'   '+r.label+'   '+r.src+' → '+r.dst;b.onclick=()=>pick(r,b);box.append(b)});box.firstChild.click();box.scrollTop=0
 };f.onchange()
}
el('trace').onchange=changeTrace;
training.load().then(()=>training.mount(el('host')));changeTrace();
