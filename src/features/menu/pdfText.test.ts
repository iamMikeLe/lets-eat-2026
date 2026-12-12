import { describe, expect, it } from 'vitest'

import { fitLines } from './pdfText'

// One unit per character keeps the widths easy to reason about.
const measure = (text: string) => text.length

describe('fitLines', () => {
  it('wraps words onto lines that fit', () => {
    expect(fitLines('one two three four', 9, 5, measure)).toEqual([
      'one two',
      'three',
      'four',
    ])
  })

  it('ends the last line with an ellipsis when the text is cut', () => {
    expect(fitLines('one two three four', 9, 2, measure)).toEqual([
      'one two',
      'three…',
    ])
  })

  it('shortens the last line until the ellipsis fits', () => {
    expect(fitLines('aaaa bbbbbbbb cc', 8, 2, measure)).toEqual([
      'aaaa',
      'bbbbbbb…',
    ])
  })

  it('breaks a word that is wider than the line', () => {
    expect(fitLines('abcdefghij', 4, 5, measure)).toEqual([
      'abcd',
      'efgh',
      'ij',
    ])
  })

  it('collapses whitespace like the preview and gives nothing for empty text', () => {
    expect(fitLines('  a \n  b  ', 10, 2, measure)).toEqual(['a b'])
    expect(fitLines('   ', 10, 2, measure)).toEqual([])
  })
})
