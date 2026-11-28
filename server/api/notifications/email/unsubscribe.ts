// GET shows a confirmation page, so link scanners in email clients don't unsubscribe anyone.
// POST unsubscribes, either from that page or via one-click unsubscribe (RFC 8058).
export default defineEventHandler(async (event) => {
  const token = String(getQuery(event).token ?? '');
  const method = event.method;
  if (method !== 'GET' && method !== 'POST') {
    throw createError({ statusCode: 405 });
  }

  const group = token ? await MongoGroups.findOne({ 'members.emailNotifications.unsubscribeToken': token }).exec() : null;
  const member = group?.members.find(m => m.emailNotifications?.unsubscribeToken === token);
  const de = member?.emailNotifications?.locale === 'de';

  setResponseHeader(event, 'Content-Type', 'text/html; charset=utf-8');

  if (!group || !member) {
    return page(de ? 'Bereits abgemeldet' : 'Already unsubscribed',
      de ? 'Du erhältst keine E-Mails mehr.' : 'You will not receive any more emails.');
  }

  if (method === 'POST') {
    member.emailNotifications = null;
    await group.save();
    return page(de ? 'Abgemeldet' : 'Unsubscribed',
      de ? `Du erhältst keine E-Mails mehr zur Gruppe „${escape(group.name)}“.`
        : `You will not receive any more emails for the group "${escape(group.name)}".`);
  }

  return page(de ? 'Abmelden?' : 'Unsubscribe?',
    de ? `Möchtest du keine E-Mails mehr zur Gruppe „${escape(group.name)}“ erhalten?`
      : `Do you want to stop receiving emails for the group "${escape(group.name)}"?`,
    `<form method="post"><button type="submit">${de ? 'Abmelden' : 'Unsubscribe'}</button></form>`);
});

const escape = (value: string) => value
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const page = (title: string, text: string, extra = '') => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Group Gifts</title>
  <style>
    body { margin: 0; padding: 48px 16px; background: #f4f1ec; color: #2b2b2b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    main { max-width: 420px; margin: 0 auto; padding: 24px; background: #fff; border-radius: 12px; }
    h1 { margin: 0 0 8px; font-size: 20px; }
    p { margin: 0 0 16px; line-height: 1.5; }
    button { padding: 12px 22px; border: 0; border-radius: 8px; background: #8c0327; color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body><main><h1>${title}</h1><p>${text}</p>${extra}</main></body>
</html>`;
