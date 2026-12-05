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
 * Paleta dos e-mails: a mesma do app no tema claro ("mesa de jogo"): fundo neutro,
 * faixa de madeira no topo, texto escuro de alto contraste e latão suave nos destaques.
 * E-mail não aceita CSS externo nem variáveis: tudo vai inline, com layout em tabelas,
 * que é o que Gmail, Outlook e Apple Mail renderizam de forma consistente.
 */
export const EMAIL_COLORS = {
  page: '#eceef0',
  card: '#ffffff',
  border: '#d9dde2',
  text: '#1b1f24',
  muted: '#3b424a',
  faint: '#555d66',
  accent: '#6f5a2e', // latão para texto (contraste AA sobre branco)
  accentBg: '#c9b48a', // latão do botão
  accentBorder: '#b09a6e',
  onAccent: '#1d1a13',
  wood: '#7a5a3c', // madeira da faixa do topo (a mesma do menu do app)
  onWood: '#fbf6ef',
} as const

const COLORS = EMAIL_COLORS

/**
 * Fontes de sistema. As fontes web do app (Source Sans 3/Cinzel) ficam de fora de
 * propósito: carregá-las do Google avisaria o Google a cada e-mail aberto, e o Gmail
 * as ignora de qualquer forma.
 */
const FONT = `'Source Sans 3', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`
const DISPLAY_FONT = `'Trajan Pro', Cinzel, Georgia, 'Times New Roman', serif`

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
        `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:25px;color:${COLORS.text};">${p}</p>`,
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
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(layout.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLORS.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(layout.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLORS.page};">
  <tr>
    <td align="center" style="padding:40px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
        <tr>
          <!-- Faixa de madeira com a marca (a mesma madeira do menu do app) -->
          <td align="center" bgcolor="${COLORS.wood}" style="background-color:${COLORS.wood};border-radius:8px 8px 0 0;padding:22px 16px 18px;">
            <div style="font-family:${DISPLAY_FONT};font-size:26px;font-weight:700;letter-spacing:4px;text-transform:uppercase;color:${COLORS.onWood};">RPG Maker</div>
            <div style="font-family:${FONT};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:${COLORS.onWood};padding-top:4px;">Forje sua lenda</div>
          </td>
        </tr>
        <tr>
          <td style="background-color:${COLORS.card};border:1px solid ${COLORS.border};border-top:0;border-radius:0 0 8px 8px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="padding:28px 26px;">
                  <h1 style="margin:0 0 20px;font-family:${DISPLAY_FONT};font-size:21px;line-height:28px;font-weight:700;letter-spacing:1px;color:${COLORS.text};">${escapeHtml(layout.heading)}</h1>
                  ${paragraphs}
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0;">
                    <tr>
                      <td align="center" bgcolor="${COLORS.accentBg}" style="border:1px solid ${COLORS.accentBorder};border-radius:5px;">
                        <a href="${url}" target="_blank" style="display:inline-block;padding:13px 28px;font-family:${DISPLAY_FONT};font-size:15px;font-weight:700;letter-spacing:1px;color:${COLORS.onAccent};text-decoration:none;border-radius:5px;">${escapeHtml(layout.action.label)}</a>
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
            </table>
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
