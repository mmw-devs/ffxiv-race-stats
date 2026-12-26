import { describe, expect, it } from 'vitest'
import { SECTION_IDS } from '../data/sections'
import { SECTIONS } from '../layouts/atelier/sections'

describe('atelier sections', () => {
  it('章节 id 覆盖 data.json content.sections 的全部契约键', () => {
    expect([...SECTIONS.map((section) => section.id)].sort()).toEqual([...SECTION_IDS].sort())
  })

  it('章节 id 唯一', () => {
    const ids = SECTIONS.map((section) => section.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('章节按版式顺序排列', () => {
    expect(SECTIONS.map((section) => section.id)).toEqual(['ranking', 'news', 'sponsors', 'guides'])
  })
})
