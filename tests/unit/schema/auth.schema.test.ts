import { describe, expect, it } from 'vitest'
import { getDictionary, type LocaleKey } from '@/language'
import {
  TIME_ZONES,
  createBusinessProfileSchema,
  createLoginSchema,
  createRegisterSchema,
} from '@/schema/auth.schema'

type V = ReturnType<typeof getDictionary>['validation']
type Result = { error?: { issues: { message: string }[] } }

const locales: LocaleKey[] = ['id-ID', 'en-US']
const vOf = (l: LocaleKey): V => getDictionary(l).validation
const messages = (r: Result) => r.error?.issues.map((i) => i.message) ?? []

const validRegister = {
  fullName: 'Budi Santoso',
  email: 'budi@example.com',
  phoneNumber: '081234567890',
  password: 'password123',
  confirmPassword: 'password123',
  termsCheckbox: true,
}
const validBusiness = {
  businessName: 'Toko Maju',
  outletName: 'Outlet Pusat',
  address: 'Jl. Merdeka No. 1',
  phoneNumber: '',
  timeZone: 'Asia/Jakarta',
}

describe.each(locales)('auth schemas (%s)', (locale) => {
  const v = vOf(locale)

  describe('login', () => {
    const schema = createLoginSchema(v)
    it('invalid email -> emailInvalid', () => {
      expect(messages(schema.safeParse({ email: 'bukan-email', password: 'x' }))).toContain(
        v.emailInvalid,
      )
    })
    it('empty password -> passwordRequired', () => {
      expect(messages(schema.safeParse({ email: 'a@b.com', password: '' }))).toContain(
        v.passwordRequired,
      )
    })
    it('valid passes', () => {
      expect(schema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true)
    })
  })

  describe('register', () => {
    const schema = createRegisterSchema(v)
    const parse = (over: object) => schema.safeParse({ ...validRegister, ...over })

    it('valid passes', () => expect(parse({}).success).toBe(true))
    it('empty name -> fullNameRequired', () => {
      expect(messages(parse({ fullName: '' }))).toContain(v.fullNameRequired)
    })
    it('empty phone -> phoneRequired', () => {
      expect(messages(parse({ phoneNumber: '' }))).toContain(v.phoneRequired)
    })
    it('name > 160 -> message contains 160, no literal {max}', () => {
      const m = messages(parse({ fullName: 'a'.repeat(161) }))
      expect(m).toHaveLength(1)
      expect(m[0]).toContain('160')
      expect(m[0]).not.toContain('{max}')
    })
    it('password < 8 -> contains 8, no {min}', () => {
      const m = messages(parse({ password: '1234567', confirmPassword: '1234567' }))
      expect(m).toHaveLength(1)
      expect(m[0]).toContain('8')
      expect(m[0]).not.toContain('{min}')
    })
    it('password > 72 -> contains 72, no {max}', () => {
      const m = messages(parse({ password: 'a'.repeat(73), confirmPassword: 'a'.repeat(73) }))
      expect(m).toHaveLength(1)
      expect(m[0]).toContain('72')
      expect(m[0]).not.toContain('{max}')
    })
    it('empty confirmPassword -> confirmPasswordRequired', () => {
      expect(messages(parse({ confirmPassword: '' }))).toContain(v.confirmPasswordRequired)
    })
    it('mismatched confirmPassword -> passwordMismatch', () => {
      expect(messages(parse({ confirmPassword: 'differentPassword' }))).toContain(
        v.passwordMismatch,
      )
    })
    it('terms unchecked -> termsRequired', () => {
      expect(messages(parse({ termsCheckbox: false }))).toContain(v.termsRequired)
    })
  })

  describe('businessProfile', () => {
    const schema = createBusinessProfileSchema(v)
    const parse = (over: object) => schema.safeParse({ ...validBusiness, ...over })

    it('valid passes', () => expect(parse({}).success).toBe(true))
    it.each([
      ['businessName', v.businessNameRequired],
      ['outletName', v.outletNameRequired],
      ['address', v.addressRequired],
    ])('empty %s -> required message', (field, msg) => {
      expect(messages(parse({ [field]: '' }))).toContain(msg)
    })
    it.each([
      ['businessName', 120],
      ['outletName', 120],
      ['address', 255],
      ['phoneNumber', 32],
    ])('%s > %i chars -> message contains limit', (field, max) => {
      const m = messages(parse({ [field]: 'a'.repeat(max + 1) }))
      expect(m).toHaveLength(1)
      expect(m[0]).toContain(String(max))
      expect(m[0]).not.toContain('{max}')
      expect(parse({ [field]: 'a'.repeat(max) }).success).toBe(true)
    })
    it('timeZone outside TIME_ZONES rejected', () => {
      expect(parse({ timeZone: 'Europe/London' }).success).toBe(false)
    })
    it.each([...TIME_ZONES])('timeZone %s accepted', (tz) => {
      expect(parse({ timeZone: tz }).success).toBe(true)
    })
  })
})

describe('messages differ between id and en', () => {
  const idV = vOf('id-ID')
  const enV = vOf('en-US')
  const pair = (mk: (v: V) => { safeParse: (x: unknown) => Result }, input: unknown) => [
    messages(mk(idV).safeParse(input)),
    messages(mk(enV).safeParse(input)),
  ]

  it('login errors', () => {
    const [a, b] = pair(createLoginSchema, { email: 'x', password: '' })
    expect(a).toHaveLength(2)
    expect(a).not.toEqual(b)
  })
  it('register errors', () => {
    const [a, b] = pair(createRegisterSchema, {
      fullName: '',
      email: 'x',
      phoneNumber: '',
      password: '1',
      confirmPassword: '',
      termsCheckbox: false,
    })
    expect(a).toHaveLength(7)
    expect(a).not.toEqual(b)
  })
  it('businessProfile errors', () => {
    const [a, b] = pair(createBusinessProfileSchema, {
      businessName: '',
      outletName: '',
      address: '',
      phoneNumber: '',
      timeZone: 'Asia/Jakarta',
    })
    expect(a).toHaveLength(3)
    expect(a).not.toEqual(b)
  })
})
