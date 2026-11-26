const nodemailer = require('nodemailer');
const env = require('../../config/env');

let transporter = null;
if (env.smtp.host) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
  });
}

const isConfigured = () => Boolean(transporter);

/**
 * Send an email. When SMTP is not configured:
 *  - development: the message (including links) is printed to the server console;
 *  - production: nothing is sent and a warning is logged.
 */
async function sendMail({ to, subject, text, html }) {
  if (transporter) {
    try {
      await transporter.sendMail({ from: env.smtp.from, to, subject, text, ...(html ? { html } : {}) });
      return true;
    } catch (err) {
      console.error('[mail] SMTP delivery failed for', to, ':', err.message);
      if (env.isProd) throw err;
      return false;
    }
  }
  if (!env.isProd) {
    console.log('\n========== [DEV EMAIL — SMTP not configured] ==========');
    console.log(`To: ${to}\nSubject: ${subject}\n\n${text}`);
    console.log('=======================================================\n');
    return false;
  }
  console.error('[mail] CRITICAL: SMTP is not configured in production; email delivery failed for', to);
  throw new Error('Email delivery service is not configured on this server.');
}

module.exports = { sendMail, isConfigured };
