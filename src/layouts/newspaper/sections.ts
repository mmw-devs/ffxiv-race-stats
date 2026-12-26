/**
 * 报纸版式自己的章节结构：顺序、取舍和导航标签都由这套版式决定。
 * 数据层只负责每个数据契约章节的 kicker/title，不规定页面先讲什么。
 */
export const SECTIONS = [
  { id: 'news', navLabel: '速报' },
  { id: 'ranking', navLabel: '榜单' },
  { id: 'sponsors', navLabel: '赞助' },
  { id: 'rules', navLabel: '规则' },
] as const

export type NewspaperSectionId = (typeof SECTIONS)[number]['id']
