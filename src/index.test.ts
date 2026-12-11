import { describe, expect, it, test } from '@effect/vitest'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'

import { makePrefixedUUIDv4, UserDefinedId, UUIDv4 } from './identifiers.ts'
import * as Identify from './identifiers.ts'

const isUserDefinedId = Schema.is(UserDefinedId)
const isUUIDv4 = Schema.is(UUIDv4)
const maxIdentifierLength = 128
const oversizedIdentifier = 'a'.repeat(maxIdentifierLength + 1)
const uuid = '123e4567-e89b-42d3-a456-426614174000'

// oxlint-disable-next-line unicorn/no-null -- Exercise null supplied by a JavaScript consumer.
const missingIdentifiers = [null, undefined]

describe('user-defined identifiers', () => {
  test.each(['a', 'AZaz09_-', 'a'.repeat(maxIdentifierLength)])('accepts ASCII identifier %s', (value) => {
    expect(isUserDefinedId(value)).toBe(true)
  })

  test.each([
    '',
    oversizedIdentifier,
    ' a',
    'a ',
    'a b',
    '\t',
    'a\n',
    'a\r',
    'a\0',
    'a/b',
    String.raw`a\b`,
    '.',
    '日本語',
    'é',
    'Ａ',
    '😀',
    1,
    ...missingIdentifiers,
  ])('rejects invalid identifier %j', (value) => {
    expect(isUserDefinedId(value)).toBe(false)
  })
})

describe('unprefixed and prefixed UUID validation', () => {
  test('exports the standalone UUIDv4 schema alongside the identifier API', () => {
    expect(Object.keys(Identify).toSorted()).toStrictEqual(['UUIDv4', 'UserDefinedId', 'makePrefixedUUIDv4'])
    expect(Identify.UUIDv4).toBe(UUIDv4)
  })

  test('accepts UUIDv4', () => {
    expect(isUUIDv4(uuid)).toBe(true)
    expect(Schema.is(makePrefixedUUIDv4('test').schema)(`test_${uuid}`)).toBe(true)
  })

  test.each(['123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-42d3-7456-426614174000', 'not-a-uuid'])(
    'rejects non-v4 UUID %s',
    (value) => {
      expect(isUUIDv4(value)).toBe(false)
      expect(Schema.is(makePrefixedUUIDv4('test').schema)(`test_${value}`)).toBe(false)
    },
  )

  test('schema accepts only the configured prefix and a UUIDv4', () => {
    const { schema } = makePrefixedUUIDv4('user_')
    const isPrefixedUUIDv4 = Schema.is(schema)
    expect(isPrefixedUUIDv4(`user__${uuid}`)).toBe(true)
    expect(isPrefixedUUIDv4(`other_${uuid}`)).toBe(false)
    expect(isPrefixedUUIDv4('user__not-a-uuid')).toBe(false)
  })
})

it.layer(SecureRandom.layerWebCrypto)('prefixed UUID generation with Web Crypto', (withCrypto) => {
  withCrypto.effect(
    'make generates valid prefixed UUIDv4 through an externally supplied real service',
    ({ expect: check }) =>
      Effect.gen(function* () {
        const { make, schema } = makePrefixedUUIDv4('user')
        const value = yield* make
        check(value).toMatch(/^user_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u)
        check(Schema.is(schema)(value)).toBe(true)
      }),
  )
})

describe('prefixed UUID generation', () => {
  test.each(['', oversizedIdentifier, ' a', 'a/b', '日本語'])('rejects invalid prefix synchronously %j', (prefix) => {
    expect(() => makePrefixedUUIDv4(prefix)).toThrow(Schema.SchemaError)
  })

  it.effect(
    'reusing make consumes the next entropy draw from the same service',
    Effect.fnUntraced(function* () {
      const factory = makePrefixedUUIDv4('job')
      expect(Object.keys(factory).toSorted()).toStrictEqual(['make', 'schema'])
      const { make, schema } = factory
      const entropy = { draw: 0 }
      const service = SecureRandom.make((size) => {
        entropy.draw += 1
        return new Uint8Array(size).fill(entropy.draw)
      })
      const program = Effect.provideService(make, SecureRandom.SecureRandom, service)
      const values = [yield* program, yield* program]
      expect(values).toStrictEqual([
        'job_01010101-0101-4101-8101-010101010101',
        'job_02020202-0202-4202-8202-020202020202',
      ])
      expect(values.every(Schema.is(schema))).toBe(true)
      expect(entropy.draw).toBe(2)
    }),
  )

  it.effect(
    'the same make effect uses the randomness service supplied for each execution',
    Effect.fnUntraced(function* () {
      const { make, schema } = makePrefixedUUIDv4('injected')
      const isPrefixedUUIDv4 = Schema.is(schema)
      const firstService = SecureRandom.make((size) => new Uint8Array(size).fill(1))
      const secondService = SecureRandom.make((size) => new Uint8Array(size).fill(2))
      const first = yield* Effect.provideService(make, SecureRandom.SecureRandom, firstService)
      const second = yield* Effect.provideService(make, SecureRandom.SecureRandom, secondService)
      expect(first).toBe('injected_01010101-0101-4101-8101-010101010101')
      expect(second).toBe('injected_02020202-0202-4202-8202-020202020202')
      expect(isPrefixedUUIDv4(first)).toBe(true)
      expect(isPrefixedUUIDv4(second)).toBe(true)
    }),
  )
})
