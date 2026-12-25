import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const LAYOUTS_ROOT = join(process.cwd(), 'src/layouts')

function collectFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return collectFiles(full)
    return /\.(ts|vue)$/.test(name) ? [full] : []
  })
}

function importPaths(source: string): string[] {
  const re = /(?:from\s+|import\s+)['"]([^'"]+)['"]/g
  return [...source.matchAll(re)].map((match) => match[1])
}

describe('版式边界', () => {
  const layoutDirs = readdirSync(LAYOUTS_ROOT).filter((name) =>
    statSync(join(LAYOUTS_ROOT, name)).isDirectory()
  )
  const files = layoutDirs.flatMap((name) => collectFiles(join(LAYOUTS_ROOT, name)))

  it('版式不直接依赖业务规则、工具或原始 RaceData 类型', () => {
    const violations: string[] = []

    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      for (const path of importPaths(source)) {
        if (/(?:^|\/)(domain|utils|selectors)(?:\/|$)/.test(path) || path.includes('types/race-data')) {
          violations.push(`${relative(process.cwd(), file)} -> ${path}`)
        }
      }
    }

    expect(violations).toEqual([])
  })

  it('版式之间互不导入组件、样式或状态', () => {
    const violations: string[] = []

    for (const file of files) {
      const owner = relative(LAYOUTS_ROOT, file).split(sep)[0]
      const source = readFileSync(file, 'utf8')
      for (const path of importPaths(source)) {
        for (const other of layoutDirs) {
          if (other === owner) continue
          if (
            path.includes(`layouts/${other}/`) ||
            path.includes(`../${other}/`) ||
            path.includes(`../../${other}/`) ||
            path.startsWith(`./${other}/`)
          ) {
            violations.push(`${relative(process.cwd(), file)} -> ${path}`)
          }
        }
      }
    }

    expect(violations).toEqual([])
  })
})
