import { readCookie } from './cookies'

describe('readCookie', () => {
  it('acha o cookie pelo nome, entre outros', () => {
    expect(readCookie('a=1; token=abc.def; b=2', 'token')).toBe('abc.def')
  })

  it('decodifica valores codificados', () => {
    expect(readCookie('token=a%3Db', 'token')).toBe('a=b')
  })

  it('não confunde nomes parecidos', () => {
    expect(readCookie('mytoken=x; token2=y', 'token')).toBeUndefined()
  })

  it('aguenta cabeçalho ausente ou malformado', () => {
    expect(readCookie(undefined, 'token')).toBeUndefined()
    expect(readCookie('lixo; ;=', 'token')).toBeUndefined()
    expect(readCookie('token=%E0%A4%A', 'token')).toBe('%E0%A4%A')
  })
})
