// The words page. The list is already on the page; this asks for the current one, which the weekly job keeps in step with the rules.
import '/menu.js';
import { WORDS, read, wordGroups, yearLinks } from '/words.js';

fetch('/words.json').then((r) => (r.ok ? r.json() : null)).then((list) => {
  const words = Array.isArray(list?.words) ? read(list.words) : [];
  if (words.length < 10) return;
  const day = new Date(list.checkedAt);
  if (!Number.isNaN(day.getTime())) document.getElementById('checked').textContent = day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  if (JSON.stringify(words) === JSON.stringify(WORDS)) return;
  document.getElementById('ages').innerHTML = wordGroups(words);
  document.getElementById('years').innerHTML = yearLinks(words);
  document.getElementById('word-count').textContent = words.length;
}).catch(() => { /* the list on the page stands */ });
