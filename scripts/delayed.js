// Delayed functionality – the global social share dock
import {
  buildBlock, decorateBlock, getMetadata, loadBlock,
} from './aem.js';
import { createTag } from './shared.js';

async function injectSocialShareBlock() {
  const main = document.querySelector('main');
  if (!main || main.querySelector('.social-share')) return;
  // On by default (fixed dock, no layout shift); authors opt out with "Social Share: off".
  if (getMetadata('social-share').toLowerCase() === 'off') return;

  const section = createTag('div', {
    class: 'section',
    'data-section-status': 'initialized',
  });
  const wrapper = createTag('div');
  const block = buildBlock('social-share', [[]]);
  wrapper.append(block);
  section.append(wrapper);

  main.append(section);

  decorateBlock(block);
  await loadBlock(block);
}

async function init() {
  await injectSocialShareBlock();
}

init();
