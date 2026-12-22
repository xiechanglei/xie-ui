/**
 * 框架内置图标注册表（内部实现，不作为运行时 API 对外导出）。
 *
 * 只收录本 UI 库其它组件实际需要用到的 SVG 图标（含移动端抽屉触发器的 menu），不派生更多图标以保持库体积精简。
 * 应用侧自己的图标（菜单/业务图标）不入库，改由全局 window.Xui.registerIcon(s) 在运行时注入，见文件末尾。
 *
 * 视觉来源：Solar 图标集 `-linear` 变体（作者 480 Design，许可 CC BY 4.0，
 * 取自 https://icon-sets.iconify.design/solar/ ，每条注释标了对应来源名）。
 * 统一 viewBox="0 0 24 24"；body 自带 fill="none" / stroke="currentColor" /
 * stroke-width="1.5" / round 端点，会覆盖 <x-icon> 写在 svg 上的描边默认值，
 * 所以要调粗细请改这里的 body，外部 CSS（::part(svg)）对它们无效。
 * 对外发布产品时请按 CC BY 4.0 保留署名。
 */
export const ICONS: Record<string, string> = {
  'chevron-right': `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5L15 12L9 19"/>`, // 右向箭头（solar:alt-arrow-right-linear）
  'chevron-left': `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 5L9 12L15 19"/>`, // 左向箭头（solar:alt-arrow-left-linear）
  'chevrons-right': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M11 19L17 12L11 5"/><path d="M6.9998 18.9999L12.9998 11.9999L6.9998 4.99988"/></g>`, // 双右箭头（solar:double-alt-arrow-right-linear）
  'menu': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><path d="M20 7H4"/><path d="M20 12H4"/><path d="M20 17H4"/></g>`, // 汉堡菜单（移动端抽屉触发器用）
  'user': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><circle cx="12" cy="6" r="4"/><path d="M20 17.5C20 19.9853 20 22 12 22C4 22 4 19.9853 4 17.5C4 15.0147 7.58172 13 12 13C16.4183 13 20 15.0147 20 17.5Z"/></g>`, // 用户（solar:user-linear）
  'close': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><path d="M19.0068 5L5.00684 19"/><path d="M19 19L5 5"/></g>`, // 关闭（solar:close-linear）
  'chevron-down': `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 9L12 15L5 9"/>`, // 下箭头（solar:alt-arrow-down-linear）
  'check': `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M5 13L9 17L19 7"/>`, // 勾选（solar:check-linear）
  'check-circle': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path stroke-linejoin="round" d="M8.5 12.5L10.5 14.5L15.5 9.5"/></g>`, // 成功（solar:check-circle-linear）
  'alert-triangle': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><path d="M11.6363 21H12.3637C17.7864 21 20.4978 21 21.5937 19.428C22.6897 17.856 21.4771 15.7061 19.0519 11.4063L18.6883 10.7615C15.7699 5.58716 14.3107 3 12 3C9.68925 3 8.23007 5.58716 5.31171 10.7615L4.94805 11.4063C2.52291 15.7061 1.31034 17.856 2.40626 19.428C3.50217 21 6.21356 21 11.6363 21Z"/><path d="M12 8V13"/><path stroke-linejoin="round" d="M12 16H12.0001"/></g>`, // 警告（solar:danger-triangle-linear）
  'info': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 17V11"/><path stroke-linejoin="round" d="M12 8H12.0001"/></g>`, // 信息（solar:info-circle-linear）
  'x-circle': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M14.5 9.50002L12 12M12 12L9.5 14.5M12 12L9.49998 9.5M12 12L14.5 14.5"/></g>`, // 错误（solar:close-circle-linear）
  'eye': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><path d="M12 4C7.81811 4 4.97196 6.49956 3.27489 8.70433C2.42496 9.80853 2 10.3606 2 12C2 13.6394 2.42496 14.1915 3.27489 15.2957C4.97196 17.5004 7.81811 20 12 20C16.1819 20 19.028 17.5004 20.7251 15.2957C21.575 14.1915 22 13.6394 22 12C22 10.3606 21.575 9.80853 20.7251 8.70433C19.028 6.49956 16.1819 4 12 4Z"/><path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z"/></g>`, // 显示密码（solar:eye-linear）
  'eye-off': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M22 2L2 22"/><path d="M6.0017 17.9983C4.8851 17.1804 3.9806 16.2125 3.2749 15.2957L3.2748 15.2956C2.42497 14.1915 2 13.6393 2 12C2 10.3607 2.42497 9.80854 3.2748 8.70443L3.2749 8.7043C4.972 6.4996 7.8181 4 12 4C14.4428 4 16.4298 4.8529 17.9983 6.0017"/><path d="M19.8211 7.63452C20.1524 7.99102 20.4535 8.35142 20.7251 8.70432L20.7252 8.70445C21.575 9.80856 22 10.3607 22 12C22 13.6394 21.575 14.1915 20.7252 15.2956L20.7251 15.2957C19.028 17.5004 16.1819 20 12 20C10.5848 20 9.32255 19.7137 8.20605 19.2495"/><path d="M9.8787 14.1213C9.3358 13.5784 9 12.8284 9 12C9 10.3431 10.3431 9 12 9C12.8284 9 13.5784 9.3358 14.1213 9.8787"/></g>`, // 隐藏密码（solar:eye-off-linear）
  'upload': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><path stroke-linejoin="round" d="M15 6L12 3L9 6" /><path stroke-linejoin="round" d="M12 3L12 16" /><path d="M22 13V15C22 17.828 22 19.243 21.121 20.121C20.243 21 18.828 21 16 21H8C5.172 21 3.757 21 2.879 20.121C2 19.243 2 17.828 2 15V13" /></g>`, // 上传（solar:upload-square-linear）
  'file': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M14 2H7a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V8z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M8.5 13h7"/><path d="M8.5 17h4.5"/></g>`, // 通用文件（本库自绘文档轮廓，供文件列表非图片占位）
  'sun': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><circle cx="12" cy="12" r="6"/><path d="M12 2V3"/><path d="M12 21V22"/><path d="M22 12L21 12"/><path d="M3 12L2 12"/><path d="M19.0703 4.9292L18.6775 5.32204"/><path d="M5.32227 18.6782L4.92943 19.0711"/><path d="M19.0703 19.0708L18.6775 18.678"/><path d="M5.32227 5.32178L4.92943 4.92894"/></g>`, // 浅色模式（solar:sun-linear）
  'moon': `<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 22C17.5228 22 22 17.5228 22 12C22 11.5373 21.3065 11.4608 21.0672 11.8568C19.9289 13.7406 17.8615 15 15.5 15C11.9101 15 9 12.0899 9 8.5C9 6.13845 10.2594 4.07105 12.1432 2.93276C12.5392 2.69347 12.4627 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"/>`, // 深色模式（solar:moon-linear）
  'settings': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M12.0005 2C12.9324 2 13.3983 2 13.7658 2.15224C14.2559 2.35523 14.6452 2.74458 14.8482 3.23463C14.9409 3.45833 14.9772 3.71848 14.9914 4.09794C15.0122 4.65566 15.2982 5.17191 15.7816 5.45096C16.2649 5.73002 16.855 5.71959 17.3484 5.4588C17.6841 5.28136 17.9276 5.18269 18.1676 5.15109C18.6935 5.08185 19.2254 5.22436 19.6462 5.54727C19.9618 5.78945 20.1948 6.19297 20.6607 7C21.1267 7.80703 21.3596 8.21055 21.4116 8.60497C21.4808 9.13087 21.3383 9.66273 21.0154 10.0835C20.868 10.2757 20.6608 10.4371 20.3392 10.6392C19.8667 10.9361 19.5626 11.4418 19.5626 11.9999C19.5626 12.558 19.8666 13.0639 20.3392 13.3608C20.6607 13.5628 20.8679 13.7243 21.0153 13.9164C21.3382 14.3372 21.4807 14.8691 21.4115 15.395C21.3595 15.7894 21.1266 16.1929 20.6606 16.9999C20.1947 17.807 19.9617 18.2105 19.6461 18.4527C19.2253 18.7756 18.6934 18.9181 18.1675 18.8488C17.9275 18.8172 17.6841 18.7186 17.3484 18.5412C16.8549 18.2804 16.2648 18.2699 15.7815 18.549C15.2982 18.8281 15.0122 19.3443 14.9914 19.902C14.9772 20.2815 14.9409 20.5417 14.8482 20.7654C14.6452 21.2554 14.2559 21.6448 13.7658 21.8478C13.3983 22 12.9324 22 12.0005 22C11.0686 22 10.6027 22 10.2351 21.8478C9.74505 21.6448 9.35571 21.2554 9.15272 20.7654C9.06006 20.5417 9.0238 20.2815 9.0096 19.9021C8.98874 19.3443 8.70273 18.8281 8.21939 18.549C7.73605 18.27 7.14596 18.2804 6.65253 18.5412C6.31681 18.7186 6.07338 18.8173 5.83333 18.8489C5.30743 18.9181 4.77557 18.7756 4.35475 18.4527C4.03913 18.2106 3.80616 17.807 3.34022 17C2.87428 16.193 2.64131 15.7894 2.58938 15.395C2.52015 14.8691 2.66266 14.3373 2.98557 13.9165C3.13297 13.7244 3.34013 13.5629 3.66167 13.3608C4.13424 13.0639 4.43832 12.5581 4.43835 12C4.43838 11.4419 4.13429 10.936 3.66167 10.639C3.34019 10.437 3.13305 10.2756 2.98566 10.0835C2.66276 9.66266 2.52025 9.1308 2.58948 8.60491C2.64141 8.21048 2.87438 7.80697 3.34032 6.99993C3.80626 6.1929 4.03923 5.78938 4.35485 5.5472C4.77567 5.22429 5.30753 5.08178 5.83342 5.15102C6.07349 5.18262 6.31693 5.2813 6.65268 5.45876C7.14608 5.71954 7.73612 5.72996 8.21943 5.45093C8.70274 5.17189 8.98875 4.65568 9.0096 4.09799C9.02379 3.7185 9.06005 3.45834 9.15272 3.23463C9.35571 2.74458 9.74505 2.35523 10.2351 2.15224C10.6027 2 11.0686 2 12.0005 2Z"/></g>`, // 设置（solar:settings-linear）
  'play': `<path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" d="M8 5.2L18.6 12L8 18.8V5.2Z"/>`, // 播放（视频控制条，实心三角）
  'pause': `<g fill="currentColor"><rect x="7.5" y="5" width="3" height="14" rx="1.2"/><rect x="13.5" y="5" width="3" height="14" rx="1.2"/></g>`, // 暂停（视频控制条，双竖条）
  'replay': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M4 12a8 8 0 1 0 2.34-5.66L4 8.5"/><path d="M4 4v4.5h4.5"/></g>`, // 重播（逆时针圆弧箭头）
  'volume': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M4 9.5h3l4.5-4v13l-4.5-4H4v-5Z"/><path d="M15 9.2a4 4 0 0 1 0 5.6"/><path d="M17.6 6.6a7.6 7.6 0 0 1 0 10.8"/></g>`, // 音量（喇叭 + 声波）
  'volume-off': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M4 9.5h3l4.5-4v13l-4.5-4H4v-5Z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></g>`, // 静音（喇叭 + 叉号）
  'fullscreen': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M4 9V5h4"/><path d="M16 5h4v4"/><path d="M20 15v4h-4"/><path d="M8 19H4v-4"/></g>`, // 全屏（四角外扩）
  'fullscreen-exit': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M20 15h-5v5"/><path d="M4 15h5v5"/></g>`, // 退出全屏（四角内收）
  'picture-in-picture': `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12.5" y="12" width="6" height="4.5" rx="1" fill="currentColor" stroke="none"/></g>`, // 画中画（外框 + 右下角内窗）
};

/** 图标名联合类型 */
export type IconName = keyof typeof ICONS;

/** 取内部标记；未登记的名字返回空串（x-icon 保留结构但不显示图形） */
export function getIcon(name: string): string {
  return ICONS[name] ?? "";
}

export interface XuiGlobal {
  /**
   * 注册单个图标。svg 为 viewBox="0 0 24 24" 坐标系下的内部标记；
   * 自带 fill/stroke 时以自己的属性为准，未写则继承 x-icon 的描边默认值。
   */
  registerIcon(name: string, svg: string, force?: boolean): boolean;
  /** 批量注册；返回成功与跳过（同名且未 force）两组名字 */
  registerIcons(
    icons: Record<string, string>,
    force?: boolean,
  ): { registered: string[]; skipped: string[] };
  /** 名字是否已存在（内置或已注册） */
  hasIcon(name: string): boolean;
}

/** 合法图标名：字母/数字/下划线/短横线，避免与属性值和选择器产生歧义 */
const ICON_NAME_RE = /^[A-Za-z0-9_-]+$/;

export function registerIcon(name: string, svg: string, force = false): boolean {
  if (!ICON_NAME_RE.test(name)) {
    console.warn(`[xie-ui] 图标名不合法，已忽略：${name}`);
    return false;
  }
  if (ICONS[name] && !force) {
    console.warn(`[xie-ui] 图标「${name}」已存在，如需覆盖请传 force=true`);
    return false;
  }
  ICONS[name] = svg;
  repaintIcons(name);
  return true;
}

export function registerIcons(icons: Record<string, string>, force = false) {
  const registered: string[] = [];
  const skipped: string[] = [];
  for (const [name, svg] of Object.entries(icons)) {
    (registerIcon(name, svg, force) ? registered : skipped).push(name);
  }
  return { registered, skipped };
}

export function hasIcon(name: string): boolean {
  return !!ICONS[name];
}

/** 让页面上已渲染的同名实例立即取新内容（x-icon 的 updated 钩子会重注入 svg） */
function repaintIcons(name: string): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('x-icon').forEach((el) => {
    const icon = el as HTMLElement & { name?: string; requestUpdate?: () => void };
    if (icon.name === name) icon.requestUpdate?.();
  });
}
