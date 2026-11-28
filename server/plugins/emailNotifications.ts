export default defineNitroPlugin((nitroApp) => {
  if (!isEmailConfigured()) {
    console.log('SMTP is not configured, email notifications are disabled');
    return;
  }

  const intervalMs = getEmailConfig().checkIntervalMinutes * 60_000;
  let running = false;

  const timer = setInterval(async () => {
    if (running) {
      return;
    }
    running = true;
    try {
      await sendPendingEmailNotifications();
    } catch (error) {
      console.error('Failed to send email notifications', error);
    } finally {
      running = false;
    }
  }, intervalMs);

  nitroApp.hooks.hook('close', () => clearInterval(timer));
  console.log(`Email notifications enabled, checking every ${intervalMs / 60_000} minutes`);
});
