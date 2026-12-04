import { escapeHtml, MailTemplates } from './mail-templates'

describe('escapeHtml', () => {
  it('escapa caracteres especiais de HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')
  })
})

describe('MailTemplates', () => {
  it('verifyEmail inclui o link e escapa o nome do usuário', () => {
    const mail = MailTemplates.verifyEmail('<b>Hacker</b>', 'http://front/verify-email?token=abc')

    expect(mail.html).toContain('http://front/verify-email?token=abc')
    expect(mail.html).not.toContain('<b>Hacker</b>')
    expect(mail.html).toContain('&lt;b&gt;Hacker&lt;/b&gt;')
    expect(mail.text).toContain('http://front/verify-email?token=abc')
  })

  it('resetPassword informa a validade do link', () => {
    const mail = MailTemplates.resetPassword('http://front/reset?token=x', 30)
    expect(mail.html).toContain('30 minutos')
    expect(mail.text).toContain('http://front/reset?token=x')
  })
})
