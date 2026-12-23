import os,subprocess,tempfile,json,sys
from playwright.sync_api import sync_playwright
labs=json.load(open("web/lessons.json"))
with tempfile.TemporaryDirectory() as state,sync_playwright() as pw:
 proc=subprocess.Popen([sys.argv[1]],stdout=subprocess.PIPE,env={**os.environ,"XDG_CONFIG_HOME":state,"NETWORK_STUDIO_TEST":"1"})
 try:
  url=proc.stdout.readline().decode().split()[-1]
  browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
  p=browser.new_page(viewport={"width":1366,"height":768})
  p.set_default_timeout(3500)
  errors=[]
  p.on("pageerror",lambda e:(errors.append(str(e)),print("ERR",e)))
  p.on("dialog",lambda e:(print(e.message),e.accept()))
  p.on("console",lambda e: print(e.text) if e.type=="error" else None)
  p.goto(url)
  def click(a):p.locator('[data-a="'+a+'"]').first.click();p.wait_for_function("()=>!busy")
  def form(id,user):
   p.fill('#'+id+' [name=Name]',user)
   p.fill('#'+id+' [name=Password]','TrainingOnly123')
   p.click('#'+id+' button.primary')
   p.wait_for_function("()=>!busy")
  def shot(name):
   if os.getenv('PREVIEW'):p.screenshot(path='/tmp/'+name+'.png')
  form('setup','teacher');form('login','teacher')
  p.set_default_timeout(10000)
  assert p.title().startswith("Network Studio")
  click('Packets')
  p.wait_for_selector('.teaching')
  click('studyMode')
  assert not p.locator('.teaching').count()
  click('studyPresent')
  assert not p.locator('aside').is_visible()
  p.press('body','Escape')
  assert p.locator('aside').is_visible()
  click('studyMode')
  p.set_input_files('#upload','tests/Web-Lab.pcap')
  p.wait_for_selector('text=HTTP Request')
  p.locator('.follow summary').click()
  p.wait_for_function('()=>document.querySelector(".follow").textContent.includes("Network Studio training echo")')
  shot('nsPackets')
  click('Analysis');click('analysisTab:Research')
  click('benchRun')
  p.wait_for_selector('text=Export latency CSV')
  assert 'Complete' in p.inner_text('#runState'),p.inner_text('#runState')
  with p.expect_download() as info:click('benchExport')
  with open(info.value.path()) as f:
   lines=f.read().splitlines()
   assert len(lines)==1001 and len(set(x.split(',')[0] for x in lines))==1001
  shot('nsBench')
  click('Training Studio');click('Resources')
  assert p.locator('#training a').count()==7
  click('openTests')
  for i in (8,9):
   click('labPick:'+str(i));p.press('#modelInput','End')
   assert ('Cache' if i==8 else 'ACK') in p.inner_text('#modelOutput')
  shot('nsDHCP')
  assert not errors,errors
  print('PASS edition')
 finally:
  proc.kill();proc.wait()
