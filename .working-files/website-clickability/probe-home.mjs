import { launchers, abortForeign, applyHeaders, BASE, needServer } from '/Users/timo.alts/dev/bike-one-shop/website/tools/lib/browser.mjs';
await needServer();
const L = await launchers();
const which = process.argv[2] || 'chrome';
const b = await L[which]();
for (const [w,h] of [[1440,900],[768,1024],[390,844]]) {
  const ctx = await b.newContext({ viewport:{width:w,height:h} });
  const page = await ctx.newPage();
  await applyHeaders(page); await abortForeign(page);
  const reqs=[]; page.on('request', r=>{ if(!r.url().startsWith(BASE)) reqs.push(r.url()) });
  await page.goto(BASE+'/',{waitUntil:'load'});
  await page.waitForTimeout(1500);
  const info = await page.evaluate(()=>{
    const out=[];
    for (const el of document.querySelectorAll('.hero a, .hero button')) {
      const r=el.getBoundingClientRect();
      const pts=[[.5,.5],[.05,.1],[.95,.1],[.05,.9],[.95,.9]].map(([x,y])=>{const px=r.left+r.width*x, py=r.top+r.height*y; const t=document.elementFromPoint(px,py); return t&&(el===t||el.contains(t))?'ok':(t?t.tagName+'.'+t.className:'null')});
      out.push({text:el.textContent.trim().slice(0,20), r:[r.left|0,r.top|0,r.width|0,r.height|0], pts});
    }
    return out;
  });
  console.log(which,w,JSON.stringify(info));
  const btn = page.locator('.hero a.btn', {hasText:'Termin buchen'});
  try { await btn.click({timeout:3000, noWaitAfter:false}); console.log(' click ->', page.url()); } catch(e){ console.log(' click FAIL', e.message.split('\n').slice(0,6).join(' | ')); }
  console.log(' foreign reqs', reqs.length);
  await ctx.close();
}
await b.close();
