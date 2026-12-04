import type { MailMessage } from './mail.service'

export type MailContent = Omit<MailMessage, 'to'>

/** Escapa texto do usuário antes de colocar no HTML (ex.: um nome com `<a href=...>`). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Conteúdo dos e-mails transacionais. */
export class MailTemplates {
  static verifyEmail(name: string, link: string): MailContent {
    return {
      subject: 'Confirme seu email - RPG Maker',
      html: `
        <p>Olá ${escapeHtml(name)},</p>
        <p>Clique no link abaixo para verificar seu email:</p>
        <p><a href="${link}">Confirmar email</a></p>
        <p>Se não foi você, ignore esta mensagem.</p>
      `,
      text: `Olá ${name}, confirme seu email: ${link}`,
    }
  }

  static resendVerification(link: string): MailContent {
    return {
      subject: 'Reenvio: Confirme seu email - RPG Maker',
      html: `<p>Clique: <a href="${link}">Confirmar email</a></p>`,
      text: `Confirmar email: ${link}`,
    }
  }

  static resetPassword(link: string, ttlMinutes: number): MailContent {
    return {
      subject: 'Redefinição de senha',
      html: `
        <p>Você solicitou a redefinição de senha.</p>
        <p><a href="${link}">Clique aqui para redefinir</a></p>
        <p>Este link expira em ${ttlMinutes} minutos.</p>
      `,
      text: `Redefina sua senha (válido por ${ttlMinutes} minutos): ${link}`,
    }
  }
}
