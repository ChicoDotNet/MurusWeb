import {test,expect} from '@playwright/test';
test('video uses a local poster and loads YouTube only on explicit play',async({page})=>{
  let requested=0;
  await page.route('https://www.youtube-nocookie.com/**',r=>{requested++;return r.fulfill({body:'<html><body>QA video</body></html>',contentType:'text/html'});});
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
  await page.goto('/');
  const video=page.locator('.video-block').first();
  await expect(video.locator('img')).toHaveCount(1);
  expect(requested).toBe(0);
  const play=video.getByRole('button',{name:/Reproducir/});
  await expect(play).toBeEnabled();
  await play.click();
  await expect(video.locator('iframe')).toHaveCount(1);
  await expect.poll(()=>requested).toBeGreaterThan(0);
});

test('SSR video cannot lose a click while route data is loading',async({page})=>{
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/content-*.json',async route=>{await gate;await route.continue();});
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
  await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({body:'<html>QA</html>',contentType:'text/html'}));
  try{
    await page.goto('/',{waitUntil:'domcontentloaded'});
    const video=page.locator('.video-block').first();
    const button=video.getByRole('button',{name:/Reproducir/});
    await expect(button).toBeDisabled();
    await expect(video.getByRole('link',{name:/Ver en YouTube/})).toBeVisible();
    release();
    await expect(button).toBeEnabled();
    await button.click();
    await expect(video.locator('iframe')).toHaveCount(1);
  }finally{release();}
});
