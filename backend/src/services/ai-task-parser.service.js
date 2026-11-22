const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
const CATEGORIES = ['Work', 'Study', 'Personal', 'Health', 'Finance', 'Other'];

const normalizeDigits = (value) => value.replace(/[০-৯]/g, (digit) => '০১২৩৪৫৬৭৮৯'.indexOf(digit));

const getGeminiTask = (value) => {
  const title = typeof value.title === 'string' ? value.title.trim() : '';
  const priority = typeof value.priority === 'string' ? value.priority.toUpperCase() : '';
  const categoryValue = typeof value.category === 'string' ? value.category.trim() : '';
  const category = CATEGORIES.find((item) => item.toLowerCase() === categoryValue.toLowerCase()) || null;
  const description = typeof value.description === 'string' ? value.description.trim() || null : null;
  const dueDate = value.dueDate ? new Date(value.dueDate) : null;

  if (!title) throw new Error('Gemini returned an empty task title.');
  if (!PRIORITIES.includes(priority)) throw new Error('Gemini returned an invalid priority.');
  if (value.dueDate && Number.isNaN(dueDate.getTime())) throw new Error('Gemini returned an invalid due date.');

  return {
    title,
    description,
    priority,
    category,
    dueDate,
  };
};

const parseWithGemini = async (prompt, apiKey, now = new Date()) => {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: [
              'Convert the user sentence into one task. Understand input in any human language, including multilingual and code-switched speech or text.',
              'Support languages such as Arabic, Bengali, Chinese, English, French, German, Hindi, Indonesian, Italian, Japanese, Korean, Malay, Portuguese, Russian, Spanish, Thai, Turkish, Urdu, and Vietnamese.',
              'Return a concise title and any brief context in the same original language as the user; do not translate either field.',
              'Set description to null when there is no useful extra context.',
              'Map priority to exactly LOW, MEDIUM, or HIGH. Use MEDIUM unless the sentence implies another priority.',
              'Map category to exactly Work, Study, Personal, Health, Finance, Other, or None, using the meaning of the original language.',
              'Set dueDate to null if no date or time is stated. Otherwise return an ISO 8601 datetime with timezone offset.',
              `Current server time: ${now.toISOString()}. Server timezone: ${timeZone}.`,
              'Interpret relative dates and times using the current server time and timezone.',
            ].join(' '),
          }],
        },
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              description: { type: 'STRING', nullable: true },
              priority: { type: 'STRING', enum: PRIORITIES },
              category: { type: 'STRING', enum: [...CATEGORIES, 'None'] },
              dueDate: { type: 'STRING', nullable: true },
            },
            required: ['title', 'description', 'priority', 'category', 'dueDate'],
            propertyOrdering: ['title', 'description', 'priority', 'category', 'dueDate'],
          },
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API returned HTTP ${response.status}.`);
  }

  const result = await response.json();
  const responseText = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('')
    .trim();
  if (!responseText) throw new Error('Gemini returned no task data.');

  return getGeminiTask(JSON.parse(responseText));
};

const parseTime = (text) => {
  const expressions = [
    /(সকাল(?:ে)?|দুপুর|বিকাল(?:ে)?|বিকেলে|রাত|সন্ধ্যা|morning|afternoon|evening|night|sokal|dupur|bikal|rat)\s*(\d{1,2})(?::(\d{2}))?\s*(?:টার|টায়|টায়|টা|tay|ta)?/iu,
    /(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i,
    /(?:at|by|around)\s*(\d{1,2}):(\d{2})\b/i,
    /\b(\d{1,2}):(\d{2})\b/,
    /(\d{1,2})\s*(?:টা|টার|টায়|টায়|tay|ta)\b/iu,
  ];

  for (const expression of expressions) {
    const match = text.match(expression);
    if (!match) continue;

    let marker;
    let hours;
    let minutes;
    if (expression === expressions[0]) {
      [, marker, hours, minutes = '0'] = match;
      marker = marker.toLowerCase();
    } else if (expression === expressions[1]) {
      [, hours, minutes = '0', marker] = match;
      marker = marker.toLowerCase();
    } else {
      hours = match[1];
      minutes = match[2] || '0';
    }

    hours = Number(hours);
    minutes = Number(minutes);
    if (hours > 23 || minutes > 59 || (marker && hours > 12)) continue;

    if (marker === 'pm' && hours < 12) hours += 12;
    if (marker === 'am' && hours === 12) hours = 0;
    if (/^(দুপুর|বিকাল|বিকেলে|afternoon|evening|bikal)$/iu.test(marker || '') && hours < 12) hours += 12;
    if (/^(রাত|সন্ধ্যা|night|rat)$/iu.test(marker || '') && hours < 12) hours += 12;
    if (/^(সকাল(?:ে)?|morning|sokal)$/iu.test(marker || '') && hours === 12) hours = 0;

    return { hours, minutes };
  }

  return null;
};

const getDueDate = (text, now) => {
  const tomorrow = /আগামীকাল|কালকে|কাল|\b(?:tomorrow|tmrw|kal(?:ke)?)\b/iu.test(text);
  const today = /আজ(?:কে)?|\b(?:today|ajke?)\b/iu.test(text);
  const time = parseTime(text);
  if (!tomorrow && !today && !time) return null;

  const dueDate = new Date(now);
  dueDate.setHours(0, 0, 0, 0);
  if (tomorrow) dueDate.setDate(dueDate.getDate() + 1);
  if (time) {
    dueDate.setHours(time.hours, time.minutes, 0, 0);
    if (!tomorrow && !today && dueDate <= now) dueDate.setDate(dueDate.getDate() + 1);
  } else {
    dueDate.setHours(23, 59, 0, 0);
  }

  return dueDate;
};

const stripTimeAndPriority = (text) => text
  .replace(/(?:সকাল(?:ে)?|দুপুর|বিকাল(?:ে)?|বিকেলে|রাত|সন্ধ্যা|morning|afternoon|evening|night|sokal|dupur|bikal|rat)\s*\d{1,2}(?::\d{2})?\s*(?:টার|টায়|টায়|টা|tay|ta)?(?:\s*(?:মধ্যে|ভিতরে))?/giu, ' ')
  .replace(/\b(?:at|by|around)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/giu, ' ')
  .replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/giu, ' ')
  .replace(/(?:at|by|around)\s*\d{1,2}:\d{2}\b/giu, ' ')
  .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
  .replace(/\d{1,2}\s*(?:টা|টার|টায়|টায়|tay|ta)\b/giu, ' ')
  .replace(/আগামীকাল|কালকে|কাল|আজ(?:কে)?|\b(?:tomorrow|tmrw|today|kal(?:ke)?|ajke?)\b/giu, ' ')
  .replace(/\b(?:high\s+priority|priority\s+high|medium\s+priority|priority\s+medium|low\s+priority|priority\s+low|urgent|important|high|low)\b/giu, ' ')
  .replace(/হাই\s*প্রায়োরিটি(?:তে)?|উচ্চ\s*অগ্রাধিকার(?:ে)?|মাঝারি\s*অগ্রাধিকার(?:ে)?|কম\s*প্রায়োরিটি(?:তে)?|জরুরি(?:ভাবে)?/giu, ' ')
  .replace(/\b(?:please|remind me to|i need to|i have to)\b/giu, ' ')
  .replace(/[,.!?;:—-]+$/u, '')
  .replace(/\s+/g, ' ')
  .trim();

const parseWithRules = (prompt, now = new Date()) => {
  const normalizedPrompt = normalizeDigits(prompt).trim();
  const lowerPrompt = normalizedPrompt.toLowerCase();
  const title = stripTimeAndPriority(normalizedPrompt) || 'New task';

  let priority = 'MEDIUM';
  if (/জরুরি|হাই\s*প্রায়োরিটি|উচ্চ\s*অগ্রাধিকার|\b(?:high|urgent|important)\b/iu.test(lowerPrompt)) {
    priority = 'HIGH';
  } else if (/কম\s*প্রায়োরিটি|\b(?:low)\s+priority\b|\bpriority\s+low\b/iu.test(lowerPrompt)) {
    priority = 'LOW';
  }

  let category = null;
  if (/অ্যাসাইনমেন্ট|পড়াশোনা|পড়াশোনা|পরীক্ষা|\b(?:study|assignment|homework|exam|class)\b/iu.test(lowerPrompt)) {
    category = 'Study';
  } else if (/ডাক্তার|ব্যায়াম|স্বাস্থ্য|\b(?:health|doctor|exercise|gym)\b/iu.test(lowerPrompt)) {
    category = 'Health';
  } else if (/বিল|পেমেন্ট|টাকা|\b(?:finance|bill|payment|invoice)\b/iu.test(lowerPrompt)) {
    category = 'Finance';
  } else if (/ব্যক্তিগত|\b(?:personal|family)\b/iu.test(lowerPrompt)) {
    category = 'Personal';
  } else if (/অফিস|মিটিং|\b(?:work|office|meeting|client|job|project)\b/iu.test(lowerPrompt)) {
    category = 'Work';
  }

  return {
    title,
    description: null,
    priority,
    category,
    dueDate: getDueDate(normalizedPrompt, now),
  };
};

module.exports = { parseWithGemini, parseWithRules };
