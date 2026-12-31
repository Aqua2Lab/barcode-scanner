'use strict';

const assert = require('assert');
const fs = require('fs');

const page = fs.readFileSync('training.html', 'utf8');
const js = fs.readFileSync('training/training.js', 'utf8');
const css = fs.readFileSync('training/training.css', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');

assert.ok(page.includes('training/training.js'));
assert.ok(page.includes('training/training.css'));
assert.ok(page.includes('id="backToApp"'));
assert.ok(page.includes('href="./"'));
assert.ok(page.includes('Back to counting'));
assert.ok(page.includes('history.back()'));
assert.ok(css.includes('.back-app'));
assert.ok(js.includes('speechSynthesis'));
assert.ok(js.includes("lang = 'en-US'") || js.includes('line.lang = \'en-US\''));
assert.ok(js.includes('Replay'));
assert.ok(js.includes('Mute'));
assert.ok(js.includes('You scored '));
assert.ok(js.includes('Retake'));
assert.ok(js.includes('Review the steps'));
assert.ok(js.includes('score >= 10'));
assert.ok(!/script\.google\.com|fetch\(/.test(js));
assert.ok(js.includes('https://aqua2lab.github.io/barcode-scanner/'));
assert.ok(js.includes('https://aqua2lab.github.io/barcode-scanner/?store=outrun'));
assert.ok(js.includes('UPC LOCKED'));
assert.ok(js.includes('Camera blocked'));
assert.ok(js.includes('Found in Modisoft'));
assert.ok(js.includes('Last count'));
assert.ok(js.includes('carton of 10'));
assert.ok(js.includes('Read name from label'));
assert.ok(js.includes('Reset scan'));
assert.ok(js.includes('Change store'));
assert.ok(js.includes('green saved message') || js.includes('green check'));
assert.ok(js.includes('home screen'));
assert.ok(css.includes('min-height: 58px'));
assert.ok(app.includes('training.html'));
assert.ok(app.includes('Help'));
assert.ok(app.includes('helpLink'));
assert.ok(app.includes('helpLinkCount'));

const titles = [
  'Welcome',
  'Which link to use',
  'Start page',
  'Allow the camera',
  'Scan the barcode',
  'Type the UPC',
  'No barcode or damaged barcode',
  'Check the item',
  'Product name',
  'Read the label',
  'New or unknown product',
  'Enter the quantities',
  'Item already counted',
  'Save the count',
  'Next item',
  'Check the store',
  'Good habits'
];
titles.forEach(function (title) { assert.ok(js.includes("title: '" + title + "'"), title); });

for (let i = 1; i <= 17; i++) {
  const file = 'training/step-' + String(i).padStart(2, '0') + '.png';
  assert.ok(fs.existsSync(file), file);
  assert.ok(js.includes(file), file);
}

const questions = js.split("q: '").length - 1;
assert.strictEqual(questions, 12);
assert.ok(js.includes('state.score >= 10'));
assert.ok(js.includes('out of 12'));
assert.ok(js.includes('If a product has no barcode, tap No barcode, take one photo of the product, and enter the count. The manager will make a barcode for it.'));
assert.ok(js.includes('NEW ITEM'));
assert.ok(js.includes('state.answers[state.quiz]'));
assert.ok(js.includes('function quizScore'));
assert.ok(js.includes('Read name from label is optional'));
assert.ok(js.includes('red store line'));
assert.ok(js.includes('Scroll the picture to see more.'));

console.log('training tests passed');
