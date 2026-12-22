// The question board. The data is in Supabase; database/schema.sql holds the
// tables and the rules for who may do what, so nothing here has to be trusted.
const API = 'https://favfavtsbjshnosxmsxz.supabase.co';
const KEY = 'sb_publishable_dXiBnBtx42zoMb9BPk-4qQ_azPY1B66'; // made to be public
const STORE = 'umwelt-board-session';
const byId = (id) => document.getElementById(id);

/* Sign-in: Supabase mails a link that leads back here with a session behind the #. */
let session = null;
try { session = JSON.parse(localStorage.getItem(STORE)) } catch { /* storage is off */ }
function keep(next) {
  session = next && { access: next.access_token, refresh: next.refresh_token, until: Date.now() + next.expires_in * 1000 };
  try {
    if (session) localStorage.setItem(STORE, JSON.stringify(session)); else localStorage.removeItem(STORE);
  } catch { /* storage is off */ }
}
const returned = new URLSearchParams(location.hash.slice(1));
let linkFailed = false;
if (returned.has('access_token')) keep(Object.fromEntries(returned));
if (returned.has('error')) linkFailed = true;
if (returned.has('access_token') || linkFailed) history.replaceState(null, '', `${location.pathname}#join`);
const myId = () => session && JSON.parse(atob(session.access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub;

async function call(path, body, headers = {}) {
  const answer = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: KEY, ...(body && { 'Content-Type': body.type || 'application/json' }), ...headers },
    body: body && (body instanceof Blob ? body : JSON.stringify(body)),
  });
  if (answer.ok && path.startsWith('/storage/v1/object/authenticated/')) return answer.blob();
  const text = await answer.text();
  const data = text ? JSON.parse(text) : null;
  if (!answer.ok) {
    throw Object.assign(new Error(data?.message || data?.msg || 'Something went wrong.'), { status: answer.status, code: data?.error_code || data?.code });
  }
  return data;
}
let renewing = null;
async function asMe(path, body) {
  if (session && session.until < Date.now() + 60000) {
    renewing ||= call('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh })
      .then(keep, (e) => { if (e.status) keep(null); else throw e }).finally(() => { renewing = null });
    await renewing;
  }
  return call(path, body, session ? { Authorization: `Bearer ${session.access}` } : {});
}
const rpc = (name, args) => asMe(`/rest/v1/rpc/${name}`, args);
// Supabase returns at most 1000 rows at a time.
async function rows(table, order, columns = '*') {
  const found = [];
  for (;;) {
    const page = await asMe(`/rest/v1/${table}?select=${columns}&order=${order}&limit=1000&offset=${found.length}`);
    found.push(...page);
    if (page.length < 1000) return found;
  }
}

let teams = [];
let people = [];
let problems = null;
let me = null;
let review = null; // my own request to vote
let reviews = []; // for wizards: everybody's
let member = null; // my sign-up: name and city
let members = []; // for reviewers: everybody's
let checking = false; // whether the agent that reads proofs is switched on
const proofs = {}; // files a wizard has opened, by person
const view = { show: 'all', order: 'votes' };
const drafts = {};

async function load() {
  const [t, p, q, v, g, s] = await Promise.all([rows('teams', 'id'), rows('people', 'id'), rows('problems', 'id'),
    rows('votes', 'problem,person'), rows('progress', 'problem,week'), rows('solutions', 'sent_at,id')]);
  me = p.find((x) => x.id === myId()) || null;
  let contacts = [];
  let solvers = [];
  [member = null] = session ? await rows('members', 'id') : [];
  if (me?.role === 'wizard') {
    [contacts, reviews, members, solvers] = await Promise.all([rows('problem_contacts', 'problem'),
      ...(me.reviewer ? [rpc('open_reviews', {}), rpc('list_members', {}), rows('solution_contacts', 'solution')] : [[], [], []])]);
  }
  if (session && (!me || me.role === 'waiting')) {
    [[review = null], { open: checking }] = await Promise.all([rows('reviews', 'id', 'id,about,state,question'), call('/functions/v1/verify-voter')]);
  }
  teams = t;
  people = p;
  const name = new Map(p.map((x) => [x.id, x.name]));
  problems = q.map((x) => ({
    ...x,
    email: contacts.find((y) => y.problem === x.id)?.email,
    votes: v.filter((y) => y.problem === x.id).map((y) => ({ way: y.way, person: y.person, name: name.get(y.person) })),
    log: g.filter((y) => y.problem === x.id),
    solutions: s.filter((y) => y.problem === x.id).map((y) => {
      const from = solvers.find((z) => z.solution === y.id);
      return { ...y, member: from?.member, email: from?.email };
    }),
  }));
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const find = (id) => problems?.find((p) => p.id === id);
const teamName = (id) => teams.find((t) => t.id === id)?.name;
const holding = (team) => problems.find((p) => p.team === team && p.status === 'taken');
const isWizard = () => me?.role === 'wizard';
const mine = (p) => p.votes.find((v) => v.person === me?.id)?.way || 0;
const score = (p) => p.votes.reduce((sum, v) => sum + v.way, 0);
const signed = (n) => (n < 0 ? `−${-n}` : String(n));
const byline = (p) => `${p.sender ? `From ${esc(p.sender)}, ` : ''}${date(p.sent_at)}`;
const mail = (address) => `<a href="mailto:${esc(address)}">${esc(address)}</a>`;
const linked = (text) => text.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)])/).map((part, i) => (i % 2
  ? `<a href="${esc(part)}" target="_blank" rel="noopener noreferrer nofollow">${esc(part)}</a>` : esc(part))).join('');
const published = (p) => p.solutions.filter((s) => s.checked);
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
// "2 better questions, 1 answer"
function tally(list) {
  const answers = list.filter((s) => s.body).length;
  return `${count(list.length, 'better question')}${answers ? `, ${count(answers, 'answer')}` : ''}`;
}
const ARROW = '<svg class="arw" width="30" height="14" viewBox="0 0 30 14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M0 7h29M23 1l6 6-6 6"/></svg>';

function votes(p) {
  const n = `<b aria-label="${score(p)} votes">${signed(score(p))}</b>`;
  if (!me || me.role === 'waiting' || p.status !== 'open') return `<div class="votes">${n}</div>`;
  const arrow = (way, name, d) => `<button type="button" class="vote" id="${name}-${p.id}" data-do="vote" data-id="${p.id}" data-way="${way}"
    aria-label="Vote ${name}" aria-pressed="${mine(p) === way}"><svg width="24" height="16" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<div class="votes">${arrow(1, 'up', 'M12 2l10 12H2z')}${n}${arrow(-1, 'down', 'M12 14L2 2h20z')}</div>`;
}

function statusText(p) {
  if (p.status === 'done') return `Finished by team\u00a0${teamName(p.team)}`;
  if (p.status === 'taken') return `<span class="green-text">Team ${teamName(p.team)}, week ${p.log.length + 1}</span>`;
  return p.status === 'waiting' ? 'Waiting for a check' : 'Open';
}

function drawBoard() {
  const waiting = problems.filter((p) => p.status === 'waiting');
  byId('check').hidden = !isWizard() || !waiting.length;
  byId('waiting').innerHTML = waiting.map((p) => `<li class="row rule-top"><div></div>
    <div><h3 class="text">${esc(p.title)}</h3><p class="soft text">${esc(p.body)}</p><p class="by text">${byline(p)}${p.email ? `, ${mail(p.email)}` : ''}</p></div>
    <div class="side"><button type="button" class="link" data-do="accept" data-id="${p.id}">Put on the board</button><br>
    <button type="button" class="link" data-do="decline" data-id="${p.id}">Decline and delete</button></div></li>`).join('');

  const unread = problems.flatMap((p) => p.solutions.filter((s) => !s.checked).map((s) => ({ ...s, title: p.title })));
  byId('check-solutions').hidden = !isWizard() || !unread.length;
  byId('waiting-solutions').innerHTML = unread.map((s) => `<li class="row rule-top"><div></div>
    <div><p class="by text">To <a href="#${s.problem}">${esc(s.title)}</a></p><h3 class="text">${esc(s.asked)}</h3>${s.body ? `<p class="soft text">${linked(s.body)}</p>` : ''}<p class="by text">${byline(s)}${s.email ? `, ${mail(s.email)}` : ''}</p></div>
    <div class="side"><button type="button" class="link" data-do="acceptSolution" data-id="${s.id}">Put on the board</button><br>
    <button type="button" class="link" data-do="declineSolution" data-id="${s.id}">Decline and delete</button></div></li>`).join('');

  // Reviewers look for wizards among the people who have posted something.
  const posts = problems.flatMap((p) => p.solutions.map((s) => ({ ...s, title: p.title })));
  const active = members.map((m) => ({ ...m, posts: posts.filter((s) => s.member === m.id) })).filter((m) => m.posts.length || m.candidate)
    .sort((a, b) => b.candidate - a.candidate || b.posts.length - a.posts.length);
  const quiet = members.length - active.length;
  byId('check-members').hidden = !me?.reviewer || !members.length;
  byId('quiet').textContent = quiet ? `${quiet} more ${quiet === 1 ? 'person has' : 'people have'} signed up and not posted anything yet.` : '';
  byId('members').innerHTML = active.map((m) => `<li class="row rule-top"><div></div>
    <div><h3 class="text">${esc(m.name)}, ${esc(m.city)}</h3><p class="by text">${tally(m.posts)}, ${mail(m.email)}</p>
    ${m.posts.map((s) => `<p class="post text"><span class="green-text">${esc(s.asked)}</span>${s.body ? ` <span class="soft">${linked(s.body)}</span>` : ''} <span class="by">To <a href="#${s.problem}">${esc(s.title)}</a>${s.checked ? '' : ', not checked yet'}</span></p>`).join('')}</div>
    <div class="side">${m.candidate ? '<span class="green-text">Integrator candidate</span><br>' : ''}<button type="button" class="link" data-do="mark" data-id="${m.id}" data-on="${m.candidate ? '' : 1}">${m.candidate ? 'Take back' : 'Make a candidate'}</button></div></li>`).join('');

  const names = new Map(people.map((v) => [v.id, v.name]));
  byId('check-people').hidden = !isWizard() || !reviews.length;
  byId('people').innerHTML = reviews.map((v) => `<li class="row rule-top"><div></div>
    <div><h3 class="text">${esc(names.get(v.id))}</h3><p class="text">${esc(v.note || 'The agent is reading what they sent.')}</p>
    ${v.state === 'more' ? `<p class="soft text">It asked: ${esc(v.question)}</p>` : ''}
    ${v.about ? `<p class="soft text">${linked(v.about)}</p>` : ''}<p class="by text">${mail(v.email)}</p>
    <div class="proofs">${proofs[v.id] ? proofs[v.id].map((f, i) => `<a href="${f.url}" target="_blank" rel="noopener">${f.image ? `<img src="${f.url}" alt="File ${i + 1}">` : `File ${i + 1}, PDF`}</a>`).join('') || '<span class="soft">No files, only the text above.</span>'
    : `<button type="button" class="link" data-do="openProofs" data-id="${v.id}">Show the files</button>`}</div></div>
    <div class="side"><button type="button" class="link" data-do="verify" data-id="${v.id}">They exist, let them vote</button><br>
    <button type="button" class="link" data-do="refuse" data-id="${v.id}">Reject</button></div></li>`).join('');

  const shown = problems
    .filter((p) => p.status !== 'waiting' && (view.show === 'all' || p.status === view.show))
    .sort((a, b) => (view.order === 'new' ? 0 : score(b) - score(a)) || (a.sent_at < b.sent_at ? 1 : -1));
  byId('problems').innerHTML = shown.map((p) => `<li class="row rule-top">${votes(p)}
    <div><h3 class="text"><a href="#${p.id}">${esc(p.title)}</a></h3>
    <p class="soft text">${esc(p.body.length > 170 ? `${p.body.slice(0, 160).replace(/\s+\S*$/, '')} …` : p.body)}</p><p class="by text">${byline(p)}</p></div>
    <div class="side">${statusText(p)}${published(p).length ? `<br><a href="#${p.id}">${tally(published(p))}</a>` : ''}</div></li>`).join('')
    || `<li class="soft">${view.show === 'all' ? 'No questions yet. <a href="#send">Yours could be the first.</a>' : 'Nothing here yet.'}</li>`;
  byId('vote-note').textContent = me && me.role !== 'waiting'
    ? 'You vote under your own name, and everyone can see how you voted. Press again to take a vote back.'
    : 'Everyone can send in questions, ask them better and answer them. Only verified people vote, and every vote carries a name.';

  const busy = teams.filter((t) => holding(t.id));
  byId('progress').hidden = !busy.length;
  byId('teams').innerHTML = busy.map((t) => {
    const p = holding(t.id);
    const last = p.log[p.log.length - 1];
    return `<div class="team"><p class="green-text">Team ${esc(t.name)}, week ${p.log.length + 1}</p><h3 class="text"><a href="#${p.id}">${esc(p.asked)}</a></h3>
      <p class="soft text">${last ? esc(last.body) : 'Just started. The first progress comes at the end of the week.'}</p>${last ? `<p class="by">${date(last.published_at)}</p>` : ''}</div>`;
  }).join('');
}

const copy = (title, text) => `<div class="copy"><h2>${title}</h2><p class="soft">${text}</p></div>`;
const signOut = '<button type="button" class="link" data-do="signOut">Sign out</button>';
function askForm() {
  const more = review?.state === 'more';
  return `<form id="ask">${more ? `<p class="green-text text" style="margin-bottom:26px">${esc(review.question)}</p>` : ''}
    <label for="j-name">Your full name <span>Public, next to your votes and your work</span></label>
    <input id="j-name" required minlength="3" maxlength="80" autocomplete="name" value="${esc(me?.name || member?.name || '')}">
    <label for="j-files">${more ? 'Add files' : 'Proof that you exist'} <span>A photo of an ID, driving licence or student card. Cover everything except your name and your photo. Up to five pictures or PDFs</span></label>
    <input id="j-files" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf">
    <label for="j-about">Links and people <span>Your profiles, a page about you, or somebody here who knows you. This can also replace a document</span></label>
    <textarea id="j-about" rows="3" maxlength="1000">${esc(review?.about || '')}</textarea>
    <p class="soft">An AI service, Claude by Anthropic, reads what you send. Then a person here decides. After that we delete it, and keep only your name and email address. Anthropic deletes its copy within 30 days, unless it is flagged for misuse or the law requires more.</p>
    <button class="cta rule-bottom rule-link">Send it${ARROW}</button></form>`;
}
// Redraws a part only when it has changed, so that nobody loses what they are typing.
const shown = {};
function keepDrawn(id, state, html) {
  if (shown[id] === state) return;
  shown[id] = state;
  byId(id).innerHTML = html;
}
// Signing up is separate from the check for voters below.
function drawJoin() {
  byId('account').textContent = session ? 'You' : 'Sign up';
  const why = copy('Sign up', 'We invite people to become integrators by the questions and answers they post. Sign up, and what you post counts as yours. Reading, asking and answering also work without it.');
  keepDrawn('join', `${!!session} ${member?.name} ${member?.city}`, !session ? `${why}<div><form id="sign-in"><label for="s-mail">Email <span>Never public. We send you a link to sign in</span></label>
      <input id="s-mail" type="email" required maxlength="120" autocomplete="email"><button class="cta rule-bottom rule-link">Send me the link${ARROW}</button></form></div>`
    : !member ? `${why}<div><form id="sign-up"><label for="m-name">Your full name <span>Public, next to what you post</span></label>
      <input id="m-name" required minlength="2" maxlength="60" autocomplete="name" value="${esc(me?.name || '')}">
      <label for="m-city">The city you live in <span>Never public. It tells us who could meet and work together near you</span></label>
      <input id="m-city" required maxlength="80" autocomplete="address-level2">
      <p class="soft">We keep your name, email address and city, and nothing else about you.</p>
      <button class="cta rule-bottom rule-link">Sign up${ARROW}</button></form>${signOut}</div>`
    : `${copy('You', 'What you post counts as yours. If we like how you ask, we write to you.')}<div><p>${esc(member.name)}, ${esc(member.city)}</p>${signOut}</div>`);
}
function drawVote() {
  byId('vote').hidden = !session;
  const sent = review && !['draft', 'more'].includes(review.state);
  const rules = copy('Want to vote?', 'Voters are real people we have verified. Your name stands next to every vote you give. If we have invited you to work in a team, this is your way in too.');
  keepDrawn('vote', `${me?.reviewer && people.filter((p) => p.role === 'voter').length} ${me?.name} ${me?.role} ${me?.team} ${review?.state} ${review?.question} ${checking} ${member?.name}`, !session ? ''
    : isWizard() ? `${copy('Your team', 'You are an integrator. You can check what comes in, choose questions for your team and vote.')}<div>${teamPick()}${me.reviewer ? wizardPick() : ''}</div>`
    : me && me.role !== 'waiting' ? copy('You can vote', `You are verified as ${esc(me.name)}.`)
    : sent ? copy('Almost there', 'We have what you sent. A person here looks at it and decides. Come back to this page to see what they say.')
    : !checking ? copy('Want to vote?', 'Voters are real people we have verified. The check is not open yet. Please come back soon.')
    : `${review?.state === 'more' ? copy('One more thing', 'We need a little more before a person can decide.') : rules}<div>${askForm()}</div>`);
}
const teamPick = () => `<div class="actions"><label for="team" style="margin:0">Your team</label><select id="team">${me.team ? '' : '<option value="">Choose</option>'}${teams.map((t) => `<option value="${t.id}"${t.id === me.team ? ' selected' : ''}>Team ${esc(t.name)}</option>`).join('')}</select></div>`;

// Only verified people can work in a team: a reviewer picks them from the voters.
function wizardPick() {
  const voters = people.filter((p) => p.role === 'voter').sort((a, b) => a.name.localeCompare(b.name));
  if (!voters.length) return '<p class="soft" style="margin:16px 0">Once somebody is verified, you can make them an integrator here.</p>';
  return `<form id="promote" class="actions"><label for="voter" style="margin:0">Make an integrator</label><select id="voter" required><option value="">Choose a verified person</option>${voters.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><button class="link">Do it</button></form>`;
}

function wizardTools(p) {
  if (!isWizard() || p.status !== 'open') return '';
  if (!me.team) return `<p class="soft" style="margin-top:24px"><a href="#vote">Choose your team</a> to take this question.</p>`;
  const busy = holding(me.team);
  return `<div class="actions">${busy
    ? `<p class="soft">Your team is working on <a href="#${busy.id}">another question</a>. Finish it or put it back first.</p>`
    : `<form id="take" data-id="${p.id}"><label for="take-asked">How would team ${esc(teamName(me.team))} ask it? <span>“Why is the 11 always full?” becomes “Why does everyone have to go home at the same time?”</span></label>
      <textarea id="take-asked" rows="2" required maxlength="160">${esc(drafts[`take-${p.id}`] || '')}</textarea>
      <button class="cta rule-bottom rule-link">Take this question${ARROW}</button></form>`}</div>`;
}

// Votes are never anonymous: the full list of names is public.
function voters(p) {
  if (p.status === 'waiting') return '';
  const names = (way) => p.votes.filter((v) => v.way === way).map((v) => esc(v.name)).join(', ') || 'Nobody';
  return `<div class="log rule-top"><h2>Who voted</h2><dl class="names"><dt>For</dt><dd>${names(1)}</dd><dt>Against</dt><dd>${names(-1)}</dd></dl></div>`;
}

const solvable = (p) => ['open', 'taken'].includes(p.status);
function solutions(p) {
  if (p.status === 'waiting' || (!solvable(p) && !published(p).length)) return '';
  return `<div class="log rule-top"><h2>Asked better</h2><ol>${published(p).map((s) => `<li class="rule-top"><h3 class="text green-text">${esc(s.asked)}</h3>${s.body ? `<p class="text">${linked(s.body)}</p>` : ''}
    <p class="by text">${byline(s)}${s.email ? `, ${mail(s.email)}` : ''}</p></li>`).reverse().join('') || '<li class="soft">None yet. Yours could be the first.</li>'}</ol></div>`;
}

function drawDetail(p) {
  const writing = isWizard() && p.status === 'taken' && p.team === me.team;
  const entries = p.log.map((e) => `<li class="rule-top"><time>${e.is_result ? 'Result' : `Week ${e.week}`}, team ${esc(teamName(e.team))}, ${date(e.published_at)}</time><p class="text">${esc(e.body)}</p></li>`).reverse().join('');
  byId('detail').innerHTML = `<a href="#board">All questions</a>
    <div class="problem">${votes(p)}<div><h1 class="text">${esc(p.title)}</h1><p class="text">${esc(p.body)}</p>
    <p class="by text">${byline(p)}. ${statusText(p)}.${p.email ? ` ${mail(p.email)}` : ''}</p>
    ${solvable(p) ? `<button type="button" class="cta rule-bottom rule-link" id="to-solve">Ask it better${ARROW}</button>` : ''}${wizardTools(p)}</div></div>
    ${p.team || p.log.length ? `<div class="log rule-top"><h2>${p.status === 'done' ? 'How it went' : 'Week by week'}</h2><div>
    ${p.asked ? `<p class="soft">Team ${esc(teamName(p.team))} asks</p><h3 class="text green-text" style="margin-bottom:32px">${esc(p.asked)}</h3>` : ''}
    ${writing ? `<form id="entry" data-id="${p.id}"><label for="entry-text">What did you make this week?</label>
      <textarea id="entry-text" rows="4" required maxlength="1500">${esc(drafts[p.id] || '')}</textarea>
      <div class="actions" style="margin:0 0 40px"><button class="cta rule-bottom rule-link" value="week">Publish week ${p.log.length + 1}</button>
      <button class="link" value="done">Publish as the result and finish</button>
      <button type="button" class="link" data-do="back" data-id="${p.id}">Put the question back</button></div></form>` : ''}
    <ol>${entries || '<li class="soft">Just started. Nothing published yet.</li>'}</ol></div></div>` : ''}${solutions(p)}${voters(p)}`;
}

function draw() {
  if (!problems) return;
  const focused = document.activeElement?.id;
  const open = find(location.hash.slice(1));
  for (const [group, key] of [['filters', 'show'], ['orders', 'order']]) {
    for (const b of byId(group).children) b.setAttribute('aria-pressed', b.dataset[key] === view[key]);
  }
  byId('overview').hidden = !!open;
  byId('detail').hidden = !open;
  // The form is not redrawn, so nobody loses what they are typing.
  byId('solve').hidden = !open || !solvable(open);
  if (open && byId('solution').dataset.id !== open.id) {
    byId('solution').dataset.id = open.id;
    byId('solution').reset();
    byId('solution').hidden = false;
    byId('solved').innerHTML = '';
  }
  // Only one of the two is drawn, so the vote buttons' ids stay unique.
  if (open) { drawDetail(open); byId('problems').innerHTML = '' } else { byId('detail').innerHTML = ''; drawBoard() }
  drawJoin();
  drawVote();
  byId('v-guest').hidden = !!member;
  byId('v-as').hidden = !member;
  byId('v-as').textContent = member ? `You post as ${member.name}.` : '';
  if (focused && document.activeElement?.id !== focused) byId(focused)?.focus({ preventScroll: true });
}

function fail(error) {
  byId('error').textContent = error.status ? error.message : 'The board can’t be reached right now. Please try again in a moment.';
  byId('error').hidden = false;
  byId('error').scrollIntoView({ block: 'nearest' });
}
async function refresh() {
  try { await load(); draw() } catch (e) {
    fail(e);
    if (!problems) byId('problems').innerHTML = '<li class="soft">Nothing to show right now.</li>';
  }
}
// Runs one step against the database, then shows the board as it is now.
let running = false;
async function step(work, button) {
  if (running) return false;
  running = true;
  if (button) button.disabled = true;
  byId('error').hidden = true;
  try { await work(); await refresh(); return true } catch (e) { fail(e); return false } finally {
    running = false;
    if (button) button.disabled = false;
  }
}

const verifier = (body) => asMe('/functions/v1/verify-voter', body);
async function decide(id, approve) {
  await verifier({ action: 'decide', person: id, approve });
  for (const f of proofs[id] || []) URL.revokeObjectURL(f.url);
  delete proofs[id];
}
// Pictures are made smaller, which also removes the place and time a phone writes into them.
async function prepare(file) {
  if (file.type === 'application/pdf') return file;
  const picture = await createImageBitmap(file).catch(() => { throw refusal('One of the pictures can’t be read. Please use JPEG, PNG or PDF.') });
  const scale = Math.min(1, 2000 / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) });
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((done) => { canvas.toBlob(done, 'image/jpeg', .85) });
}
const refusal = (message) => Object.assign(new Error(message), { status: 400 });

const actions = {
  vote: (id, b) => rpc('vote', { problem: id, way: mine(find(id)) === Number(b.dataset.way) ? 0 : Number(b.dataset.way) }),
  accept: (id) => rpc('check_problem', { problem: id, accept: true }),
  decline: (id) => rpc('check_problem', { problem: id, accept: false }),
  acceptSolution: (id) => rpc('check_solution', { solution: id, accept: true }),
  declineSolution: (id) => rpc('check_solution', { solution: id, accept: false }),
  mark: (id, b) => rpc('mark_candidate', { member: id, is_candidate: !!b.dataset.on }),
  verify: (id) => decide(id, true),
  refuse: (id) => decide(id, false),
  async openProofs(id) {
    const found = await asMe('/storage/v1/object/list/proofs', { prefix: id, limit: 20 });
    proofs[id] = await Promise.all(found.map(async ({ name }) => {
      const file = await asMe(`/storage/v1/object/authenticated/proofs/${id}/${name}`);
      return { url: URL.createObjectURL(file), image: file.type.startsWith('image/') };
    }));
  },
  back: (id) => rpc('put_back', { problem: id }),
  signOut: async () => { await asMe('/auth/v1/logout?scope=local', {}).catch(() => {}); keep(null); review = null; reviews = []; members = [] },
};
document.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b) return;
  if (b.id === 'another') { byId('thanks').innerHTML = ''; byId('form').hidden = false; byId('f-title').focus() }
  else if (b.id === 'to-solve') { byId('solve').scrollIntoView(); byId('v-asked').focus({ preventScroll: true }) }
  else if (b.dataset.show) { view.show = b.dataset.show; draw() }
  else if (b.dataset.order) { view.order = b.dataset.order; draw() }
  else if (b.dataset.do) step(() => actions[b.dataset.do](b.dataset.id, b), b);
});
document.addEventListener('change', (event) => {
  if (event.target.id === 'team' && event.target.value) step(() => rpc('join_team', { team: Number(event.target.value) }));
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'take-asked') drafts[`take-${event.target.form.dataset.id}`] = event.target.value;
  if (event.target.id === 'entry-text') drafts[event.target.form.dataset.id] = event.target.value;
});

const uploaded = new WeakSet();
const forms = {
  async form(form, button) {
    const value = (id) => byId(id).value.trim();
    if (!await step(() => rpc('send_problem', { title: value('f-title'), body: value('f-text'), sender: value('f-from'), email: value('f-mail') }), button)) return;
    form.reset();
    form.hidden = true;
    byId('thanks').innerHTML = `<h3>Thank you. An integrator looks at it before it goes on the board.</h3>
      <button type="button" class="link" id="another">Send in another one</button>`;
    byId('thanks').focus();
  },
  take: (form, button) => step(async () => {
    await rpc('take_problem', { problem: form.dataset.id, asked: byId('take-asked').value.trim() });
    delete drafts[`take-${form.dataset.id}`];
  }, button),
  async solution(form, button) {
    const value = (id) => byId(id).value.trim();
    if (!await step(() => rpc('send_solution', { problem: form.dataset.id, asked: value('v-asked'), body: value('v-text'), sender: value('v-from'), email: value('v-mail') }), button)) return;
    form.reset();
    form.hidden = true;
    byId('solved').innerHTML = '<h3>Thank you. An integrator looks at it before it goes on the board.</h3>';
    byId('solved').focus();
  },
  async 'sign-in'(form, button) {
    const email = byId('s-mail').value.trim();
    const back = encodeURIComponent(location.origin + location.pathname);
    const sent = await step(() => call(`/auth/v1/otp?redirect_to=${back}`, { email, create_user: true }).catch((e) => {
      if (e.code === 'email_address_not_authorized') e.message = 'Signing in is not open to everyone yet. Please come back soon.';
      if (e.code === 'over_email_send_rate_limit') e.message = 'Too many sign-in emails were sent. Please try again in an hour.';
      throw e;
    }), button);
    if (!sent) return;
    form.innerHTML = '<h3 tabindex="-1">We have sent you a link. Open it on this device.</h3>';
    form.firstChild.focus();
  },
  'sign-up': (form, button) => step(() => rpc('sign_up', { name: byId('m-name').value.trim(), city: byId('m-city').value.trim() }), button),
  ask: (form, button) => step(async () => {
    const about = byId('j-about').value.trim();
    const chosen = [...byId('j-files').files];
    if (!chosen.length && !about) throw refusal('Add a file, a link or the name of somebody who knows you.');
    if (chosen.length > 5) throw refusal('Please choose at most five files.');
    const ready = await Promise.all(chosen.filter((f) => !uploaded.has(f)).map(async (f) => [f, await prepare(f)]));
    if (ready.some(([, blob]) => blob.size > 3e6)) throw refusal('One of the files is too large. PDFs can have up to 3 MB.');
    await rpc('ask_to_vote', { name: byId('j-name').value.trim(), about });
    for (const [file, blob] of ready) {
      const end = blob.type === 'application/pdf' ? 'pdf' : 'jpg';
      await asMe(`/storage/v1/object/proofs/${myId()}/${crypto.randomUUID()}.${end}`, blob);
      uploaded.add(file); // so that a second try doesn't send it twice
    }
    const label = button.innerHTML;
    button.textContent = 'Reading what you sent';
    try { await verifier({ action: 'submit' }) } finally { button.innerHTML = label }
  }, button),
  promote: (form, button) => step(() => rpc('make_wizard', { person: byId('voter').value }), button),
  entry: (form, button) => {
    const id = form.dataset.id;
    return step(async () => {
      await rpc('publish_progress', { problem: id, body: byId('entry-text').value.trim(), is_result: button.value === 'done' });
      delete drafts[id];
    }, button);
  },
};
document.addEventListener('submit', (event) => {
  event.preventDefault();
  forms[event.target.id](event.target, event.submitter);
});

// A sentence typed on the homepage is already in the form (see js/home.js).
try {
  const typed = sessionStorage.getItem('umwelt-problem');
  sessionStorage.removeItem('umwelt-problem');
  if (typed) byId('f-title').value = typed;
} catch { /* storage is off */ }

let wasOpen = false;
function go() {
  const open = !!find(location.hash.slice(1));
  draw();
  if (open) window.scrollTo(0, 0);
  else if (wasOpen) byId(location.hash.slice(1))?.scrollIntoView();
  wasOpen = open;
}
window.addEventListener('hashchange', go);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !running) refresh() });
refresh().then(() => {
  if (linkFailed) fail({ status: 1, message: 'This sign-in link no longer works. Please ask for a new one.' });
  if (find(location.hash.slice(1))) go();
  else if (location.hash === '#join') byId('join').scrollIntoView();
});
