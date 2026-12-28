from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=1440,height=900))
 p.on('pageerror',lambda e: print(e))
 p.goto('http://127.0.0.1:3000')
 def snap(n):
  p.wait_for_timeout(370)
  p.screenshot(path='shots/'+n+'.jpg',quality=90)
 def click(a,i=0):p.locator(f'[data-a="{a}"][data-i="{i}"]').last.click(timeout=2000);p.wait_for_timeout(120)
 click('edit')
 snap('home')
 for a in ['edit','shop','bag','room','social','log','map']:
  click('@'+a);snap(a)
  if a!='room':click('@')
 click('@map');click('go');snap('event');click('fight');snap('fight');click('leave')
 p.set_viewport_size(dict(width=390,height=844));p.wait_for_timeout(3000);snap('mobile');click('@bag');snap('mobilebag')
 p.set_viewport_size(dict(width=1440,height=900))
 def act(a,i=0):
  r=p.request.post('http://127.0.0.1:3000/api',data={'a':a,'i':i})
  assert r.ok,(a,i)
  return r.json()['p']
 act('side',1)
 for n in range(24):
  act('rest');act('go');q=act('fight')
  while q.get('b'):q=act('hit')
 for i in [2,4,6,8,10,13,14,15,16,18]:
  act('buy',i);act('equip',i)
 p.reload();snap('equipment');click('@room');snap('furniture')
