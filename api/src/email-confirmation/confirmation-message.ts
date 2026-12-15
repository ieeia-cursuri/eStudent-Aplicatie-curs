import type { MailMessage } from '../mail/mail.service.js';
import { TOKEN_HOURS } from './confirmation-token.js';

// Mailul de confirmare: salutul, linkul si valabilitatea lui
export function confirmationMessage(to: string, name: string, link: string): MailMessage {
  return {
    to,
    toName: name,
    subject: 'Confirmați adresa de email – eStudent',
    text: `Bună ziua, ${name}!\n\nConfirmați adresa de email deschizând linkul:\n${link}\n\nLinkul este valabil ${TOKEN_HOURS} de ore și se poate folosi o singură dată.`,
    html:
      `<p>Bună ziua, ${escapeHtml(name)}!</p>` +
      `<p>Confirmați adresa de email apăsând pe link: <a href="${escapeHtml(link)}">confirmă adresa</a>.</p>` +
      `<p>Linkul este valabil ${TOKEN_HOURS} de ore și se poate folosi o singură dată.</p>`,
  };
}

// Numele vine din baza de date: caracterele speciale HTML se scriu ca entitati,
// ca un nume ca "<b>Ion</b>" sa apara ca text, nu ca formatare.
function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
