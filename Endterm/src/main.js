import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { Alert, Button, Card, ConfigProvider, Form, Input, InputNumber, Select, Spin, Tabs, Tag } from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import './assets/style.css'
import App from './App.vue'

const app = createApp(App).use(createPinia())
for (const component of [Alert, Button, Card, ConfigProvider, Form, Input, InputNumber, Select, Spin, Tabs, Tag]) {
  app.use(component)
}
app.mount('#app')
