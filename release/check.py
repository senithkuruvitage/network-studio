from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(viewport={'width':1366,'height':768},offline=True)
 p.set_default_timeout(2100)
 errors=[]
 p.on("pageerror",lambda err:(print(str(err)),errors.append(str(err))))
 p.goto(Path('Network-Studio-Classroom.html').resolve().as_uri())
 if os.getenv('PREVIEW'): p.screenshot(path='release/classroom.png',full_page=True)
 def click(a):p.locator('[data-a="'+a+'"]').first.click()
 click('Foundation');click('Labs');click('Workshop');p.fill('#line','help');p.press('#line','Enter')
 for i,item in enumerate(["PC","Switch","Router","Server"]):click("boardDevice:"+item);click("boardSlot:"+str(i))
 for i in range(3):click("boardCable:"+str(i))
 for cmd,result in [("ping 198.51.100.9","Gateway unreachable"),("gateway 192.0.2.1","updated"),("ping 198.51.100.9","Simulated echo reply")]:
  p.fill("#line",cmd);p.press("#line","Enter");assert result in p.inner_text("#console pre")
 click('pcap');p.select_option('#filter','DHCP');assert p.locator('article button').count()==4
 p.select_option('#trace',index=1);print(p.locator('#filter').inner_text());p.select_option('#filter','HTTP');assert 'welcome' in p.locator('aside').inner_text()
 p.click('#learn');click('Home')
 for i,l in enumerate(json.load(open('web/lessons.json',encoding='utf-8'))):
  click('lab:'+str(i));click('stage:1');click('try:'+str(l['Correct']))
  for _ in l['events'][1:]:click('next')
  click('stage:2');assert p.inner_text('#result');click('stage:3')
  for k,q in enumerate(l['Questions']):p.check(f'input[name=q{k}][value="{q["Key"]}"]')
  p.click('#quiz button.primary')
  p.wait_for_selector('text=2 / 2');click('Home')
 click('Progress');p.wait_for_selector('text=8 of 8');assert not errors
 print("8 labs passed")
