/**
 * React 组件岛胶水 —— x-table `cell`/`cleanup` 通道在 React 里的标准用法（与 /vue 子包对称）。
 *
 * 原理：React 18+ 的 `createRoot(container)` 可把组件树挂进**任意真实 DOM 容器**，
 * 包括别的 Web Component shadow 里命令式生成的 <td>；卸载走 `root.unmount()`，生命周期正常触发。
 *
 * 与 Vue 侧的一处不对称：React 的根句柄独立于容器（Vue 把实例藏在容器上，`render(null, el)`
 * 一步卸载），所以这里用 WeakMap 维护「容器 → root」映射——cleanup 只收得到 DOM Node，
 * 没有这张表就卸不了（泄漏 fiber 树）。
 *
 * 仅适用于 x-table 这类在 shadow 内命令式生成内容的容器；x-dialog/x-tabs 等 slot 分发
 * light DOM 的组件直接在 JSX 里写 React 组件即可，无需本胶水。
 */
import { createRoot, type Root } from 'react-dom/client';
import type { ReactNode } from 'react';

const roots = new WeakMap<HTMLElement, Root>();

/**
 * 把一个 React 节点挂进新建的 div 容器并返回容器——正好作为 x-table 列 `cell` 工厂的返回值（Node）。
 * 同步挂载（flushSync 语义由调用方数据变更路径天然保证首帧），每次调用对应一个新岛。
 */
export function mountIsland(node: ReactNode): HTMLElement {
  const container = document.createElement('div');
  container.className = 'x-island';
  const root = createRoot(container);
  roots.set(container, root);
  root.render(node);
  return container;
}

/**
 * 卸载 mountIsland 挂出的岛——挂在 x-table 列的 `cleanup` 上：表格重建（翻页/排序/换数据）丢弃旧格前、
 * 以及宿主被移出文档时会被同步调用；unmount 会触发岛内组件的 effect cleanup（定时器/订阅在这回收）。
 *
 * 同步执行（不延到微任务）是刻意的：对齐 x-table「先回收旧岛再生成新岛」的重建时序，
 * 任何时刻存活岛数不超过单页格数。若你的数据变更是在 React 渲染提交期内直接写 `el.data`，
 * dev 模式下 React 可能对跨根同步 unmount 告警——把写 data 挪到事件/effect 里即可，生产无影响。
 */
export function unmountIsland(container: HTMLElement): void {
  const root = roots.get(container);
  if (root) {
    roots.delete(container);
    root.unmount();
  }
}
