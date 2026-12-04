import { ConfigService } from '@nestjs/config'
import { createTransport } from 'nodemailer'
import { AppConfigService } from '../../config/app-config.service'
import { MailService } from './mail.service'

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }))

const sendMail = jest.fn().mockResolvedValue({})
;(createTransport as jest.Mock).mockReturnValue({ sendMail })

function makeService(env: Record<string, string>): MailService {
  return new MailService(new AppConfigService(new ConfigService({ NODE_ENV: 'test', ...env })))
}

const message = { to: 'ana@test.com', subject: 'Assunto', html: '<p>oi</p>', text: 'oi' }

describe('MailService', () => {
  beforeEach(() => jest.clearAllMocks())

  it('envia por SMTP quando SMTP_HOST está definido (ex.: Mailpit)', async () => {
    await makeService({ SMTP_HOST: 'mailpit', SMTP_PORT: '1025', EMAIL_FROM: 'RPG <no@x.com>' }).send(message)

    expect(createTransport).toHaveBeenCalledWith({ host: 'mailpit', port: 1025, secure: false })
    expect(sendMail).toHaveBeenCalledWith({ from: 'RPG <no@x.com>', ...message })
  })

  it('prefere o Resend ao SMTP quando os dois estão configurados', () => {
    makeService({ RESEND_API_KEY: 're_test', SMTP_HOST: 'mailpit' })

    expect(createTransport).not.toHaveBeenCalled()
  })

  it('sem nenhum canal, não envia e não falha', async () => {
    await expect(makeService({}).send(message)).resolves.toBeUndefined()
    expect(sendMail).not.toHaveBeenCalled()
  })
})
