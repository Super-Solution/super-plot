import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('the README states the version that is in package.json', () => {
  const { version } = JSON.parse(read('../package.json'))
  expect(read('../README.md')).toContain(`version ${version} (`)
})
