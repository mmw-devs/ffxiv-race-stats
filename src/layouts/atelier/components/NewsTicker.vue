<!-- NewsTicker.vue — 速报时间线 -->
<template>
  <div class="az-news-wrap reveal">
    <div class="az-news">
      <div v-for="(n, i) in visibleNews" :key="n.id" class="az-news-item" :class="{ urgent: n.urgent }" :style="{ '--i': Math.min(i, 10) }">
        <time class="az-news-time az-num" :datetime="n.time">{{ n.timeText }}</time>
        <!-- 时间轴：竖线 + 节点（纯装饰） -->
        <span class="az-news-rail" aria-hidden="true"></span>
        <span class="az-news-text" :class="{ urgent: n.urgent }">{{ n.text }}</span>
      </div>
    </div>
    <p v-if="rendered.items.length === 0" class="az-news-empty">{{ rendered.emptyText }}</p>
    <button
      v-if="canExpand"
      type="button"
      class="az-expand"
      :class="{ 'is-open': expanded }"
      :aria-expanded="expanded"
      @click="toggle"
    >
      {{ expanded ? '收起' : '展开全部 ' + rendered.count + ' 条速报' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useExpandableList } from '../../../composables/useExpandableList'
import { useNow } from '../../../composables/useNow'
import { selectNewsView, type NewsView } from '../../../data'

const props = defineProps<{ news: NewsView }>()

// 相对时间需要随时间流逝刷新（30s 粒度足够）；复用全局 30s 共享时钟
const now = useNow(30_000)
const rendered = computed(() => selectNewsView(props.news, now.value))

// 默认只渲染前 10 条（与入场动画只对首批 10 条生效一致），展开后全量
const { expanded, canExpand, visibleItems: visibleNews, toggle } = useExpandableList(
  () => rendered.value.items,
  10
)
</script>
