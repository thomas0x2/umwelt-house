// Shows how much has been raised. TWINT payments can't be read from here, so the
// number in raised.txt is kept by hand, in whole francs.
const GOAL = 2700;
const francs = (n) => `CHF\u00a0${n.toLocaleString('en-US')}`;

fetch('raised.txt', { cache: 'no-cache' }).then(async (answer) => {
  const text = answer.ok ? (await answer.text()).trim() : '';
  if (!/^\d+$/.test(text)) return; // the page keeps showing the goal alone
  const raised = Number(text);
  document.getElementById('amount').textContent = `${francs(raised)} of ${francs(GOAL)}`;
  document.querySelectorAll('.six').forEach((row, i, rows) => {
    const part = Math.min(1, Math.max(0, (raised / GOAL) * rows.length - i));
    row.style.setProperty('--lit', `${part * 100}%`);
  });
}).catch(() => {});
