import { randomBytes } from 'crypto';
import nodemailer, { type Transporter } from 'nodemailer';
import type { DbGroupMember } from '~/server/models/groups.schema';

export interface EmailConfig {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  from: string;
  baseUrl: string;
  checkIntervalMinutes: number;
  quietPeriodMinutes: number;
  chatDigestIntervalMinutes: number;
}

export const getEmailConfig = (): EmailConfig => useRuntimeConfig().email as EmailConfig;

export const isEmailConfigured = (): boolean => {
  const config = getEmailConfig();
  return !!config.smtpHost && !!config.from;
};

let transporter: Transporter | null = null;

const getTransporter = (): Transporter => {
  if (!transporter) {
    const config = getEmailConfig();
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: Number(config.smtpPort),
      secure: String(config.smtpSecure) === 'true',
      auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPassword } : undefined,
    });
  }
  return transporter;
};

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}

export const sendEmail = async (email: OutgoingEmail): Promise<void> => {
  await getTransporter().sendMail({
    from: getEmailConfig().from,
    to: email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
    list: {
      unsubscribe: { url: email.unsubscribeUrl, comment: 'Unsubscribe' },
    },
    headers: {
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmailAddress = (address: string): boolean =>
  address.length <= 254 && emailRegex.test(address);

/** Enables email notifications for the member, or updates the address. Throws a 400 error for invalid addresses. */
export const setEmailNotifications = (member: DbGroupMember, rawAddress: string | null | undefined, rawLocale: string | undefined): void => {
  const address = rawAddress?.trim().toLowerCase() ?? '';
  if (!isValidEmailAddress(address)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid email address' });
  }
  const locale = rawLocale === 'de' ? 'de' : 'en';

  if (member.emailNotifications) {
    member.emailNotifications.address = address;
    member.emailNotifications.locale = locale;
  } else {
    member.emailNotifications = {
      address,
      locale,
      unsubscribeToken: randomBytes(24).toString('base64url'),
      chatNotifiedUntil: new Date(),
      lastChatDigestAt: null,
    };
  }
};
