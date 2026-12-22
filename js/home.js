// Connects the homepage to the problem board. What somebody types here waits in
// the form of board.html; js/board.js picks it up.
document.querySelector('.ask').addEventListener('submit', () => {
  try {
    sessionStorage.setItem('umwelt-problem', document.getElementById('problem').value.trim());
  } catch { /* storage is off, so the board's form starts empty */ }
});

// The address and the public key are those of js/board.js.
const DATABASE = 'https://favfavtsbjshnosxmsxz.supabase.co/rest/v1/';
const KEY = 'sb_publishable_dXiBnBtx42zoMb9BPk-4qQ_azPY1B66';

// The newest problems on the board. The section stays hidden while there are none
// or the board can't be reached.
const LATEST = `${DATABASE}problems`
  + '?select=id,title,status&status=neq.waiting&order=sent_at.desc&limit=4';
const STATUS = { open: 'Open', taken: 'A team is on it', done: 'Finished' };

fetch(LATEST, { headers: { apikey: KEY } })
  .then((answer) => (answer.ok ? answer.json() : []))
  .then((problems) => {
    const section = document.getElementById('latest');
    section.querySelector('ul').append(...problems.map((problem) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const status = document.createElement('span');
      item.className = 'rule-top';
      link.href = `board.html#${problem.id}`;
      link.textContent = problem.title;
      status.textContent = STATUS[problem.status];
      item.append(link, status);
      return item;
    }));
    section.hidden = !problems.length;
  })
  .catch(() => { /* the section stays hidden */ });

// The newsletter. The page can only add an address; see database/newsletter.sql.
document.querySelector('#letter form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('button');
  const error = form.querySelector('.error');
  error.hidden = true;
  button.disabled = true;
  try {
    const answer = await fetch(`${DATABASE}rpc/join_newsletter`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        address: document.getElementById('email').value.trim(),
        website: document.getElementById('website').value,
      }),
    });
    if (!answer.ok) throw await answer.json().catch(() => ({}));
    form.hidden = true;
    document.querySelector('#letter .thanks').textContent = 'Thank you. You will hear from us.';
  } catch (e) {
    error.textContent = e.code === '23514' ? 'Please check your email address.'
      : e.code === 'P0001' ? e.message
        : 'That didn’t work. Please try again in a moment.';
    error.hidden = false;
  }
  button.disabled = false;
});
