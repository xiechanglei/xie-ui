// Vue 组件岛胶水 —— x-table `cell`/`cleanup` 通道在 Vue 里的标准用法。
// 原理：Vue 的运行时渲染 API（render(vnode, container）可把 VNode 挂进**任意真实 DOM 容器**，
// 包括别的 Web Component shadow 里命令式生成的 <td>；卸载同样一行，会正常触发 onUnmounted 等生命周期。
// 这约 20 行没有依赖任何 xie-ui 内部实现，可直接复制进你自己的 Vue 项目使用。
import { render as vueRender, type VNode } from 'vue';

/**
 * 把一个 Vue VNode 挂进新建的 div 容器并返回容器——正好作为 x-table 列 `cell` 工厂的返回值（Node）。
 * @param make 惰性产出 VNode（每次调用对应一个新岛）；props 闭包随行数据走
 */
export function mountIsland(make: () => VNode): HTMLDivElement {
  const container = document.createElement('div');
  container.className = 'x-island';
  vueRender(make(), container);
  return container;
}

/**
 * 卸载 mountIsland 挂出的岛——挂在 x-table 列的 `cleanup` 上：表格重建（翻页/排序/换数据）丢弃旧格前、
 * 以及宿主被移出文档时会被同步调用；render(null, container) 会触发岛内组件的 onUnmounted（定时器/订阅在这回收）。
 */
export function unmountIsland(container: HTMLElement): void {
  vueRender(null, container);
}
