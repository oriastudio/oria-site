// Strategy & Growth, Positioning (adopted 2026-11-23, oriastudio/oria#3606):
// the front door names no AI provider. The site said "Powered by Claude" for
// weeks after replies moved to OpenAI; this keeps any provider name out of the
// page metadata and copy.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

const PROVIDER = /\b(claude|anthropic|openai|chatgpt|gpt-?\d|gemini)\b/i

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.(tsx?|mdx?|json)$/.test(name) ? [path] : []
  })
}

test('the site names no AI provider', () => {
  for (const file of [...sources('app'), ...sources('components'), ...sources('lib')]) {
    const match = readFileSync(file, 'utf8').match(PROVIDER)
    assert.equal(match, null, `${file} names a provider: ${match?.[0]}`)
  }
})
