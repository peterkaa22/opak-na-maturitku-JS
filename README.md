# Soukrome textove poznamky

Jednoducha webova aplikace v JavaScriptu (Node.js + Express + SQLite), ktera umoznuje:

- registraci uzivatele unikatnim jmenem,
- prihlaseni uzivatele,
- ukladani textovych poznamek (nadpis + text + automaticky cas vlozeni),
- vypis poznamek od nejnovejsich,
- mazani poznamek,
- oznacovani poznamek jako dulezite,
- filtr pouze dulezitych poznamek,
- zruseni uctu po zadani hesla (vcetne smazani vsech poznamek).

Hesla jsou v databazi ulozena hashovane pomoci `bcryptjs`.

## Technologie

- Node.js
- Express
- express-session
- SQLite3
- Vanilla HTML/CSS/JS

## Spusteni aplikace

1. Nainstaluj zavislosti:

```bash
npm install
```

2. Spust aplikaci:

```bash
npm start
```

3. Otevri v prohlizeci:

```text
http://localhost:3000
```

## Struktura projektu

```text
.
|- public/
|  |- css/style.css
|  |- js/app.js
|  |- index.html
|- src/
|  |- app.js
|  |- db.js
|- data/               # automaticky vytvorena SQLite databaze notes.db
|- .gitignore
|- LICENSE
|- README.md
|- package.json
```

## Databaze

Pri prvnim spusteni se vytvori databaze `data/notes.db` a tabulky:

- `users(id, username, password_hash, created_at)`
- `notes(id, user_id, title, content, is_important, created_at)`

Tabulka `notes` ma vazbu na `users` s `ON DELETE CASCADE`, takze pri zruseni uctu se automaticky odstrani i vsechny poznamky uzivatele.

## Verzovani prace - doporuceny postup

Nize je navrzeny postup na mensi logicke commity s kratkou commit message.

### Rozctvrteni (4 hlavni casti)

1. Zaklad repozitare a infrastruktura
2. Uzivatele a autentizace
3. Poznamky a prace s nimi
4. Dokumentace, finalizace, tag

### Konkretni navrh commitu

1. `chore: initialize node project and repository files`
2. `feat: add sqlite database initialization and schema`
3. `feat: implement user registration with hashed passwords`
4. `feat: implement login logout and session auth`
5. `feat: add endpoint for current logged user`
6. `feat: implement create and list notes ordered by date`
7. `feat: implement note deletion for owner`
8. `feat: implement important flag and important filter`
9. `feat: implement account deletion with password confirmation`
10. `feat: add frontend pages and client side logic`
11. `style: add responsive UI styling and interactions`
12. `docs: write README with setup and project description`
13. `chore: final checks and prepare submission`

## Vetev a tagy

- Pracuj primarne ve vetvi `main` (pripadne vedlejsi vetve merguj zpet do `main`).
- Nepouzivej `force push` na `main`.
- Pri odevzdani oznac finalni commit tagem:

```bash
git tag hotovo
git push origin main
git push origin hotovo
```

## Poznamka k bezpecnosti

Pro skolni projekt je session secret prednastaveny. Pro realny provoz nastav vlastni promennou prostredi `SESSION_SECRET`.
