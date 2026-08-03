const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const vm = require('vm');
const { test } = require('node:test');
const assert = require('node:assert');

function loadCalculator() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'styles.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  const dom = new JSDOM(html, { url: 'http://localhost:3000' });
  const { document } = dom.window;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  const context = vm.createContext({ document, window: dom.window, console });
  vm.runInContext(js, context);

  const clickButton = (action, value) => {
    const selector = `button[data-action="${action}"]${value !== undefined ? `[data-value="${value}"]` : ''}`;
    const button = document.querySelector(selector);
    if (!button) throw new Error(`Button not found: ${action} ${value}`);
    button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  };

  const pressKey = (key) => {
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true }));
  };

  return { window: dom.window, clickButton, pressKey, document };
}

test('number and function buttons use dark gray styling', () => {
  const { window } = loadCalculator();
  const numBg = window.getComputedStyle(window.document.querySelector('.btn.num')).backgroundColor;
  const funcBg = window.getComputedStyle(window.document.querySelector('.btn.func')).backgroundColor;
  assert.strictEqual(numBg, 'rgb(80, 80, 80)');
  assert.strictEqual(funcBg, 'rgb(165, 165, 165)');
});

test('operator chaining updates expression line', () => {
  const { clickButton, document } = loadCalculator();
  clickButton('number', '5');
  clickButton('operator', '+');
  clickButton('number', '3');
  clickButton('operator', '*');
  clickButton('number', '2');
  clickButton('equals');
  assert.strictEqual(document.getElementById('result').textContent, '16');
  assert.strictEqual(document.getElementById('expression').textContent, '5 + 3 × 2 =');
});

test('AC toggles to C after operand input', () => {
  const { clickButton, document } = loadCalculator();
  clickButton('number', '4');
  assert.strictEqual(document.querySelector('button[data-action="clear"]').textContent, 'C');
});

test('AC/C resets state', () => {
  const { clickButton, document } = loadCalculator();
  clickButton('number', '4');
  clickButton('operator', '+');
  clickButton('number', '2');
  clickButton('clear');
  assert.strictEqual(document.getElementById('result').textContent, '0');
  assert.strictEqual(document.getElementById('expression').textContent, '');
});

test('consecutive equals repeats last operation', () => {
  const { clickButton, document } = loadCalculator();
  clickButton('number', '5');
  clickButton('operator', '+');
  clickButton('number', '3');
  clickButton('equals');
  assert.strictEqual(document.getElementById('result').textContent, '8');
  clickButton('equals');
  assert.strictEqual(document.getElementById('result').textContent, '11');
  clickButton('equals');
  assert.strictEqual(document.getElementById('result').textContent, '14');
});

test('percent works in expression context', () => {
  const { clickButton, document } = loadCalculator();
  clickButton('number', '2');
  clickButton('operator', '*');
  clickButton('number', '5');
  clickButton('percent');
  assert.strictEqual(document.getElementById('result').textContent, '0.1');
  assert.strictEqual(document.getElementById('expression').textContent, '2 × 5% =');
});

test('keyboard input handles number keys and operators', () => {
  const { pressKey, document } = loadCalculator();
  pressKey('7');
  pressKey('+');
  pressKey('8');
  pressKey('Enter');
  assert.strictEqual(document.getElementById('result').textContent, '15');
});

test('keyboard input handles backspace and escape', () => {
  const { pressKey, document } = loadCalculator();
  pressKey('1');
  pressKey('2');
  pressKey('Backspace');
  assert.strictEqual(document.getElementById('result').textContent, '1');
  pressKey('Escape');
  assert.strictEqual(document.getElementById('result').textContent, '0');
});

test('landmark structure exists for accessibility', () => {
  const { document } = loadCalculator();
  const calculator = document.querySelector('main[aria-roledescription="calculator"]');
  const keypad = document.querySelector('[role="region"][aria-label="Keypad"]');
  assert.ok(calculator);
  assert.ok(keypad);
});
