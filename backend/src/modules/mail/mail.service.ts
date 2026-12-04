import { Injectable, Logger } from '@nestjs/common'
import { Resend } from 'resend'
import { AppConfigService } from '../../config/app-config.service'

export interface MailMessage {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Envio de e-mails via Resend.
 * Sem RESEND_API_KEY (desenvolvimento), o e-mail não é enviado: o conteúdo vai para o log,
 * útil para pegar links de verificação/redefinição localmente.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name)
  private readonly resend: Resend | null

  constructor(private readonly config: AppConfigService) {
    this.resend = config.resendApiKey ? new Resend(config.resendApiKey) : null

    if (!this.resend && !config.isTest) {
      this.logger.warn('RESEND_API_KEY não definido — e-mails serão apenas exibidos no log.')
    }
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.resend) {
      if (!this.config.isTest) {
        this.logger.log(`E-mail (não enviado) para ${message.to}: ${message.subject}\n${message.text}`)
      }
      return
    }

    const { error } = await this.resend.emails.send({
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
