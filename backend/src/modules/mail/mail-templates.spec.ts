import { EMAIL_COLORS, escapeHtml, MailTemplates, renderEmail } from './mail-templates'

describe('escapeHtml', () => {
  it('escapa caracteres especiais de HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')
  })
})

describe('renderEmail', () => {
  const base = {
    preheader: 'Prévia',
    heading: 'Título',
    paragraphs: ['Primeiro parágrafo'],
    action: { label: 'Clique', url: 'http://front/x?token=a&b=1' },
    footer: 'Rodapé',
  }

  it('gera um documento HTML completo com a marca, o botão e o link de fallback', () => {
    const html = renderEmail(base)

    expect(html).toMatch(/^<!DOCTYPE html>/)
    expect(html).toContain('RPG Maker')
    expect(html).toContain('Prévia')
    expect(html).toContain('Primeiro parágrafo')
    expect(html).toContain('Rodapé')
    // botão + link copiável (o & da URL é escapado nos atributos)
    expect(html.match(/href="http:\/\/front\/x\?token=a&amp;b=1"/g)).toHaveLength(2)
  })

  it('escapa título, prévia, rótulo do botão e URL', () => {
    const html = renderEmail({
      ...base,
      heading: '<script>t</script>',
      preheader: '<img src=x>',
      action: { label: '<b>', url: 'javascript:"><script>' },
    })

    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img src=x>')
    expect(html).not.toContain('<b></a>')
    expect(html).toContain('&lt;script&gt;t&lt;/script&gt;')
  })

  it('só mostra a observação quando ela é informada', () => {
    expect(renderEmail(base)).not.toContain('Nota importante')
    expect(renderEmail({ ...base, note: 'Nota importante' })).toContain('Nota importante')
  })

  it('usa a paleta do app (fundo neutro, faixa de madeira, latão), não o âmbar antigo', () => {
    const html = renderEmail(base)
    expect(html).toContain(`background-color:${EMAIL_COLORS.page}`)
    expect(html).toContain(`bgcolor="${EMAIL_COLORS.accentBg}"`)
    expect(html).toContain(`bgcolor="${EMAIL_COLORS.wood}"`)
    expect(html.toLowerCase()).not.toContain('#f59e0b')
    expect(html).toContain('content="light"')
  })
})

describe('MailTemplates', () => {
  it('verifyEmail inclui o link e escapa o nome do usuário', () => {
    const mail = MailTemplates.verifyEmail('<b>Hacker</b>', 'http://front/verify-email?token=abc')

    expect(mail.subject).toContain('RPG Maker')
    expect(mail.html).toContain('http://front/verify-email?token=abc')
    expect(mail.html).not.toContain('<b>Hacker</b>')
    expect(mail.html).toContain('&lt;b&gt;Hacker&lt;/b&gt;')
    expect(mail.text).toContain('http://front/verify-email?token=abc')
    expect(mail.text).toContain('<b>Hacker</b>') // texto puro não interpreta HTML
  })

  it('resendVerification inclui o link no HTML e no texto', () => {
    const mail = MailTemplates.resendVerification('http://front/verify-email?token=xyz')

    expect(mail.html).toContain('http://front/verify-email?token=xyz')
    expect(mail.text).toContain('http://front/verify-email?token=xyz')
  })

  it('resetPassword informa a validade do link no HTML e no texto', () => {
    const mail = MailTemplates.resetPassword('http://front/reset?token=x', 30)

    expect(mail.html).toContain('30 minutos')
    expect(mail.text).toContain('30 minutos')
    expect(mail.text).toContain('http://front/reset?token=x')
  })
})
