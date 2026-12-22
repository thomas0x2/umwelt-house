// The newsletter form (#letter). The page can only add an address; see database/newsletter.sql.
// The address and the public key are those of js/board.js.
{
const DATABASE = 'https://favfavtsbjshnosxmsxz.supabase.co/rest/v1/';
const KEY = 'sb_publishable_dXiBnBtx42zoMb9BPk-4qQ_azPY1B66';

// The presentation also loads this on pages without the form
document.querySelector('#letter form')?.addEventListener('submit', async (event) => {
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
}
