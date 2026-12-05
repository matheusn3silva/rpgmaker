import { Injectable, Logger } from '@nestjs/common'
import { createTransport, type Transporter } from 'nodemailer'
import { Resend } from 'resend'
import { AppConfigService } from '../../config/app-config.service'

export interface MailMessage {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Envio de e-mails. O canal é escolhido pelas variáveis de ambiente, nesta ordem:
 * 1. RESEND_API_KEY → Resend (produção);
 * 2. SMTP_HOST → SMTP genérico (no ambiente de teste, o Mailpit mostra os e-mails no navegador);
 * 3. nenhum → o e-mail não é enviado; o conteúdo vai para o log (útil para pegar links localmente).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name)
  private readonly resend: Resend | null
  private readonly smtp: Transporter | null

  constructor(private readonly config: AppConfigService) {
    this.resend = config.resendApiKey ? new Resend(config.resendApiKey) : null

    const smtp = config.smtp
    this.smtp = !this.resend && smtp ? createTransport({ host: smtp.host, port: smtp.port, secure: false }) : null

    if (!this.resend && !this.smtp && !config.isTest) {
      this.logger.warn('Nem RESEND_API_KEY nem SMTP_HOST definidos — e-mails serão apenas exibidos no log.')
    }
  }

  async send(message: MailMessage): Promise<void> {
    if (this.resend) return this.sendWithResend(message)
    if (this.smtp) {
      await this.smtp.sendMail({ from: this.config.emailFrom, ...message })
      return
    }

    if (!this.config.isTest) {
      this.logger.log(`E-mail (não enviado) para ${message.to}: ${message.subject}\n${message.text}`)
    }
  }

  private async sendWithResend(message: MailMessage): Promise<void> {
    const { error } = await this.resend!.emails.send({
      from: this.config.emailFrom,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    })

    if (error) {
      throw new Error(`Resend: ${error.message}`)
    }
  }
}
