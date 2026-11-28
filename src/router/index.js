
import { createRouter, createWebHistory } from 'vue-router'

import MemoriesView from '../views/MemoriesView.vue'
import CalendarView from '../views/CalendarView.vue'
import TagsView from '../views/TagsView.vue'
import TagDetailView from '../views/TagDetailView.vue'
import MemoryDetailView from '../views/MemoryDetailView.vue'
import HomeView from '../views/HomeView.vue'
import TimelineView from '../views/TimelineView.vue'

const routes = [
  {
    path: '/',
    redirect: '/home'
  },
  {
  path: '/home',
  component: HomeView,
  meta: {
    title: '首页',
    description: '收集让生活发光的碎片。'
  }
  },

  {
    path: '/memories',
    component: MemoriesView,
    meta: {
      title: '全部作品',
      description: '浏览和管理你的所有收藏。'
    }
  },
  {
  path: '/memories/:id',
  component: MemoryDetailView,
  meta: {
    title: '作品详情'
  }
  },
  {
    path: '/timeline',
    component: TimelineView,
    meta: {
      title: '时间线',
      description: '按照发现日期，回顾你遇见的作品。'
    }
  },
  {
    path: '/calendar',
    component: CalendarView,
    meta: {
      title: '月历',
      description: '在日历中浏览每天记录的内容。'
    }
  },
  {
    path: '/tags',
    component: TagsView,
    meta: {
      title: '标签档案室',
      description: '整理标签，让你的收藏更有条理。'
    }
  },
  {
    path: '/tags/:id',
    name: 'tag-detail',
    component: TagDetailView,
    meta: { title: '主题合集' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})
console.log('当前注册的路由：', router.getRoutes().map(route => route.path))
export default router
