import { expect, test } from '@jest/globals'
import * as FormatDuration from '../src/parts/FormatDuration/FormatDuration.ts'

test('rounds a raw float duration to two decimal places', () => {
  expect(FormatDuration.formatDuration(1047.4799999999814)).toBe('1047.48 ms')
})

test('keeps trailing zeros', () => {
  expect(FormatDuration.formatDuration(12.5)).toBe('12.50 ms')
})

test('rounds small durations', () => {
  expect(FormatDuration.formatDuration(0.004)).toBe('0.00 ms')
})
