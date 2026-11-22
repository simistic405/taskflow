const test = require('node:test');
const assert = require('node:assert/strict');
const { parseWithRules } = require('./ai-task-parser.service');

const now = new Date(2026, 10, 21, 12, 0, 0);

test('parses Bengali task wording, priority, category, and localized time', () => {
  const task = parseWithRules(
    'আগামীকাল রাত ১০টার মধ্যে হাই প্রায়োরিটিতে Software Engineering অ্যাসাইনমেন্ট জমা দিতে হবে',
    now
  );

  assert.equal(task.title, 'Software Engineering অ্যাসাইনমেন্ট জমা দিতে হবে');
  assert.equal(task.priority, 'HIGH');
  assert.equal(task.category, 'Study');
  assert.equal(task.dueDate.getTime(), new Date(2026, 10, 22, 22, 0, 0).getTime());
});

test('parses English due dates and removes metadata from the title', () => {
  const task = parseWithRules('Submit OS report tomorrow 8pm high priority', now);

  assert.equal(task.title, 'Submit OS report');
  assert.equal(task.priority, 'HIGH');
  assert.equal(task.dueDate.getTime(), new Date(2026, 10, 22, 20, 0, 0).getTime());
});

test('parses Banglish date, time, priority, and category hints', () => {
  const task = parseWithRules('Kal rat 10tay urgent project update', now);

  assert.equal(task.priority, 'HIGH');
  assert.equal(task.category, 'Work');
  assert.equal(task.dueDate.getTime(), new Date(2026, 10, 22, 22, 0, 0).getTime());
});

test('leaves due date empty when no date or time is specified', () => {
  assert.equal(parseWithRules('Review this document', now).dueDate, null);
});
