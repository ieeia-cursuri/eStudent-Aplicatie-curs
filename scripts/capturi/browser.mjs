// Porneste browserul folosit de capturi: Chrome-ul instalat pe calculator
// (channel 'chrome'), ca sa nu fie nevoie de descarcarea Chromium-ului Playwright.
import { chromium } from 'playwright';

export function porneste() {
  return chromium.launch({ channel: 'chrome' });
}
