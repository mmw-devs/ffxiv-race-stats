/**
 * 数据契约里 content.sections 的固定键。
 * 章节的展示顺序与导航标签属于各套版式自己的结构，不在这里。
 */
export const SECTION_IDS = ['ranking', 'news', 'sponsors', 'guides'] as const

export type PageSectionId = (typeof SECTION_IDS)[number]
