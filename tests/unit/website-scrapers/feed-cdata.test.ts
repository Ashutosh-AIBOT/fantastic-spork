import { describe, expect, it } from 'vitest'
import { parseFeed } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

describe('parseFeed CDATA', () => {
  it('keeps titles and links wrapped in CDATA', () => {
    const xml = '<rss><channel><item><title><![CDATA[Junior Account Manager]]></title><link>https://x.com/j/1</link><description><![CDATA[<p>Hello <b>world</b></p>]]></description></item></channel></rss>'
    expect(parseFeed(xml)).toEqual([{ title: 'Junior Account Manager', url: 'https://x.com/j/1', publishedAt: null, snippet: 'Hello world' }])
  })
})
