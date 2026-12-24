from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json,time,os
root=Path(os.environ["THREADIQ_TEST_DIR"]).resolve()
out=root/'capture';out.mkdir(exist_ok=True)
origin=os.environ.get('THREADIQ_TEST_ORIGIN','http://127.0.0.1:14110')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('THREADIQ_CHROMIUM'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+str(root/'sample.y4m')])
 c=b.new_context(viewport={'width':1100,'height':850},permissions=['camera'],service_workers='block')
 page=c.new_page();errors=[];blocked=[];failures=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('console',lambda m: print("CONSOLE",m.type,m.text,flush=True) if m.type=="error" or "TEST LANDMARKS" in m.text else None)
 page.on('requestfailed',lambda r:failures.append((r.url,r.failure)))
 def intercept(route):
  if route.request.url.startswith(origin) or route.request.url.startswith('blob:') or route.request.url.startswith('data:'):route.continue_()
  else:blocked.append(route.request.url);route.abort()
 c.route('**/*',intercept)
 page.goto(origin,wait_until='networkidle')
 page.get_by_role('heading',name='Wear what you own.').wait_for()
 page.locator('input[type=file]').set_input_files(str(root/'green-top.png'))
 page.get_by_label('Piece name').fill('Synthetic green top')
 page.get_by_role('img',name='Selected garment').wait_for()
 page.get_by_role('button',name='Add to wardrobe').click()
 page.get_by_role('heading',name='Synthetic green top',exact=True).wait_for()
 page.get_by_role('button',name='Preview top').click()
 page.get_by_role('button',name='Start camera preview').click()
 page.get_by_role('button',name='Show performance').click()
 page.wait_for_function("document.querySelector('video')?.readyState >= 2",timeout=30000)
 page.locator('[data-tracking]').wait_for()
 try:page.wait_for_function("['tracking','partial','align','error'].includes(document.querySelector('[data-tracking]')?.dataset.tracking)",timeout=35000)
 except Exception:pass
 print('INITIAL',page.locator('[data-tracking]').inner_text())
 # Capture actual browser video+overlay canvas without injecting fake landmarks.
 # Sampling same viewport area ensures the input and result share exact video timestamps.
 records=[]
 start=time.monotonic()
 for i in range(100):
  d=page.evaluate("""() => {
    const v=document.querySelector('video'), overlay=document.querySelector('canvas');
    if (!v||!overlay||v.readyState<2) return null;
    const w=v.videoWidth,h=v.videoHeight;
    const c=document.createElement('canvas');c.width=w*2;c.height=h;
    const x=c.getContext('2d');
    x.drawImage(v,0,0,w,h);x.drawImage(v,w,0,w,h);x.drawImage(overlay,w,0,w,h);
    const o=overlay.getContext('2d').getImageData(0,0,overlay.width,overlay.height).data;
    let alpha=0,green=0;
    for(let j=0;j<o.length;j+=4){if(o[j+3]>32)alpha++;if(o[j+3]>32&&o[j+1]>o[j]+25&&o[j+1]>o[j+2]+15)green++;}
    const metrics=Object.fromEntries([...document.querySelectorAll('[data-metric]')].map(e=>[e.dataset.metric,e.textContent.trim()]));
    return {frame:c.toDataURL('image/jpeg',.84).split(',')[1],alpha,green,metrics,tracking:document.querySelector('[data-tracking]').dataset.tracking,time:v.currentTime,width:w,height:h};
  }""")
  if d:
   (out/f'frame-{i:03d}.jpg').write_bytes(base64.b64decode(d.pop('frame')))
   d['elapsed']=time.monotonic()-start;records.append(d)
  page.wait_for_timeout(100)
  if i%25==0:print('SAMPLE',i,records[-1] if records else None,flush=True)
 page.screenshot(path=str(out/'ui.png'),full_page=True)
 page.evaluate("window.testTracks=[...document.querySelector('video').srcObject.getTracks()]")
 page.get_by_role('button',name='Close camera').click();page.wait_for_function("window.testTracks.every(t=>t.readyState==='ended')")
 (out/'metrics.json').write_text(json.dumps({'records':records,'errors':errors,'blocked':blocked,'failures':failures},indent=2))
 print('FINAL',len(records),'colored',sum(r['green']>100 for r in records),'states',sorted(set(r['tracking'] for r in records)), 'blocked external',blocked,'failures',failures,'errors',errors)
 upright=[r for r in records if 2 <= r['time'] < 4.8]
 bent=[r for r in records if 7 <= r['time'] < 12.2]
 assert len(upright)>=10 and len(bent)>=10, 'Insufficient video samples'
 assert sum(r['green']>100 for r in upright)/len(upright)>=0.8, 'Upright garment overlay missing'
 assert not any(r['green']>100 for r in bent), 'Detached garment on deep bend'
 assert not blocked and not errors and not failures, (blocked,errors,failures)
 print('TRACKS CLOSED')
 b.close()
