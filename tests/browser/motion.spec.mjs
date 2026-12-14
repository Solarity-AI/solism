import { expect, test } from '@playwright/test';

// Parts that a script reveals after load must not fade their text in: the fade then starts late, and for a few frames
// the text is nearly transparent, which made the contrast check on /rituals/ fail now and then.
for (const path of ['/rituals/', '/quotes/']) {
  test(`script-revealed parts of ${path} never fade their text`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('[data-enhanced]').first()).toBeVisible();
    const fading = await page.evaluate(() => [...document.querySelectorAll('[data-enhanced]')].flatMap(part =>
      part.getAnimations({ subtree: true })
        .filter(animation => animation.effect.getKeyframes().some(frame => 'opacity' in frame))
        .map(animation => `${animation.effect.target.className}: ${animation.animationName}`)));
    expect(fading).toEqual([]);
  });
}
