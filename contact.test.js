const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const express = require('express');
const { contactRoute } = require('./contact');

const site = 'https://better-thermostat.org';
const sent = `${site}/contact/#sent`;
const notSent = `${site}/contact/#not-sent`;
const mailbox = { from: 'form@example.org', to: 'owner@example.org' };
const filledIn = { email: 'ada@example.com', message: 'Hello\nüber 20 °C', website: '' };

let mails;
let server;
let now;
let send;

beforeEach(async () => {
  mails = [];
  now = 0;
  send = async (mail) => void mails.push(mail);
  const app = express();
  app.use(contactRoute({ ...mailbox, send: (mail) => send(mail), now: () => now }));
  await new Promise((ready) => (server = app.listen(0, '127.0.0.1', ready)));
});
afterEach(() => server.close());

async function submit(fields, { origin = site, body = new URLSearchParams(fields) } = {}) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/contact`, {
    method: 'POST',
    redirect: 'manual',
    headers: origin ? { origin } : {},
    body,
  });
  return { status: response.status, location: response.headers.get('location') };
}

test('a filled-in form is mailed to the owner and leads back to the page', async () => {
  assert.deepEqual(await submit(filledIn), { status: 303, location: sent });
  assert.equal(mails.length, 1);
  const [mail] = mails;
  assert.equal(mail.from, mailbox.from);
  assert.equal(mail.to, mailbox.to);
  assert.deepEqual(mail.replyTo, { name: '', address: filledIn.email });
  assert.match(mail.text, /^Hello\nüber 20 °C\n/);
});

for (const [name, fields] of Object.entries({
  'no message': { ...filledIn, message: ' \n ' },
  'no address': { ...filledIn, email: '' },
  'an address without a domain': { ...filledIn, email: 'ada' },
  'two addresses': { ...filledIn, email: 'ada@example.com, eve@example.com' },
  'a line break in the address': { ...filledIn, email: 'ada@example.com\nBcc: eve@example.com' },
  'a message that is too long': { ...filledIn, message: 'x'.repeat(5001) },
  'an address that is too long': { ...filledIn, email: `${'a'.repeat(250)}@example.com` },
})) {
  test(`${name} sends nothing and says so`, async () => {
    assert.deepEqual(await submit(fields), { status: 303, location: notSent });
    assert.deepEqual(mails, []);
  });
}

test('the longest message goes through in any script', async () => {
  assert.equal((await submit({ ...filledIn, message: '温'.repeat(5000) })).location, sent);
  assert.equal(mails.length, 1);
});

test('a field sent twice sends nothing', async () => {
  const body = new URLSearchParams([...Object.entries(filledIn), ['email', 'eve@example.com']]);
  assert.equal((await submit({}, { body })).location, notSent);
  assert.deepEqual(mails, []);
});

test('a body beyond the limit sends nothing', async () => {
  assert.equal((await submit({ ...filledIn, more: 'x'.repeat(200_000) })).location, notSent);
  assert.deepEqual(mails, []);
});

test('a robot that fills in the hidden field is not told that nothing was sent', async () => {
  assert.equal((await submit({ ...filledIn, website: 'https://spam.example' })).location, sent);
  assert.deepEqual(mails, []);
});

for (const origin of ['https://evil.example', 'null', '']) {
  test(`a form on another website is refused (${origin || 'no origin'})`, async () => {
    assert.equal((await submit(filledIn, { origin })).status, 403);
    assert.deepEqual(mails, []);
  });
}

test('twenty messages an hour are the most, and the next hour starts anew', async () => {
  for (let count = 0; count < 20; count += 1) assert.equal((await submit(filledIn)).location, sent);
  assert.equal((await submit(filledIn)).location, notSent);
  assert.equal(mails.length, 20);
  now += 60 * 60 * 1000;
  assert.equal((await submit(filledIn)).location, sent);
  assert.equal(mails.length, 21);
});

test('a mail server that refuses leads to the hint, and the log holds nothing personal', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  send = async () => {
    throw Object.assign(new Error(`rejected ${filledIn.email}`), { code: 'EENVELOPE' });
  };
  assert.equal((await submit(filledIn)).location, notSent);
  const logged = JSON.stringify(log.mock.calls.map((call) => call.arguments));
  assert.match(logged, /EENVELOPE/);
  assert.doesNotMatch(logged, /ada@example|Hello/);
});
