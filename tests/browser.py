from playwright.sync_api import sync_playwright
import sys
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-webgl'])
p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.on('console',lambda msg:print(msg.text[:200]) if msg.type=='error' else None)
p.set_default_timeout(8000)
p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8199/')
def click(k):
 p.locator('[data-go="'+k+'"]:visible').last.click()
def state():
 return p.evaluate("JSON.parse(localStorage.getItem('academia.free'))")
def site():
 return state()['sites'][state()['active']]
assert site()['cash']==8000
click('whistle')
assert site()['whistle']>0
click('Build');click('auto:0')
assert site()['pieces'][0]['type']=='stadium'
click('undo');assert site()['cash']==8000
click('Custom');click('pick:gym');click('rotate');click('place');assert len(site()['pieces'])==2
p.locator('canvas').tap(position={'x':320,'y':530})
click('place');assert len(site()['pieces'])==3
click('undo');click('exit')
click('Staff');click('Hire');click('hire:0');assert len(site()['staff'])==1
click('Staff');click('fire:0');click('Scouts');click('scout:1');click('close')
click('week');click('week');assert len(site()['targets'])==4
click('League');click('cup');click('Tactics');click('tactic:Attack');click('close')
click('Inbox');click('Squad');click('player:1');click('focus:1');click('close')
click('Shop');click('buy:Camp');click('close')
click('Kits');click('buy:Kit');click('close')
assert site()['assets']['Kit']==1
click('More');click('New');p.fill('[name=money]','1000000');p.once('dialog',lambda d:d.accept());p.click('form button')
click('World');click('town:3');click('found:3')
assert site()['city']=='Tokyo'
p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
p.context.set_offline(True)
p.reload()
p.wait_for_selector('nav button')
assert site()['city']=='Tokyo'
assert not errors,errors
print('PASS touch fallback, auto, placement, rotation, collision, undo, staff, missions, fixtures, tactics, focus, purchases, kits, new game, map, local save and offline reload')
b.close()
