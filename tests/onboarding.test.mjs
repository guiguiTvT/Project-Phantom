import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeTourBubble } from '../src/onboarding.mjs';

test('导航下方有空间时气泡跟随目标，靠近右边缘时不超出屏幕', () => {
  const result = placeTourBubble({ left: 1100, width: 100, top: 10, bottom: 70 }, 430, 390, 1280, 800);
  assert.equal(result.side, 'below');
  assert.equal(result.top, 88);
  assert.ok(result.left + 430 <= 1280 - 16);
});

test('页脚上方展示气泡，窄屏与低屏无空间时居中', () => {
  const footer = placeTourBubble({ left: 80, width: 80, top: 720, bottom: 760 }, 430, 390, 1280, 800);
  assert.equal(footer.side, 'above');
  assert.equal(footer.top, 312);
  const phone = placeTourBubble({ left: 10, width: 300, top: 150, bottom: 200 }, 288, 400, 320, 480);
  assert.equal(phone.side, 'center');
  assert.equal(phone.left, 16);
  assert.ok(phone.top >= 16 && phone.top + 400 <= 480 - 16);
});

test('无目标的欢迎页居中，不受上一步目标影响', () => {
  assert.deepEqual(placeTourBubble(null, 430, 400, 1280, 800), { left: 425, top: 200, side: 'center' });
});
