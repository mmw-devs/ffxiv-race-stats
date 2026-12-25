<!-- 报纸版式速报栏：按时间倒序的文章式列表，不截断。 -->
<template>
  <div class="np-news">
    <ol v-if="rendered.items.length > 0" class="np-news-list">
      <li v-for="item in rendered.items" :key="item.id" class="np-news-item" :class="{ 'is-urgent': item.urgent }">
        <time class="np-news-time" :datetime="item.time">{{ item.timeText }}</time>
        <p class="np-news-text">{{ item.text }}</p>
      </li>
    </ol>
    <p v-else class="np-empty-text">{{ rendered.emptyText }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useNow } from '../../../composables/useNow'
import { selectNewsView, type NewsView } from '../../../data'

const props = defineProps<{ news: NewsView }>()
const now = useNow(30_000)
const rendered = computed(() => selectNewsView(props.news, now.value))
</script>
