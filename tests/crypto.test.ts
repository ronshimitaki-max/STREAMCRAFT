import { describe, it, expect, beforeAll } from 'vitest'

// Key de 64 hex chars (32 bytes) para tests
const TEST_KEY = 'a'.repeat(64)

describe('crypto module', () => {
  beforeAll(() => {
    process.env.PASSWORD_ENCRYPTION_KEY = TEST_KEY
  })

  it('encrypt produce ciphertext con prefijo enc:v1:', async () => {
    const { encrypt } = await import('@/lib/crypto')
    const encrypted = encrypt('mi-password-123')
    expect(encrypted).toMatch(/^enc:v1:/)
  })

  it('encrypt/decrypt roundtrip preserva el valor original', async () => {
    const { encrypt, decrypt } = await import('@/lib/crypto')
    const original = 'mi-password-secreto-123'
    expect(decrypt(encrypt(original))).toBe(original)
  })

  it('encrypt del mismo valor da resultados distintos (IV aleatorio)', async () => {
    const { encrypt } = await import('@/lib/crypto')
    const a = encrypt('mismo-password')
    const b = encrypt('mismo-password')
    expect(a).not.toBe(b)
  })

  it('decrypt de plaintext sin prefijo lo devuelve tal cual (legacy)', async () => {
    const { decrypt } = await import('@/lib/crypto')
    expect(decrypt('plaintext-legacy')).toBe('plaintext-legacy')
  })

  it('isEncrypted detecta correctamente', async () => {
    const { isEncrypted, encrypt } = await import('@/lib/crypto')
    expect(isEncrypted(encrypt('foo'))).toBe(true)
    expect(isEncrypted('plaintext')).toBe(false)
    expect(isEncrypted('')).toBe(false)
  })

  it('lanza error si la key tiene longitud incorrecta', async () => {
    process.env.PASSWORD_ENCRYPTION_KEY = 'short'
    const crypto = await import('@/lib/crypto')
    expect(() => crypto.encrypt('test')).toThrow(/64 caracteres hex/)
    // Restaurar para los demás tests
    process.env.PASSWORD_ENCRYPTION_KEY = TEST_KEY
  })

  it('lanza error si manipulan el ciphertext (auth tag falla)', async () => {
    const { encrypt, decrypt } = await import('@/lib/crypto')
    const encrypted = encrypt('mi-password')
    // Cambiar un caracter del ciphertext
    const tampered = encrypted.slice(0, -2) + '00'
    expect(() => decrypt(tampered)).toThrow()
  })
})
