"""Run against an isolated, offline Chromium context. See README for setup."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
def base(p,size=1400):
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
 page=b.new_page(viewport={'width':size,'height':920})
 page.on("pageerror",lambda e: print('PAGE ERROR',e))
 page.set_default_timeout(7000)
 page.route("**/*",lambda r:r.fulfill(path=Path(__file__).resolve().parents[1]/'index.html',content_type='text/html') if r.request.url=='http://localhost/' else r.abort())
 page.goto('http://localhost/')
 return b,page

def test(p,w=390):
 b,g=base(p,w)
 errors=[]
 g.on('pageerror',lambda e: errors.append(str(e)))
 def click(key):g.locator('[data-go^="'+key+'"]:visible').first.click()
 def fill(key,val,i=0):g.locator('[name='+key+']:visible').nth(i).fill(str(val))
 def sel(key,val,i=0):g.locator('select[name='+key+']:visible').nth(i).select_option(str(val))
 def sub(k,i=0):g.locator('[data-form="'+k+'"]:visible button[type=submit]').nth(i).click()
 def wait(s):g.get_by_text(s,exact=True).first.wait_for()
 def role(k):click('account');g.locator('#modal [data-go="switch:'+k+'"]').click()
 def snap(id):
  assert g.evaluate('document.body.scrollWidth <= window.innerWidth'), 'Page wider than phone at '+id

 try:
  # All API and CDN requests are blocked during this test.
  click('enter:farmer')
  assert 'Cached snapshot' in g.locator('#weather').inner_text()
  click('account');click('register')
  for k,v in {'name':'Anita Singh','phone':'0000000000','village':'Bihta','farm':'Two acres','email':'anita@example.test','password':'crops2026'}.items():fill(k,v)
  sub('register');wait('Anita Singh');g.reload();wait('Anita Singh')
  click('account');click('logout');click('login');click('recover')
  fill('email','anita@example.test');fill('phone','0000000000');fill('password','fresh2026');sub('recover')
  g.locator('[data-form=login]').wait_for()
  fill('email','anita@example.test');fill('password','fresh2026');sub('login')
  wait('Anita Singh')
  # Negotiate a multi-crop pickup, inspect and pay as separate steps.
  click('new');sel('to','centre');fill('qty',50);click('addLine');fill('qty',30,1);sel('transport','pickup');snap('sell')
  sub('offer',1);click('edit:');sub('offer')
  fill('body','Meet beside Bihta gate');sub('message');click('switch:centre:')
  wait('Meet beside Bihta gate')
  click('counter');fill('kg',48);fill('rate',21);sub('counter')
  click('switch:');click('accept');click('confirmed:accept');click('switch:centre:')
  click('schedule');click('move');click('deliver');click('inspect');fill('weight',47);sel('grade','A',0);sel('grade','Rejected',1)
  sub('inspect');assert g.locator('[data-form=inspect] [name=note]:invalid').count()==2
  fill('note','Crate tare',0);fill('note','Broken packaging',1);snap('inspect')
  sub('inspect');wait('Payment pending')
  assert g.evaluate("JSON.parse(localStorage['fm3.pilot']).state.offers[0].amount")==987
  assert g.evaluate("JSON.parse(localStorage['fm3.pilot']).state.lots.at(-1).qty")==47
  click('pay');click('confirmed:pay')
  click('switch:');wait('Paid');snap('paid')
  # Link storage to a deal and verify partner and administrator review.
  click('storeOffer:');click('requestStorage:cool01');fill('qty',12);sub('booking')
  role('storage');click('storage');click('review:bookings:');click('review:bookings:');wait('Accepted')
  click('home');click('facility')
  for k,v in {'name':'River Store','location':'Patna','capacity':500,'rate':1.5,'low':8,'high':12,'services':'Loading'}.items():fill(k,v)
  g.locator('[name=suitable]').first.check();sub('facility');wait('Submitted')
  role('admin');click('storage');click('review:facilities:');click('review:facilities:')
  # Order from the inspected lot. Verify that the source reference follows it.
  role('consumer');snap('shop');g.fill('#query','tomato');click('add:');fill('qty',2);sub('add');click('bag');click('checkout');sub('checkout')
  wait('Ordered');snap('order')
  assert g.evaluate("JSON.parse(localStorage['fm3.pilot']).state.orders[0].lines[0].source===JSON.parse(localStorage['fm3.pilot']).state.offers[0].id")
  click('close')
  role('centre');click('orders');click('order:');click('orderStep:');click('orderStep:');click('orderStep:');click('confirmed:orderStep');click('close')
  role('consumer');click('orders');click('order:');wait('Paid');click('dispute:');fill('reason','The pickup was late');sub('dispute')
  role('admin');click('manage:Disputes');click('resolve:');fill('reply','Noted for review');sub('resolve')
  # Buyer-initiated direct trade. Reject the first proposal and accept a revision.
  role('business');click('new');sel('to','farmer');fill('qty',75);sub('offer')
  click('switch:farmer:');click('decline');fill('reason','Please increase rate');sub('decline')
  click('switch:');click('counter');fill('rate',25);sub('counter');click('switch:');click('accept');click('confirmed:accept')
  click('schedule');click('move');click('deliver');click('switch:');click('inspect');sel('grade','A');sub('inspect');click('pay');click('confirmed:pay');wait('Paid')
  role('farmer');click('directory');snap('network');click('guide');snap('guide');click('about');snap('about')
  assert 'Chart.js unavailable' in g.locator('#chartNote').inner_text()
  click('reset');click('resetNow')
  assert not errors,errors
  assert g.evaluate("JSON.parse(localStorage['fm3.pilot']).state.offers.length")==0
  print(w,'PASS')
 except:
  print(g.locator('body').inner_text()[-1700:]);print(errors)

  raise
 finally:b.close()
with sync_playwright() as p:
 for w in (390,1366,320):test(p,w)
