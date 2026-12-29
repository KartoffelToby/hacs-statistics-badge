const nodemailer = require('nodemailer');
const { createApp } = require('./app');

const port = 3000;
const settings = ['SMTP_URL', 'CONTACT_FROM', 'CONTACT_TO'];

/** The contact form is on when all of its settings are there, and off when there is none. */
function contactFromEnvironment(environment) {
  const missing = settings.filter((name) => !environment[name]);
  if (missing.length === settings.length) return undefined;
  if (missing.length > 0) throw new Error(`The contact form also needs ${missing.join(' and ')}.`);
  const mailer = nodemailer.createTransport({
    url: environment.SMTP_URL,
    requireTLS: true,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return {
    from: environment.CONTACT_FROM,
    to: environment.CONTACT_TO,
    send: (mail) => mailer.sendMail(mail),
  };
}

const contact = contactFromEnvironment(process.env);
createApp({ contact }).listen(port, () => {
  console.log(`Listening at http://localhost:${port}, contact form ${contact ? 'on' : 'off'}`);
});
