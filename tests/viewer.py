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
  p.set_input_files('#upload','tests/Web-Lab.pcap')
  p.wait_for_selector('.bytePane')
  for width in [964,1366,1920]:
   p.set_viewport_size({"width":width,"height":940})
   click("row:1")
   assert 'GET /welcome' in p.inner_text('.bytePane pre')
   for scope in ["frame","payload"]:
    p.select_option('[aria-label="Byte range"]',scope)
    for mode in ["both","hex","ascii"]:
     p.select_option('[aria-label="View format"]',mode)
     assert p.locator('.bytePane pre').evaluate('e=>e.scrollWidth<=e.clientWidth')
   click("row:2")
   assert '200 OK' in p.inner_text('.bytePane pre')
   assert 'Network Studio training echo' in p.inner_text('.bytePane pre')
   shot('response'+str(width))
   click("row:3")
   assert 'ClientHello' in p.inner_text('.decoder')
   click("row:4")
   assert 'TLS 1.3' in p.inner_text('.decoder')
   shot('tls'+str(width))
   click('theme')
  p.fill('#q','proto=tls')
  assert p.locator('.packetGrid tbody tr').count()>=2
  p.fill('#q','proto=http')
  assert p.locator('.packetGrid tbody tr').count()==2
  assert not errors
  print("PASS Web Lab")
 finally:
  proc.kill();proc.wait()
