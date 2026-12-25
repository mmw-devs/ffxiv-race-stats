// 当前启用的页面版式登记处：切换版式只改这里，App 不感知具体版式。
// 现阶段只有 atelier 一套版式，因此静态导入并随构建产物一起打包。
import Page from './atelier/Page.vue'

export const ACTIVE_LAYOUT = 'atelier'
export const ActiveLayout = Page
