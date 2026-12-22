/**
 * 分类入口 · 基础组件（basic）
 *
 * 运行时：只做「注册」——import 本模块即注入令牌并注册该分类所有组件，无运行时导出。
 * 类型层：通过 `export type` 把组件声明纳入类型图（编译期擦除，不产生运行时导出），
 *         使组件模块里的 `declare global`（HTMLElementTagNameMap 增强）随入口生效，
 *         从而 `document.querySelector('x-button')` 等自动有类型。
 *
 * 新增基础类组件时：在此 import 其注册模块，并 `export type` 其公开类型。
 */
import '../../tokens/index.js';
import '../../components/button/index.js';
import '../../components/icon/index.js';
import '../../components/text/index.js';
import '../../components/avatar/index.js';
import '../../components/badge/index.js';
import '../../components/status/index.js';
import '../../components/spinner/index.js';
import '../../components/progress/index.js';
import '../../components/radial-progress/index.js';
import '../../components/count-up/index.js';
import '../../components/tag/index.js';
import '../../components/chat-bubble/index.js';
import '../../components/timeline/index.js';
import '../../components/video/index.js';
import '../../components/logo/index.js';
import '../../components/theme/index.js';

export type {
  XButton,
  ButtonVariant,
  ButtonColor,
  ButtonSize,
} from '../../components/button/x-button.js';
export type { XIcon } from '../../components/icon/x-icon.js';
export type { IconName } from '../../components/icon/icons.js';
export type { XText, TextVariant } from '../../components/text/x-text.js';
export type { XAvatar, AvatarShape, AvatarColor } from '../../components/avatar/x-avatar.js';
export type {
  XBadge,
  BadgeColor,
  BadgePlacement,
  BadgeSize,
} from '../../components/badge/x-badge.js';
export type { XSpinner, SpinnerColor } from '../../components/spinner/x-spinner.js';
export type { XStatus, StatusColor, StatusSize } from '../../components/status/x-status.js';
export type { XProgress, ProgressColor } from '../../components/progress/x-progress.js';
export type { XRadialProgress, RadialProgressColor } from '../../components/radial-progress/x-radial-progress.js';
export type {
  XCountUp,
  CountUpEasing,
  CountUpTrigger,
} from '../../components/count-up/x-count-up.js';
export type {
  XTag,
  TagVariant,
  TagColor,
  TagSize,
} from '../../components/tag/x-tag.js';
export type {
  XChatBubble,
  BubbleSide,
  BubbleVariant,
  BubbleColor,
} from '../../components/chat-bubble/x-chat-bubble.js';
export type { XTimeline } from '../../components/timeline/x-timeline.js';
export type {
  XTimelineItem,
  TimelineColorRole,
  TimelineItemSide,
} from '../../components/timeline/x-timeline-item.js';
export type {
  XVideo,
  VideoSeekSource,
  VideoTimeDetail,
  VideoSeekDetail,
  VideoVolumeDetail,
  VideoRateDetail,
  VideoFullscreenDetail,
  VideoErrorDetail,
} from '../../components/video/x-video.js';
export type { XLogo } from '../../components/logo/x-logo.js';
export type {
  XThemePanel,
  ThemeMode,
  RadiusPreset,
  SizePreset,
  ShadowPreset,
} from '../../components/theme/x-theme-panel.js';
