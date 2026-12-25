// 当前启用的页面版式登记处：切换版式只改这里，App 不感知具体版式。
// 当前启用的是 atelier（深墨竞速档案）版式；改用报纸版式时，把 import 换成
// './newspaper/Page.vue' 并把 ACTIVE_LAYOUT 改为 'newspaper'，构建只会打进当前版式。
import Page from './atelier/Page.vue'

export const ACTIVE_LAYOUT = 'atelier'
export const ActiveLayout = Page
