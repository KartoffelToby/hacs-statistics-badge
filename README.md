# Active installations badge for HACS!

This is a little nodejs rest api that will return a badge for GitHub of active installations for a given HACS integration.

## How to use

### docker compose
```bash
    docker-compose up -d
```

### docker run
```bash
    docker run -d -p 3000:3000 --name hacs-active-installations-badge kartoffeltoby/badge:latest
```

### nodejs
```bash
    npm install
    npm start
```

## Contact form of better-thermostat.org

The same server mails what the form at https://better-thermostat.org/contact/ sends. It is off until all three settings are there:

| Setting | Holds |
|---|---|
| `SMTP_URL` | The mail server with its login, such as `smtps://user:password@mail.example.org:465`. Write special characters in the password URL-encoded, `@` as `%40`. |
| `CONTACT_FROM` | The address the mails are sent from. The mail server has to accept it. |
| `CONTACT_TO` | The address that receives them. |

With docker compose, write them into a file `.env` beside `docker-compose.yml`. Git and the image leave that file out.

The server takes the form from that website only, stores nothing, logs neither address nor message and sends at most 20 messages an hour.

## Usage

### Example

```bash
    curl http://localhost:3000/badge/better_thermostat
```

### For GitHub

[![hacs_badge](https://badge.t-haber.de/badge/better_thermostat?cache=1)]()
```md
    [![hacs_badge](http://localhost:3000/badge/better_thermostat?cache=1)]()
```

### Using GitHub Actions
Look the config from this repo path after deploy to the badge is yourdomain.?cache=1

like: ``https://kartoffeltoby.github.io/hacs-statistics-badge/?cache=1``
