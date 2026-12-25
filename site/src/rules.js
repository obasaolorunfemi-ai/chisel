// How rules are worded on the page.
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Page text carries no hyphens or long dashes.
export const plain = (s) => s.replace(/An "-ing" phrase/g, 'A closing “ing” phrase').replace(/\s*[—–]\s*/g, ', ');
export const STATUS = { active: 'In use', rising: 'Rising', fading: 'Fading' };

export const shownRules = (pack) => pack.rules.filter((r) => r.status !== 'candidate' && r.status !== 'retired');
