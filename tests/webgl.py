"""Run against an HTTP server, using Chromium with software WebGL."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1000,'height':710},has_touch=True,device_scale_factor=.45)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(90000)
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8199/')
 p.wait_for_selector('nav button')
 assert p.evaluate("!!document.querySelector('canvas').getContext('webgl2')")
 def actions(*keys):
  p.evaluate("""keys=>{for(let k of keys){let q=[...document.querySelectorAll('[data-go]')].find(b=>b.dataset.go===k&&b.offsetWidth);if(!q)throw Error(k);q.click()}}""",keys)
 def state():
  return p.evaluate("JSON.parse(localStorage.getItem('academia.free')).sites[0]")
 actions('Campus','travel:0')
 p.wait_for_function("document.querySelector('#where').innerText.toLowerCase().includes('atrium')")
 actions('Penthouse','travel:8')
 p.wait_for_function("document.querySelector('#where').innerText.toLowerCase().includes('penthouse')")
 actions('Campus','travel:0')
 p.keyboard.down('w')
 p.wait_for_function("document.querySelector('#where').innerText.toLowerCase().includes('tunnel')")
 p.keyboard.up('w')
 print('PASS walk from reception into tunnel, suite lift')
 actions('Campus','travel:5')
 p.keyboard.down('w')
 p.wait_for_function("document.querySelector('footer').textContent.includes('Coaching')")
 p.keyboard.up('w')
 print('WASD near pitch OK')
 actions('Build','auto:0')
 assert state()['pieces'][0]['type']=='stadium'
 p.wait_for_timeout(1100)
 actions('exit','More','Cheats','code:0','close','Build','auto:2')
 assert state()['pieces'][0]['type']=='complex'
 p.wait_for_timeout(1200)
 p.wait_for_timeout(2200);p.screenshot(path='/tmp/skyline.png')
 actions('exit','League','week','close')
 assert state()['week']==2
 p.set_viewport_size({'width':390,'height':844})
 p.wait_for_timeout(600)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS WebGL coach, stadium, mega build, league and resize')
 b.close()
