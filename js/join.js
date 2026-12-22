// Sends an application to the database. The page can only add one, never read any;
// see database/applications.sql. The address and the public key are those of js/board.js.
const SEND = 'https://favfavtsbjshnosxmsxz.supabase.co/rest/v1/rpc/send_application';
const KEY = 'sb_publishable_dXiBnBtx42zoMb9BPk-4qQ_azPY1B66';
const FIELDS = ['name', 'email', 'field', 'made', 'problem', 'available'];
const form = document.getElementById('form');
const error = document.getElementById('error');
const thanks = document.getElementById('thanks');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  const application = Object.fromEntries(FIELDS.map((f) => [f, document.getElementById(`a-${f}`).value.trim()]));
  const empty = FIELDS.find((f) => f !== 'problem' && !application[f]);
  error.hidden = true;
  if (empty) {
    document.getElementById(`a-${empty}`).focus();
    error.textContent = 'Please fill in every field that isn’t optional.';
    error.hidden = false;
    return;
  }
  button.disabled = true;
  try {
    const answer = await fetch(SEND, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(application),
    });
    if (!answer.ok) throw await answer.json().catch(() => ({}));
    const title = document.createElement('h3');
    const text = document.createElement('p');
    title.textContent = `Thank you, ${application.name}.`;
    text.textContent = `Your application has arrived. We will write to ${application.email}.`;
    text.className = 'soft text';
    thanks.replaceChildren(title, text);
    form.hidden = true;
    thanks.focus();
  } catch (e) {
    error.textContent = e.code === '23514' ? 'Please check your email address.'
      : e.code === 'P0001' ? e.message
        : 'Your application could not be sent. What you wrote is still here, so please try again in a moment.';
    error.hidden = false;
  }
  button.disabled = false;
});
