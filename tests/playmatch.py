"""Exercise the Pentagon's playable modes on a fresh Chromium profile."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=browser.new_page(viewport={'width':800,'height':520},device_scale_factor=.6)
 p.set_default_timeout(160000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8199/')
 p.wait_for_selector('nav button')
 def actions(*keys):
  p.evaluate("""keys=>{for(let k of keys){let q=[...document.querySelectorAll('[data-go]')].find(b=>b.dataset.go===k&&b.offsetWidth);if(!q)throw Error(k);q.click()}}""", keys)
 def state():
  return p.evaluate("JSON.parse(localStorage.getItem('academia.free')).sites[0]")
 actions('week','League','watch')
 p.wait_for_function("document.querySelector('#broadcast b').textContent.length>0")
 actions('pause')
 p.screenshot(path='/tmp/matchday.png',scale='css')
 actions('endReplay','Campus','shoot')
 for i in range(1,6):
  p.mouse.click(400,240)
  p.wait_for_function(f"document.querySelector('#kick b').textContent.includes('{i} of 5')")
 print('PASS replay UI and penalty series')
 assert 0<=state()['bestDrill']<=5
 actions('endPractice','More','Cheats','code:0','close','Campus','Penthouse','purchase','travel:8')
 assert state()['assets']['Penthouse']
 assert not errors,errors
 print('PASS ownership and penthouse lift')
 browser.close()
