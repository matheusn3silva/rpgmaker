import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useThemeStore } from '@/stores/theme.store'
import './assets/main.css'

import VueKonva from 'vue-konva'

const app = createApp(App)
app.use(createPinia())
app.use(VueKonva)

const themeStore = useThemeStore()
themeStore.setTheme(themeStore.theme)

app.use(router)
app.mount('#app')
