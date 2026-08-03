const { test, expect } = require('@playwright/test');

const BASE = 'http://localhost:3000';

function launchPage(page) {
  return page.goto(BASE);
}

test.describe('iOS calculator QA fixes', () => {
  test.beforeEach(async ({ page }) => {
    await launchPage(page);
  });

  test('number and function buttons use dark gray styling', async ({ page }) => {
    const numBg = await page.evaluate(() => getComputedStyle(document.querySelector('.btn.num')).backgroundColor);
    const funcBg = await page.evaluate(() => getComputedStyle(document.querySelector('.btn.func')).backgroundColor);
    expect(numBg).toBe('rgb(80, 80, 80)');
    expect(funcBg).toBe('rgb(165, 165, 165)');
  });

  test('operator chaining updates expression line', async ({ page }) => {
    await page.click('button[data-action="number"][data-value="5"]');
    await page.click('button[data-action="operator"][data-value="+"]');
    await page.click('button[data-action="number"][data-value="3"]');
    await page.click('button[data-action="operator"][data-value="*"]');
    await page.click('button[data-action="number"][data-value="2"]');
    await page.click('button[data-action="equals"]');
    await expect(page.locator('#result')).toHaveText('11');
    await expect(page.locator('#expression')).toHaveText('5 + 3 × 2 =');
  });

  test('AC toggles to C after operand input', async ({ page }) => {
    await page.click('button[data-action="number"][data-value="4"]');
    await expect(page.locator('button[data-action="clear"]')).toHaveText('C');
  });

  test('AC/C resets state', async ({ page }) => {
    await page.click('button[data-action="number"][data-value="4"]');
    await page.click('button[data-action="operator"][data-value="+"]');
    await page.click('button[data-action="number"][data-value="2"]');
    await page.click('button[data-action="clear"]');
    await expect(page.locator('#result')).toHaveText('0');
    await expect(page.locator('#expression')).toHaveText('');
  });

  test('consecutive equals repeats last operation', async ({ page }) => {
    await page.click('button[data-action="number"][data-value="5"]');
    await page.click('button[data-action="operator"][data-value="+"]');
    await page.click('button[data-action="number"][data-value="3"]');
    await page.click('button[data-action="equals"]');
    await expect(page.locator('#result')).toHaveText('8');
    await page.click('button[data-action="equals"]');
    await expect(page.locator('#result')).toHaveText('11');
    await page.click('button[data-action="equals"]');
    await expect(page.locator('#result')).toHaveText('14');
  });

  test('percent works in expression context', async ({ page }) => {
    await page.click('button[data-action="number"][data-value="2"]');
    await page.click('button[data-action="operator"][data-value="*"]');
    await page.click('button[data-action="number"][data-value="5"]');
    await page.click('button[data-action="percent"]');
    await expect(page.locator('#result')).toHaveText('0.1');
    await expect(page.locator('#expression')).toHaveText('2 × 5% =');
  });

  test('keyboard input handles number keys and operators', async ({ page }) => {
    await page.keyboard.press('7');
    await page.keyboard.press('+');
    await page.keyboard.press('8');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toHaveText('15');
  });

  test('keyboard input handles backspace and escape', async ({ page }) => {
    await page.keyboard.press('1');
    await page.keyboard.press('2');
    await page.keyboard.press('Backspace');
    await expect(page.locator('#result')).toHaveText('1');
    await page.keyboard.press('Escape');
    await expect(page.locator('#result')).toHaveText('0');
  });

  test('landmark structure exists for accessibility', async ({ page }) => {
    const calculator = await page.$('main[aria-roledescription="calculator"]');
    const keypad = await page.$('[role="region"][aria-label="Keypad"]');
    expect(calculator).not.toBeNull();
    expect(keypad).not.toBeNull();
  });
});
