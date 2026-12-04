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

/**
 * Paleta dos e-mails: a mesma identidade do app (slate escuro + destaque amber).
 * E-mail não aceita CSS externo nem variáveis: tudo vai inline, com layout em tabelas,
 * que é o que Gmail, Outlook e Apple Mail renderizam de forma consistente.
 */
const COLORS = {
  page: '#0f172a', // slate-900
  card: '#1e293b', // slate-800
  border: '#334155', // slate-700
  text: '#e2e8f0', // slate-200
  muted: '#94a3b8', // slate-400
  faint: '#64748b', // slate-500
  accent: '#f59e0b', // amber-500
  onAccent: '#0f172a',
} as const

const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`

export interface EmailLayout {
  /** Texto curto que aparece na prévia da caixa de entrada (fica oculto no corpo). */
  preheader: string
  heading: string
  /** Parágrafos já escapados (podem conter HTML simples). */
  paragraphs: string[]
  action: { label: string; url: string }
  /** Observação abaixo do botão (ex.: validade do link). Já escapada. */
  note?: string
  /** Rodapé explicando por que a pessoa recebeu o e-mail. Já escapado. */
  footer: string
}

/** Monta o HTML completo de um e-mail transacional no visual do RPG Maker. */
export function renderEmail(layout: EmailLayout): string {
  const url = escapeHtml(layout.action.url)
  const paragraphs = layout.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:24px;color:${COLORS.text};">${p}</p>`,
    )
    .join('\n')
  const note = layout.note
    ? `<p style="margin:24px 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:${COLORS.muted};">${layout.note}</p>`
    : ''

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${escapeHtml(layout.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLORS.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(layout.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLORS.page};">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
        <tr>
          <td align="center" style="padding:0 0 24px;">
            <div style="font-family:${FONT};font-size:26px;font-weight:700;letter-spacing:6px;text-transform:uppercase;color:${COLORS.accent};">RPG Maker</div>
            <div style="font-family:${FONT};font-size:13px;color:${COLORS.faint};padding-top:4px;">Forje sua lenda</div>
          </td>
        </tr>
        <tr>
          <td style="background-color:${COLORS.card};border:1px solid ${COLORS.border};border-top:3px solid ${COLORS.accent};border-radius:12px;padding:32px;">
            <h1 style="margin:0 0 20px;font-family:${FONT};font-size:22px;line-height:30px;font-weight:700;color:${COLORS.text};">${escapeHtml(layout.heading)}</h1>
            ${paragraphs}
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0;">
              <tr>
                <td align="center" bgcolor="${COLORS.accent}" style="border-radius:8px;">
                  <a href="${url}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:700;color:${COLORS.onAccent};text-decoration:none;border-radius:8px;">${escapeHtml(layout.action.label)}</a>
                </td>
              </tr>
            </table>
            ${note}
            <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid ${COLORS.border};font-family:${FONT};font-size:12px;line-height:18px;color:${COLORS.faint};">
              O botão não funciona? Copie e cole este endereço no navegador:<br>
              <a href="${url}" target="_blank" style="color:${COLORS.accent};word-break:break-all;">${url}</a>
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:24px 16px 0;font-family:${FONT};font-size:12px;line-height:18px;color:${COLORS.faint};">
            ${layout.footer}<br>
            RPG Maker · fichas de um mundo em queda
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}

/** Conteúdo dos e-mails transacionais (HTML estilizado + versão em texto puro). */
export class MailTemplates {
  static verifyEmail(name: string, link: string): MailContent {
    return {
      subject: 'Confirme seu e-mail - RPG Maker',
      html: renderEmail({
        preheader: 'Falta só um passo para criar seus personagens.',
        heading: 'Boas-vindas ao RPG Maker',
        paragraphs: [
          `Olá, <strong>${escapeHtml(name)}</strong>!`,
          'Sua conta foi criada. Para começar a montar suas fichas, confirme seu e-mail no botão abaixo.',
        ],
        action: { label: 'Confirmar e-mail', url: link },
        footer: 'Se você não criou uma conta no RPG Maker, ignore este e-mail.',
      }),
      text: [
        `Olá, ${name}!`,
        '',
        'Sua conta no RPG Maker foi criada. Confirme seu e-mail abrindo o link abaixo:',
        link,
        '',
        'Se você não criou uma conta, ignore este e-mail.',
      ].join('\n'),
    }
  }

  static resendVerification(link: string): MailContent {
    return {
      subject: 'Reenvio: confirme seu e-mail - RPG Maker',
      html: renderEmail({
        preheader: 'Aqui está um novo link de confirmação.',
        heading: 'Confirme seu e-mail',
        paragraphs: ['Você pediu um novo link de confirmação. É só clicar no botão abaixo para ativar sua conta.'],
        action: { label: 'Confirmar e-mail', url: link },
        footer: 'Se você não pediu este e-mail, ignore esta mensagem.',
      }),
      text: [
        'Você pediu um novo link de confirmação do RPG Maker. Abra o link abaixo para ativar sua conta:',
        link,
        '',
        'Se você não pediu este e-mail, ignore esta mensagem.',
      ].join('\n'),
    }
  }

  static resetPassword(link: string, ttlMinutes: number): MailContent {
    return {
      subject: 'Redefinição de senha - RPG Maker',
      html: renderEmail({
        preheader: `Link válido por ${ttlMinutes} minutos.`,
        heading: 'Redefinir sua senha',
        paragraphs: ['Recebemos um pedido para redefinir a senha da sua conta. Clique no botão abaixo para escolher uma nova.'],
        action: { label: 'Redefinir senha', url: link },
        note: `Este link expira em <strong style="color:${COLORS.accent};">${ttlMinutes} minutos</strong> e só pode ser usado uma vez.`,
        footer: 'Se você não pediu a redefinição, ignore este e-mail: sua senha continua a mesma.',
      }),
      text: [
        'Recebemos um pedido para redefinir a senha da sua conta no RPG Maker.',
        `Abra o link abaixo para escolher uma nova (válido por ${ttlMinutes} minutos):`,
        link,
        '',
        'Se você não pediu a redefinição, ignore este e-mail: sua senha continua a mesma.',
      ].join('\n'),
    }
  }
}
