from pathlib import Path
import json,base64
base=Path(__file__).resolve().parent
root=base.parent
def read(n):return (root/n).read_text(encoding="utf-8")
def b64(n):return base64.b64encode((root/n).read_bytes()).decode()
js=read("web/training.js")
def cut(start,end,replacement):
 global js
 i=js.index(start);js=js[:i]+replacement+js[js.index(end,i):]
cut('    if (!labs.length)','  function detach','    labs=lessons;\n  }\n')
cut('    shadow.innerHTML','    root = shadow','    shadow.innerHTML=\'<style>\'+sheet+\'</style><div id="studio"></div>\';\n')
cut('    if (a === "removeLesson")','    if (a === "present")','    if(a==="certificate")return certificate();\n')
cut('  function library()', '  async function submit' if '  async function submit' in js else '  function submit','  function library(){return ""}\n')
cut('    if (f.id === "lessonForm")','    if (f.id === "quiz")','    if(f.id==="console")return command(p.line);\n')
cut('      return run(async () =>','  function draw()', '''      { answers=[+p.q0,+p.q1]; const l=labs[i];
        score=l.Questions.filter((q,k)=>q.Key===answers[k]).length;
        const old=d.Progress[l.ID];
        d.Progress[l.ID]={Score:Math.max(score,old?.Score||0),Attempts:(old?.Attempts||0)+1,Last:new Date().toISOString()};
        draw();
      }
  }
''')
cut('    const w = window.open','  function useSample','''    const name=prompt("Name for this practice record (optional)","Learner");
    if(name===null)return;
    document.querySelector("#who").textContent=name||"Learner";
    window.print();
  }
''')
cut('  function useSample()', '  function initial()', '  function useSample(){showPackets()}\n  const devices=["PC","Switch","Router","Server"];\n')
js=js.replace('if (page === "Class") return classroom();','').replace('openTests:"Practical tests",','').replace('localStorage.motion === "off"','false').replace('localStorage["org:" + data.name] || "Training Studio"','"Training Studio"').replace('src="mark.png"','src="${mark}"').replace('Print completion certificate','Print practice record').replace('Save the trace as a PCAP to examine the same frames in Wireshark.','Choose a frame to see the decoded fields.')
assets={'lessons':json.loads(read('web/lessons.json')),'rules':json.loads(read('protocols.json')),'mark':'data:image/png;base64,'+b64('web/mark.png'),'sheet':read('web/training.css'),'samples':[b64('web/showcase.bin'),b64('tests/Web-Lab.pcap')]}
code='\n'.join(['const '+k+'='+json.dumps(v)+';' for k,v in assets.items()]+[read('web/decode.js'),read('web/trace.js'),js,read('release/classroom.js')])
# Distribute one self-contained file. Keep timestamps and permissions stable.
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256

html = read('release/template.html').replace('SCRIPT_HERE',code).encode('utf-8')
name = 'Network-Studio-Classroom.html'
(root/name).write_bytes(html)
folder = base
folder.mkdir(exist_ok=True)
archive = folder/'Network-Studio-Classroom.zip'
entry = ZipInfo(name)
entry.create_system = 3
entry.external_attr = 0o100644 << 16
with ZipFile(archive,'w') as out:
    out.writestr(entry,html,compress_type=ZIP_DEFLATED,compresslevel=9)
(folder/'SHA256SUMS.txt').write_bytes((sha256(archive.read_bytes()).hexdigest()+'  '+archive.name+'\n').encode())
