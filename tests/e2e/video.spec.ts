import {test,expect} from '@playwright/test';
test('video uses a local poster and loads YouTube only on explicit play',async({page})=>{
  let requested=0;
  await page.route('https://www.youtube-nocookie.com/**',r=>{requested++;return r.fulfill({body:'<html><body>QA video</body></html>',contentType:'text/html'});});
  await page.route('**/api/config',r=>r.fulfill({json:{leadCaptureEnabled:false,privacyNoticeVersion:''}}));
  await page.goto('/');
  const video=page.locator('.video-block').first();
  await expect(video.locator('img')).toHaveCount(1);
  expect(requested).toBe(0);
  await video.getByRole('button',{name:/Reproducir/}).click();
  await expect(video.locator('iframe')).toHaveCount(1);
  await expect.poll(()=>requested).toBeGreaterThan(0);
});
