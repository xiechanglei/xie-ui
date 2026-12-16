import { createApp } from 'vue';
import '@xie-work/xie-ui'; // 别名 → src/index.ts：注册全部自定义元素并注入设计令牌
import '@xie-work/xie-ui/charts'; // 图表子包：注册 x-line-chart / x-bar-chart / x-pie-chart / x-sparkline
import './styles/docs.css';
import App from './App.vue';
import router from './router';

createApp(App).use(router).mount('#app');
