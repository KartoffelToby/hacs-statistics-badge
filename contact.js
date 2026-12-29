const express = require('express');

const site = 'https://better-thermostat.org';
const page = `${site}/contact/`;
const longestAddress = 254;
const longestMessage = 5000;
const mostPerHour = 20;
const hour = 60 * 60 * 1000;
const oneAddress = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]+$/;

const textOf = (value) => (typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '');

/** Reads a form a stranger sent. Undefined when it holds no address or no message to answer. */
function readForm(fields) {
  const email = textOf(fields.email);
  const message = textOf(fields.message);
  const sound =
    email.length <= longestAddress &&
    oneAddress.test(email) &&
    message !== '' &&
    message.length <= longestMessage;
  return sound ? { email, message } : undefined;
}

/** Counts for everybody together, so that it needs to know nobody's IP address. */
function hourlyLimit(now) {
  let times = [];
  return () => {
    times = times.filter((time) => now() - time < hour);
    if (times.length >= mostPerHour) return false;
    times.push(now());
    return true;
  };
}

/** Mails what the contact form of the website sends, always from and to the same two addresses. */
function contactRoute({ from, to, send, now = Date.now }) {
  const withinLimit = hourlyLimit(now);
  const router = express.Router();
  const answer = (response, result) => response.redirect(303, `${page}#${result}`);

  router.post(
    '/contact',
    (request, response, next) => (request.get('origin') === site ? next() : response.sendStatus(403)),
    express.urlencoded({ extended: false, limit: '64kb' }),
    async (request, response) => {
      const fields = request.body ?? {};
      // Only a robot sees and fills in this field. It learns nothing from the answer.
      if (textOf(fields.website) !== '') return answer(response, 'sent');
      const form = readForm(fields);
      if (!form || !withinLimit()) return answer(response, 'not-sent');
      try {
        await send({
          from,
          to,
          replyTo: { name: '', address: form.email },
          subject: 'Better Thermostat: contact form',
          text: `${form.message}\n\n-- \nSent by ${form.email} through ${page}\n`,
        });
      } catch (error) {
        console.error('The contact form could not send a mail:', error.code ?? error.name);
        return answer(response, 'not-sent');
      }
      return answer(response, 'sent');
    },
  );
  router.use('/contact', (error, request, response, next) =>
    response.headersSent ? next(error) : answer(response, 'not-sent'),
  );
  return router;
}

module.exports = { contactRoute };
