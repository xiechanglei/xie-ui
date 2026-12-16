import { installGlobalStyle } from '../core/element.js'
// 令牌以真实 .css 文件维护，构建时经 Vite CSS 管线压缩（源码保留可读性）
import tokensCss from './tokens.css?inline'

// 全局标记：主入口与 charts 子包各自打包时，两边都带一份 tokens 模块；
// 同时引入两个产物时靠 globalThis 标记保证令牌样式只注入一次。
const TOKEN_FLAG = Symbol.for('xie-ui.tokensInstalled');
const globalState = globalThis as unknown as Record<symbol, unknown>;

/** 注入设计令牌到 :root（全局仅一次） */
export function installTokens(): void {
  if (globalState[TOKEN_FLAG] === true) return;
  if (typeof document === 'undefined') return;
  globalState[TOKEN_FLAG] = true;
  installGlobalStyle(tokensCss)
}

installTokens()
