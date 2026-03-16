const authCard = document.getElementById('authCard');
const appCard = document.getElementById('appCard');
const authForm = document.getElementById('authForm');
const noteForm = document.getElementById('noteForm');
const notesList = document.getElementById('notesList');
const onlyImportantToggle = document.getElementById('onlyImportantToggle');
const statusEl = document.getElementById('status');
const welcomeText = document.getElementById('welcomeText');
const logoutBtn = document.getElementById('logoutBtn');
const deleteAccountForm = document.getElementById('deleteAccountForm');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? '#8f1d1d' : '#0f5132';
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Neznama chyba.');
  }

  return data;
}

function formatDate(value) {
  const date = new Date(value + 'Z');
  return date.toLocaleString('cs-CZ');
}

function renderNotes(notes) {
  notesList.innerHTML = '';

  if (!notes.length) {
    const empty = document.createElement('li');
    empty.className = 'note-item';
    empty.textContent = 'Zatim tu nejsou zadne poznamky.';
    notesList.appendChild(empty);
    return;
  }

  notes.forEach((note) => {
    const item = document.createElement('li');
    item.className = 'note-item';

    const title = document.createElement('h4');
    title.textContent = note.title;
    if (note.isImportant) {
      const badge = document.createElement('span');
      badge.className = 'note-badge';
      badge.textContent = 'dulezite';
      title.appendChild(badge);
    }

    const body = document.createElement('p');
    body.textContent = note.content;

    const meta = document.createElement('div');
    meta.className = 'note-meta';
    meta.innerHTML = `<span>Vlozeno: ${formatDate(note.createdAt)}</span>`;

    const actions = document.createElement('div');
    actions.className = 'note-actions';

    const importantBtn = document.createElement('button');
    importantBtn.className = 'button secondary';
    importantBtn.type = 'button';
    importantBtn.textContent = note.isImportant ? 'Odebrat dulezite' : 'Oznacit dulezite';
    importantBtn.addEventListener('click', () => toggleImportant(note.id, !note.isImportant));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'button danger';
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Smazat';
    deleteBtn.addEventListener('click', () => deleteNote(note.id));

    actions.appendChild(importantBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(title);
    item.appendChild(body);
    item.appendChild(meta);
    item.appendChild(actions);

    notesList.appendChild(item);
  });
}

async function loadNotes() {
  try {
    const onlyImportant = onlyImportantToggle.checked ? '1' : '0';
    const data = await request(`/api/notes?onlyImportant=${onlyImportant}`);
    renderNotes(data.notes);
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function toggleImportant(noteId, isImportant) {
  try {
    await request(`/api/notes/${noteId}/important`, {
      method: 'PATCH',
      body: JSON.stringify({ isImportant }),
    });
    await loadNotes();
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function deleteNote(noteId) {
  if (!window.confirm('Opravdu chcete smazat tuto poznamku?')) {
    return;
  }

  try {
    await request(`/api/notes/${noteId}`, { method: 'DELETE' });
    setStatus('Poznamka byla smazana.');
    await loadNotes();
  } catch (error) {
    setStatus(error.message, true);
  }
}

function setLoggedInState(user) {
  authCard.classList.add('hidden');
  appCard.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  welcomeText.textContent = `Ahoj ${user.username}!`;
}

function setLoggedOutState() {
  authCard.classList.remove('hidden');
  appCard.classList.add('hidden');
  logoutBtn.classList.add('hidden');
  notesList.innerHTML = '';
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const submitter = event.submitter;
  const action = submitter?.dataset.action;
  const username = document.getElementById('usernameInput').value.trim();
  const password = document.getElementById('passwordInput').value;

  if (!action) {
    return;
  }

  try {
    const endpoint = action === 'register' ? '/api/register' : '/api/login';
    const data = await request(endpoint, {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    setStatus(
      action === 'register'
        ? 'Registrace probehla uspesne a jsi prihlasen.'
        : 'Prihlaseni probehlo uspesne.'
    );

    setLoggedInState({ username: data.username });
    authForm.reset();
    await loadNotes();
  } catch (error) {
    setStatus(error.message, true);
  }
});

noteForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = document.getElementById('noteTitle').value.trim();
  const content = document.getElementById('noteContent').value.trim();

  try {
    await request('/api/notes', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    });

    noteForm.reset();
    setStatus('Poznamka byla ulozena.');
    await loadNotes();
  } catch (error) {
    setStatus(error.message, true);
  }
});

onlyImportantToggle.addEventListener('change', () => {
  loadNotes();
});

logoutBtn.addEventListener('click', async () => {
  try {
    await request('/api/logout', { method: 'POST' });
    setLoggedOutState();
    setStatus('Byl jsi odhlasen.');
  } catch (error) {
    setStatus(error.message, true);
  }
});

deleteAccountForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const password = document.getElementById('deletePassword').value;
  if (!window.confirm('Opravdu chces trvale zrusit ucet?')) {
    return;
  }

  try {
    await request('/api/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });

    setLoggedOutState();
    authForm.reset();
    deleteAccountForm.reset();
    setStatus('Ucet byl zrusen.');
  } catch (error) {
    setStatus(error.message, true);
  }
});

async function bootstrap() {
  try {
    const data = await request('/api/me');
    setLoggedInState(data.user);
    await loadNotes();
  } catch (error) {
    setLoggedOutState();
  }
}

bootstrap();
