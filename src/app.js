const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { initDatabase, run, get, all } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'maturita-notes-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

app.use(express.static(path.resolve(__dirname, '..', 'public')));

function requireAuth(req, res, next) {
  if (!req.session.user) {
    res.status(401).json({ error: 'Nejste prihlasen.' });
    return;
  }
  next();
}

app.post('/api/register', async (req, res) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');

    if (username.length < 3) {
      res.status(400).json({ error: 'Uzivatelske jmeno musi mit alespon 3 znaky.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Heslo musi mit alespon 6 znaku.' });
      return;
    }

    const existingUser = await get('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser) {
      res.status(409).json({ error: 'Uzivatelske jmeno je jiz obsazene.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await run(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username, passwordHash]
    );

    req.session.user = {
      id: result.id,
      username,
    };

    res.status(201).json({ ok: true, username });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se zaregistrovat uzivatele.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');

    const user = await get(
      'SELECT id, username, password_hash FROM users WHERE username = ?',
      [username]
    );

    if (!user) {
      res.status(401).json({ error: 'Neplatne prihlasovaci udaje.' });
      return;
    }

    const passwordOk = await bcrypt.compare(password, user.password_hash);
    if (!passwordOk) {
      res.status(401).json({ error: 'Neplatne prihlasovaci udaje.' });
      return;
    }

    req.session.user = {
      id: user.id,
      username: user.username,
    };

    res.json({ ok: true, username: user.username });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se prihlasit.' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

app.get('/api/me', (req, res) => {
  if (!req.session.user) {
    res.status(401).json({ error: 'Nejste prihlasen.' });
    return;
  }
  res.json({ user: req.session.user });
});

app.get('/api/notes', requireAuth, async (req, res) => {
  try {
    const onlyImportant = String(req.query.onlyImportant || '0') === '1';

    const notes = await all(
      `SELECT id, title, content, is_important as isImportant, created_at as createdAt
       FROM notes
       WHERE user_id = ? ${onlyImportant ? 'AND is_important = 1' : ''}
       ORDER BY datetime(created_at) DESC, id DESC`,
      [req.session.user.id]
    );

    res.json({ notes });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se nacist poznamky.' });
  }
});

app.post('/api/notes', requireAuth, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();

    if (!title || !content) {
      res.status(400).json({ error: 'Nadpis i text poznamky jsou povinne.' });
      return;
    }

    await run('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)', [
      req.session.user.id,
      title,
      content,
    ]);

    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se ulozit poznamku.' });
  }
});

app.delete('/api/notes/:id', requireAuth, async (req, res) => {
  try {
    const noteId = Number(req.params.id);

    if (!Number.isInteger(noteId) || noteId <= 0) {
      res.status(400).json({ error: 'Neplatne ID poznamky.' });
      return;
    }

    const result = await run('DELETE FROM notes WHERE id = ? AND user_id = ?', [
      noteId,
      req.session.user.id,
    ]);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Poznamka nebyla nalezena.' });
      return;
    }

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se smazat poznamku.' });
  }
});

app.patch('/api/notes/:id/important', requireAuth, async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const isImportant = req.body.isImportant ? 1 : 0;

    if (!Number.isInteger(noteId) || noteId <= 0) {
      res.status(400).json({ error: 'Neplatne ID poznamky.' });
      return;
    }

    const result = await run(
      'UPDATE notes SET is_important = ? WHERE id = ? AND user_id = ?',
      [isImportant, noteId, req.session.user.id]
    );

    if (result.changes === 0) {
      res.status(404).json({ error: 'Poznamka nebyla nalezena.' });
      return;
    }

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se upravit poznamku.' });
  }
});

app.delete('/api/account', requireAuth, async (req, res) => {
  try {
    const password = String(req.body.password || '');

    const user = await get('SELECT id, password_hash FROM users WHERE id = ?', [
      req.session.user.id,
    ]);

    if (!user) {
      res.status(404).json({ error: 'Uzivatel nebyl nalezen.' });
      return;
    }

    const passwordOk = await bcrypt.compare(password, user.password_hash);
    if (!passwordOk) {
      res.status(401).json({ error: 'Nespravne heslo.' });
      return;
    }

    await run('DELETE FROM users WHERE id = ?', [req.session.user.id]);

    req.session.destroy(() => {
      res.json({ ok: true });
    });
  } catch (error) {
    res.status(500).json({ error: 'Nepodarilo se zrusit ucet.' });
  }
});

app.get(/.*/, (req, res) => {
  res.sendFile(path.resolve(__dirname, '..', 'public', 'index.html'));
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server bezi na http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Nepodarilo se inicializovat databazi:', error);
    process.exit(1);
  });
