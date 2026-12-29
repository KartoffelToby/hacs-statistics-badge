const apicache = require('apicache');
const express = require('express');
const { contactRoute } = require('./contact');

function createApp({ fetchBadge = fetch, contact } = {}) {
  const app = express();
  const cache = apicache.newInstance({
    headers: {
      'cache-control': 'no-cache',
      'Content-Type': 'image/svg+xml',
    },
    statusCodes: { include: [200] },
  }).middleware;

  if (contact) app.use(contactRoute(contact));

  app.get('/badge/:name', cache('1 day'), async (req, res) => {
    try {
      const data = await fetchBadge('https://analytics.home-assistant.io/custom_integrations.json');
      const integrations = await data.json();
      if (!Object.hasOwn(integrations, req.params.name)) return res.sendStatus(404);
      const { total } = integrations[req.params.name];
      const badge = await fetchBadge(
        `https://img.shields.io/badge/Active_installations-${total}-2ea44f?style=for-the-badge`,
      );
      const svg = await badge.text();
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      res.end(svg);
    } catch (error) {
      console.error('The badge could not be built:', error);
      res.sendStatus(502);
    }
  });

  app.get('**', (req, res) => {
    res.send('-');
  });

  return app;
}

module.exports = { createApp };
