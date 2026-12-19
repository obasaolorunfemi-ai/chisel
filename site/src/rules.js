// The list of rules on the page. Used when the site is built, and again in the browser when a newer pack arrives.
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Page text carries no hyphens or long dashes.
const plain = (s) => s.replace(/An "-ing" phrase/g, 'A closing “ing” phrase').replace(/\s*[—–]\s*/g, ', ');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const STATUS = { active: 'In use', rising: 'Rising', fading: 'Fading' };

export const shownRules = (pack) => pack.rules.filter((r) => r.status !== 'candidate' && r.status !== 'retired');

// Pass `only` (a list of group names) to list just those groups.
export function groupsHtml(pack, only) {
  const groups = new Map();
  for (const r of shownRules(pack)) if (!only || only.includes(r.group)) (groups.get(r.group) ?? groups.set(r.group, []).get(r.group)).push(r);
  return [...groups].map(([name, list]) => `      <div class="group"><h3>${esc(cap(name))}</h3><ul>
${list.map((r) => `        <li>${esc(plain(r.sign))}<span>${esc(cap(r.severity))}. ${esc(STATUS[r.status] ?? '')}.</span></li>`).join('\n')}
      </ul></div>`).join('\n');
}
