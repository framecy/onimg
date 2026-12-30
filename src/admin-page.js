import { CLIENT_SHARED_JS } from './ui/client/shared.js';
import apertureCss from './ui/aperture.generated.js';

/* 手绘风空状态插画（Notion 风格简笔小人 + 空相框），单色中性，随主题切换 */
const EMPTY_ILLUS = `<svg class="mx-auto mb-4 block h-24 w-auto" viewBox="0 0 220 140" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M120 40 C 140 36, 158 38, 172 42 C 184 45, 189 53, 188 66 C 186 88, 187 108, 186 120 C 185 130, 178 135, 168 133 C 152 131, 136 132, 122 131 C 112 130, 108 124, 109 114 C 111 92, 110 66, 113 52 C 114 45, 114 41, 120 40 Z" stroke="var(--tx-3)" stroke-width="2"/>
  <path d="M150 84 C 156 84, 161 89, 161 95 C 161 101, 156 106, 150 106 C 144 106, 139 101, 139 95 C 139 89, 144 84, 150 84" stroke="var(--tx-3)" stroke-width="1.8"/>
  <path d="M150 76 C 149 71, 151 66, 150 62" stroke="var(--tx-3)" stroke-width="1.6"/>
  <path d="M160 80 C 165 79, 169 80, 172 78" stroke="var(--tx-3)" stroke-width="1.6"/>
  <path d="M138 112 C 146 104, 152 106, 158 112 C 163 106, 168 104, 172 110" stroke="var(--tx-3)" stroke-width="1.8"/>
  <path d="M60 51 C 63 51, 66 54, 66 58 C 66 62, 63 65, 60 65 C 57 65, 54 62, 54 58 C 54 54, 57 51, 60 51" stroke="var(--tx-2)" stroke-width="2"/>
  <path d="M60 65 C 60 72, 59 78, 57 84" stroke="var(--tx-2)" stroke-width="2"/>
  <path d="M60 71 C 53 70, 48 71, 45 74" stroke="var(--tx-2)" stroke-width="2"/>
  <path d="M60 71 C 66 70, 71 71, 74 74" stroke="var(--tx-2)" stroke-width="2"/>
  <path d="M57 84 C 55 90, 53 96, 50 100" stroke="var(--tx-2)" stroke-width="2"/>
  <path d="M57 84 C 59 90, 61 96, 64 100" stroke="var(--tx-2)" stroke-width="2"/>
  <path d="M40 102 C 52 99, 70 99, 82 102" stroke="var(--bd-2)" stroke-width="1.6"/>
  <path d="M40 40 C 41 36, 42 35, 46 34 C 42 33, 41 32, 40 28 C 39 32, 38 33, 34 34 C 38 35, 39 36, 40 40 Z" fill="var(--tx-3)"/>
  <path d="M198 34 C 199 30, 200 29, 204 28 C 200 27, 199 26, 198 22 C 197 26, 196 27, 192 28 C 196 29, 197 30, 198 34 Z" fill="var(--bd-2)"/>
</svg>`;

export function renderAdminPage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <script>(function(){try{var t=localStorage.getItem('onimg_theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();</script>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Onimg Admin</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
  <noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet"></noscript>
  <!-- Vditor CSS/JS CDN 按需注入（见 ensureApmVditor），编辑器首次打开时加载 -->
  <style>
    /* Aperture token（@theme）+ 别名桥 + Tailwind 工具类，由 build:css 生成 */
    ${apertureCss}
    html, body { overflow-x: hidden; max-width: 100%; }
    body { font-family: var(--font); background: var(--bg); color: var(--tx); min-height: 100vh; font-weight: 450; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }


    /* ── Toast ── */

    /* ── Admin page editor Vditor ── */
    #apmVditor {
      border-radius: var(--r-md);
      overflow: hidden;
      flex: 1 1 auto;
      min-height: 320px;
      border: 1px solid var(--bd);
      min-width: 0;
      max-width: 100%;
      display: flex;
      flex-direction: column;
      background: var(--bg-2);
    }
    #apmVditor .vditor {
      height: 100% !important;
      max-width: 100% !important;
      border: none !important;
      background: var(--bg-2) !important;
      display: flex !important;
      flex-direction: column !important;
    }
    #apmVditor .vditor-toolbar {
      flex-shrink: 0 !important;
      flex-wrap: wrap !important;
      overflow-x: auto;
      background: var(--bg-3) !important;
      border-bottom: 1px solid var(--bd) !important;
      position: sticky !important;
      top: 0 !important;
      z-index: 10 !important;
    }
    #apmVditor .vditor-content {
      flex: 1 1 auto !important;
      height: auto !important;
      min-height: 0 !important;
      overflow-y: auto !important;
      overscroll-behavior: contain;
      min-width: 0;
    }
    #apmVditor .vditor-ir,
    #apmVditor .vditor-sv,
    #apmVditor .vditor-wysiwyg {
      min-height: 100% !important;
    }
    #apmVditor .vditor-ir pre.vditor-reset,
    #apmVditor .vditor-sv pre.vditor-reset,
    #apmVditor .vditor-wysiwyg pre.vditor-reset {
      max-width: 100% !important;
      overflow-wrap: anywhere;
      word-break: break-word;
      color: var(--tx) !important;
      background: transparent !important;
      font-size: 14.5px !important;
      line-height: 1.75 !important;
      padding: 14px 16px !important;
    }
    #apmVditor .vditor-outline { display: none !important; }
    /* ── Login enhancements (keyframes kept, referenced via Tailwind arbitrary animate-[] values) ── */
    @keyframes loginSpin { to { transform: rotate(360deg); } }
    @keyframes loginShake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)} }

    /* ── Sidebar nav click feedback (keyframe kept, referenced via arbitrary animate-[] value) ── */
    @keyframes navRipple { to { transform: translate(-50%,-50%) scale(4); opacity: 0; } }

    /* ── 后台移动端（< 768px）：筛选条 / 批量条 ── */
    @media (max-width: 767px) {
      /* 搜索独占一行，其余筛选控件折行；自定义下拉不许撑破视口 */
      #gallerySearch, #trashSearch, #adminPageSearch, #auditActor { width: 100%; min-width: 0; }
      .toolbar { row-gap: 8px; }
      .toolbar .cs-wrap { min-width: 0; max-width: 100%; }
      .toolbar > select, .toolbar .cs-btn { max-width: 100%; }
      /* 批量条：固定在 5 Tab 之上（60 Tab + 12 间距 + 安全区），横向可滑 */
      #bulkBar.show,
      #adminPageBulkBar[style*="flex"] {
        position: fixed;
        left: 12px;
        right: 12px;
        bottom: calc(72px + env(safe-area-inset-bottom));
        z-index: 7;
        margin: 0;
        min-height: 56px;
        flex-wrap: nowrap;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        box-shadow: 0 8px 24px rgba(0, 0, 0, .28);
      }
      .settings-card { padding: 16px; }
    }
  </style>
</head>
<body>

<div class="hidden items-center gap-2 border-b border-amber-r bg-amber-g px-5 py-2 text-sm text-amber [&.show]:flex" id="expiryBanner">
  <svg class="h-4 w-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1.5 15 14H1L8 1.5z"/><line x1="8" y1="6" x2="8" y2="9.5"/><circle cx="8" cy="11.5" r=".2" fill="currentColor"/></svg>
  登录状态将在 <strong id="expiryCountdown"></strong> 后过期，建议重新登录以避免中断。
  <button class="ml-auto px-3 py-1 bg-none border border-amber-r text-amber rounded-xs cursor-pointer text-xs font-sans" onclick="triggerReLogin()">重新登录</button>
</div>
<div class="mob-header fixed inset-x-0 top-0 z-20 flex h-12 items-center gap-3 border-b border-bd bg-bg-2 px-4 md:hidden">
  <button class="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-bd bg-transparent text-tx-3 cursor-pointer transition hover:border-bd-2 hover:text-tx" id="sidebarToggle" aria-label="打开导航"><svg class="h-5 w-5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="2" y1="4" x2="14" y2="4"/><line x1="2" y1="8" x2="14" y2="8"/><line x1="2" y1="12" x2="14" y2="12"/></svg></button>
  <span class="text-md font-bold tracking-[-.01em]">Onimg Admin</span>
</div>
<div class="sidebar-mask fixed inset-0 z-[9] hidden bg-black/60 [&.show]:block" id="sidebarMask"></div>

<!-- Login -->
<div class="flex min-h-screen items-center justify-center bg-bg p-4 bg-[radial-gradient(ellipse_80%_50%_at_60%_20%,rgba(255,255,255,.025)_0%,transparent_60%)]" id="loginScreen">
  <div class="login-card relative w-full max-w-[380px] overflow-hidden rounded-lg border border-bd bg-bg-3 p-6 shadow md:p-10 before:absolute before:inset-x-0 before:top-0 before:h-px before:content-[''] before:bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,.08)_50%,transparent_100%)] [&.shake]:animate-[loginShake_.35s_ease]">
    <div class="mb-6 flex items-center gap-3">
      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-accent text-md font-extrabold text-tx-inv">OI</span>
      <div>
        <div class="text-xl font-extrabold leading-[1.15] tracking-[-.02em] text-tx">Onimg</div>
        <div class="mt-px text-2xs font-bold uppercase tracking-[.1em] text-tx-3">Admin Console</div>
      </div>
    </div>
    <div class="mb-8 text-sm text-tx-3">使用管理员账号登录后台</div>
    <div class="flex flex-col gap-2 mb-5"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">用户名</label><input class="h-9 w-full rounded-sm border border-bd bg-bg-2 px-3 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="loginUser" placeholder="admin" autocomplete="username"></div>
    <div class="flex flex-col gap-2 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">密码</label><div class="relative"><input class="h-9 w-full rounded-sm border border-bd bg-bg-2 px-3 pr-10 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="password" id="loginPass" placeholder="••••••••" autocomplete="current-password"><button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 flex h-4 w-4 items-center justify-center border-none bg-transparent p-0 text-tx-3 cursor-pointer transition hover:text-tx-2 max-md:right-0 max-md:h-11 max-md:w-11 [&_svg]:h-4 [&_svg]:w-4" id="loginPassToggle" title="显示/隐藏密码"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/></svg></button></div></div>
    <label class="mb-6 flex items-center gap-2 cursor-pointer select-none text-sm text-tx-2"><input class="h-4 w-4 cursor-pointer accent-tx" type="checkbox" id="loginRemember">记住我 30 天</label>
    <button class="btn-login w-full rounded-sm border-none bg-accent h-9 px-4 font-sans text-md font-bold text-tx-inv transition  hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none [&.loading]:pointer-events-none [&.loading]:before:content-[''] [&.loading]:before:inline-block [&.loading]:before:mr-2 [&.loading]:before:h-4 [&.loading]:before:w-4 [&.loading]:before:align-middle [&.loading]:before:rounded-full [&.loading]:before:border-2 [&.loading]:before:border-[var(--tx-inv)] [&.loading]:before:border-t-transparent [&.loading]:before:animate-[loginSpin_.6s_linear_infinite]" id="loginBtn">登录</button>
    <div class="mt-3 min-h-5 text-center text-xs text-red" id="loginErr"></div>
  </div>
</div>

<!-- App -->
<div class="hidden" id="adminApp">
  <div class="flex min-h-screen">

    <!-- Sidebar -->
    <aside class="fixed inset-y-0 left-0 z-10 flex w-60 shrink-0 -translate-x-60 flex-col border-r border-bd bg-bg-2 transition-transform duration-[.22s] ease-in-out md:translate-x-0 [&.open]:translate-x-0 [&.open]:z-[15]">
      <div class="flex items-center gap-2 border-b border-bd px-4 pt-4 pb-4">
        <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-bd-2 bg-gradient-to-br from-[#242836] to-[#14161d] text-sm font-extrabold tracking-[-.01em] text-white shadow-[0_3px_10px_rgba(0,0,0,.5)]">OI</div>
        <div class="flex flex-col gap-px">
          <div class="text-lg font-bold text-tx tracking-[-.015em]">Onimg</div>
          <div class="text-2xs font-semibold uppercase tracking-[.12em] text-tx-3">Admin Console</div>
        </div>
      </div>
      <div class="px-4 pt-4 pb-1 text-2xs font-bold uppercase tracking-[.12em] text-tx-3">Navigation</div>
      <nav class="flex flex-1 flex-col gap-px overflow-y-auto px-2 pt-1 pb-2">
        <button class="nav-item active relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="dashboard">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/><rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/></svg></span>
          概览
        </button>
        <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="images">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="14" height="14" rx="2.5"/><circle cx="5.5" cy="5.5" r="1.5"/><polyline points="1,12 5,8 8,11 11,8 15,12"/></svg></span>
          图库管理
        </button>
                <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="trash">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h12"/><path d="M5.5 4V2.5h5V4"/><path d="M3.5 4l.8 10h7.4l.8-10"/><line x1="6.5" y1="7.2" x2="6.5" y2="11.2"/><line x1="9.5" y1="7.2" x2="9.5" y2="11.2"/></svg></span>
          回收站
        </button>
<button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="users">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="5" r="3"/><path d="M1.5 15c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5"/></svg></span>
          用户管理
        </button>
        <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="pages">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 1h7l4 4v10H3V1z"/><polyline points="10,1 10,5 14,5"/><line x1="4" y1="8" x2="12" y2="8"/><line x1="4" y1="11" x2="9" y2="11"/></svg></span>
          页面管理
        </button>
        <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="protos">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2h12v5l-8 8H2V2z"/><line x1="5" y1="2" x2="5" y2="5"/><line x1="8" y1="2" x2="8" y2="4"/><line x1="11" y1="2" x2="11" y2="5"/><line x1="2" y1="5" x2="4" y2="5"/><line x1="2" y1="8" x2="3" y2="8"/><line x1="2" y1="11" x2="4" y2="11"/></svg></span>
          原型管理
        </button>
        <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="members">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="1,12 5,7 9,9 13,4"/><polyline points="10,4 13,4 13,7"/></svg></span>
          成员统计
        </button>
        <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="audit">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 1.5h7l3 3v10H3z"/><path d="M10 1.5v3h3"/><line x1="5.5" y1="8" x2="10.5" y2="8"/><line x1="5.5" y1="10.5" x2="10.5" y2="10.5"/></svg></span>
          审计日志
        </button>
        <button class="nav-item relative flex min-h-10 w-full items-center gap-2 overflow-hidden rounded-sm border-none bg-transparent px-3 py-2 text-left text-md font-semibold text-tx-2 transition hover:bg-bg-hover hover:text-tx active:scale-[.972] [&.active]:bg-bg-active [&.active]:text-tx [&.active]:font-bold [&.active_.nav-icon]:text-tx max-md:min-h-11" data-section="settings">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="2.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M12.95 3.05l-1.41 1.41M4.46 11.54l-1.41 1.41"/></svg></span>
          系统设置
        </button>
      </nav>
      <div class="border-t border-bd px-2 pt-1 pb-2">
        <a class="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-tx-3 no-underline transition hover:bg-bg-hover hover:text-tx-2 max-md:min-h-11" href="/">
          <span class="nav-icon flex h-4 w-4 shrink-0 items-center justify-center text-inherit [&_svg]:h-4 [&_svg]:w-4"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="10" y1="8" x2="2" y2="8"/><polyline points="5,5 2,8 5,11"/><line x1="7" y1="3" x2="14" y2="3"/><line x1="7" y1="13" x2="14" y2="13"/></svg></span>
          前台主页
        </a>
      </div>
      <div class="border-t border-bd px-2 py-2">
        <div class="flex items-center gap-2 rounded-md border border-bd bg-bg-3 px-3 py-2">
          <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-bd-2 bg-gradient-to-br from-[#2e2e2e] to-[#1e1e1e] text-sm font-bold text-white" id="avatarLetter">A</div>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-semibold text-tx-2" id="sidebarUsername">admin</div>
            <div class="mt-px text-2xs text-tx-3">Administrator</div>
          </div>
          <button class="shrink-0 cursor-pointer rounded-xs border border-bd bg-transparent px-2 py-1 font-sans text-xs text-tx-3 transition hover:border-[rgba(248,113,113,.35)] hover:bg-red-g hover:text-red" id="logoutBtn">退出</button>
        </div>
      </div>
      <div class="border-t border-bd px-2 pt-2 pb-3">
        <div class="theme-switch flex w-full items-stretch gap-1 rounded-sm border border-bd-2 bg-bg-2 p-1">
          <button class="theme-opt flex flex-1 cursor-pointer items-center justify-center rounded-sm border-none bg-transparent py-2 text-tx-3 transition [&.active]:bg-bg-5 [&.active]:text-tx hover:text-tx max-md:min-h-10" data-theme-val="system" title="跟随系统"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="2.5" width="13" height="9" rx="1"/><line x1="5.5" y1="13.5" x2="10.5" y2="13.5"/><line x1="8" y1="11.5" x2="8" y2="13.5"/></svg></button>
          <button class="theme-opt flex flex-1 cursor-pointer items-center justify-center rounded-sm border-none bg-transparent py-2 text-tx-3 transition [&.active]:bg-bg-5 [&.active]:text-tx hover:text-tx max-md:min-h-10" data-theme-val="light" title="浅色"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><line x1="8" y1="1" x2="8" y2="2.3"/><line x1="8" y1="13.7" x2="8" y2="15"/><line x1="1" y1="8" x2="2.3" y2="8"/><line x1="13.7" y1="8" x2="15" y2="8"/><line x1="3.05" y1="3.05" x2="3.96" y2="3.96"/><line x1="12.04" y1="12.04" x2="12.95" y2="12.95"/><line x1="3.05" y1="12.95" x2="3.96" y2="12.04"/><line x1="12.04" y1="3.96" x2="12.95" y2="3.05"/></svg></button>
          <button class="theme-opt flex flex-1 cursor-pointer items-center justify-center rounded-sm border-none bg-transparent py-2 text-tx-3 transition [&.active]:bg-bg-5 [&.active]:text-tx hover:text-tx max-md:min-h-10" data-theme-val="dark" title="暗色"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 9.5A6 6 0 1 1 6.5 2.5a5 5 0 0 0 7 7z"/></svg></button>
        </div>
      </div>
    </aside>

    <div class="flex-1 min-w-0 bg-bg ml-0 md:ml-60">

      <!-- ── Dashboard ── -->
      <div class="section active hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-dashboard">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">概览</div>
          <div class="text-sm font-medium text-tx-3">存储用量与访问统计</div>
        </div>
        <div class="stats-row grid grid-cols-2 gap-3 mb-6 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
          <div class="stat-card relative overflow-hidden rounded-md border border-bd bg-bg-3 shadow-none transition py-5 px-4 md:pt-6 md:px-5 md:pb-5 hover:border-bd-2 hover:bg-bg-4 "><svg class="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 opacity-[.09] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M2 17l6-6 4 4 3-3 7 7"/></svg><div class="mb-3 text-2xs font-bold uppercase tracking-[.12em] text-tx-2">图片总数</div><div class="min-w-0 truncate font-mono text-[30px] font-bold leading-none tracking-[-.04em] text-tx md:text-4xl" id="statImages">—</div><div class="mt-2 text-xs font-medium text-tx-2">张</div><div class="stat-spark mt-2 flex items-center gap-2 h-5" id="statImagesSpark"></div></div>
          <div class="stat-card relative overflow-hidden rounded-md border border-bd bg-bg-3 shadow-none transition py-5 px-4 md:pt-6 md:px-5 md:pb-5 hover:border-bd-2 hover:bg-bg-4 "><svg class="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 opacity-[.09] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/></svg><div class="mb-3 text-2xs font-bold uppercase tracking-[.12em] text-tx-2">存储用量</div><div class="min-w-0 truncate font-mono text-[30px] font-bold leading-none tracking-[-.04em] text-tx md:text-4xl" id="statSize">—</div><div class="mt-2 text-xs font-medium text-tx-2" id="statSizeUnit"></div><div class="stat-spark mt-2 flex items-center gap-2 h-5" id="statSizeSpark"></div></div>
          <div class="stat-card relative overflow-hidden rounded-md border border-bd bg-bg-3 shadow-none transition py-5 px-4 md:pt-6 md:px-5 md:pb-5 hover:border-bd-2 hover:bg-bg-4 "><svg class="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 opacity-[.09] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a5 5 0 0 1-1-9.9 6 6 0 0 1 11.3-2A5 5 0 0 1 18 18H7z"/></svg><div class="mb-3 text-2xs font-bold uppercase tracking-[.12em] text-tx-2">免费额度剩余</div><div class="min-w-0 truncate font-mono text-[30px] font-bold leading-none tracking-[-.04em] text-tx md:text-4xl" id="statFree">—</div><div class="mt-2 text-xs font-medium text-tx-2">GB / 10 GB</div><div class="stat-spark mt-2 flex items-center gap-2 h-5" id="statFreeSpark"></div></div>
          <div class="stat-card relative overflow-hidden rounded-md border border-bd bg-bg-3 shadow-none transition py-5 px-4 md:pt-6 md:px-5 md:pb-5 hover:border-bd-2 hover:bg-bg-4 "><svg class="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 opacity-[.09] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg><div class="mb-3 text-2xs font-bold uppercase tracking-[.12em] text-tx-2">图片访问次数</div><div class="min-w-0 truncate font-mono text-[30px] font-bold leading-none tracking-[-.04em] text-tx md:text-4xl" id="statViews">—</div><div class="mt-2 text-xs font-medium text-tx-2">次</div><div class="stat-spark mt-2 flex items-center gap-2 h-5" id="statViewsSpark"></div></div>
          <div class="stat-card relative overflow-hidden rounded-md border border-bd bg-bg-3 shadow-none transition py-5 px-4 md:pt-6 md:px-5 md:pb-5 hover:border-bd-2 hover:bg-bg-4 "><svg class="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 opacity-[.09] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h9l5 5v15H6V2z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="16" y2="17"/></svg><div class="mb-3 text-2xs font-bold uppercase tracking-[.12em] text-tx-2">托管页面数</div><div class="min-w-0 truncate font-mono text-[30px] font-bold leading-none tracking-[-.04em] text-tx md:text-4xl" id="statPages">—</div><div class="mt-2 text-xs font-medium text-tx-2">个</div><div class="stat-spark mt-2 flex items-center gap-2 h-5" id="statPagesSpark"></div></div>
          <div class="stat-card relative overflow-hidden rounded-md border border-bd bg-bg-3 shadow-none transition py-5 px-4 md:pt-6 md:px-5 md:pb-5 hover:border-bd-2 hover:bg-bg-4 "><svg class="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 opacity-[.09] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="2,18 9,10 13,14 22,4"/><polyline points="16,4 22,4 22,10"/></svg><div class="mb-3 text-2xs font-bold uppercase tracking-[.12em] text-tx-2">页面访问次数</div><div class="min-w-0 truncate font-mono text-[30px] font-bold leading-none tracking-[-.04em] text-tx md:text-4xl" id="statPageViews">—</div><div class="mt-2 text-xs font-medium text-tx-2">次</div><div class="stat-spark mt-2 flex items-center gap-2 h-5" id="statPageViewsSpark"></div></div>
        </div>

        <!-- CF 免费额度 -->
        <div class="mb-6 overflow-hidden rounded-md border border-bd bg-bg-3">
          <div class="flex items-center gap-2 border-b border-bd px-4 py-3">
            <h3 class="m-0 flex min-w-0 items-center gap-2 truncate text-md font-semibold text-tx"><svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a5 5 0 0 1-1-9.9 6 6 0 0 1 11.3-2A5 5 0 0 1 18 18H7z"/></svg>Cloudflare 免费额度</h3>
            <span class="max-sm:hidden rounded-xs border px-2 py-1 text-2xs font-semibold font-mono whitespace-nowrap" id="cfSourceBadge">加载中…</span>
            <button class="ml-auto inline-flex min-h-8 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-3 !py-1 !text-xs" onclick="loadCfQuota()"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.65 4.35A6 6 0 1 0 14 8"/><polyline points="13.5,1.5 13.5,4.5 10.5,4.5"/></svg>刷新</button>
          </div>

          <!-- Workers -->
          <div class="border-b border-bd px-4 py-3 last:border-b-0">
            <div class="mb-2 flex items-center gap-1 text-2xs font-bold uppercase tracking-[.12em] text-tx-3"><svg class="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13,2 4,14 11,14 10,22 20,9 13,9 13,2"/></svg>Workers 计算</div>
            <div class="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2">
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">请求次数（今日）</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3" id="cfReqMethod">1% 采样 × 100</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="cfReqVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">上限 <strong>10 万次</strong> / 天</div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="cfReqBar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="cfReqPct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="cfReqLeft">—</span></span>
                </div>
              </div>
            </div>
          </div>

          <!-- R2 Storage -->
          <div class="border-b border-bd px-4 py-3 last:border-b-0">
            <div class="mb-2 flex items-center gap-1 text-2xs font-bold uppercase tracking-[.12em] text-tx-3"><svg class="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/></svg>R2 对象存储</div>
            <div class="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2">
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">存储用量</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3">精确实时</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="cfStorageVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">上限 <strong>10 GB</strong></div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="cfStorageBar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="cfStoragePct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="cfStorageLeft">—</span></span>
                </div>
              </div>
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">A 类操作（本月）</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3">实时追踪</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="cfR2AVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">上限 <strong>100 万次</strong> / 月</div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="cfR2ABar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="cfR2APct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="cfR2ALeft">—</span></span>
                </div>
              </div>
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">B 类操作（本月）</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3">部分追踪</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="cfR2BVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">上限 <strong>1000 万次</strong> / 月</div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="cfR2BBar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="cfR2BPct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="cfR2BLeft">—</span></span>
                </div>
              </div>
            </div>
          </div>

          <!-- D1（元数据的真实存储与额度） -->
          <div class="border-b border-bd px-4 py-3 last:border-b-0">
            <div class="mb-2 flex items-center gap-1 text-2xs font-bold uppercase tracking-[.12em] text-tx-3">
              <svg class="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>D1 数据库（元数据存储，行读取/写入按天计费）
              <button class="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-xs border border-bd bg-bg-4 px-2 py-px font-mono text-2xs font-normal normal-case tracking-normal text-tx-3 transition hover:border-bd-2 hover:text-tx" onclick="loadD1Stats()" title="重新扫描库规模与用量">
                <svg class="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.65 4.35A6 6 0 1 0 14 8"/><polyline points="13.5,1.5 13.5,4.5 10.5,4.5"/></svg>重新统计
              </button>
            </div>
            <div class="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2">
              <!-- 行读取 -->
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">行读取（本日）</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3" id="d1ReadMethod">官方口径</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="d1ReadVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">日限 <strong>500 万行</strong>　本月 <span class="text-tx-2" id="d1ReadMonth">—</span></div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="d1ReadBar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="d1ReadPct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="d1ReadLeft">—</span></span>
                </div>
              </div>

              <!-- 行写入 -->
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">行写入（本日）</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3" id="d1WriteMethod">官方口径</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="d1WriteVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">日限 <strong>10 万行</strong>　本月 <span class="text-tx-2" id="d1WriteMonth">—</span></div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="d1WriteBar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="d1WritePct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="d1WriteLeft">—</span></span>
                </div>
              </div>

              <!-- 元数据条目 -->
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">元数据条目</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3" id="d1RowsMethod">实时扫描</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="d1RowsVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">平均每行 <span class="text-tx-2" id="d1RowAvg">—</span></div>
                <!-- 条目数没有「上限」这个概念，不画进度条，换成构成说明 -->
                <div class="h-1 rounded-sm bg-bd overflow-hidden" aria-hidden="true"></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="d1RowsPct">全部元数据行</span>
                  <span class="text-2xs text-tx-3" id="d1RowsHint">无固定上限</span>
                </div>
              </div>

              <!-- 存储占用 -->
              <div class="rounded-sm border border-bd bg-bg-2 px-3 py-3">
                <div class="mb-1 flex items-start justify-between gap-2">
                  <span class="text-xs font-medium leading-[1.3] text-tx-2">存储占用</span>
                  <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3" id="d1SizeMethod">实时扫描</span>
                </div>
                <div class="mb-1 font-mono text-3xl font-bold leading-none text-tx" id="d1SizeVal">—</div>
                <div class="mb-1 text-2xs text-tx-3 [&_strong]:text-tx-2">上限 <strong>500 MB</strong>（免费版单库）</div>
                <div class="h-1 rounded-sm bg-bd overflow-hidden"><div class="cf-fill h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red" id="d1SizeBar" style="width:0%"></div></div>
                <div class="flex justify-between mt-1">
                  <span class="text-2xs text-tx-3" id="d1SizePct">0%</span>
                  <span class="text-2xs text-tx-3">剩余 <span id="d1SizeLeft">—</span></span>
                </div>
              </div>

            </div>

            <!-- 按前缀分布 -->
            <div class="mt-2 rounded-sm border border-bd bg-bg-2 px-3 py-3">
              <div class="mb-2 flex items-center gap-2">
                <span class="text-xs font-medium leading-[1.3] text-tx-2">条目构成</span>
                <span class="mt-px shrink-0 whitespace-nowrap rounded-xs border border-bd bg-bg-5 px-1 py-px font-mono text-2xs text-tx-3">按数量</span>
                <span class="ml-auto text-2xs text-tx-3" id="d1DistHint">—</span>
              </div>
              <div class="flex h-2 w-full gap-px overflow-hidden rounded-xs bg-bd" id="d1DistBar">
                <div class="h-full bg-tx-3/20" style="width:100%"></div>
              </div>
              <div class="mt-2 flex flex-wrap gap-x-4 gap-y-2" id="d1DistLegend">
                <span class="text-2xs text-tx-3">加载中…</span>
              </div>
            </div>

            <!-- 30 天用量趋势 -->
            <div class="mt-2 rounded-sm border border-bd bg-bg-2 px-3 py-3">
              <div class="mb-1 flex items-center gap-2">
                <span class="text-xs font-medium leading-[1.3] text-tx-2">近 30 天用量</span>
                <span class="ml-auto inline-flex items-center gap-3 text-2xs text-tx-3">
                  <span class="inline-flex items-center gap-2"><i class="h-1 w-3 shrink-0 rounded-xs bg-brand"></i>行写入</span>
                  <span class="inline-flex items-center gap-2"><i class="h-0 w-3 shrink-0 border-t border-dashed border-tx-3"></i>行读取</span>
                </span>
              </div>
              <div class="h-22 w-full" id="d1Trend"></div>
              <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-2xs text-tx-3" id="d1TrendFoot">
                <span>数据积累中</span>
              </div>
            </div>

            <!-- 活跃度 / 状态 -->
            <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-2xs leading-[1.6] text-tx-3" id="d1Foot">
              <span>最近写入 <span class="text-tx-2" id="d1LastWrite">—</span></span>
              <span>最早元数据 <span class="text-tx-2" id="d1FirstWrite">—</span></span>
              <span>生成时间 <span class="text-tx-2" id="d1GeneratedAt">—</span></span>
            </div>

            <div class="mt-2 px-3 py-2 bg-amber-g border border-amber-r rounded-sm text-xs text-tx-2 leading-[1.6] hidden" id="d1Notice"></div>

            <div class="mt-2 text-2xs leading-[1.6] text-tx-3 pt-2 border-t border-bd">
              <span class="inline-block align-top">行读取 / 行写入为 D1 官方计费口径。配置了 <code class="bg-bg px-1 rounded font-mono text-2xs text-tx-2">CF_API_TOKEN</code> 与 <code class="bg-bg px-1 rounded font-mono text-2xs text-tx-2">CF_D1_DB_ID</code> 时取 CF Analytics 的精确日用量，否则显示本站自追踪的同一口径计数；两者都按 UTC 归日（北京时间 08:00 换日）。</span>
            </div>
          </div>
        </div>

        <!-- hidden R2 DOM nodes kept for JS compatibility -->
        <div style="display:none">
          <span id="r2Storage"></span><span id="r2Objects"></span><span id="r2Writes"></span>
          <span id="r2Reads"></span><span id="r2FreeGb"></span><span id="r2Members"></span>
          <span id="r2FreeBar"></span><span id="r2DonutArc"></span><span id="r2DonutLabel"></span>
        </div>

        <!-- ── 访问统计 Tabs ── -->
        <div class="dash-tabs-panel mt-6 overflow-hidden rounded-md border border-bd bg-bg-3">
          <div class="dash-tabs-hd flex items-stretch overflow-x-auto border-b border-bd-2 bg-bg-2 px-3 max-md:gap-2">
            <div class="dash-tabs-nav flex items-stretch">
              <button class="dash-tab active relative flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent bg-transparent px-4 py-3 -mb-px font-sans text-sm font-semibold text-tx-2 cursor-pointer transition hover:bg-white/[.035] hover:text-tx [&.active]:border-b-tx [&.active]:text-tx [&.active]:font-bold [&.active_.dash-tab-count]:bg-white/[.12] [&.active_.dash-tab-count]:text-tx [&.active_.dash-tab-count]:border-bd-2" data-dash-tab="images">
                <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M2 17l6-6 4 4 3-3 7 7"/></svg>图片 <span class="dash-tab-count rounded-xs border border-bd bg-bg-5 px-2 py-1 font-mono text-2xs font-bold leading-[1.5] text-tx-2 transition" id="dashImgCount">—</span>
              </button>
              <button class="dash-tab relative flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent bg-transparent px-4 py-3 -mb-px font-sans text-sm font-semibold text-tx-2 cursor-pointer transition hover:bg-white/[.035] hover:text-tx [&.active]:border-b-tx [&.active]:text-tx [&.active]:font-bold [&.active_.dash-tab-count]:bg-white/[.12] [&.active_.dash-tab-count]:text-tx [&.active_.dash-tab-count]:border-bd-2" data-dash-tab="pages">
                <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h9l5 5v15H6V2z"/><path d="M15 2v5h5"/><line x1="9" y1="13" x2="16" y2="13"/><line x1="9" y1="17" x2="16" y2="17"/></svg>页面 <span class="dash-tab-count rounded-xs border border-bd bg-bg-5 px-2 py-1 font-mono text-2xs font-bold leading-[1.5] text-tx-2 transition" id="dashPgCount">—</span>
              </button>
              <button class="dash-tab relative flex items-center gap-2 whitespace-nowrap border-b-2 border-transparent bg-transparent px-4 py-3 -mb-px font-sans text-sm font-semibold text-tx-2 cursor-pointer transition hover:bg-white/[.035] hover:text-tx [&.active]:border-b-tx [&.active]:text-tx [&.active]:font-bold [&.active_.dash-tab-count]:bg-white/[.12] [&.active_.dash-tab-count]:text-tx [&.active_.dash-tab-count]:border-bd-2" data-dash-tab="protos">
                <svg class="h-4 w-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2h12v5l-8 8H2V2z"/><line x1="5" y1="2" x2="5" y2="5"/><line x1="8" y1="2" x2="8" y2="4"/><line x1="11" y1="2" x2="11" y2="5"/></svg>原型 <span class="dash-tab-count rounded-xs border border-bd bg-bg-5 px-2 py-1 font-mono text-2xs font-bold leading-[1.5] text-tx-2 transition" id="dashProtoCount">—</span>
              </button>
            </div>
            <span class="dash-tab-hint ml-auto self-center pr-1 text-2xs font-medium text-tx-2">Top 10 · 按访问量排序</span>
          </div>

          <!-- 列宽必须用 table-fixed 定：auto 布局下 Chrome 会忽略 <td> 上的
               max-width / overflow / text-overflow（单元格不是块级容器），文件名一长
               就把「类型 / 总访问 / 最后访问 / 详情」一路往右挤，看着像错位。
               table-fixed 之后只有「文件名 / 标题 / 名称」那一列吃剩余宽度，
               其余列按下面 th 上写死的宽度紧凑排列。文件名在列内用 .truncate 截断。 -->
          <div class="dash-tab-pane active hidden [&.active]:block" id="dashTabImages">
            <div class="table-wrap hidden overflow-x-auto rounded-md border border-bd bg-bg-3 !rounded-none !border-none md:block">
              <table class="data-table w-full table-fixed border-collapse max-md:min-w-[560px] text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.11em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
                <thead><tr><th class="w-[64px]">图片</th><th>文件名</th><th class="w-[88px]">类型</th><th class="w-[96px]">总访问</th><th class="w-[120px]">最后访问</th><th class="w-[88px]">操作</th></tr></thead>
                <tbody id="topImagesBody"><tr><td colspan="6" class="text-center text-tx-3 p-8">加载中…</td></tr></tbody>
              </table>
            </div>
            <div class="flex flex-col gap-2 p-3 md:hidden" id="topImagesCards"></div>
          </div>

          <div class="dash-tab-pane hidden [&.active]:block" id="dashTabPages">
            <div class="table-wrap hidden overflow-x-auto rounded-md border border-bd bg-bg-3 !rounded-none !border-none md:block">
              <table class="data-table w-full table-fixed border-collapse max-md:min-w-[560px] text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.11em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
                <thead><tr><th>标题 / Slug</th><th class="w-[88px]">类型</th><th class="w-[96px]">总访问</th><th class="w-[120px]">最后访问</th><th class="w-[88px]">操作</th></tr></thead>
                <tbody id="topPagesBody"><tr><td colspan="5" class="text-center text-tx-3 p-8">加载中…</td></tr></tbody>
              </table>
            </div>
            <div class="flex flex-col gap-2 p-3 md:hidden" id="topPagesCards"></div>
          </div>

          <div class="dash-tab-pane hidden [&.active]:block" id="dashTabProtos">
            <div class="table-wrap hidden overflow-x-auto rounded-md border border-bd bg-bg-3 !rounded-none !border-none md:block">
              <table class="data-table w-full table-fixed border-collapse max-md:min-w-[560px] text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.11em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
                <thead><tr><th>名称</th><th class="w-[88px]">类型</th><th class="w-[120px]">作者</th><th class="w-[96px]">总访问</th><th class="w-[120px]">最后访问</th><th class="w-[216px]">操作</th></tr></thead>
                <tbody id="topProtosBody"><tr><td colspan="6" class="text-center text-tx-3 p-8">加载中…</td></tr></tbody>
              </table>
            </div>
            <div class="flex flex-col gap-2 p-3 md:hidden" id="topProtosCards"></div>
          </div>
        </div>
      </div>

      <!-- ── Images ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-images">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">图库管理</div>
          <div class="text-sm font-medium text-tx-3">查看、删除图片及访问统计</div>
        </div>
        <h3 class="mb-3 text-sm font-semibold text-tx-2">所有图片</h3>
        <div class="toolbar flex flex-wrap items-center gap-2 mb-3">
          <input class="w-60 rounded-sm border border-bd bg-bg-3 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" id="gallerySearch" type="text" placeholder="搜索文件名 / 标签 / 用户">
          <select class="cursor-pointer rounded-sm border border-bd bg-bg-3 px-2 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus [&_option]:bg-bg-3 [&_option]:text-tx" id="gallerySort">
            <option value="uploaded:desc">最新上传</option>
            <option value="uploaded:asc">最早上传</option>
            <option value="size:desc">文件最大</option>
            <option value="size:asc">文件最小</option>
            <option value="name:asc">名称 A→Z</option>
            <option value="name:desc">名称 Z→A</option>
            <option value="views:desc">访问最多</option>
          </select>
          <span class="text-xs text-tx-3" id="galleryHint"></span>
          <div class="flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="selectAllBtn">全选</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="refreshGallery"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.65 4.35A6 6 0 1 0 14 8"/><polyline points="13.5,1.5 13.5,4.5 10.5,4.5"/></svg>刷新</button>
        </div>
        <div class="bulk-bar hidden flex-wrap items-center gap-2 mb-3 rounded-md border border-bd-2 bg-bg-3 px-3 py-2 text-sm text-tx-2 [&.show]:flex" id="bulkBar">
          <span id="bulkCount"></span>
          <div class="flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="bulkCopyBtn">批量复制</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-red-r bg-red-g px-3 py-2 text-sm font-semibold leading-tight text-red transition hover:bg-red-r" id="bulkDeleteBtn">批量删除</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="clearSelectBtn">取消</button>
        </div>
        <div class="overflow-hidden rounded-md border border-bd bg-bg-3">
          <div class="gallery-grid grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-3 md:gap-4 p-3" id="galleryGrid"></div>
          <div class="py-16 text-center text-md text-tx-3" id="galleryEmpty" style="display:none">${EMPTY_ILLUS}暂无图片</div>
          <div class="mt-6 flex justify-center pb-3" id="loadMoreWrap" style="display:none">
            <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="loadMoreBtn">加载更多</button>
          </div>
        </div>
      </div>

      <!-- ── Trash ── -->
      <!-- 回收站（管理端视角：所有用户）。数据走用户端同一套 /api/trash，
           后端已认 admin token 并按角色决定范围（trash.js 的 resolveActor），
           所以这里不再复制一份接口，只是换了个管理视图。 -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-trash">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">回收站</div>
          <div class="text-sm font-medium text-tx-3">删除的图片与原型保留 30 天，可按用户查看、恢复或彻底删除</div>
        </div>
        <div class="toolbar flex flex-wrap items-center gap-2 mb-3">
          <input class="w-60 rounded-sm border border-bd bg-bg-3 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" id="trashSearch" type="text" placeholder="搜索文件名 / 标题 / 用户">
          <select class="cursor-pointer rounded-sm border border-bd bg-bg-3 px-2 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus [&_option]:bg-bg-3 [&_option]:text-tx" id="trashOwner"><option value="">全部用户</option></select>
          <select class="cursor-pointer rounded-sm border border-bd bg-bg-3 px-2 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus [&_option]:bg-bg-3 [&_option]:text-tx" id="trashType">
            <option value="">全部类型</option>
            <option value="image">图片</option>
            <option value="proto">原型</option>
          </select>
          <div class="flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="trashRefresh"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.65 4.35A6 6 0 1 0 14 8"/><polyline points="13.5,1.5 13.5,4.5 10.5,4.5"/></svg>刷新</button>
        </div>
        <div class="mb-2 text-xs text-tx-3" id="trashSummary"></div>
        <div class="hidden overflow-hidden rounded-md border border-bd bg-bg-3 md:block">
          <div class="p-12 text-center text-md text-tx-3" id="trashEmpty">加载中…</div>
          <div id="trashGroups"></div>
        </div>
        <div class="flex flex-col gap-3 md:hidden" id="trashCards"></div>
      </div>

      <!-- ── Users ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-users">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">用户管理</div>
          <div class="text-sm font-medium text-tx-3">创建账号并设置上传权限</div>
        </div>
        <h3 class="mb-3 text-sm font-semibold text-tx-2">所有账号</h3>
        <div class="toolbar flex flex-wrap items-center gap-2 mb-3">
          <div class="min-w-[20px] flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="createUserBtn">+ 新建用户</button>
        </div>
        <div class="hidden overflow-auto rounded-md border border-bd bg-bg-3 md:block">
          <table class="data-table w-full border-collapse text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.11em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
            <thead><tr><th>用户名</th><th>权限</th><th>上传统计</th><th>限制</th><th>登录状态</th><th>操作</th></tr></thead>
            <tbody id="usersBody"><tr><td colspan="6" class="text-center text-tx-3 p-6">加载中…</td></tr></tbody>
          </table>
        </div>
        <div class="flex flex-col gap-2 md:hidden" id="usersCards"></div>
      </div>

      <!-- ── Pages ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-pages">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">页面管理</div>
          <div class="text-sm font-medium text-tx-3">托管的 MD / HTML 文档</div>
        </div>
        <h3 class="mb-3 text-sm font-semibold text-tx-2">所有页面</h3>
        <div class="toolbar flex flex-wrap items-center gap-2 mb-3">
          <input class="w-60 rounded-sm border border-bd bg-bg-3 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" id="adminPageSearch" type="text" placeholder="搜索标题/slug/作者…">
          <div class="inline-flex items-center gap-1">
            <select class="max-w-[140px] cursor-pointer rounded-sm border border-bd bg-bg-3 px-2 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus [&_option]:bg-bg-3 [&_option]:text-tx ml-2" id="adminPageProjFilter"><option value="all">全部项目</option></select>
            <span class="inline-flex items-center gap-1" id="adminProjActions"></span>
          </div>
          <div class="inline-flex items-center gap-1">
            <select class="max-w-[140px] cursor-pointer rounded-sm border border-bd bg-bg-3 px-2 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus [&_option]:bg-bg-3 [&_option]:text-tx ml-1" id="adminPageGrpFilter"><option value="all">全部分组</option></select>
            <span class="inline-flex items-center gap-1" id="adminGrpActions"></span>
          </div>
          <select class="max-w-[140px] cursor-pointer rounded-sm border border-bd bg-bg-3 px-2 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus [&_option]:bg-bg-3 [&_option]:text-tx ml-1" id="adminPageTypeFilter"><option value="all">全部类型</option><option value="markdown">Markdown</option><option value="html">HTML</option></select>
          <div class="min-w-[20px] flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !text-sm" id="pageSelectToggle">选择</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !text-sm" id="adminImportBtn">导入</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !text-sm" id="adminNewProjectBtn">+ 新建项目</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !text-sm" id="adminNewGroupBtn">+ 新建分组</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="adminNewPageBtn">+ 新建页面</button>
        </div>
        <div class="pg-bulk-bar hidden flex-wrap items-center gap-2 mb-3 rounded-md border border-bd-2 bg-bg-3 px-3 py-2 text-sm text-tx-2" id="adminPageBulkBar">
          <span class="font-mono text-sm text-tx-3" id="adminPageSelCount">已选 0</span>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-red-r bg-red-g px-3 py-2 text-sm font-semibold leading-tight text-red transition hover:bg-red-r !px-3 !py-1 !text-sm" id="adminPageBulkDelete">批量删除</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-3 !py-1 !text-sm" id="adminPageBulkMove">更改项目/分组</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-3 !py-1 !text-sm" id="adminPageBulkPublic">设为公开</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-3 !py-1 !text-sm" id="adminPageBulkPrivate">设为私密</button>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-3 !py-1 !text-sm" id="adminPageCancelSel">取消</button>
        </div>
        <div class="pg-reorder-hint mb-2 text-xs text-tx-3" id="adminPageReorderHint">拖动 <span class="text-tx-2">⠿</span> 手柄排序，拖到不同项目/分组行可移动页面</div>
        <div class="table-wrap hidden overflow-x-auto rounded-md border border-bd bg-bg-3 md:block">
          <table class="data-table w-full border-collapse text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.1em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
            <thead><tr>
              <th class="pg-drag-col hidden w-[28px] text-center [&.scoped]:table-cell" id="pgDragHead"></th>
              <th class="pg-check-col hidden w-9 text-center [&.selecting]:table-cell" id="pgCheckHead"><input type="checkbox" class="h-4 w-4 cursor-pointer accent-tx-2" id="adminPageSelectAll"></th>
              <th class="w-[26%] cursor-pointer select-none hover:text-tx-2" onclick="adminPageSort('title')">标题 / Slug</th>
              <th class="w-[48px] cursor-pointer select-none hover:text-tx-2" onclick="adminPageSort('type')">类型</th>
              <th class="w-[64px] cursor-pointer select-none hover:text-tx-2" onclick="adminPageSort('owner')">作者</th>
              <th class="w-[80px]">项目</th><th class="w-[80px]">分组</th>
              <th class="w-[44px] cursor-pointer select-none hover:text-tx-2" onclick="adminPageSort('status')">状态</th>
              <th class="w-[64px] cursor-pointer select-none hover:text-tx-2" onclick="adminPageSort('updated')">更新</th>
              <th class="w-[1%] whitespace-nowrap"></th>
            </tr></thead>
            <tbody id="adminPagesBody"><tr><td colspan="10" class="text-center text-tx-3 p-6">加载中…</td></tr></tbody>
          </table>
        </div>
        <div class="flex flex-col gap-2 md:hidden" id="adminPagesCards"></div>
      </div>

      <!-- ── Protos ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-protos">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">原型管理</div>
          <div class="text-sm font-medium text-tx-3">AxureRP / HTML 原型文件托管</div>
        </div>

        <!-- 原型管理：后台仅作管理（列表 / 删除 / 改元信息），上传走用户端 -->

        <h3 class="mb-3 text-sm font-semibold text-tx-2">所有原型</h3>
        <div class="toolbar flex flex-wrap items-center gap-2 mb-3">
          <div class="min-w-[20px] flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="refreshAdminProtos"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.65 4.35A6 6 0 1 0 14 8"/><polyline points="13.5,1.5 13.5,4.5 10.5,4.5"/></svg>刷新</button>
        </div>
        <div class="table-wrap hidden overflow-x-auto rounded-md border border-bd bg-bg-3 md:block">
          <table class="data-table w-full border-collapse text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.11em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
            <thead><tr><th>名称</th><th>作者</th><th>文件数</th><th>大小</th><th>密码</th><th>版本</th><th>访问</th><th>上传时间</th><th>更新时间</th><th></th></tr></thead>
            <tbody id="adminProtosBody"><tr><td colspan="10" class="text-center text-tx-3 p-6">加载中…</td></tr></tbody>
          </table>
        </div>
        <div class="flex flex-col gap-2 md:hidden" id="adminProtosCards"></div>
        <div class="py-16 text-center text-md text-tx-3" id="adminProtosEmpty" style="display:none">${EMPTY_ILLUS}暂无原型</div>
      </div>

      <!-- ── Members ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-members">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">成员统计</div>
          <div class="text-sm font-medium text-tx-3">成员账号的详细上传与配额数据</div>
        </div>
        <div class="mb-summary grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2 mb-4">
          <div class="rounded-md border border-bd bg-bg-3 p-3"><div class="mb-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">注册成员</div><div class="font-mono text-3xl font-bold leading-none text-tx" id="mbTotal">—</div></div>
          <div class="rounded-md border border-bd bg-bg-3 p-3"><div class="mb-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">今日活跃</div><div class="font-mono text-3xl font-bold leading-none text-tx" id="mbActive">—</div></div>
          <div class="rounded-md border border-bd bg-bg-3 p-3"><div class="mb-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">今日上传合计</div><div class="font-mono text-3xl font-bold leading-none text-tx" id="mbSumToday">—</div></div>
          <div class="rounded-md border border-bd bg-bg-3 p-3"><div class="mb-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">总上传合计</div><div class="font-mono text-3xl font-bold leading-none text-tx" id="mbSumTotal">—</div></div>
        </div>
        <h3 class="mb-3 text-sm font-semibold text-tx-2">成员列表</h3>
        <div class="toolbar flex flex-wrap items-center gap-2 mb-3">
          <div class="min-w-[20px] flex-1"></div>
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" onclick="loadMemberStats()"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.65 4.35A6 6 0 1 0 14 8"/><polyline points="13.5,1.5 13.5,4.5 10.5,4.5"/></svg>刷新</button>
        </div>
        <div class="table-wrap hidden overflow-x-auto rounded-md border border-bd bg-bg-3 md:block">
          <table class="data-table w-full border-collapse text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-bd-2 [&_th]:bg-bg-2 [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-left [&_th]:text-2xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[.11em] [&_th]:text-tx-2 [&_td]:border-b [&_td]:border-bd [&_td]:px-3 [&_td]:py-2 [&_td]:align-middle [&_td]:text-tx [&_tr:last-child_td]:border-b-0 [&_tbody_tr:hover_td]:bg-bg-hover">
            <thead><tr>
              <th class="cursor-pointer select-none hover:text-tx-2" onclick="memberSort('name')">用户名</th>
              <th>状态</th>
              <th class="cursor-pointer select-none hover:text-tx-2" onclick="memberSort('today')">今日上传 / 日限</th>
              <th class="cursor-pointer select-none hover:text-tx-2" onclick="memberSort('total')">累计上传 / 总限</th>
              <th class="cursor-pointer select-none hover:text-tx-2 text-center" onclick="memberSort('pages')">页面数</th>
              <th>权限</th>
              <th class="cursor-pointer select-none hover:text-tx-2" onclick="memberSort('created')">注册时间</th>
            </tr></thead>
            <tbody id="memberTableBody"><tr><td colspan="7" class="text-center text-tx-3 p-8">加载中…</td></tr></tbody>
          </table>
        </div>
        <div class="flex flex-col gap-2 md:hidden" id="memberCards"></div>
      </div>

      <!-- ── Audit Log ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-audit">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">审计日志</div>
          <div class="text-sm font-medium text-tx-3">登录、删除、用户与配置变更等敏感操作记录（保留 92 天）</div>
        </div>

        <!-- 筛选条 -->
        <div class="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-bd bg-bg-3 px-4 py-3">
          <label class="text-sm font-semibold text-tx-2">时间范围</label>
          <select class="rounded-sm border border-bd bg-bg-2 px-3 py-2 text-sm text-tx outline-none transition focus:border-bd-focus" id="auditDays">
            <option value="1">今天</option>
            <option value="7" selected>最近 7 天</option>
            <option value="30">最近 30 天</option>
            <option value="31">最近 31 天</option>
          </select>

          <label class="ml-2 text-sm font-semibold text-tx-2">操作类型</label>
          <select class="rounded-sm border border-bd bg-bg-2 px-3 py-2 text-sm text-tx outline-none transition focus:border-bd-focus" id="auditAction">
            <option value="">全部</option>
          </select>

          <label class="ml-2 text-sm font-semibold text-tx-2">操作者</label>
          <input class="w-[140px] rounded-sm border border-bd bg-bg-2 px-3 py-2 text-sm text-tx outline-none transition focus:border-bd-focus" type="text" id="auditActor" placeholder="用户名">

          <button class="rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="auditRefresh">刷新</button>
          <div class="flex-1"></div>
          <span class="font-mono text-xs text-tx-3" id="auditSummary"></span>
        </div>

        <!-- 列表 -->
        <div class="hidden overflow-hidden rounded-md border border-bd bg-bg-3 md:block">
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-bd bg-bg-4">
                  <th class="whitespace-nowrap px-4 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">时间</th>
                  <th class="whitespace-nowrap px-4 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">操作</th>
                  <th class="whitespace-nowrap px-4 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">操作者</th>
                  <th class="whitespace-nowrap px-4 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">对象</th>
                  <th class="whitespace-nowrap px-4 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">状态</th>
                  <th class="whitespace-nowrap px-4 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">来源 IP</th>
                </tr>
              </thead>
              <tbody id="auditBody">
                <tr><td colspan="6" class="p-8 text-center text-tx-3">加载中…</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="flex flex-col gap-2 md:hidden" id="auditCards"></div>

        <div class="mt-3 text-xs text-tx-3" id="auditHint"></div>
      </div>

      <!-- ── Settings ── -->
      <div class="section hidden mx-auto w-full max-w-[1600px] px-4 pt-16 pb-12 [&.active]:block mob:px-5 md:px-6 md:pt-8 lg:px-8 max-md:pb-[calc(96px+env(safe-area-inset-bottom))]" id="section-settings">
        <div class="page-header border-b border-bd mb-6 pb-4 md:mb-8 md:pb-6">
          <div class="text-xl font-extrabold tracking-[-.03em] text-tx mb-2 md:text-2xl">系统设置</div>
          <div class="text-sm font-medium text-tx-3">上传限制与文件类型配置</div>
        </div>
        <div class="settings-card mb-4 rounded-md border border-bd bg-bg-3 p-5">
          <h3 class="mb-4 border-b border-bd pb-2 text-2xs font-bold uppercase tracking-[.12em] text-tx-3">上传限制</h3>
          <p class="mb-1 pt-2 text-xs leading-5 text-tx-3">单文件大小上限与允许的扩展名，保存后立即对前台与 API 上传生效。</p>
          <div class="flex flex-wrap items-center gap-4 border-b border-bd py-3 last:border-b-0 max-md:flex-col max-md:items-start max-md:gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">单文件最大大小</div>
            <div class="flex min-w-0 flex-1 items-center gap-2 max-md:w-full [&_input[type=number]]:w-[140px] [&_input[type=number]]:rounded-sm [&_input[type=number]]:border [&_input[type=number]]:border-bd [&_input[type=number]]:bg-bg-2 [&_input[type=number]]:px-3 [&_input[type=number]]:py-2 [&_input[type=number]]:font-sans [&_input[type=number]]:text-sm [&_input[type=number]]:text-tx [&_input[type=number]]:outline-none [&_input[type=number]]:transition [&_input[type=number]]:focus:border-bd-focus [&_input[type=number]]:focus:shadow-[0_0_0_3px_var(--color-brand-ring)] [&_input[type=text]]:w-[140px] [&_input[type=text]]:rounded-sm [&_input[type=text]]:border [&_input[type=text]]:border-bd [&_input[type=text]]:bg-bg-2 [&_input[type=text]]:px-3 [&_input[type=text]]:py-2 [&_input[type=text]]:font-sans [&_input[type=text]]:text-sm [&_input[type=text]]:text-tx [&_input[type=text]]:outline-none [&_input[type=text]]:transition [&_input[type=text]]:focus:border-bd-focus [&_input[type=text]]:focus:shadow-[0_0_0_3px_var(--color-brand-ring)]">
              <input type="number" id="cfgSize" min="1" max="100" step="1" value="10">
              <span class="text-sm text-tx-3">MB</span>
              <span class="text-xs text-tx-3">（当前：<span id="cfgSizeDisplay">—</span>）</span>
            </div>
          </div>
          <div class="flex items-center gap-4 border-b border-bd py-3 last:border-b-0 !flex-col !items-start !gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">允许的文件类型</div>
            <div class="flex flex-wrap gap-2" id="typesGrid"></div>
          </div>
          <div class="mt-4 flex justify-end">
            <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="saveConfigBtn">保存设置</button>
          </div>
        </div>
        <div class="settings-card mb-4 rounded-md border border-bd bg-bg-3 p-5">
          <h3 class="mb-4 border-b border-bd pb-2 text-2xs font-bold uppercase tracking-[.12em] text-tx-3">密钥管理</h3>
          <p class="mb-1 pt-2 text-xs leading-5 text-tx-3">管理员账号来自 Worker 环境变量；密钥只能通过 wrangler 命令行写入，不在此处展示明文。</p>
          <div class="flex flex-wrap items-center gap-4 border-b border-bd py-3 last:border-b-0 max-md:flex-col max-md:items-start max-md:gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">管理员账号</div>
            <div class="flex min-w-0 flex-1 items-center gap-2 max-md:w-full [&_input[type=number]]:w-[140px] [&_input[type=number]]:rounded-sm [&_input[type=number]]:border [&_input[type=number]]:border-bd [&_input[type=number]]:bg-bg-2 [&_input[type=number]]:px-3 [&_input[type=number]]:py-2 [&_input[type=number]]:font-sans [&_input[type=number]]:text-sm [&_input[type=number]]:text-tx [&_input[type=number]]:outline-none [&_input[type=number]]:transition [&_input[type=number]]:focus:border-bd-focus [&_input[type=number]]:focus:shadow-[0_0_0_3px_var(--color-brand-ring)] [&_input[type=text]]:w-[140px] [&_input[type=text]]:rounded-sm [&_input[type=text]]:border [&_input[type=text]]:border-bd [&_input[type=text]]:bg-bg-2 [&_input[type=text]]:px-3 [&_input[type=text]]:py-2 [&_input[type=text]]:font-sans [&_input[type=text]]:text-sm [&_input[type=text]]:text-tx [&_input[type=text]]:outline-none [&_input[type=text]]:transition [&_input[type=text]]:focus:border-bd-focus [&_input[type=text]]:focus:shadow-[0_0_0_3px_var(--color-brand-ring)] font-mono text-sm text-green" id="cfgAdminUser">—</div>
          </div>
          <div class="flex items-center gap-4 border-b border-bd py-3 last:border-b-0 !flex-col !items-start !gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">更新密钥（终端执行）</div>
            <div class="font-mono text-sm text-tx-3 leading-[2.1] bg-bg-2 px-3 py-2 rounded-sm border border-bd">
              npx wrangler secret put ADMIN_PASSWORD<br>
              npx wrangler secret put TOKEN_SECRET
            </div>
          </div>
        </div>
        <div class="settings-card mb-4 rounded-md border border-bd bg-bg-3 p-5">
          <h3 class="mb-1 border-b border-bd pb-2 text-2xs font-bold uppercase tracking-[.12em] text-tx-3">Agent 与 API</h3>
          <p class="mb-1 pt-2 text-xs leading-5 text-tx-3">非交互式上传 CLI 脚本地址与 API 基址，配合用户管理里下发的 API Token 使用。</p>
          <div class="flex flex-wrap items-center gap-4 border-b border-bd py-3 last:border-b-0 max-md:flex-col max-md:items-start max-md:gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">Agent 脚本</div>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <code class="min-w-0 truncate rounded-sm border border-bd bg-bg-2 px-3 py-2 font-mono text-xs text-tx-2">/scripts/onimg-agent.py</code>
              <a class="inline-flex min-h-11 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 text-sm font-semibold text-tx-2 no-underline md:min-h-8" href="/scripts/onimg-agent.py" download>下载</a>
              <button class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 text-sm font-semibold text-tx-2 md:min-h-8" onclick="copyText(location.origin + '/scripts/onimg-agent.py')">复制地址</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-4 border-b border-bd py-3 last:border-b-0 max-md:flex-col max-md:items-start max-md:gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">API 基址</div>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <code class="min-w-0 truncate rounded-sm border border-bd bg-bg-2 px-3 py-2 font-mono text-xs text-tx-2" id="cfgApiBase">—</code>
              <button class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 text-sm font-semibold text-tx-2 md:min-h-8" onclick="copyText(location.origin)">复制地址</button>
            </div>
          </div>
        </div>
        <div class="settings-card mb-4 rounded-md border border-bd bg-bg-3 p-5">
          <h3 class="mb-1 border-b border-bd pb-2 text-2xs font-bold uppercase tracking-[.12em] text-tx-3">新建用户</h3>
          <p class="mb-1 pt-2 text-xs leading-5 text-tx-3">创建成员账号并指定上传权限、配额与 API Token 有效期。</p>
          <div class="flex flex-wrap items-center gap-4 py-3 max-md:flex-col max-md:items-start max-md:gap-2">
            <div class="w-[200px] shrink-0 text-sm text-tx-2 max-md:w-auto max-md:text-xs max-md:font-semibold">成员账号</div>
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <button class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-sm border border-transparent bg-accent px-4 text-sm font-semibold text-tx-inv md:min-h-8" id="settingsNewUserBtn">新建用户</button>
              <span class="text-xs text-tx-3">在「用户管理」中创建，创建后可直接分配页面与图片。</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>

  <!-- 移动端底部 5 Tab（≥768 隐藏）。高 60 + 安全区，内容区底部留白在 section 上叠加。 -->
  <nav class="mob-tabbar" id="mobTabBar" aria-label="主导航">
    <button class="mob-tab tab active relative flex flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-full border-none bg-transparent text-tx-3 transition active:scale-95 [&.active]:text-[color:var(--blue)]" aria-current="page" data-mob-tab="dashboard" type="button">
      <svg class="h-5 w-5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="6" height="6" rx="1.5"/><rect x="9" y="1" width="6" height="6" rx="1.5"/><rect x="1" y="9" width="6" height="6" rx="1.5"/><rect x="9" y="9" width="6" height="6" rx="1.5"/></svg>
      概览
    </button>
    <button class="mob-tab tab relative flex flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-full border-none bg-transparent text-tx-3 transition active:scale-95 [&.active]:text-[color:var(--blue)]" data-mob-tab="images" type="button">
      <svg class="h-5 w-5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="1" width="14" height="14" rx="2.5"/><circle cx="5.5" cy="5.5" r="1.5"/><polyline points="1,12 5,8 8,11 11,8 15,12"/></svg>
      图库
    </button>
    <button class="mob-tab tab relative flex flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-full border-none bg-transparent text-tx-3 transition active:scale-95 [&.active]:text-[color:var(--blue)]" data-mob-tab="pages" type="button">
      <svg class="h-5 w-5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 1h7l4 4v10H3V1z"/><polyline points="10,1 10,5 14,5"/><line x1="4" y1="8" x2="12" y2="8"/><line x1="4" y1="11" x2="9" y2="11"/></svg>
      页面
    </button>
    <button class="mob-tab tab relative flex flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-full border-none bg-transparent text-tx-3 transition active:scale-95 [&.active]:text-[color:var(--blue)]" data-mob-tab="protos" type="button">
      <svg class="h-5 w-5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2h12v5l-8 8H2V2z"/><line x1="5" y1="2" x2="5" y2="5"/><line x1="8" y1="2" x2="8" y2="4"/><line x1="11" y1="2" x2="11" y2="5"/></svg>
      原型
    </button>
    <button class="mob-tab tab relative flex flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-full border-none bg-transparent text-tx-3 transition active:scale-95 [&.active]:text-[color:var(--blue)]" data-mob-tab="more" type="button">
      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>
      更多
    </button>
  </nav>
</div>

<!-- Create / Edit User Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="userModal">
  <div class="flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[520px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 id="userModalTitle">新建用户</h3>
      <button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="userModalClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="flex flex-col gap-1 mb-4" id="fieldUsername"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">用户名 <span class="text-tx-3">(字母/数字/_- 2-32位)</span></label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="umUsername" placeholder="alice"></div>
      <div class="flex flex-col gap-1 mb-4" id="fieldPassword"><label id="umPassLabel">密码</label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="password" id="umPassword" placeholder="留空则不修改"></div>
      <div class="flex flex-col gap-1 mb-4 mt-1"><label class="mb-2 block">权限</label>
        <div class="perm-grid grid grid-cols-2 gap-2 mt-1">
          <label class="perm-check flex cursor-pointer items-center gap-2 rounded-sm border border-bd bg-bg-3 px-3 py-2 text-sm text-tx-2 transition hover:border-bd-2 [&_input]:h-4 [&_input]:w-4 [&_input]:cursor-pointer [&_input]:accent-brand"><input type="checkbox" id="pmUpload" checked><span>允许上传</span></label>
          <label class="perm-check flex cursor-pointer items-center gap-2 rounded-sm border border-bd bg-bg-3 px-3 py-2 text-sm text-tx-2 transition hover:border-bd-2 [&_input]:h-4 [&_input]:w-4 [&_input]:cursor-pointer [&_input]:accent-brand"><input type="checkbox" id="pmDelete"><span>允许删除</span></label>
          <label class="perm-check flex cursor-pointer items-center gap-2 rounded-sm border border-bd bg-bg-3 px-3 py-2 text-sm text-tx-2 transition hover:border-bd-2 [&_input]:h-4 [&_input]:w-4 [&_input]:cursor-pointer [&_input]:accent-brand"><input type="checkbox" id="pmEdit"><span>允许编辑</span></label>
          <label class="perm-check flex cursor-pointer items-center gap-2 rounded-sm border border-bd bg-bg-3 px-3 py-2 text-sm text-tx-2 transition hover:border-bd-2 [&_input]:h-4 [&_input]:w-4 [&_input]:cursor-pointer [&_input]:accent-brand"><input type="checkbox" id="pmDisabled"><span>禁用账号</span></label>
        </div>
        <div class="perm-num-row flex items-center gap-2 mt-3">
          <label class="w-[120px] shrink-0 text-sm text-tx-2">Agent / API</label>
          <select class="rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" id="pmApiAccess">
            <option value="write">读写</option>
            <option value="read">只读</option>
            <option value="off">关闭</option>
          </select>
          <span class="perm-hint text-xs text-tx-3">Skill / CLI 访问上限</span>
        </div>
        <div class="perm-num-row flex items-center gap-2 mt-3">
          <label class="w-[120px] shrink-0 text-sm text-tx-2">上传总量上限</label>
          <input class="w-[100px] rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" type="number" id="pmMaxTotal" value="100" min="-1">
          <span class="perm-hint text-xs text-tx-3">（-1 = 无限制）</span>
        </div>
        <div class="perm-num-row flex items-center gap-2 mt-3">
          <label class="w-[120px] shrink-0 text-sm text-tx-2">每日上传上限</label>
          <input class="w-[100px] rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" type="number" id="pmDailyLimit" value="20" min="-1">
          <span class="perm-hint text-xs text-tx-3">（-1 = 无限制）</span>
        </div>
        <div class="perm-num-row flex items-center gap-2 mt-3 !mt-4 pt-3 border-t border-bd">
          <label class="w-[120px] shrink-0 text-sm text-tx-2">Token 有效期</label>
          <input class="w-[100px] rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[0_0_0_3px_var(--color-brand-ring)]" type="number" id="pmTokenTtl" value="7" min="1" max="365">
          <span class="perm-hint text-xs text-tx-3">天（1–365）</span>
        </div>
      </div>
    </div>
    <div class="flex shrink-0 justify-end gap-2 border-t border-bd px-5 py-3">
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="userModalCancel">取消</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="userModalSave">创建</button>
    </div>
  </div>
</div>

<!-- Admin Page Editor Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="adminPageModal">
  <div class="flex h-[100dvh] max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:h-[min(92dvh,900px)] md:max-h-[calc(100dvh-3rem)] md:max-w-[960px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 class="flex-1 text-lg font-semibold text-tx">页面编辑</h3>
      <button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="apmClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="modal-body flex-1 px-5 py-4 flex flex-col gap-3 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain">
      <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">标题</label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="apmTitle" placeholder="My Page"></div>
      <div class="flex flex-col gap-1 mb-4">
        <label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">Slug（URL 后缀）</label>
        <input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="apmSlug" placeholder="my-blog-post">
        <span class="text-xs text-tx-3 mt-1">访问地址：<span class="text-tx-2" id="apmSlugPreview"></span></span>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">类型</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="apmType"><option value="markdown">Markdown</option><option value="html">HTML</option></select></div>
        <div class="flex flex-col gap-1 mb-4"><label class="flex items-center gap-2 mt-6 cursor-pointer"><input type="checkbox" id="apmPublic" checked> 公开访问</label></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">项目</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="apmProject"><option value="">-- 无 --</option></select></div>
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">分组</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="apmGroup"><option value="">-- 无 --</option></select></div>
      </div>
      <div class="flex flex-col gap-1 mb-4" id="apmPwdSection" style="display:none">
        <label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">访问密码</label>
        <div class="flex gap-2 items-center">
          <input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)] !w-28 !px-3 !py-2 font-mono tracking-[.18em] !text-lg !rounded-sm !border-bd-2" type="text" id="apmPassword" maxlength="6" autocomplete="off" spellcheck="false">
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx whitespace-nowrap shrink-0" type="button" id="apmPwdGen">重新生成</button>
        </div>
        <span class="text-xs text-tx-3 mt-1 block">6位字母+数字，访客凭密码访问私密页面</span>
      </div>
      <div class="flex flex-col gap-1">
        <label id="apmContentLabel">内容</label>
        <div class="hidden" id="apmVditor"></div>
        <textarea class="w-full min-h-[240px] resize-y rounded-sm border border-bd-2 bg-bg-2 px-3 py-3 font-mono text-sm leading-[1.7] text-tx" id="apmContent" rows="10" placeholder="# Hello World\n\n写点什么…"></textarea>
      </div>
    </div>
    <div class="flex shrink-0 justify-end gap-2 border-t border-bd px-5 py-3">
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="apmCancel">取消</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="apmSave">创建</button>
    </div>
  </div>
</div>

<!-- Page Stats Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="adminPageBulkMoveModal">
  <div class="flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[520px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4"><h3 class="flex-1 text-lg font-semibold text-tx">批量移动页面</h3><button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="apgMoveClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button></div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">目标项目</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="apgMoveProject"><option value="">-- 无 --</option></select></div>
      <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">目标分组</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="apgMoveGroup"><option value="">-- 无 --</option></select></div>
      <p class="text-sm text-tx-3 mt-2">选中的 <span class="font-semibold text-tx" id="apgMoveCount">0</span> 个页面将被移动到所选项目/分组</p>
    </div>
    <div class="flex shrink-0 justify-end gap-2 border-t border-bd px-5 py-3">
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="apgMoveCancel">取消</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="apgMoveConfirm">确认移动</button>
    </div>
  </div>
</div>

<!-- New/Edit Group Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="adminNewGroupModal">
  <div class="flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[520px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4"><h3 class="flex-1 text-lg font-semibold text-tx" id="apgGrpModalTitle">新建分组</h3><button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="apgNewGrpClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button></div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">所属项目 <span class="text-tx-3 font-normal">（可选）</span></label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="apgNewGrpProject"><option value="">-- 独立分组 --</option></select></div>
      <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">分组名称</label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="apgNewGrpName" placeholder="分组名称" maxlength="60"></div>
    </div>
    <div class="flex shrink-0 justify-end gap-2 border-t border-bd px-5 py-3">
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="apgNewGrpCancel">取消</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="apgNewGrpConfirm">创建</button>
    </div>
  </div>
</div>

<!-- New/Edit Project Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="adminProjectModal">
  <div class="flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[520px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4"><h3 class="flex-1 text-lg font-semibold text-tx" id="apjModalTitle">新建项目</h3><button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="apjModalClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button></div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">项目名称</label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="apjName" placeholder="项目名称" maxlength="64"></div>
    </div>
    <div class="flex shrink-0 justify-end gap-2 border-t border-bd px-5 py-3">
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="apjModalCancel">取消</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="apjModalSave">创建</button>
    </div>
  </div>
</div>

<!-- Import Markdown / HTML Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="adminImportModal">
  <div class="flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[540px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4"><h3 class="flex-1 text-lg font-semibold text-tx">导入页面</h3><button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="aimClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button></div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="text-tx-3 transition hover:text-tx p-7 text-center border-2 border-dashed border-bd-2 rounded-md cursor-pointer" id="aimDropZone">
        <input class="hidden" type="file" id="aimFileInput" accept=".md,.markdown,.html,.htm,text/markdown,text/html">
        <div class="mb-2"><svg class="h-6 w-6 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h9l5 5v15H6V2z"/><path d="M15 2v5h5"/></svg></div>
        <div class="text-tx-2 text-sm">点击或拖拽 .md / .html 文件到此处</div>
        <div class="text-tx-3 text-xs mt-1">支持 YAML frontmatter（title, slug, projectId, groupId, type, isPublic）</div>
      </div>
      <div id="aimPreview" style="display:none">
        <div class="flex flex-col gap-1 mb-4 mt-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">标题</label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="aimTitle"></div>
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">Slug</label><input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" type="text" id="aimSlug"></div>
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">类型</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="aimType"><option value="markdown">Markdown</option><option value="html">HTML</option></select></div>
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">所属项目</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="aimProject"><option value="">-- 无 --</option></select></div>
        <div class="flex flex-col gap-1 mb-4"><label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">所属分组</label><select class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)]" id="aimGroup"><option value="">-- 无 --</option></select></div>
        <div class="flex flex-col gap-1 mb-4"><label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" id="aimPublic" checked> 公开访问</label></div>
      </div>
    </div>
    <div class="flex shrink-0 justify-end gap-2 border-t border-bd px-5 py-3">
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="aimCancel">取消</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none" id="aimSave" disabled>导入</button>
    </div>
  </div>
</div>

<!-- Page Stats Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="pageStatsModal">
  <div class="modal stats-modal flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[680px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 class="flex-1 text-lg font-semibold text-tx">页面统计 <span class="text-xs text-tx-3 font-normal" id="psmTitle"></span></h3>
      <button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="psmClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="grid grid-cols-3 gap-2 mb-4">
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="psmTotal">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">总访问次数</div></div>
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="psmUniqueIps">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">独立 IP 数</div></div>
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="psmLast">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">最后访问</div></div>
      </div>
      <div class="country-bars"><h4 class="mb-2 text-2xs font-bold uppercase tracking-[.09em] text-tx-2">国家 / 地区分布</h4><div id="psmCountryBars"></div></div>
      <div class="mt-5">
        <h4 class="text-sm text-tx-3 mb-2 font-semibold">访问 IP Top 10</h4>
        <div id="psmIpBars"></div>
      </div>
      <div class="access-log mt-4">
        <h4 class="mb-2 text-2xs font-bold uppercase tracking-[.09em] text-tx-2">最近访问记录</h4>
        <table class="hidden md:table log-table w-full border-collapse text-sm mt-1 [&_th]:text-left [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-tx-3 [&_th]:font-semibold [&_th]:border-b [&_th]:border-bd [&_th]:uppercase [&_th]:tracking-[.06em] [&_th]:text-2xs [&_td]:px-3 [&_td]:py-2 [&_td]:border-b [&_td]:border-bd [&_td]:text-tx-2 [&_td]:font-mono [&_td]:text-xs">
          <thead><tr><th>时间</th><th>IP</th><th>国家</th><th>城市</th><th>ISP</th></tr></thead>
          <tbody id="psmLogBody"></tbody>
        </table>
        <div class="flex flex-col gap-2 md:hidden" id="psmLogCards"></div>
      </div>
    </div>
  </div>
</div>

<!-- Image Stats Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="statsModal">
  <div class="modal stats-modal flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[680px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 class="flex-1 text-lg font-semibold text-tx">访问统计 <span class="text-xs text-tx-3 font-normal" id="statsModalKey"></span></h3>
      <button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="statsModalClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="grid grid-cols-3 gap-2 mb-4">
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="smTotal">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">总访问次数</div></div>
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="smCountries">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">国家/地区</div></div>
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="smLast">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">最后访问</div></div>
      </div>
      <div class="country-bars"><h4 class="mb-2 text-2xs font-bold uppercase tracking-[.09em] text-tx-2">国家 / 地区分布</h4><div id="countryBars"></div></div>
      <div class="access-log mt-4">
        <h4 class="mb-2 text-2xs font-bold uppercase tracking-[.09em] text-tx-2">最近访问记录</h4>
        <table class="hidden md:table log-table w-full border-collapse text-sm mt-1 [&_th]:text-left [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-tx-3 [&_th]:font-semibold [&_th]:border-b [&_th]:border-bd [&_th]:uppercase [&_th]:tracking-[.06em] [&_th]:text-2xs [&_td]:px-3 [&_td]:py-2 [&_td]:border-b [&_td]:border-bd [&_td]:text-tx-2 [&_td]:font-mono [&_td]:text-xs">
          <thead><tr><th>时间</th><th>IP</th><th>国家</th><th>城市</th><th>ISP</th></tr></thead>
          <tbody id="accessLogBody"></tbody>
        </table>
        <div class="flex flex-col gap-2 md:hidden" id="accessLogCards"></div>
      </div>
    </div>
  </div>
</div>

<!-- Lightbox -->
<div class="lightbox fixed inset-0 z-[60] hidden items-center justify-center bg-overlay p-6 [&.show]:flex" id="lightbox">
  <button class="absolute right-[14px] top-3 flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 text-lg text-tx-2 transition hover:border-bd-2 hover:text-tx" id="lbClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
  <div class="w-full max-w-[760px] overflow-hidden rounded-lg border border-bd-2 bg-bg-4 shadow">
    <div class="flex min-h-[260px] max-h-[55vh] items-center justify-center bg-bg"><img class="block max-h-[55vh] max-w-full object-contain" id="lbImg" src="" alt=""></div>
    <div class="px-4 py-3">
      <div class="break-all font-mono text-sm text-tx-2" id="lbKey"></div>
      <div class="mt-1 flex gap-3 text-xs text-tx-3"><span id="lbSize"></span><span id="lbDate"></span></div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="lbCopy">复制链接</button>
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="lbMd">复制 MD</button>
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="lbBbcode">复制 BBCode</button>
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="lbTag">标签</button>
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="lbVis">可见性</button>
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-4 px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" id="lbStats">访问统计</button>
        <div class="flex-1"></div>
        <button class="inline-flex min-h-8 shrink-0 items-center justify-center rounded-sm border border-red-r bg-red-g px-3 py-2 whitespace-nowrap text-sm font-semibold leading-tight text-red transition hover:bg-red-r" id="lbDelete">删除</button>
      </div>
    </div>
  </div>
</div>

<!-- Admin Tag Editor（管理端标签编辑：补齐与用户端的能力差异） -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="adminTagModal">
  <div class="flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[420px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 class="flex-1 truncate text-lg font-bold tracking-[-.01em] text-tx">编辑标签 <span class="font-mono text-xs font-normal text-tx-3" id="adminTagTarget"></span></h3>
      <button class="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-focus hover:text-tx" id="adminTagModalClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="flex flex-col gap-3 p-5">
      <div class="flex min-h-[28px] flex-wrap gap-2" id="adminTagList"></div>
      <div class="flex flex-col gap-1">
        <label class="text-2xs font-bold uppercase tracking-[.1em] text-tx-3">添加标签（最多 10 个）</label>
        <div class="flex gap-2">
          <input class="min-w-0 flex-1 rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus" type="text" id="adminTagInput" placeholder="输入后回车或点添加" maxlength="24">
          <button class="shrink-0 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold text-tx-2 transition hover:border-bd-2 hover:text-tx" id="adminTagAdd">添加</button>
        </div>
      </div>
      <div class="flex justify-end gap-2">
        <button class="rounded-sm border border-bd bg-bg-4 px-4 py-2 text-sm font-semibold text-tx-2 transition hover:border-bd-2 hover:text-tx" onclick="document.getElementById('adminTagModal').classList.remove('show')">取消</button>
        <button class="rounded-sm border border-bd-focus bg-brand-muted px-4 py-2 text-sm font-semibold text-tx transition hover:opacity-90 disabled:opacity-50" id="adminTagSave">保存</button>
      </div>
    </div>
  </div>
</div>

<!-- Proto Stats Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="protoStatsModal">
  <div class="modal stats-modal flex max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:max-h-[90vh] md:max-w-[680px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 class="flex-1 text-lg font-semibold text-tx">原型统计 <span class="text-xs text-tx-3 font-normal" id="prsTitle"></span></h3>
      <button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="prsClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="modal-body flex-1 overflow-y-auto px-5 py-4">
      <div class="grid grid-cols-3 gap-2 mb-4">
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="prsTotal">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">总访问次数</div></div>
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="prsUniqueIps">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">独立 IP 数</div></div>
        <div class="rounded-md border border-bd bg-bg-3 p-3 text-center"><div class="font-mono text-3xl font-bold text-tx" id="prsLast">—</div><div class="mt-1 text-2xs uppercase tracking-[.07em] text-tx-3">最后访问</div></div>
      </div>
      <div class="country-bars"><h4 class="mb-2 text-2xs font-bold uppercase tracking-[.09em] text-tx-2">国家 / 地区分布</h4><div id="prsCountryBars"></div></div>
      <div class="access-log mt-4">
        <h4 class="mb-2 text-2xs font-bold uppercase tracking-[.09em] text-tx-2">最近访问记录</h4>
        <table class="hidden md:table log-table w-full border-collapse text-sm mt-1 [&_th]:text-left [&_th]:px-3 [&_th]:h-10 [&_th]:py-2 [&_th]:text-tx-3 [&_th]:font-semibold [&_th]:border-b [&_th]:border-bd [&_th]:uppercase [&_th]:tracking-[.06em] [&_th]:text-2xs [&_td]:px-3 [&_td]:py-2 [&_td]:border-b [&_td]:border-bd [&_td]:text-tx-2 [&_td]:font-mono [&_td]:text-xs">
          <thead><tr><th>时间</th><th>IP</th><th>国家</th></tr></thead>
          <tbody id="prsLogBody"></tbody>
        </table>
        <div class="flex flex-col gap-2 md:hidden" id="prsLogCards"></div>
      </div>
    </div>
  </div>
</div>

<!-- Proto Version History & Diff Modal -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] md:items-center md:p-6 [&.show]:flex" id="protoVersionModal">
  <div class="flex h-[100dvh] max-h-[100dvh] w-full max-w-full flex-col overflow-hidden rounded-t-[24px] rounded-b-none border-0 border-bd-2 bg-bg-4 shadow md:h-[85vh] md:max-h-[85vh] md:max-w-[860px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center border-b border-bd px-5 py-4">
      <h3 class="flex-1 text-lg font-semibold text-tx">版本历史 <span class="text-xs text-tx-3 font-normal" id="pvmTitle"></span></h3>
      <button class="flex h-8 w-8 items-center justify-center rounded-sm border border-bd bg-bg-5 font-sans text-md text-tx-2 transition hover:border-bd-2 hover:text-tx" id="pvmClose"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="flex flex-1 min-h-0">
      <!-- Left: version list -->
      <div class="w-[200px] shrink-0 border-r border-bd overflow-y-auto p-3 flex flex-col gap-2" id="pvmVersionList"></div>
      <!-- Right: file view / diff -->
      <div class="flex-1 flex flex-col min-w-0">
        <!-- Toolbar -->
        <div class="px-3 py-2 border-b border-bd flex items-center gap-2 shrink-0 flex-wrap">
          <span class="text-sm text-tx-3" id="pvmMode">点击版本号查看文件列表，勾选两个版本进行对比</span>
          <div class="flex-1"></div>
          <input class="w-full rounded-sm border border-bd bg-bg-2 px-3 py-2 font-sans text-sm text-tx outline-none transition focus:border-bd-focus focus:shadow-[var(--focus-ring)] !w-[160px] !px-2 !py-1 !border-bd !text-tx-2 !text-sm" type="text" id="pvmSearch" placeholder="搜索文件…">
          <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx hidden !px-3 !py-1 !text-sm" id="pvmDiffBtn">对比选中版本</button>
        </div>
        <!-- Content area -->
        <div class="flex-1 overflow-y-auto px-4 py-3" id="pvmContent">
          <div class="text-tx-3 text-center py-16 text-md"><svg class="inline-block h-4 w-4 -mt-1 mr-1" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="13" y1="8" x2="3" y2="8"/><polyline points="7,4 3,8 7,12"/></svg>点击左侧版本号查看文件列表</div>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- 移动端动作 / 导航 Sheet（底部上滑）：卡片「⋯」与「更多」Tab 共用 -->
<div class="fixed inset-0 z-50 hidden items-end justify-center bg-overlay p-0 backdrop-blur-[8px] [&.show]:flex" id="mobSheet" onclick="if(event.target===this)mobSheetClose()">
  <div class="flex max-h-[92dvh] w-full max-w-full flex-col overflow-hidden rounded-t-xl border-0 border-bd-2 bg-bg-4 shadow md:max-w-[420px] md:rounded-lg md:border">
    <div class="flex shrink-0 items-center gap-2 border-b border-bd px-4 py-3">
      <h3 class="min-w-0 flex-1 truncate text-md font-semibold text-tx" id="mobSheetTitle"></h3>
      <button class="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-bd bg-bg-5 text-tx-2 transition hover:border-bd-2 hover:text-tx" id="mobSheetClose" aria-label="关闭"><svg class="h-5 w-5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg></button>
    </div>
    <div class="min-w-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-2 pb-[calc(16px+env(safe-area-inset-bottom))]" id="mobSheetList"></div>
  </div>
</div>

<div class="toast fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 z-[70] -translate-x-1/2 translate-y-20 w-max max-w-[calc(100vw-32px)] whitespace-normal break-words text-center rounded-sm border border-bd-2 bg-bg-3 px-4 py-2 font-sans text-sm font-medium text-tx shadow-sm transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] [&.show]:translate-y-0 [&.t-success]:border-green-r [&.t-success]:text-green [&.t-warn]:border-amber-r [&.t-warn]:text-amber [&.t-error]:border-red-r [&.t-error]:text-red" id="toast"></div>

<script>
  ${CLIENT_SHARED_JS}
  // Tailwind utility-class constants for elements whose className is fully
  // reassigned at runtime (className=, not classList.add) — declared once
  // here so they survive every reassignment site.
  const BTN_GHOST_TOGGLE = 'inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx';
  const BTN_PRIMARY_TOGGLE = 'inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-transparent bg-accent px-3 py-2 text-sm font-semibold leading-tight text-tx-inv transition hover:bg-accent-hover  disabled:cursor-not-allowed disabled:bg-bg-5 disabled:text-tx-3 disabled:shadow-none';
  const BULK_BAR_BASE = 'hidden flex-wrap items-center gap-2 mb-3 rounded-md border border-bd-2 bg-bg-3 px-3 py-2 text-sm text-tx-2 [&.show]:flex';
  const CF_FILL_BASE = 'h-1 rounded-sm overflow-hidden bg-brand transition-[width] duration-500 ease-in-out [&.warn]:bg-amber [&.full]:bg-red';
  const ICON_EYE = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/></svg>';
  const ICON_EYE_OFF = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l12 12"/><path d="M6.6 3.4C7 3.3 7.5 3 8 3c4.5 0 7 5 7 5a13 13 0 0 1-2.3 3M4.2 4.2A13 13 0 0 0 1 8s2.5 5 7 5c1 0 1.9-.2 2.7-.6M6.2 6.2a2 2 0 0 0 2.6 2.6"/></svg>';

  // Custom-styled dropdown: keeps the underlying <select> as the source of truth
  // (value/change events unchanged) but replaces the browser's native popup — which
  // can't be restyled for row height/hover/width — with a Tailwind-styled listbox.
  // Trigger padding/font matches adminPageSearch so it lines up with the search box.
  function initCustomSelect(select) {
    if (!select || select.dataset.csReady) return;
    select.dataset.csReady = '1';
    // Only carry over layout/sizing classes (width, margins, breakpoints) to the
    // wrapper — the visual chrome (border/bg/padding) lives solely on the trigger
    // button below, so we don't end up with a box nested inside another box.
    const layoutClasses = select.className.split(/\s+/)
      .filter(c => /^(w-|max-w-|min-w-|!w-|ml-|mr-|mt-|mb-|mob:|xs:|md:|lg:|xl:)/.test(c))
      .join(' ');
    const wrap = document.createElement('div');
    wrap.className = 'cs-wrap relative inline-block ' + layoutClasses;
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.className = 'hidden';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'flex w-full min-w-0 items-center justify-between gap-2 rounded-sm border border-bd bg-bg-3 px-3 py-2 font-sans text-sm text-tx outline-none transition cursor-pointer hover:border-bd-2 hover:bg-bg-hover focus:border-bd-focus [&.open]:border-bd-focus';
    const label = document.createElement('span');
    label.className = 'truncate min-w-0';
    const chevron = document.createElement('span');
    chevron.className = 'shrink-0 text-tx-3 transition-transform duration-150 [&.open]:rotate-180';
    chevron.innerHTML = '<svg class="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="4,6 8,10 12,6"/></svg>';
    btn.append(label, chevron);
    wrap.appendChild(btn);

    const list = document.createElement('div');
    list.className = 'cs-list absolute left-0 top-[calc(100%+4px)] z-30 hidden min-w-full w-max max-w-[280px] overflow-y-auto rounded-md border border-bd-2 bg-bg-4 py-2 shadow-lg max-h-[280px]';
    wrap.appendChild(list);

    function buildOptions() {
      list.innerHTML = '';
      Array.from(select.options).forEach(opt => {
        const row = document.createElement('button');
        row.type = 'button';
        const active = opt.value === select.value;
        row.className = 'flex w-full items-center px-4 py-2 text-left text-sm transition cursor-pointer hover:bg-bg-hover' +
          (active ? ' bg-brand-muted text-tx font-semibold' : ' text-tx-2 hover:text-tx');
        row.textContent = opt.textContent;
        row.addEventListener('click', () => {
          if (select.value !== opt.value) {
            select.value = opt.value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
          }
          syncLabel();
          closeList();
        });
        list.appendChild(row);
      });
    }
    function syncLabel() {
      const opt = select.options[select.selectedIndex];
      label.textContent = opt ? opt.textContent : '';
    }
    function openList() { buildOptions(); list.classList.remove('hidden'); btn.classList.add('open'); chevron.classList.add('open'); }
    function closeList() { list.classList.add('hidden'); btn.classList.remove('open'); chevron.classList.remove('open'); }
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      list.classList.contains('hidden') ? openList() : closeList();
    });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) closeList(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeList(); });
    // options are rebuilt dynamically (e.g. project/group filters) — keep the label in sync
    new MutationObserver(syncLabel).observe(select, { childList: true });
    syncLabel();
  }

  const TOKEN_KEY = 'onimg_admin_token';
  const USER_KEY  = 'onimg_admin_user';
  const ALL_TYPES = ['image/jpeg','image/png','image/gif','image/webp','image/svg+xml','image/avif','image/bmp','image/tiff'];
  const TYPE_LABELS = { 'image/jpeg':'JPG','image/png':'PNG','image/gif':'GIF','image/webp':'WebP','image/svg+xml':'SVG','image/avif':'AVIF','image/bmp':'BMP','image/tiff':'TIFF' };

  let adminToken = localStorage.getItem(TOKEN_KEY);
  let adminUser  = localStorage.getItem(USER_KEY) || 'admin';
  let allImages = [], allStats = {}, galleryCursor = null, selected = new Set(), lbKey = null;
  let editingUser = null;
  let apmVditorInst = null;
  let expiryTimerId = null;

  const authH = () => ({ 'Authorization': 'Bearer ' + adminToken, 'Content-Type': 'application/json' });

  function parseTokenExp(tok) {
    // server createToken stores exp as ms timestamp
    try { return JSON.parse(atob(tok.split('.')[0])).exp; } catch { return null; }
  }

  function checkTokenValid() {
    if (!adminToken) return false;
    const exp = parseTokenExp(adminToken);
    if (exp && Date.now() > exp) { localStorage.removeItem(TOKEN_KEY); adminToken = null; return false; }
    return true;
  }

  // ── 统一 fetch 封装：自动拦截 401 过期 ──────────────────────────────────────
  let _unauthLock = false;
  async function adminFetch(url, opts) {
    const res = await fetch(url, opts);
    if (res.status === 401 && !_unauthLock) { _unauthLock = true; handleUnauth(); }
    return res;
  }

  // ── 启动时主动向服务端验证 token 是否有效 ──────────────────────────────────────
  async function validateTokenWithServer() {
    if (!adminToken) return false;
    try {
      const res = await fetch('/admin/stats', { headers: authH() });
      if (res.status === 401) { handleUnauth(); return false; }
      return true;
    } catch { return true; /* 网络错误不判定失效 */ }
  }

  // ── Tab 切换回来时验证 token ──────────────────────────────────────────────────
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !adminToken) return;
    validateTokenWithServer();
  });

  if (adminToken && checkTokenValid()) {
    // 先显示界面，再异步验证 token
    showApp();
    validateTokenWithServer();
  } else {
    adminToken = null; showLogin();
  }

  // 转义与格式化（esc / escAttr / jsStr / fmtSize / fmtNum / fmtDate / timeAgo）
  // 由上方注入的 shared/client 提供：前后台同一份实现，别在本页重新定义。

  function showLogin() { document.getElementById('loginScreen').style.display = 'flex'; document.getElementById('adminApp').classList.add('hidden'); }
  function showApp() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminApp').classList.remove('hidden');
    document.getElementById('sidebarUsername').textContent = adminUser;
    document.getElementById('avatarLetter').textContent = adminUser[0].toUpperCase();
    startExpiryWatch();
    loadDashboard();
    loadR2Stats();
    loadCfQuota();
    loadD1Stats();
    loadSettings();
  }

  function startExpiryWatch() {
    if (expiryTimerId) clearInterval(expiryTimerId);
    function checkAndShow() {
      if (!adminToken) return;
      const exp = parseTokenExp(adminToken);
      if (!exp) return;
      const remaining = exp - Date.now();
      if (remaining <= 0) { handleUnauth(); return; }
      if (remaining < 30 * 60000) {
        const mins = Math.floor(remaining / 60000);
        document.getElementById('expiryBanner').classList.add('show');
        document.getElementById('expiryCountdown').textContent = mins > 0 ? mins + ' 分钟' : '不到 1 分钟';
      }
    }
    checkAndShow();
    expiryTimerId = setInterval(checkAndShow, 60000);
  }

  function triggerReLogin() {
    document.getElementById('expiryBanner').classList.remove('show');
    if (expiryTimerId) { clearInterval(expiryTimerId); expiryTimerId = null; }
    localStorage.removeItem(TOKEN_KEY); adminToken = null; showLogin();
  }

  // Login
  const LOGIN_ERR_MAP = {
    'Invalid credentials': '账号或密码错误',
    'Missing credentials': '请填写账号和密码',
    'Admin not configured': '管理员账号未配置，请检查环境变量',
  };
  function friendlyLoginErr(msg) { return LOGIN_ERR_MAP[msg] || msg || '登录失败，请稍后重试'; }

  const loginBtn = document.getElementById('loginBtn');
  const loginCard = document.querySelector('#loginScreen .login-card');

  function shakeLoginCard() {
    loginCard.classList.remove('shake');
    void loginCard.offsetWidth;
    loginCard.classList.add('shake');
    loginCard.addEventListener('animationend', () => loginCard.classList.remove('shake'), { once: true });
  }

  document.getElementById('loginUser').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('loginPass').focus(); });
  document.getElementById('loginPass').addEventListener('keydown', e => { if (e.key === 'Enter') loginBtn.click(); });

  document.getElementById('loginPassToggle').addEventListener('click', () => {
    const inp = document.getElementById('loginPass');
    const tog = document.getElementById('loginPassToggle');
    if (inp.type === 'password') { inp.type = 'text'; tog.innerHTML = ICON_EYE_OFF; } else { inp.type = 'password'; tog.innerHTML = ICON_EYE; }
  });

  loginBtn.addEventListener('click', async () => {
    const u = document.getElementById('loginUser').value.trim(), p = document.getElementById('loginPass').value;
    const err = document.getElementById('loginErr');
    if (!u || !p) { err.textContent = '请填写账号和密码'; shakeLoginCard(); return; }
    loginBtn.classList.add('loading'); loginBtn.textContent = '登录中…'; err.textContent = '';
    try {
      const remember = document.getElementById('loginRemember').checked;
      const res = await fetch('/admin/login', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({username:u,password:p,remember}) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      adminToken = data.token; adminUser = data.username || u;
      localStorage.setItem(TOKEN_KEY, adminToken); localStorage.setItem(USER_KEY, adminUser);
      showApp();
    } catch(e) { err.textContent = friendlyLoginErr(e.message); shakeLoginCard(); }
    loginBtn.classList.remove('loading'); loginBtn.textContent = '登录';
  });
  setTimeout(() => document.getElementById('loginUser').focus(), 80);

  document.getElementById('logoutBtn').addEventListener('click', () => {
    if (!confirm('确认退出登录？')) return;
    if (expiryTimerId) { clearInterval(expiryTimerId); expiryTimerId = null; }
    document.getElementById('expiryBanner').classList.remove('show');
    localStorage.removeItem(TOKEN_KEY); adminToken = null; showLogin();
  });

  // Nav（<768 是抽屉：开时锁滚动、点遮罩/Esc 关）
  const sidebarEl = document.querySelector('aside');
  const sidebarMask = document.getElementById('sidebarMask');
  function openSidebar() {
    if (sidebarEl.classList.contains('open')) return;
    sidebarEl.classList.add('open');
    sidebarMask.classList.add('show');
    lockScroll();
  }
  function closeSidebar() {
    if (!sidebarEl.classList.contains('open')) return;
    sidebarEl.classList.remove('open');
    sidebarMask.classList.remove('show');
    unlockScroll();
  }
  function toggleSidebar() {
    if (sidebarEl.classList.contains('open')) closeSidebar(); else openSidebar();
  }
  window.mobCloseSidebar = closeSidebar;
  document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
  sidebarMask.addEventListener('click', closeSidebar);

  // ── Theme switch（跟随系统 / 浅色 / 暗色，三端共用 localStorage key）──
  (function initThemeSwitch() {
    const KEY = 'onimg_theme';
    // Two copies live in the DOM (fixed top-right on desktop, mob-header on mobile) — keep both in sync.
    const opts = document.querySelectorAll('.theme-switch .theme-opt');
    function syncActive() {
      const cur = localStorage.getItem(KEY) || 'system';
      opts.forEach(b => b.classList.toggle('active', b.dataset.themeVal === cur));
    }
    opts.forEach(btn => btn.addEventListener('click', () => {
      const val = btn.dataset.themeVal;
      if (val === 'system') { localStorage.removeItem(KEY); document.documentElement.removeAttribute('data-theme'); }
      else { localStorage.setItem(KEY, val); document.documentElement.setAttribute('data-theme', val); }
      syncActive();
    }));
    syncActive();
  })();

  document.querySelectorAll('.nav-item[data-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchSection(btn.dataset.section);
      closeSidebar();
    });
  });
  function switchSection(name) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.section === name));
    document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 'section-' + name));
    mobSyncTabs(name);
    if (name === 'images' && !allImages.length) loadGallery(true);
    if (name === 'trash') loadTrash();
    if (name === 'users') loadUsers();
    if (name === 'pages') loadAdminPages();
    if (name === 'protos') loadAdminProtos();
    if (name === 'members') loadMemberStats();
    if (name === 'audit') loadAudit();
  }
  // 底部 5 Tab 高亮：只有前 4 个是直达，其余 section 都归到「更多」
  function mobSyncTabs(name) {
    const map = { trash: 'more', users: 'more', members: 'more', audit: 'more', settings: 'more' };
    const tab = map[name] || name;
    document.querySelectorAll('.mob-tab[data-mob-tab]').forEach(b => {
      const on = b.dataset.mobTab === tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    mobShowTabBar();
  }

  // ── 底部胶囊底栏：滚动收起 / 显出（与前台 src/page.js 同一套阈值）────────────
  // 向下累计 > 6px 收起，向上累计 > 6px 显出；scrollTop <= 24 常显。
  const mobTabBarEl = document.getElementById('mobTabBar');
  let mobTabAcc = 0, mobTabLastY = (typeof window !== 'undefined' && window.scrollY) || 0;
  function mobShowTabBar() { mobTabAcc = 0; if (mobTabBarEl) mobTabBarEl.classList.remove('hide'); }
  function mobHideTabBar() { if (mobTabBarEl) mobTabBarEl.classList.add('hide'); }
  function mobOnScroll() {
    const y = (typeof window !== 'undefined' && window.scrollY) || 0;
    const dy = y - mobTabLastY;
    mobTabLastY = y;
    if (y <= 24) { mobShowTabBar(); return; }
    if (Math.abs(dy) < 1) return;
    mobTabAcc = dy > 0 ? Math.max(0, mobTabAcc) + dy : Math.min(0, mobTabAcc) + dy;
    if (mobTabAcc > 6) mobHideTabBar();
    else if (mobTabAcc < -6) mobShowTabBar();
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('scroll', mobOnScroll, { passive: true });
  else if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('scroll', mobOnScroll, { passive: true });
  document.getElementById('mobTabBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.mob-tab[data-mob-tab]');
    if (!btn) return;
    const tab = btn.dataset.mobTab;
    if (tab === 'more') { mobOpenMore(); return; }
    switchSection(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  });

  // ── 审计日志 ────────────────────────────────────────────────────────────────
  // 后端 /admin/audit 早已存在，但后台一直没有入口（grep audit 命中 0 次）。
  // 这里补上列表、筛选与汇总。
  const AUDIT_ACTION_LABEL = {
    'user.login': '用户登录', 'admin.login': '管理员登录',
    'user.logout': '退出登录', 'user.create': '新建用户', 'user.update': '修改用户',
    'user.delete': '删除用户', 'user.password': '修改密码',
    'image.delete': '删除图片', 'image.purge': '彻底删除图片',
    'image.restore': '恢复图片', 'image.visibility': '切换可见性', 'image.tags': '修改标签',
    'page.create': '新建页面', 'page.update': '修改页面', 'page.delete': '删除页面',
    'proto.create': '上传原型', 'proto.update': '更新原型', 'proto.delete': '删除原型',
    'config.update': '修改配置',
    'apikey.create': '创建 API Key', 'apikey.revoke': '吊销 API Key',
  };
  let lastAuditAll = [];

  function auditLabel(action) {
    return AUDIT_ACTION_LABEL[action] || action || '—';
  }




  // 审计行取值只算一次：桌面 tr 与移动时间线卡片共用
  function auditModel(e) {
    const d = e.ts ? new Date(e.ts) : null;
    const ok = (e.status ?? 'ok') === 'ok';
    return {
      time: d ? d.toLocaleString('zh-CN', { hour12: false }) : '—',
      day: d ? d.toLocaleDateString('zh-CN') : '—',
      hm: d ? d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '',
      label: auditLabel(e.action),
      action: e.action || '',
      actor: e.actor || '—',
      target: e.target || '—',
      ip: e.ip || '—',
      ok: ok,
      badge: ok
        ? '<span class="rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">成功</span>'
        : '<span class="rounded-xs border border-red-r bg-red-g px-2 py-px text-2xs font-semibold text-red">失败</span>'
    };
  }
  function auditRowHtml(e) {
    const m = auditModel(e);
    return \`<tr class="border-b border-bd last:border-b-0 hover:bg-bg-4">
      <td class="whitespace-nowrap px-4 py-2 font-mono text-sm text-tx-2">\${esc(m.time)}</td>
      <td class="whitespace-nowrap px-4 py-2 text-sm text-tx">\${esc(m.label)}<span class="ml-2 font-mono text-2xs text-tx-3">\${esc(m.action)}</span></td>
      <td class="whitespace-nowrap px-4 py-2 text-sm text-tx-2">\${esc(m.actor)}</td>
      <td class="max-w-[240px] truncate px-4 py-2 font-mono text-xs text-tx-3" title="\${escAttr(m.target)}">\${esc(m.target)}</td>
      <td class="whitespace-nowrap px-4 py-2">\${m.badge}</td>
      <td class="whitespace-nowrap px-4 py-2 font-mono text-xs text-tx-3">\${esc(m.ip)}</td>
    </tr>\`;
  }
  // 移动端：时间主线 + 「动作」标题 + 一行「操作者 · 对象 · IP」
  function cardFromAudit(e) {
    const m = auditModel(e);
    return mobTimeCard({
      time: '<span class="block">' + esc(m.day) + '</span><span class="block text-tx-2">' + esc(m.hm) + '</span>',
      title: esc(m.label) + (m.ok ? '' : ' <span class="rounded-xs border border-red-r bg-red-g px-2 py-px text-2xs font-semibold text-red">失败</span>'),
      meta: mobMetaJoin([esc(m.actor), esc(m.target), '<span class="font-mono">' + esc(m.ip) + '</span>'])
    });
  }

  async function loadAudit() {
    const body = document.getElementById('auditBody');
    const days = document.getElementById('auditDays').value;
    body.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-tx-3">加载中…</td></tr>';
    document.getElementById('auditCards').innerHTML = cardEmpty('加载中…');
    try {
      const r = await adminFetch('/admin/audit?days=' + encodeURIComponent(days), { headers: authH() });
      if (!r.ok) {
        body.innerHTML = \`<tr><td colspan="6" class="p-8 text-center text-red">加载失败（HTTP \${r.status}）</td></tr>\`;
        return;
      }
      const data = await r.json();
      const all = Array.isArray(data.entries) ? data.entries : [];
      lastAuditAll = all;

      // 操作类型下拉：按实际出现过的 action 填充（保留当前选择）
      const sel = document.getElementById('auditAction');
      const cur = sel.value;
      const actions = [...new Set(all.map(e => e.action).filter(Boolean))].sort();
      sel.innerHTML = '<option value="">全部</option>' +
        actions.map(a => \`<option value="\${escAttr(a)}">\${esc(auditLabel(a))}（\${all.filter(e => e.action === a).length}）</option>\`).join('');
      if (actions.includes(cur)) sel.value = cur;

      renderAudit(all);
    } catch {
      body.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-red">加载失败：网络错误</td></tr>';
    }
  }

  function renderAudit(all) {
    const body = document.getElementById('auditBody');
    const action = document.getElementById('auditAction').value;
    const actor = document.getElementById('auditActor').value.trim().toLowerCase();

    const rows = all.filter(e =>
      (!action || e.action === action) &&
      (!actor || String(e.actor || '').toLowerCase().includes(actor)),
    );

    document.getElementById('auditSummary').textContent = \`共 \${rows.length} 条\` + (rows.length !== all.length ? \`（已筛选，全部 \${all.length} 条）\` : '');
    document.getElementById('auditHint').textContent = all.length
      ? '审计日志按 UTC 天滚动存储，每天最多 500 条，保留 92 天。'
      : '所选时间范围内没有记录。';

    body.innerHTML = rows.length
      ? rows.map(auditRowHtml).join('')
      : '<tr><td colspan="6" class="p-8 text-center text-tx-3">没有符合条件的记录</td></tr>';
    document.getElementById('auditCards').innerHTML = rows.length
      ? rows.map(cardFromAudit).join('')
      : cardEmpty('没有符合条件的记录');
  }

  document.getElementById('auditRefresh').addEventListener('click', loadAudit);
  document.getElementById('auditDays').addEventListener('change', loadAudit);
  document.getElementById('auditAction').addEventListener('change', () => renderAudit(lastAuditAll));
  document.getElementById('auditActor').addEventListener('input', () => renderAudit(lastAuditAll));

  // ── Dashboard stats tab switching ────────────────────────────────────────────
  document.querySelectorAll('[data-dash-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.dashTab;
      document.querySelectorAll('[data-dash-tab]').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.dash-tab-pane').forEach(p => {
        const id = 'dashTab' + t.charAt(0).toUpperCase() + t.slice(1);
        p.classList.toggle('active', p.id === id);
      });
    });
  });

  // ── Sidebar nav ripple ────────────────────────────────────────────────────────
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', function(e) {
      const r = document.createElement('span');
      r.className = 'absolute h-16 w-[60px] rounded-full bg-white/[.08] pointer-events-none [transform:translate(-50%,-50%)_scale(0)] animate-[navRipple_.55s_ease-out_forwards]';
      const rect = this.getBoundingClientRect();
      r.style.left = (e.clientX - rect.left) + 'px';
      r.style.top  = (e.clientY - rect.top)  + 'px';
      this.appendChild(r);
      r.addEventListener('animationend', () => r.remove());
    });
  });

  // ── Dashboard ──────────────────────────────────────────────────────────────
  let allPageStats = {};

  // 客户端趋势追踪：无历史后端时，用本地记录的每次刷新值模拟迷你趋势线 + 环比涨跌幅
  function sparkTrack(id, value) {
    const key = 'onimg_spark_' + id;
    let hist = [];
    try { hist = JSON.parse(localStorage.getItem(key) || '[]'); } catch(e) {}
    if (typeof value === 'number' && isFinite(value)) {
      hist.push(value);
      if (hist.length > 10) hist = hist.slice(-10);
      try { localStorage.setItem(key, JSON.stringify(hist)); } catch(e) {}
    }
    return hist;
  }
  // 趋势线：优先用后端按天统计的真实数据（/admin/trend），
  // 无对应指标时退回「本地记录每次刷新值」的降级方式（仅作参考，会标注）。
  //
  // 旧的纯 localStorage 实现已废弃：它只在管理员打开后台时采样、最多 10 点、
  // 换浏览器就归零，画出来的曲线并不能反映真实趋势。
  let trendCache = null;          // { imgview: [...], pageview: [...], ... }
  let trendCollected = 0;

  async function loadTrend() {
    try {
      const r = await adminFetch('/admin/trend?days=30', { headers: authH() });
      if (!r.ok) return;
      const d = await r.json();
      trendCache = d.series || null;
      trendCollected = d.collectedMetrics ?? 0;
    } catch { /* 拉不到就退回降级方式 */ }
  }

  function sparkSvg(values, opts = {}) {
    const w = 52, h = 16;
    if (!values || values.length < 2) return '';
    const min = Math.min(...values), max = Math.max(...values);
    const pts = values.map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = max === min ? h / 2 : h - ((v - min) / (max - min)) * h;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" fill="none">' +
      '<polyline points="' + pts + '" stroke="' + (opts.color || 'var(--color-brand)') + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function renderSpark(elId, metric, fallbackId, fallbackValue) {
    const el = document.getElementById(elId);
    if (!el) return;

    // 1) 真实按天数据
    const series = trendCache && metric ? trendCache[metric] : null;
    if (series && series.length >= 2 && series.some(p => p.count > 0)) {
      const counts = series.map(p => p.count);
      const today = counts[counts.length - 1], yday = counts[counts.length - 2];
      const flat = today === yday;
      const up = today > yday;
      const delta = yday !== 0 ? Math.abs((today - yday) / yday) * 100 : (today > 0 ? 100 : 0);
      const color = flat ? 'var(--color-tx-3)' : (up ? 'var(--color-green)' : 'var(--color-red)');
      const txt = flat ? '持平' : ((up ? '↑ ' : '↓ ') + (delta >= 1000 ? Math.round(delta) : delta.toFixed(1)) + '%');
      el.innerHTML = sparkSvg(counts, { color }) +
        '<span class="font-mono text-2xs font-bold" style="color:' + color + '" title="今日 ' + today + ' / 昨日 ' + yday + '">' + txt + '</span>';
      return;
    }

    // 2) 还没积累够数据：说明清楚，不画假线
    if (metric && trendCache) {
      el.innerHTML = '<span class="text-2xs text-tx-3">趋势数据积累中</span>';
      return;
    }

    // 3) 无对应指标（如图片总数、存储用量）：沿用本地记录，并标注来源
    const hist = sparkTrack(fallbackId, fallbackValue);
    if (hist.length < 2) { el.innerHTML = ''; return; }
    const prev = hist[hist.length - 2], curr = hist[hist.length - 1];
    const flat = curr === prev;
    const up = curr > prev;
    const delta = prev !== 0 ? Math.abs((curr - prev) / prev) * 100 : (curr > 0 ? 100 : 0);
    const color = flat ? 'var(--color-tx-3)' : (up ? 'var(--color-green)' : 'var(--color-red)');
    const deltaTxt = flat ? '持平' : ((up ? '↑ ' : '↓ ') + (delta >= 1000 ? Math.round(delta) : delta.toFixed(1)) + '%');
    el.innerHTML = sparkSvg(hist, { color }) +
      '<span class="font-mono text-2xs font-bold" style="color:' + color + '" title="本地记录，非服务端历史">' + deltaTxt + '</span>' +
      '<span class="text-2xs text-tx-3">本地</span>';
  }

  async function loadDashboard() {
    // 趋势数据要在渲染卡片前拿到（renderSpark 依赖 trendCache）
    await loadTrend();
    const [sRes, iRes, pRes, psRes, prRes, prsRes] = await Promise.all([
      adminFetch('/admin/stats',           { headers: authH() }),
      adminFetch('/admin/all-image-stats', { headers: authH() }),
      adminFetch('/admin/pages',           { headers: authH() }),
      adminFetch('/admin/all-page-stats',  { headers: authH() }),
      adminFetch('/admin/protos',          { headers: authH() }),
      adminFetch('/admin/all-proto-stats', { headers: authH() }),
    ]);
    // 任一并行请求返回 401 都视为登录失效
    if ([sRes, iRes, pRes, psRes, prRes, prsRes].some(r => r.status === 401)) { handleUnauth(); return; }
    if (!sRes.ok) { console.error('loadDashboard stats failed', sRes.status); return; }
    const { totalImages, totalSize } = await sRes.json();
    const { stats }   = iRes.ok  ? await iRes.json()  : { stats: {} };
    const { pages }   = pRes.ok  ? await pRes.json()  : { pages: [] };
    const { stats: pgStats } = psRes.ok ? await psRes.json() : { stats: {} };
    const { protos = [] }    = prRes.ok  ? await prRes.json()  : {};
    const { stats: protoStats = {} } = prsRes.ok ? await prsRes.json() : {};
    allStats = stats;
    allPageStats = pgStats;

    document.getElementById('statImages').textContent = totalImages.toLocaleString();
    renderSpark('statImagesSpark', 'upload', 'images', totalImages);
    const { val, unit } = fmtSizeParts(totalSize);
    document.getElementById('statSize').textContent = val;
    document.getElementById('statSizeUnit').textContent = unit;
    renderSpark('statSizeSpark', null, 'size', totalSize);
    const freeGb = Math.max(0, 10 - totalSize/1073741824);
    document.getElementById('statFree').textContent = freeGb.toFixed(2);
    renderSpark('statFreeSpark', null, 'free', freeGb);
    const totalViews = Object.values(stats).reduce((s,v) => s+(v.count??0), 0);
    document.getElementById('statViews').textContent = totalViews.toLocaleString();
    renderSpark('statViewsSpark', 'imgview', 'views', totalViews);
    document.getElementById('statPages').textContent = pages.length.toLocaleString();
    renderSpark('statPagesSpark', null, 'pages', pages.length);
    const totalPageViews = Object.values(pgStats).reduce((s,v) => s+(v.count??0), 0);
    document.getElementById('statPageViews').textContent = totalPageViews.toLocaleString();
    renderSpark('statPageViewsSpark', 'pageview', 'pageviews', totalPageViews);

    // Tab count badges
    const imgWithViews = Object.values(stats).filter(s => (s.count??0) > 0).length;
    const pgWithViews  = Object.values(pgStats).filter(s => (s.count??0) > 0).length;
    const prWithViews  = Object.values(protoStats).filter(s => (s.count??0) > 0).length;
    document.getElementById('dashImgCount').textContent   = imgWithViews || Object.keys(stats).length;
    document.getElementById('dashPgCount').textContent    = pgWithViews  || pages.length;
    document.getElementById('dashProtoCount').textContent = prWithViews  || protos.length;

    // ── 图片 Tab ──
    const TYPE_IMG = '<span class="text-2xs font-semibold px-2 py-1 rounded-xs bg-green-g text-green border border-green-r">图片</span>';
    const sortedImg = Object.entries(stats).sort((a,b) => (b[1].count??0)-(a[1].count??0)).slice(0,10);
    // 取值只算一次：桌面行与移动卡片都吃 imgModel
    const imgModel = (k, s) => ({ key: k, count: (s.count??0).toLocaleString(), last: s.lastAccess ? timeAgo(s.lastAccess) : '—' });
    document.getElementById('topImagesBody').innerHTML = sortedImg.length
      ? sortedImg.map(([k,s]) => {
          const m = imgModel(k, s);
          return '<tr>'
            + '<td><img class="h-8 w-8 cursor-pointer rounded-xs border border-bd-2 object-cover" src="' + origin + '/' + k + '" loading="lazy" onclick="openLightbox(' + jsStr(k) + ')"></td>'
            + '<td class="font-mono text-sm text-tx-3"><div class="truncate" title="' + escAttr(k) + '">' + esc(k) + '</div></td>'
            + '<td>' + TYPE_IMG + '</td>'
            + '<td class="font-mono text-sm font-bold text-tx">' + m.count + '</td>'
            + '<td class="text-sm text-tx-2">' + m.last + '</td>'
            + '<td><button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" onclick="openStatsModal(' + jsStr(k) + ')">详情</button></td>'
            + '</tr>';
        }).join('')
      : '<tr><td colspan="6" class="text-center text-tx-3 p-8">暂无访问记录</td></tr>';
    document.getElementById('topImagesCards').innerHTML = sortedImg.length
      ? sortedImg.map(([k,s]) => cardFromHomeImg(imgModel(k, s), TYPE_IMG, origin)).join('')
      : cardEmpty('暂无访问记录');

    // ── 页面 Tab ──
    const TYPE_PG = '<span class="text-2xs font-semibold px-2 py-px rounded bg-amber-g text-amber border border-amber-r">页面</span>';
    const pageMap = {};
    pages.forEach(p => pageMap[p.slug] = { title: p.title || p.slug, type: p.type || 'markdown' });
    const sortedPg = Object.entries(pgStats).sort((a,b) => (b[1].count??0)-(a[1].count??0)).slice(0,10);
    const pgModel = (slug, s) => {
      const pm = pageMap[slug] || { title: slug, type: '' };
      return { slug: slug, title: pm.title, count: (s.count??0).toLocaleString(), last: s.lastAccess ? timeAgo(s.lastAccess) : '—' };
    };
    document.getElementById('topPagesBody').innerHTML = sortedPg.length
      ? sortedPg.map(([slug,s]) => {
          const m = pgModel(slug, s);
          return '<tr>'
            + '<td>'
            + '<div class="truncate font-medium text-sm text-tx" title="' + escAttr(m.title) + '">' + esc(m.title) + '</div>'
            + '<div class="truncate font-mono text-xs text-tx-3 mt-1">/p/' + esc(slug) + '</div>'
            + '</td>'
            + '<td>' + TYPE_PG + '</td>'
            + '<td class="font-mono text-sm font-bold text-tx">' + m.count + '</td>'
            + '<td class="text-sm text-tx-2">' + m.last + '</td>'
            + '<td><button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" data-title="' + escAttr(m.title) + '" onclick="openPageStatsModal(' + jsStr(slug) + ',this.dataset.title)">详情</button></td>'
            + '</tr>';
        }).join('')
      : '<tr><td colspan="5" class="text-center text-tx-3 p-8">暂无访问记录</td></tr>';
    document.getElementById('topPagesCards').innerHTML = sortedPg.length
      ? sortedPg.map(([slug,s]) => cardFromHomePage(pgModel(slug, s), TYPE_PG)).join('')
      : cardEmpty('暂无访问记录');

    // ── 原型 Tab ──
    const TYPE_PT = \`<span class="text-2xs font-semibold px-2 py-px rounded bg-[rgba(200,200,200,.08)] text-tx-a border border-[rgba(200,200,200,.15)]">原型</span>\`;
    const protoMap = {};
    protos.forEach(p => protoMap[p.protoId] = p);
    const sortedPr = Object.entries(protoStats).sort((a,b) => (b[1].count??0)-(a[1].count??0)).slice(0,10);
    const protoTitleCell = (id, pm) => {
      const title = pm.title || id;
      const lock  = pm.hasPassword ? ' <span class="inline-flex text-amber" title="已加密"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V4.5a3 3 0 0 1 6 0V7"/></svg></span>' : '';
      const ver   = (pm.version ?? 1) > 0
        ? \` <span class="font-mono text-2xs font-semibold px-1 py-px rounded-xs bg-white/[.06] text-tx-2 border border-bd">v\${pm.version ?? 1}</span>\`
        : '';
      return \`
        <div class="flex min-w-0 items-center gap-1">
          <span class="truncate font-medium text-sm text-tx" title="\${escAttr(title)}">\${esc(title)}</span>\${lock}\${ver}
        </div>
        <div class="truncate font-mono text-xs text-tx-3 mt-1">/proto/\${esc(id)}/</div>\`;
    };
    const protoActions = (id, pm) => {
      const url = location.origin + '/proto/' + id + '/';
      const previewUrl = url + (pm.accessPassword ? '?pwd=' + encodeURIComponent(pm.accessPassword) : '');
      const pwdAttr = pm.accessPassword ? \` data-pwd="\${escAttr(pm.accessPassword)}"\` : '';
      return \`<div class="flex gap-1 flex-wrap">
        <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" data-url="\${url}"\${pwdAttr} onclick="copyProtoAddr(this)">复制地址</button>
        <a href="\${previewUrl}" target="_blank" class="inline-flex min-h-8 items-center justify-center gap-1 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs no-underline">预览</a>
        <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" data-title="\${escAttr(pm.title||id)}" onclick="openProtoStatsModal(\${jsStr(id)},this.dataset.title)">统计数据</button>
      </div>\`;
    };
    // 原型行模型：桌面 tr 与移动卡片共用，预览地址只在这里拼一次
    const prModel = (id, s, pm) => ({
      id: id, pm: pm,
      title: pm.title || id,
      owner: pm.owner || '—',
      count: (s ? (s.count ?? 0) : 0).toLocaleString(),
      last: s && s.lastAccess ? timeAgo(s.lastAccess) : '—',
      previewUrl: location.origin + '/proto/' + id + '/' + (pm.accessPassword ? '?pwd=' + encodeURIComponent(pm.accessPassword) : '')
    });
    const prList = sortedPr.length
      ? sortedPr.map(([id,s]) => prModel(id, s, protoMap[id] || { title: id, owner: '—' }))
      : protos.slice(0,10).map(pm => prModel(pm.protoId, null, pm));
    const prRows = prList.length
      ? prList.map(m => '<tr>'
          + '<td>' + protoTitleCell(m.id, m.pm) + '</td>'
          + '<td>' + TYPE_PT + '</td>'
          + '<td class="text-sm text-tx-2"><div class="truncate" title="' + escAttr(m.owner) + '">' + esc(m.owner) + '</div></td>'
          + '<td class="font-mono text-sm font-bold text-tx">' + m.count + '</td>'
          + '<td class="text-sm text-tx-2">' + m.last + '</td>'
          + '<td>' + protoActions(m.id, m.pm) + '</td>'
          + '</tr>').join('')
      : '<tr><td colspan="6" class="text-center text-tx-3 p-8">暂无原型</td></tr>';
    document.getElementById('topProtosBody').innerHTML = prRows;
    document.getElementById('topProtosCards').innerHTML = prList.length
      ? prList.map(m => cardFromHomeProto(m, TYPE_PT)).join('')
      : cardEmpty('暂无原型');
  }

  // ── Gallery ─────────────────────────────────────────────────────────────────
  // ── 图库：服务端搜索 / 筛选 / 排序 ─────────────────────────────────────────
  // 此前是「拉回 50 条 → 本地 filter」：只能按 key 搜、只搜已加载的部分，更搜不到
  // 原始文件名和标签。现在查询参数交给服务端（/list 管理端分支，见 src/list.js），
  // 搜索覆盖 key / 文件名 / 标签 / 归属用户，排序是全局的而不是只排当前页。
  let galleryQuery = '';
  let gallerySort  = 'uploaded';
  let galleryOrder = 'desc';
  let galleryTotal = null;
  let galleryNext  = null;   // { cursor } | { offset }

  async function loadGallery(reset = false) {
    if (reset) { allImages = []; galleryNext = null; selected.clear(); updateBulkBar(); }
    if (!Object.keys(allStats).length) {
      const r = await adminFetch('/admin/all-image-stats', { headers: authH() });
      if (r.ok) allStats = (await r.json()).stats;
    }
    const p = new URLSearchParams({ limit: '50', sort: gallerySort, order: galleryOrder });
    if (galleryQuery.trim()) p.set('q', galleryQuery.trim());
    if (galleryNext && galleryNext.cursor) p.set('cursor', galleryNext.cursor);
    if (galleryNext && galleryNext.offset != null) p.set('offset', String(galleryNext.offset));

    const res = await adminFetch('/list?' + p.toString(), { headers: authH() });
    if (res.status === 401) { handleUnauth(); return; }
    if (!res.ok) { toast('图库加载失败（' + res.status + '）', 'error'); return; }
    const data = await res.json();
    allImages = reset ? data.items : [...allImages, ...data.items];
    galleryTotal = data.total == null ? null : data.total;
    galleryNext = data.nextOffset != null ? { offset: data.nextOffset } : (data.cursor ? { cursor: data.cursor } : null);
    document.getElementById('loadMoreWrap').style.display = galleryNext ? 'flex' : 'none';
    const hint = document.getElementById('galleryHint');
    if (hint) {
      const n = galleryTotal != null ? '共 ' + galleryTotal + ' 张' : '已加载 ' + allImages.length + ' 张';
      hint.textContent = data.degraded ? n + ' · 当前存储不支持按文件名搜索' : n;
    }
    renderGallery();
  }

  let gallerySearchTid = null;
  document.getElementById('gallerySearch').addEventListener('input', (e) => {
    galleryQuery = e.target.value;
    clearTimeout(gallerySearchTid);
    gallerySearchTid = setTimeout(() => loadGallery(true), 260);
  });
  document.getElementById('gallerySort').addEventListener('change', (e) => {
    const parts = String(e.target.value).split(':');
    gallerySort = parts[0] || 'uploaded';
    galleryOrder = parts[1] || 'desc';
    loadGallery(true);
  });
  document.getElementById('refreshGallery').addEventListener('click', () => { allStats = {}; loadGallery(true); });
  document.getElementById('loadMoreBtn').addEventListener('click', () => loadGallery(false));
  document.getElementById('selectAllBtn').addEventListener('click', () => { filtered().forEach(i => selected.add(i.key)); updateBulkBar(); renderGallery(); });
  document.getElementById('clearSelectBtn').addEventListener('click', () => { selected.clear(); updateBulkBar(); renderGallery(); });
  document.getElementById('bulkCopyBtn').addEventListener('click', () => {
    navigator.clipboard.writeText([...selected].map(k => origin+'/'+k).join('\\n'));
    toast('已复制 ' + selected.size + ' 条链接');
  });
  document.getElementById('bulkDeleteBtn').addEventListener('click', async () => {
    const keys = [...selected];
    if (!confirm('确认将选中的 ' + keys.length + ' 张图片移入回收站？（30 天后自动清理，可在用户端「回收站」恢复）')) return;
    const btn = document.getElementById('bulkDeleteBtn');
    btn.disabled = true;
    let ok = 0, fail = 0;
    // 只从列表里移除**真的删成功**的 key：失败的那几张要留着（并保持选中以便重试），
    // 否则 403/网络错误的图会从界面上消失，刷新后又冒出来。
    const removed = new Set();
    for (const k of keys) {
      try { await doDelete(k); ok++; removed.add(k); } catch { fail++; }
      btn.textContent = '删除中 (' + (ok + fail) + '/' + keys.length + ')';
    }
    btn.disabled = false; btn.textContent = '批量删除';
    allImages = allImages.filter(i => !removed.has(i.key));
    removed.forEach(k => selected.delete(k));
    updateBulkBar(); renderGallery();
    toast(fail ? '删除完成：' + ok + ' 成功，' + fail + ' 失败' : '已删除 ' + ok + ' 张图片', fail ? 'warn' : 'success');
  });

  // 服务端已经做过搜索/筛选，这里不再本地过滤（否则会二次过滤掉分页外的结果）
  function filtered() { return allImages; }
  function renderGallery() {
    const items = filtered();
    document.getElementById('galleryEmpty').style.display = items.length ? 'none' : 'block';
    document.getElementById('galleryGrid').innerHTML = items.map(item => {
      const views = item.views ?? allStats[item.key]?.count ?? 0;
      const title = item.name || item.key;
      const tagsLine = (item.tags && item.tags.length)
        ? '<div class="mt-1 truncate text-2xs text-tx-3" title="' + escAttr(item.tags.join(', ')) + '">' + esc(item.tags.join(' · ')) + '</div>'
        : '';
      return \`<div class="gitem group relative cursor-pointer overflow-hidden rounded-md border border-bd bg-bg-3 transition hover:border-bd-2 hover:shadow-sm [&.selected]:border-tx-2 [&.selected]:shadow-[0_0_0_1px_var(--color-tx-2)]\${selected.has(item.key)?' selected':''}" onclick="handleGitem(event,'\${item.key}')">
        <div class="checkbox absolute left-2 top-2 flex h-4 w-4 items-center justify-center rounded-xs border border-bd-2 bg-black/75 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-[.selected]:opacity-100 group-[.selected]:border-tx-2 group-[.selected]:bg-tx-2"><svg class="h-3 w-3 fill-none stroke-white stroke-[2.5]" viewBox="0 0 12 12"><polyline points="1.5,6 5,9.5 10.5,2.5"/></svg></div>
        <img class="block h-auto w-full aspect-square bg-bg-2 object-cover" src="\${origin}/\${item.key}" loading="lazy">
        <div class="px-2 py-2">
          \${title === item.key
            ? '<div class="truncate font-mono text-2xs text-tx-3" title="' + escAttr(item.key) + '">' + esc(item.key) + '</div>'
            : '<div class="truncate text-xs font-medium text-tx" title="' + escAttr(title) + '">' + esc(title) + '</div>'
              + '<div class="truncate font-mono text-2xs text-tx-3" title="' + escAttr(item.key) + '">' + esc(item.key) + '</div>'}
          \${tagsLine}
          <div class="mt-1 flex justify-between"><span class="truncate text-2xs text-tx-3">\${esc([item.owner, fmtSize(item.size)].filter(Boolean).join(' · '))}</span><span class="font-mono text-2xs font-semibold text-tx-a">\${views?views+' 次':''}</span></div>
          <div class="mt-2 flex gap-1">
            <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" onclick="event.stopPropagation();copyText('\${origin}/\${item.key}',this)">复制</button>
            <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" onclick="event.stopPropagation();openStatsModal('\${item.key}')">统计</button>
            <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-red-r bg-red-g px-3 py-2 text-sm font-semibold leading-tight text-red transition hover:bg-red-r !px-2 !py-1 !text-xs" onclick="event.stopPropagation();deleteSingle('\${item.key}')">删除</button>
          </div>
        </div>
      </div>\`;
    }).join('');
  }
  function handleGitem(e, key) { if (e.target.closest('button')) return; if (selected.size > 0 || e.target.closest('.checkbox')) { toggleSel(key); } else { openLightbox(key); } }
  function toggleSel(key) { if (selected.has(key)) selected.delete(key); else selected.add(key); updateBulkBar(); renderGallery(); }
  function updateBulkBar() { const n=selected.size; document.getElementById('bulkBar').className=BULK_BAR_BASE+(n?' show':''); document.getElementById('bulkCount').textContent='已选 '+n+' 张'; }
  async function deleteSingle(key) {
    if (!confirm('确认删除？')) return;
    try { await doDelete(key); }
    catch (e) { toast('删除失败：' + (e && e.message ? e.message : '未知错误'), 'error'); return; }
    allImages=allImages.filter(i=>i.key!==key); selected.delete(key); updateBulkBar(); renderGallery(); toast('已删除');
  }
  // 必须把失败抛出去：调用方（单删/批量/灯箱）都靠它判断成败，
  // 否则 403/409/网络错误也会被当成「删除成功」而从列表里抹掉。
  async function doDelete(key) {
    const res = await adminFetch('/delete/'+key, { method:'DELETE', headers:authH() });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || ('HTTP ' + res.status));
    }
  }

  // ── 回收站（管理端视角）────────────────────────────────────────────────────
  // 复用用户端同一套 /api/trash：后端 resolveActor 认 admin token 并按角色
  // 决定范围（管理员=所有用户），所以这里不复制接口，只换管理视图。
  // 「按用户分级」体现在两处：用户下拉筛选 + 列表按 owner 分组。
  let trashData = null, trashQuery = '', trashOwner = '', trashType = '';

  async function loadTrash() {
    const empty = document.getElementById('trashEmpty');
    empty.style.display = 'block';
    empty.textContent = '加载中…';
    document.getElementById('trashGroups').innerHTML = '';
    document.getElementById('trashSummary').textContent = '';
    const res = await adminFetch('/api/trash', { headers: authH() });
    if (res.status === 401) { handleUnauth(); return; }
    if (!res.ok) { empty.textContent = '加载失败（' + res.status + '）'; return; }
    trashData = await res.json();
    renderTrash();
  }

  function trashDaysLeft(deletedAt, days) {
    const left = Math.ceil((deletedAt + days * 86400000 - Date.now()) / 86400000);
    return left > 0 ? left + ' 天后清理' : '即将清理';
  }

  // 用 HTML 实体写 onclick 里的引号，避免在外层模板字符串里堆反斜杠
  function trashAction(fnName, type, id) {
    return 'onclick="' + fnName + '(&#39;' + type + '&#39;,' + jsStr(id) + ')"';
  }

  function renderTrash() {
    const data = trashData || {};
    const retention = data.retentionDays ?? 30;
    const q = trashQuery.trim().toLowerCase();

    const allImages = data.images || [];
    const allProtos = data.protos || [];

    // 用户下拉：按当前数据重建，尽量保留已选值
    const owners = [...new Set([
      ...allImages.map(i => i.owner), ...allProtos.map(p => p.owner),
    ].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh'));
    const sel = document.getElementById('trashOwner');
    if (sel) {
      const cur = sel.value || trashOwner;
      sel.innerHTML = '<option value="">全部用户</option>'
        + owners.map(o => '<option value="' + escAttr(o) + '">' + esc(o) + '</option>').join('');
      sel.value = owners.includes(cur) ? cur : '';
    }

    let images = trashType && trashType !== 'image' ? [] : allImages;
    let protos = trashType && trashType !== 'proto' ? [] : allProtos;
    const hit = (owner, id, title) => !q
      || String(id).toLowerCase().includes(q)
      || String(title || '').toLowerCase().includes(q)
      || String(owner || '').toLowerCase().includes(q);
    images = images.filter(it => hit(it.owner, it.key, it.name));
    protos = protos.filter(it => hit(it.owner, it.protoId, it.title));
    if (trashOwner) {
      images = images.filter(it => it.owner === trashOwner);
      protos = protos.filter(it => it.owner === trashOwner);
    }

    const total = images.length + protos.length;
    document.getElementById('trashSummary').textContent = (allImages.length || allProtos.length)
      ? (total
          ? '当前显示 ' + total + ' 项：' + images.length + ' 张图片、' + protos.length + ' 个原型（保留 ' + retention + ' 天）'
          : '没有匹配的删除项')
      : '';

    const empty = document.getElementById('trashEmpty');
    const host = document.getElementById('trashGroups');
    if (!total) {
      empty.style.display = 'block';
      empty.textContent = (allImages.length || allProtos.length) ? '没有匹配的删除项' : '回收站为空';
      host.innerHTML = '';
      document.getElementById('trashCards').innerHTML = cardEmpty(empty.textContent);
      return;
    }
    empty.style.display = 'none';

    const groups = new Map();
    const push = (owner, kind, item) => {
      const o = owner || '（未登记用户）';
      if (!groups.has(o)) groups.set(o, { images: [], protos: [] });
      groups.get(o)[kind].push(item);
    };
    images.forEach(it => push(it.owner, 'images', it));
    protos.forEach(it => push(it.owner, 'protos', it));

    const ROW_BTN = 'inline-flex min-h-7 items-center justify-center rounded-sm border border-bd bg-bg-4 px-2 py-1 text-xs font-semibold text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx';
    const ROW_BTN_RED = 'inline-flex min-h-7 items-center justify-center rounded-sm border border-red-r bg-red-g px-2 py-1 text-xs font-semibold text-red transition hover:bg-red-r';
    const TYPE_IMG = '<span class="rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">图片</span>';
    const TYPE_PROTO = '<span class="rounded-xs border border-[rgba(200,200,200,.15)] bg-[rgba(200,200,200,.08)] px-2 py-px text-2xs font-semibold text-tx-a">原型</span>';

    const cards = [];
    // 表头：行内各列是定宽的，标题对齐要靠同一组宽度
    let html = '<div class="flex items-center gap-3 border-b border-bd-2 bg-bg-2 px-3 py-2 text-2xs font-bold uppercase tracking-[.1em] text-tx-3">'
      + '<span class="w-10 shrink-0"></span>'
      + '<span class="min-w-0 flex-1">文件名 / 标题</span>'
      + '<span class="w-[56px] shrink-0">类型</span>'
      + '<span class="w-[100px] shrink-0">删除时间</span>'
      + '<span class="w-22 shrink-0">剩余</span>'
      + '<span class="w-[116px] shrink-0">操作</span>'
      + '</div>';
    for (const entry of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0], 'zh'))) {
      const owner = entry[0], g = entry[1];
      const parts = [];
      if (g.images.length) parts.push(g.images.length + ' 张图片');
      if (g.protos.length) parts.push(g.protos.length + ' 个原型');
      html += '<div class="flex items-center gap-2 border-y border-bd-2 bg-bg-2 px-3 py-2 first:border-t-0">'
        + '<span class="text-sm font-bold text-tx">' + esc(owner) + '</span>'
        + '<span class="text-xs text-tx-3">' + parts.join(' · ') + '</span>'
        + '</div>';

      for (const it of g.images) {
        // 一行取值只算一次：桌面定宽行与移动卡片共用
        const m = {
          kindKey: 'image|' + it.key,
          title: it.name || it.key,
          sub: esc(it.key),
          badge: TYPE_IMG,
          thumb: '<img class="h-10 w-10 rounded-sm border border-bd-2 bg-bg-2 object-cover" src="' + origin + '/' + encodeURI(it.key) + '" loading="lazy" alt="">',
          deletedText: timeAgo(it.deletedAt),
          leftText: trashDaysLeft(it.deletedAt, retention),
          owner: owner,
          and: trashAction('adminRestoreTrash', 'image', it.key),
          purge: trashAction('adminPurgeTrash', 'image', it.key)
        };
        html += '<div class="flex items-center gap-3 border-b border-bd px-3 py-2">'
          + '<img class="h-10 w-10 shrink-0 rounded-sm border border-bd-2 bg-bg-2 object-cover" src="' + origin + '/' + encodeURI(it.key) + '" loading="lazy">'
          + '<div class="min-w-0 flex-1">'
          +   '<div class="truncate text-sm font-medium text-tx" title="' + escAttr(m.title) + '">' + esc(m.title) + '</div>'
          +   '<div class="truncate font-mono text-2xs text-tx-3">' + esc(it.key) + '</div>'
          + '</div>'
          + '<span class="w-[56px] shrink-0">' + TYPE_IMG + '</span>'
          + '<span class="w-[100px] shrink-0 text-xs text-tx-3">' + m.deletedText + '</span>'
          + '<span class="w-22 shrink-0 text-xs text-tx-3">' + m.leftText + '</span>'
          + '<div class="flex shrink-0 gap-2">'
          +   '<button class="' + ROW_BTN + '" ' + m.and + '>恢复</button>'
          +   '<button class="' + ROW_BTN_RED + '" ' + m.purge + '>彻底删除</button>'
          + '</div></div>';
        cards.push(cardFromTrash(m));
      }

      for (const it of g.protos) {
        const m = {
          kindKey: 'proto|' + it.protoId,
          title: it.title || it.protoId,
          sub: esc(it.protoId) + ' · ' + (it.fileCount ?? '—') + ' 个文件 · ' + fmtSize(it.totalSize || 0),
          badge: TYPE_PROTO,
          thumb: '<div class="flex h-10 w-10 items-center justify-center rounded-sm border border-bd-2 bg-bg-2 text-tx-3"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2h12v5l-8 8H2V2z"/><line x1="5" y1="2" x2="5" y2="5"/><line x1="8" y1="2" x2="8" y2="4"/></svg></div>',
          deletedText: timeAgo(it.deletedAt),
          leftText: trashDaysLeft(it.deletedAt, retention),
          owner: owner,
          and: trashAction('adminRestoreTrash', 'proto', it.protoId),
          purge: trashAction('adminPurgeTrash', 'proto', it.protoId)
        };
        html += '<div class="flex items-center gap-3 border-b border-bd px-3 py-2">'
          + '<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-bd-2 bg-bg-2 text-tx-3"><svg class="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2h12v5l-8 8H2V2z"/><line x1="5" y1="2" x2="5" y2="5"/><line x1="8" y1="2" x2="8" y2="4"/></svg></div>'
          + '<div class="min-w-0 flex-1">'
          +   '<div class="truncate text-sm font-medium text-tx" title="' + escAttr(m.title) + '">' + esc(m.title) + '</div>'
          +   '<div class="truncate font-mono text-2xs text-tx-3">' + esc(it.protoId) + ' · ' + (it.fileCount ?? '—') + ' 个文件 · ' + fmtSize(it.totalSize || 0) + '</div>'
          + '</div>'
          + '<span class="w-[56px] shrink-0">' + TYPE_PROTO + '</span>'
          + '<span class="w-[100px] shrink-0 text-xs text-tx-3">' + m.deletedText + '</span>'
          + '<span class="w-22 shrink-0 text-xs text-tx-3">' + m.leftText + '</span>'
          + '<div class="flex shrink-0 gap-2">'
          +   '<button class="' + ROW_BTN + '" ' + m.and + '>恢复</button>'
          +   '<button class="' + ROW_BTN_RED + '" ' + m.purge + '>彻底删除</button>'
          + '</div></div>';
        cards.push(cardFromTrash(m));
      }
    }
    host.innerHTML = html;
    document.getElementById('trashCards').innerHTML = cards.join('');
  }

  window.adminRestoreTrash = async function (type, id) {
    const payload = type === 'image' ? { type: type, key: id } : { type: type, protoId: id };
    const res = await adminFetch('/api/trash/restore', { method: 'POST', headers: authH(), body: JSON.stringify(payload) });
    if (res.status === 401) { handleUnauth(); return; }
    if (!res.ok) { toast('恢复失败（' + res.status + '）', 'error'); return; }
    toast('已恢复');
    await loadTrash();
    if (type === 'image') { allStats = {}; loadGallery(true); } else { loadAdminProtos(); }
  };

  window.adminPurgeTrash = async function (type, id) {
    if (!confirm('彻底删除后无法恢复，确定？')) return;
    const payload = type === 'image' ? { type: type, key: id } : { type: type, protoId: id };
    const res = await adminFetch('/api/trash/purge', { method: 'DELETE', headers: authH(), body: JSON.stringify(payload) });
    if (res.status === 401) { handleUnauth(); return; }
    if (!res.ok) { toast('删除失败（' + res.status + '）', 'error'); return; }
    toast('已彻底删除');
    loadTrash();
  };

  let trashSearchTid = null;
  document.getElementById('trashSearch').addEventListener('input', (e) => {
    trashQuery = e.target.value;
    clearTimeout(trashSearchTid);
    trashSearchTid = setTimeout(renderTrash, 200);
  });
  document.getElementById('trashOwner').addEventListener('change', (e) => { trashOwner = e.target.value; renderTrash(); });
  document.getElementById('trashType').addEventListener('change', (e) => { trashType = e.target.value; renderTrash(); });
  document.getElementById('trashRefresh').addEventListener('click', loadTrash);

  // 把一次修改（可见性/标签）同步进本地列表并重绘，避免整表重新拉取
  async function syncImageMeta(key, patch) {
    const i = allImages.findIndex(x => x.key === key);
    if (i !== -1) allImages[i] = { ...allImages[i], ...patch };
    renderGallery();
  }

  // ── 管理端标签编辑 ───────────────────────────────────────────────────────────
  // 管理端此前没有标签 UI（用户端有），列表接口也不带 tags —— 标签存在
  // imgmeta 的 value 里，不在 list 返回的 metadata 中，所以打开时单独取一次。
  let adminTagKey = '', adminTagDraft = [];

  async function openAdminTagEditor(key) {
    adminTagKey = key;
    adminTagDraft = [];
    document.getElementById('adminTagTarget').textContent = key;
    document.getElementById('adminTagList').innerHTML = '<span class="text-sm text-tx-3">加载中…</span>';
    document.getElementById('adminTagModal').classList.add('show');
    try {
      const r = await adminFetch('/api/image/' + encodeURIComponent(key) + '/meta', { headers: authH() });
      if (r.ok) {
        const d = await r.json();
        adminTagDraft = Array.isArray(d.tags) ? [...d.tags] : [];
      }
    } catch {}
    renderAdminTags();
  }

  function renderAdminTags() {
    const el = document.getElementById('adminTagList');
    el.innerHTML = adminTagDraft.length
      ? adminTagDraft.map((t, i) => \`<span class="inline-flex items-center gap-1 rounded-xs border border-bd bg-bg-3 px-2 py-1 text-xs font-semibold text-tx-2">\${esc(t)}<button class="text-tx-3 transition hover:text-red" data-tag-i="\${i}" title="移除">×</button></span>\`).join('')
      : '<span class="text-sm text-tx-3">暂无标签</span>';
    el.querySelectorAll('[data-tag-i]').forEach(b => {
      b.addEventListener('click', () => { adminTagDraft.splice(Number(b.dataset.tagI), 1); renderAdminTags(); });
    });
  }

  document.getElementById('adminTagModalClose').addEventListener('click', () => document.getElementById('adminTagModal').classList.remove('show'));
  document.getElementById('adminTagModal').addEventListener('click', e => { if (e.target === document.getElementById('adminTagModal')) document.getElementById('adminTagModal').classList.remove('show'); });
  document.getElementById('adminTagAdd').addEventListener('click', () => {
    const inp = document.getElementById('adminTagInput');
    // 安全过滤（去 HTML 危险字符）由后端 normalizeTags 统一负责，前端只做 trim 与长度限制
    const t = String(inp.value || '').trim().slice(0, 24);
    inp.value = '';
    if (!t) return;
    if (adminTagDraft.length >= 10) { toast('最多 10 个标签', 'warn'); return; }
    if (adminTagDraft.some(x => x.toLowerCase() === t.toLowerCase())) { toast('标签已存在', 'warn'); return; }
    adminTagDraft.push(t);
    renderAdminTags();
  });
  document.getElementById('adminTagInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('adminTagAdd').click(); }
  });
  document.getElementById('adminTagSave').addEventListener('click', async () => {
    const btn = document.getElementById('adminTagSave');
    btn.disabled = true;
    try {
      const r = await adminFetch('/api/image/' + encodeURIComponent(adminTagKey) + '/tags', {
        method: 'PATCH',
        headers: { ...authH(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: adminTagDraft }),
      });
      if (!r.ok) { const d = await r.json().catch(()=>({})); toast('保存失败：' + (d.error || ('HTTP ' + r.status)), 'error'); return; }
      const { tags } = await r.json();
      await syncImageMeta(adminTagKey, { tags });
      document.getElementById('adminTagModal').classList.remove('show');
      toast('标签已保存');
    } catch { toast('保存失败：网络错误', 'error'); }
    finally { btn.disabled = false; }
  });

  // ── User Management ──────────────────────────────────────────────────────────
  async function loadUsers() {
    document.getElementById('usersBody').innerHTML = '<tr><td colspan="6" class="text-center text-tx-3 p-6">加载中…</td></tr>';
    document.getElementById('usersCards').innerHTML = '<div class="rounded-md border border-bd bg-bg-3 p-6 text-center text-sm text-tx-3">加载中…</div>';
    const res = await adminFetch('/admin/users', { headers: authH() });
    if (!res.ok) return;
    const { users } = await res.json();
    renderUsers(users);
  }

  function timeLeft(ms) {
    if (ms <= 0) return '已过期';
    if (ms < 3600000)  return Math.ceil(ms / 60000) + ' 分钟后过期';
    if (ms < 86400000) return Math.ceil(ms / 3600000) + ' 小时后过期';
    return Math.ceil(ms / 86400000) + ' 天后过期';
  }

  function loginState(u) {
    if (!u.lastLoginAt) return { known: false, active: false, label: '', sub: '从未登录' };
    const ttlMs = (u.tokenTtlDays ?? 7) * 86400000;
    const remaining = u.lastLoginAt + ttlMs - Date.now();
    const active = remaining > 0;
    return { known: true, active: active, label: active ? '活跃' : '离线', sub: timeAgo(u.lastLoginAt) + ' 登录 · ' + timeLeft(remaining) };
  }

  function renderLoginStatus(u) {
    const st = loginState(u);
    if (!st.known) return \`<td class="text-sm text-tx-2 whitespace-nowrap">—</td>\`;
    const dot = st.active
      ? \`<span class="w-2 h-2 rounded-full bg-green shadow-[0_0_5px_rgba(52,211,153,.5)] inline-block shrink-0"></span>\`
      : \`<span class="w-2 h-2 rounded-full bg-tx-3 inline-block shrink-0"></span>\`;
    const label = st.active
      ? \`<span class="text-sm font-semibold text-green">活跃</span>\`
      : \`<span class="text-sm text-tx-3">离线</span>\`;
    return \`<td class="whitespace-nowrap">
      <div class="flex items-center gap-1">\${dot}\${label}</div>
      <div class="mt-1"><span class="text-xs text-tx-3">\${st.sub}</span></div>
    </td>\`;
  }

  // 一行用户 → 一份取值模型；桌面 <tr> 与移动卡片都吃这个模型（只算一次）
  function userModel(u) {
    const p = u.permissions || {};
    const perms = u.isAdmin
      ? \`<span class="inline-flex items-center rounded-xs border border-brand-ring bg-brand-muted px-2 py-1 text-2xs font-semibold text-tx-a">超级管理员</span>\`
      : [
          p.canUpload ? '<span class="inline-flex items-center rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">上传</span>' : '<span class="inline-flex items-center rounded-xs border border-bd bg-white/[.04] px-2 py-1 text-2xs font-semibold text-tx-3">禁止上传</span>',
          p.canDelete ? '<span class="inline-flex items-center rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">删除</span>' : '',
          p.canEdit   ? '<span class="inline-flex items-center rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">编辑</span>' : '',
          p.apiAccess === 'read' ? '<span class="inline-flex items-center rounded-xs border border-amber-r bg-amber-g px-2 py-1 text-2xs font-semibold text-amber">API 只读</span>' : '',
          p.apiAccess === 'off'  ? '<span class="inline-flex items-center rounded-xs border border-bd bg-white/[.04] px-2 py-1 text-2xs font-semibold text-tx-3">API 关闭</span>' : '',
        ].filter(Boolean).join(' ');
    const quota = u.isAdmin ? '<span class="text-tx-3">—</span>' : (u.quota ? \`今日 \${u.quota.daily} 次 · 共 \${u.quota.total} 次\` : '—');
    const limits = u.isAdmin ? '<span class="text-tx-3">无限制</span>' : \`每日 \${p.dailyUploadLimit===-1?'∞':p.dailyUploadLimit} · 总量 \${p.maxTotalUploads===-1?'∞':p.maxTotalUploads}\`;
    const disabled = u.disabled ? '<span class="inline-flex items-center rounded-xs border border-red-r bg-red-g px-2 py-1 text-2xs font-semibold text-red">已禁用</span> ' : '';
    const actions = u.isAdmin ? '' : \`
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs" onclick="openEditUser(\${jsStr(u.username)})">编辑</button>
      <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-red-r bg-red-g px-3 py-2 text-sm font-semibold leading-tight text-red transition hover:bg-red-r !px-2 !py-1 !text-xs" onclick="deleteUser(\${jsStr(u.username)})">删除</button>\`;
    return { p: p, perms: perms, quota: quota, limits: limits, disabled: disabled, actions: actions, st: loginState(u), canManage: !u.isAdmin };
  }

  function cardFromUser(u) {
    const m = userModel(u);
    const dot = '<span class="mr-1 inline-block h-2 w-2 shrink-0 rounded-full ' + (m.st.active ? 'bg-green' : 'bg-tx-3') + '"></span>';
    const stTxt = m.st.known ? dot + esc(m.st.label) : esc('从未登录');
    const quotaTxt = u.isAdmin ? '不限量' : (u.quota ? esc('今日 ' + u.quota.daily + ' · 共 ' + u.quota.total) : '—');
    const limitTxt = u.isAdmin ? '' : esc('日限 ' + (m.p.dailyUploadLimit===-1?'∞':m.p.dailyUploadLimit) + ' · 总限 ' + (m.p.maxTotalUploads===-1?'∞':m.p.maxTotalUploads));
    const badge = u.isAdmin
      ? '<span class="shrink-0 rounded-xs border border-brand-ring bg-brand-muted px-1.5 py-px text-2xs font-semibold text-tx-a">管理员</span>'
      : (u.disabled ? '<span class="shrink-0 rounded-xs border border-red-r bg-red-g px-1.5 py-px text-2xs font-semibold text-red">已禁用</span>' : '');
    return mobCard({
      title: esc(u.username),
      badge: badge,
      meta: mobMetaJoin([stTxt, quotaTxt, limitTxt]),
      kind: m.canManage ? 'user' : '',
      key: u.username
    });
  }

  function renderUsers(users) {
    document.getElementById('usersBody').innerHTML = users.map(u => {
      const m = userModel(u);
      return \`<tr>
        <td class="font-medium">\${m.disabled}\${esc(u.username)}</td>
        <td>\${m.perms}</td>
        <td class="text-sm text-tx-2">\${m.quota}</td>
        <td class="text-sm text-tx-2">\${m.limits}</td>
        \${renderLoginStatus(u)}
        <td>\${m.actions}</td>
      </tr>\`;
    }).join('') || '<tr><td colspan="6" class="text-center text-tx-3 p-6">暂无用户</td></tr>';
    const cards = document.getElementById('usersCards');
    if (!cards) return;
    cards.innerHTML = users.length
      ? users.map(cardFromUser).join('')
      : '<div class="rounded-md border border-bd bg-bg-3 p-8 text-center text-sm text-tx-3">暂无用户</div>';
  }

  document.getElementById('createUserBtn').addEventListener('click', () => openUserModal(null));

  function openUserModal(username) {
    editingUser = username;
    const isEdit = !!username;
    document.getElementById('userModalTitle').textContent = isEdit ? '编辑用户: ' + username : '新建用户';
    document.getElementById('fieldUsername').style.display = isEdit ? 'none' : '';
    document.getElementById('umPassLabel').textContent = isEdit ? '新密码（留空不修改）' : '密码';
    document.getElementById('umUsername').value = '';
    document.getElementById('umPassword').value = '';
    document.getElementById('pmUpload').checked = true;
    document.getElementById('pmDelete').checked = false;
    document.getElementById('pmEdit').checked = false;
    document.getElementById('pmDisabled').checked = false;
    document.getElementById('pmMaxTotal').value = 100;
    document.getElementById('pmDailyLimit').value = 20;
    document.getElementById('pmTokenTtl').value = 7;
    document.getElementById('pmApiAccess').value = 'write';
    document.getElementById('userModalSave').textContent = isEdit ? '保存' : '创建';
    document.getElementById('userModal').classList.add('show');
  }

  function openEditUser(username) {
    // Fetch user info to pre-fill
    adminFetch('/admin/users', { headers: authH() }).then(r => { if (r.status === 401) return null; return r.json(); }).then(data => { if (!data) return; const { users } = data;
      const u = users.find(x => x.username === username);
      if (!u) return;
      openUserModal(username);
      document.getElementById('pmUpload').checked  = u.permissions.canUpload;
      document.getElementById('pmDelete').checked  = u.permissions.canDelete;
      document.getElementById('pmEdit').checked    = u.permissions.canEdit;
      document.getElementById('pmDisabled').checked = u.disabled;
      document.getElementById('pmMaxTotal').value   = u.permissions.maxTotalUploads;
      document.getElementById('pmDailyLimit').value = u.permissions.dailyUploadLimit;
      document.getElementById('pmTokenTtl').value   = u.tokenTtlDays ?? 7;
      document.getElementById('pmApiAccess').value = u.permissions.apiAccess ?? 'write';
    });
  }

  document.getElementById('userModalSave').addEventListener('click', async () => {
    const isEdit = !!editingUser;
    const username = isEdit ? editingUser : document.getElementById('umUsername').value.trim();
    const password = document.getElementById('umPassword').value;
    const permissions = {
      canUpload: document.getElementById('pmUpload').checked,
      canDelete: document.getElementById('pmDelete').checked,
      canEdit:   document.getElementById('pmEdit').checked,
      maxTotalUploads:  parseInt(document.getElementById('pmMaxTotal').value),
      dailyUploadLimit: parseInt(document.getElementById('pmDailyLimit').value),
      apiAccess: document.getElementById('pmApiAccess').value,
    };
    const disabled = document.getElementById('pmDisabled').checked;
    const tokenTtlDays = parseInt(document.getElementById('pmTokenTtl').value) || 7;
    if (!isEdit && !password) { toast('请设置密码'); return; }

    const body = isEdit
      ? { permissions, disabled, tokenTtlDays, ...(password ? { password } : {}) }
      : { username, password, permissions, tokenTtlDays };
    const res = await adminFetch(isEdit ? '/admin/users/' + encodeURIComponent(username) : '/admin/users', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: authH(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) { toast('操作失败: ' + data.error); return; }
    document.getElementById('userModal').classList.remove('show');
    toast(isEdit ? '已更新' : '用户已创建');
    loadUsers();
  });

  async function deleteUser(username) {
    if (!confirm(\`确认删除用户 "\${username}"？\`)) return;
    const res = await adminFetch('/admin/users/' + encodeURIComponent(username), { method: 'DELETE', headers: authH() });
    if (res.ok) { toast('已删除'); loadUsers(); }
    else toast('删除失败');
  }

  ['userModalClose','userModalCancel'].forEach(id => {
    document.getElementById(id).addEventListener('click', () => document.getElementById('userModal').classList.remove('show'));
  });

  // ── Settings ─────────────────────────────────────────────────────────────────
  let enabledTypes = new Set();

  async function loadSettings() {
    const res = await adminFetch('/admin/config', { headers: authH() });
    if (!res.ok) return;
    const cfg = await res.json();
    const mb = Math.round(cfg.maxFileSize / 1048576);
    document.getElementById('cfgSize').value = mb;
    document.getElementById('cfgSizeDisplay').textContent = mb + ' MB';
    enabledTypes = new Set(cfg.allowedTypes.split(',').map(t => t.trim()));
    renderTypesGrid();
    document.getElementById('cfgAdminUser').textContent = cfg.adminUsername ?? '(已设置)';
    const apiBase = document.getElementById('cfgApiBase');
    if (apiBase) apiBase.textContent = location.origin;
  }

  document.getElementById('settingsNewUserBtn')?.addEventListener('click', () => {
    switchSection('users');
    window.scrollTo({ top: 0 });
    setTimeout(() => document.getElementById('createUserBtn')?.click(), 60);
  });

  function renderTypesGrid() {
    document.getElementById('typesGrid').innerHTML = ALL_TYPES.map(t =>
      \`<div class="type-chip flex cursor-pointer items-center gap-1 rounded-xs border border-bd bg-bg-2 px-2 py-1 text-xs font-medium text-tx-3 transition hover:border-bd-2 hover:text-tx-2 [&.on]:border-brand-ring [&.on]:bg-brand-muted [&.on]:text-tx-a\${enabledTypes.has(t)?' on':''}" data-type="\${t}" onclick="toggleType('\${t}')">\${TYPE_LABELS[t]}</div>\`
    ).join('');
  }
  function toggleType(t) { if (enabledTypes.has(t)) enabledTypes.delete(t); else enabledTypes.add(t); renderTypesGrid(); }

  document.getElementById('saveConfigBtn').addEventListener('click', async () => {
    const mb = parseFloat(document.getElementById('cfgSize').value);
    if (isNaN(mb) || mb < 0.1 || mb > 100) { toast('文件大小限制应在 0.1 - 100 MB 之间'); return; }
    if (enabledTypes.size === 0) { toast('至少选择一种文件类型'); return; }
    const res = await adminFetch('/admin/config', {
      method: 'POST',
      headers: authH(),
      body: JSON.stringify({ maxFileSize: Math.round(mb * 1048576), allowedTypes: [...enabledTypes].join(',') }),
    });
    if (res.ok) { toast('设置已保存'); document.getElementById('cfgSizeDisplay').textContent = mb + ' MB'; }
    else toast('保存失败');
  });

  // ── Stats Modal ───────────────────────────────────────────────────────────────
  async function openStatsModal(key) {
    document.getElementById('statsModalKey').textContent = key;
    document.getElementById('smTotal').textContent = '…';
    document.getElementById('smCountries').textContent = '…';
    document.getElementById('smLast').textContent = '…';
    document.getElementById('countryBars').innerHTML = '';
    document.getElementById('accessLogBody').innerHTML = '<tr><td class="text-tx-3 text-center p-4" colspan="5">加载中…</td></tr>';
    document.getElementById('accessLogCards').innerHTML = cardEmpty('加载中…');
    document.getElementById('statsModal').classList.add('show');
    try {
      const res = await adminFetch('/admin/image-stats/' + encodeURIComponent(key), { headers: authH() });
      const data = await res.json();
      document.getElementById('smTotal').textContent = (data.count??0).toLocaleString();
      const cl = Object.entries(data.countries??{}).sort((a,b)=>b[1]-a[1]);
      document.getElementById('smCountries').textContent = cl.length;
      document.getElementById('smLast').textContent = data.lastAccess ? timeAgo(data.lastAccess) : '—';
      const maxV = cl[0]?.[1]??1;
      document.getElementById('countryBars').innerHTML = cl.slice(0,8).map(([cc,cnt]) =>
        \`<div class="flex items-center gap-2 mb-1 text-sm"><span class="w-9 shrink-0 font-mono text-xs text-tx-2">\${esc(cc)}</span><div class="h-1 flex-1 rounded-xs bg-bd"><div class="h-1 rounded-xs bg-brand transition-[width] duration-[.4s]" style="width:\${(cnt/maxV*100).toFixed(1)}%"></div></div><span class="w-7 text-right text-xs text-tx-3">\${cnt}</span></div>\`
      ).join('') || '<span class="text-tx-3 text-sm">暂无数据</span>';
      // 2026-11-04 起统计改为定长计数行（不再存逐条 IP/城市），明细表改为说明行
      const logs = (data.accesses ?? []).slice(0,50).map(a => logModel(a));
      const emptyLog = data.count ? '现按访问次数与国家分布统计（不再记录逐条明细）' : '暂无记录';
      document.getElementById('accessLogBody').innerHTML = logs.length
        ? logs.map(m => '<tr><td>' + m.full + '</td><td>' + esc(m.ip) + '</td><td>' + esc(m.country) + '</td><td>' + esc(m.city) + '</td><td class="text-tx-3">' + esc(m.org) + '</td></tr>').join('')
        : '<tr><td colspan="5" class="text-tx-3 text-center py-4">' + emptyLog + '</td></tr>';
      document.getElementById('accessLogCards').innerHTML = logs.length
        ? logs.map(cardFromLog).join('')
        : cardEmpty(emptyLog);
    } catch {
      document.getElementById('accessLogBody').innerHTML = '<tr><td colspan="5" class="text-tx-3 text-center">加载失败</td></tr>';
      document.getElementById('accessLogCards').innerHTML = cardEmpty('加载失败');
    }
  }
  document.getElementById('statsModalClose').addEventListener('click', () => document.getElementById('statsModal').classList.remove('show'));
  document.getElementById('statsModal').addEventListener('click', e => { if (e.target===document.getElementById('statsModal')) document.getElementById('statsModal').classList.remove('show'); });

  // ── Page Stats Modal ──────────────────────────────────────────────────────────
  async function openPageStatsModal(slug, title) {
    document.getElementById('psmTitle').textContent = title ? \`\${title} (/p/\${slug})\` : '/p/' + slug;
    document.getElementById('psmTotal').textContent = '…';
    document.getElementById('psmUniqueIps').textContent = '…';
    document.getElementById('psmLast').textContent = '…';
    document.getElementById('psmCountryBars').innerHTML = '';
    document.getElementById('psmIpBars').innerHTML = '';
    document.getElementById('psmLogBody').innerHTML = '<tr><td class="text-tx-3 text-center p-4" colspan="5">加载中…</td></tr>';
    document.getElementById('psmLogCards').innerHTML = cardEmpty('加载中…');
    document.getElementById('pageStatsModal').classList.add('show');
    try {
      const res = await adminFetch('/admin/page-stats/' + encodeURIComponent(slug), { headers: authH() });
      const data = await res.json();
      document.getElementById('psmTotal').textContent = (data.count ?? 0).toLocaleString();
      document.getElementById('psmUniqueIps').textContent = (data.uniqueIps ?? 0).toLocaleString();
      document.getElementById('psmLast').textContent = data.lastAccess ? timeAgo(data.lastAccess) : '—';

      // Country bars
      const cl = Object.entries(data.countries ?? {}).sort((a,b) => b[1]-a[1]);
      const maxC = cl[0]?.[1] ?? 1;
      document.getElementById('psmCountryBars').innerHTML = cl.slice(0,8).map(([cc,cnt]) =>
        \`<div class="flex items-center gap-2 mb-1 text-sm"><span class="w-9 shrink-0 font-mono text-xs text-tx-2">\${esc(cc)}</span><div class="h-1 flex-1 rounded-xs bg-bd"><div class="h-1 rounded-xs bg-brand transition-[width] duration-[.4s]" style="width:\${(cnt/maxC*100).toFixed(1)}%"></div></div><span class="w-7 text-right text-xs text-tx-3">\${cnt}</span></div>\`
      ).join('') || '<span class="text-tx-3 text-sm">暂无数据</span>';

      // IP bars
      const il = Object.entries(data.ips ?? {}).sort((a,b) => b[1]-a[1]).slice(0,10);
      const maxI = il[0]?.[1] ?? 1;
      document.getElementById('psmIpBars').innerHTML = il.map(([ip,cnt]) =>
        \`<div class="flex items-center gap-2 mb-1 text-sm"><span class="w-[120px] font-mono text-xs text-tx-2 shrink-0 overflow-hidden text-ellipsis">\${esc(ip)}</span><div class="h-1 flex-1 rounded-xs bg-bd"><div class="h-1 rounded-xs bg-brand transition-[width] duration-[.4s]" style="width:\${(cnt/maxI*100).toFixed(1)}%"></div></div><span class="w-7 text-right text-xs text-tx-3">\${cnt}</span></div>\`
      ).join('') || '<span class="text-tx-3 text-sm">暂无数据</span>';

      // Access log
      const plogs = (data.accesses ?? []).slice(0,50).map(a => logModel(a));
      const pEmpty = data.count ? '现按访问次数与国家分布统计（不再记录逐条明细）' : '暂无记录';
      document.getElementById('psmLogBody').innerHTML = plogs.length
        ? plogs.map(m => '<tr><td>' + m.full + '</td><td class="font-mono">' + esc(m.ip) + '</td><td>' + esc(m.country) + '</td><td>' + esc(m.city) + '</td><td class="text-tx-3">' + esc(m.org) + '</td></tr>').join('')
        : '<tr><td colspan="5" class="text-tx-3 text-center py-4">' + pEmpty + '</td></tr>';
      document.getElementById('psmLogCards').innerHTML = plogs.length
        ? plogs.map(cardFromLog).join('')
        : cardEmpty(pEmpty);
    } catch {
      document.getElementById('psmLogBody').innerHTML = '<tr><td colspan="5" class="text-tx-3 text-center">加载失败</td></tr>';
      document.getElementById('psmLogCards').innerHTML = cardEmpty('加载失败');
    }
  }
  document.getElementById('psmClose').addEventListener('click', () => document.getElementById('pageStatsModal').classList.remove('show'));
  document.getElementById('pageStatsModal').addEventListener('click', e => { if (e.target===document.getElementById('pageStatsModal')) document.getElementById('pageStatsModal').classList.remove('show'); });

  // ── Proto Stats Modal ──────────────────────────────────────────────────────────
  async function openProtoStatsModal(protoId, title) {
    document.getElementById('prsTitle').textContent = title || protoId;
    document.getElementById('prsTotal').textContent = '…';
    document.getElementById('prsUniqueIps').textContent = '…';
    document.getElementById('prsLast').textContent = '…';
    document.getElementById('prsCountryBars').innerHTML = '';
    document.getElementById('prsLogBody').innerHTML = '<tr><td colspan="3" class="text-tx-3 text-center">加载中…</td></tr>';
    document.getElementById('prsLogCards').innerHTML = cardEmpty('加载中…');
    document.getElementById('protoStatsModal').classList.add('show');
    try {
      const res = await adminFetch('/admin/proto-stats/' + encodeURIComponent(protoId), { headers: authH() });
      if (!res.ok) throw new Error();
      const data = await res.json();
      document.getElementById('prsTotal').textContent = (data.count ?? 0).toLocaleString();
      document.getElementById('prsUniqueIps').textContent = (data.uniqueIps ?? 0).toLocaleString();
      document.getElementById('prsLast').textContent = data.lastAccess ? timeAgo(data.lastAccess) : '—';
      const cl = Object.entries(data.countries ?? {}).sort((a,b) => b[1]-a[1]).slice(0,10);
      const maxC = cl[0]?.[1] ?? 1;
      document.getElementById('prsCountryBars').innerHTML = cl.map(([c,cnt]) =>
        \`<div class="flex items-center gap-2 mb-1 text-sm"><span class="w-9 shrink-0 font-mono text-xs text-tx-2">\${esc(c)}</span><div class="h-1 flex-1 rounded-xs bg-bd"><div class="h-1 rounded-xs bg-brand transition-[width] duration-[.4s]" style="width:\${(cnt/maxC*100).toFixed(1)}%"></div></div><span class="w-7 text-right text-xs text-tx-3">\${cnt}</span></div>\`
      ).join('') || '<span class="text-tx-3 text-sm">暂无数据</span>';
      const rlogs = (data.accesses ?? []).slice(0,50).map(a => logModel(a));
      const rEmpty = data.count ? '现按访问次数与国家分布统计（不再记录逐条明细）' : '暂无记录';
      document.getElementById('prsLogBody').innerHTML = rlogs.length
        ? rlogs.map(m => '<tr><td>' + m.full + '</td><td class="font-mono text-xs">' + esc(m.ip) + '</td><td>' + esc(m.country) + '</td></tr>').join('')
        : '<tr><td colspan="3" class="text-tx-3 text-center py-4">' + rEmpty + '</td></tr>';
      document.getElementById('prsLogCards').innerHTML = rlogs.length
        ? rlogs.map(cardFromLog).join('')
        : cardEmpty(rEmpty);
    } catch {
      document.getElementById('prsLogBody').innerHTML = '<tr><td colspan="3" class="text-tx-3 text-center">加载失败</td></tr>';
      document.getElementById('prsLogCards').innerHTML = cardEmpty('加载失败');
    }
  }
  document.getElementById('prsClose').addEventListener('click', () => document.getElementById('protoStatsModal').classList.remove('show'));
  document.getElementById('protoStatsModal').addEventListener('click', e => { if (e.target===document.getElementById('protoStatsModal')) document.getElementById('protoStatsModal').classList.remove('show'); });

  // ── Proto Version History & Diff Modal ───────────────────────────────────────
  let pvmProto = null;         // current proto object
  let pvmFileCache = {};       // { 'v3': [...paths] }
  let pvmChecked = [];         // [vN, vM] — versions selected for diff (max 2)
  let pvmActiveVer = null;     // single version being viewed

  function openProtoVersions(idx) {
    pvmProto    = adminProtosCache[idx] ?? {};
    pvmFileCache = {};
    pvmChecked   = [];
    pvmActiveVer = null;

    document.getElementById('pvmTitle').textContent = pvmProto.title || pvmProto.protoId || '';
    document.getElementById('pvmSearch').value = '';
    document.getElementById('pvmDiffBtn').classList.add('hidden');
    document.getElementById('pvmMode').textContent = '点击版本号查看文件列表，勾选两个版本进行对比';
    document.getElementById('pvmContent').innerHTML = '<div class="text-tx-3 text-center py-16 text-md"><svg class="inline-block h-4 w-4 -mt-1 mr-1" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="13" y1="8" x2="3" y2="8"/><polyline points="7,4 3,8 7,12"/></svg>点击左侧版本号查看文件列表</div>';

    pvmRenderVersionList();
    document.getElementById('protoVersionModal').classList.add('show');
  }

  function pvmRenderVersionList() {
    const versions = [...(pvmProto.versions ?? [])].reverse(); // newest first
    const maxVer   = pvmProto.version ?? 1;
    document.getElementById('pvmVersionList').innerHTML = versions.map(v => {
      const isLatest  = v.v === maxVer;
      const isActive  = pvmActiveVer === v.v;
      const checkIdx  = pvmChecked.indexOf(v.v);
      const cardBase = 'pvm-ver-card cursor-pointer rounded-md border border-bd bg-bg-2 px-3 py-2 transition hover:border-bd-2 [&.active]:border-brand [&.active]:bg-brand-muted [&.checked-a]:border-green [&.checked-a]:bg-green-g [&.checked-b]:border-amber [&.checked-b]:bg-amber-g';
      const cardClass = checkIdx === 0 ? cardBase+' checked-a'
                      : checkIdx === 1 ? cardBase+' checked-b'
                      : isActive       ? cardBase+' active'
                      :                  cardBase;
      return \`<div class="\${cardClass}" onclick="pvmSelectVersion(\${v.v})">
        <div class="flex items-center gap-1 flex-wrap">
          <span class="mr-1 rounded-xs border border-bd-2 bg-white/[.08] px-2 py-px font-mono text-xs font-bold text-tx">v\${v.v}</span>
          \${isLatest ? '<span class="rounded-xs border border-green-r bg-green-g px-2 py-px text-2xs font-bold text-green">最新</span>' : ''}
          \${!isLatest ? \`<button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-red-r bg-red-g px-3 py-2 text-sm font-semibold leading-tight text-red transition hover:bg-red-r !px-2 !py-px !text-2xs ml-auto" onclick="event.stopPropagation();pvmDeleteVersion(\${v.v})">删除</button>\` : ''}
        </div>
        <div class="mt-1 font-mono text-xs text-tx-3">\${v.at ? new Date(v.at).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) : '—'}</div>
        <div class="mt-1 font-mono text-xs text-tx-3">\${v.files ?? '?'} 文件 · \${v.size ? fmtSize(v.size) : '—'}</div>
        <label class="flex items-center gap-1 mt-1 text-xs text-tx-3" onclick="event.stopPropagation()">
          <input type="checkbox" \${checkIdx >= 0 ? 'checked' : ''} onchange="pvmToggleCheck(\${v.v}, this.checked)">
          <span style="color:\${checkIdx===0?'var(--color-green)':checkIdx===1?'var(--color-amber)':'var(--color-tx-3)'}">\${checkIdx===0?'对比 A':checkIdx===1?'对比 B':'加入对比'}</span>
        </label>
      </div>\`;
    }).join('');
  }

  async function pvmDeleteVersion(ver) {
    if (!confirm(\`确认删除 v\${ver}？该操作仅删除版本记录，不影响当前原型内容。\`)) return;
    const pid = pvmProto.protoId;
    const res = await adminFetch(\`/admin/proto-versions/\${encodeURIComponent(pid)}/v\${ver}\`, { method: 'DELETE', headers: authH() });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { toast('删除失败: ' + (d.error || '')); return; }
    // Remove from local cache & update pvmProto
    pvmProto.versions = (pvmProto.versions ?? []).filter(v => v.v !== ver);
    delete pvmFileCache[\`v\${ver}\`];
    pvmChecked = pvmChecked.filter(v => v !== ver);
    if (pvmActiveVer === ver) {
      pvmActiveVer = null;
      document.getElementById('pvmContent').innerHTML = '<div class="text-tx-3 text-center py-16 text-md"><svg class="inline-block h-4 w-4 -mt-1 mr-1" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="13" y1="8" x2="3" y2="8"/><polyline points="7,4 3,8 7,12"/></svg>点击左侧版本号查看文件列表</div>';
    }
    // Also sync adminProtosCache
    const cacheEntry = adminProtosCache.find(p => p.protoId === pid);
    if (cacheEntry) cacheEntry.versions = pvmProto.versions;
    pvmRenderVersionList();
    toast(\`v\${ver} 已删除\`);
  }

  async function pvmSelectVersion(ver) {
    pvmActiveVer = ver;
    pvmRenderVersionList();
    const files = await pvmFetchFiles(ver);
    pvmShowFileList(files, \`v\${ver} 文件列表 (\${files?.length ?? '?'} 个)\`);
  }

  function pvmToggleCheck(ver, checked) {
    if (checked) {
      if (pvmChecked.length >= 2) pvmChecked.shift();
      pvmChecked.push(ver);
    } else {
      pvmChecked = pvmChecked.filter(v => v !== ver);
    }
    pvmRenderVersionList();
    const diffBtn = document.getElementById('pvmDiffBtn');
    if (pvmChecked.length === 2) {
      diffBtn.classList.remove('hidden');
      document.getElementById('pvmMode').textContent = \`已选 v\${pvmChecked[0]}（A）与 v\${pvmChecked[1]}（B），点击"对比"查看差异\`;
    } else {
      diffBtn.classList.add('hidden');
      document.getElementById('pvmMode').textContent = pvmChecked.length === 1
        ? \`已选 v\${pvmChecked[0]} 为对比 A，再勾选一个版本\`
        : '点击版本号查看文件列表，勾选两个版本进行对比';
    }
  }

  async function pvmFetchFiles(ver) {
    const token = \`v\${ver}\`;
    if (pvmFileCache[token] !== undefined) return pvmFileCache[token];
    pvmShowLoading();
    try {
      const pid = pvmProto.protoId;
      const res = await adminFetch(\`/admin/proto-vfiles/\${encodeURIComponent(pid)}/\${token}\`, { headers: authH() });
      const data = res.ok ? await res.json() : {};
      pvmFileCache[token] = data.files ?? null;
    } catch { pvmFileCache[token] = null; }
    return pvmFileCache[token];
  }

  function pvmShowLoading() {
    document.getElementById('pvmContent').innerHTML = '<div class="text-tx-3 text-center py-10">加载中…</div>';
  }

  function pvmShowFileList(files, title) {
    const q = document.getElementById('pvmSearch').value.toLowerCase();
    if (!files) {
      document.getElementById('pvmContent').innerHTML = \`<div class="text-tx-3 text-sm text-center py-10">该版本无文件记录（旧版本上传未记录文件列表）</div>\`;
      return;
    }
    const filtered = q ? files.filter(f => f.toLowerCase().includes(q)) : files;
    document.getElementById('pvmContent').innerHTML = \`
      <div class="text-xs text-tx-3 mb-2 font-medium">\${title}\${q ? \` — 过滤 "\${q}"\` : ''}</div>
      <div>\${filtered.map(f => \`<div class="flex items-center gap-2 rounded-xs px-2 py-1 font-mono text-xs mb-px text-tx-3 transition hover:bg-bg-hover hover:text-tx-2">\${esc(f)}</div>\`).join('') || '<div class="text-tx-3 text-sm py-5">无匹配文件</div>'}</div>\`;
  }

  document.getElementById('pvmDiffBtn').addEventListener('click', async () => {
    if (pvmChecked.length < 2) return;
    const [a, b] = pvmChecked;
    pvmShowLoading();
    const [filesA, filesB] = await Promise.all([pvmFetchFiles(a), pvmFetchFiles(b)]);
    if (!filesA && !filesB) {
      document.getElementById('pvmContent').innerHTML = '<div class="text-tx-3 text-center py-10 text-sm">两个版本均无文件记录（旧版本上传未记录文件列表）</div>';
      return;
    }
    if (!filesA || !filesB) {
      const missing = !filesA ? \`v\${a}\` : \`v\${b}\`;
      document.getElementById('pvmContent').innerHTML = \`<div class="text-tx-3 text-center py-10 text-sm">\${missing} 无文件记录，无法对比</div>\`;
      return;
    }
    pvmRenderDiff(filesA, filesB, a, b);
  });

  function pvmRenderDiff(filesA, filesB, verA, verB) {
    const q    = document.getElementById('pvmSearch').value.toLowerCase();
    const setA = new Set(filesA);
    const setB = new Set(filesB);
    let added   = filesB.filter(f => !setA.has(f));  // in B (newer) not in A
    let removed = filesA.filter(f => !setB.has(f));  // in A (older) not in B
    let same    = filesA.filter(f => setB.has(f));
    if (q) {
      added   = added.filter(f   => f.toLowerCase().includes(q));
      removed = removed.filter(f => f.toLowerCase().includes(q));
      same    = same.filter(f   => f.toLowerCase().includes(q));
    }
    const summary = \`<div class="flex gap-3 mb-4 text-sm flex-wrap">
      <span>v\${verA} → v\${verB}</span>
      <span class="text-green">+\${added.length} 新增</span>
      <span class="text-red">-\${removed.length} 删除</span>
      <span class="text-tx-3">\${same.length} 不变</span>
    </div>\`;

    const DIFF_FILE_BASE = 'flex items-center gap-2 rounded-xs px-2 py-1 font-mono text-xs mb-px';
    const mkRows = (files, cls, prefix) =>
      files.map(f => \`<div class="diff-file \${DIFF_FILE_BASE} \${cls}"><span class="w-4 shrink-0 font-bold">\${prefix}</span>\${esc(f)}</div>\`).join('');

    let html = summary;
    const DIFF_H4_BASE = 'text-xs font-bold mb-2 px-2 py-1 rounded-xs uppercase tracking-[.08em]';
    if (added.length)
      html += \`<div class="diff-section mb-3"><h4 class="\${DIFF_H4_BASE} bg-green-g text-green flex items-center gap-1"><svg class="h-3 w-3 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="8" y1="3" x2="8" y2="13"/><line x1="3" y1="8" x2="13" y2="8"/></svg>新增 \${added.length} 个文件（v\${verB} 新增）</h4>\${mkRows(added,'bg-green-g text-green','+')}</div>\`;
    if (removed.length)
      html += \`<div class="diff-section mb-3"><h4 class="\${DIFF_H4_BASE} bg-red-g text-red flex items-center gap-1"><svg class="h-3 w-3 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="3" y1="8" x2="13" y2="8"/></svg>删除 \${removed.length} 个文件（v\${verB} 移除）</h4>\${mkRows(removed,'bg-red-g text-red','−')}</div>\`;
    if (same.length)
      html += \`<div class="diff-section mb-3"><h4 class="\${DIFF_H4_BASE} bg-[rgba(255,255,255,.04)] text-tx-3">· 未变动 \${same.length} 个文件</h4>\${mkRows(same,'text-tx-3',' ')}</div>\`;
    if (!added.length && !removed.length && !same.length)
      html += '<div class="text-tx-3 text-center py-10 text-sm">无匹配文件</div>';

    document.getElementById('pvmContent').innerHTML = html;
  }

  document.getElementById('pvmSearch').addEventListener('input', () => {
    // Re-render current view with filter
    if (pvmChecked.length === 2 && document.getElementById('pvmContent').querySelector('.diff-section, .diff-file')) {
      // was showing diff
      (async () => {
        const [a, b] = pvmChecked;
        const [fa, fb] = await Promise.all([pvmFetchFiles(a), pvmFetchFiles(b)]);
        if (fa && fb) pvmRenderDiff(fa, fb, a, b);
      })();
    } else if (pvmActiveVer !== null) {
      const files = pvmFileCache[\`v\${pvmActiveVer}\`];
      pvmShowFileList(files ?? null, \`v\${pvmActiveVer} 文件列表 (\${files?.length ?? '?'} 个)\`);
    }
  });

  document.getElementById('pvmClose').addEventListener('click', () => document.getElementById('protoVersionModal').classList.remove('show'));
  document.getElementById('protoVersionModal').addEventListener('click', e => { if (e.target===document.getElementById('protoVersionModal')) document.getElementById('protoVersionModal').classList.remove('show'); });

  // ── Lightbox ─────────────────────────────────────────────────────────────────
  function openLightbox(key) {
    lbKey = key;
    document.getElementById('lbImg').src = origin + '/' + key;
    document.getElementById('lbKey').textContent = key;
    const item = allImages.find(i => i.key === key);
    document.getElementById('lbSize').textContent = item ? fmtSize(item.size) : '';
    document.getElementById('lbDate').textContent = item ? new Date(item.uploaded).toLocaleString('zh-CN') : '';
    document.getElementById('lightbox').classList.add('show');
  }
  document.getElementById('lbClose').addEventListener('click', () => document.getElementById('lightbox').classList.remove('show'));
  document.getElementById('lightbox').addEventListener('click', e => { if (e.target===document.getElementById('lightbox')) document.getElementById('lightbox').classList.remove('show'); });
  document.getElementById('lbCopy').addEventListener('click', () => { navigator.clipboard.writeText(origin+'/'+lbKey); toast('已复制链接'); });
  document.getElementById('lbMd').addEventListener('click',  () => { navigator.clipboard.writeText('![]('+origin+'/'+lbKey+')'); toast('已复制 MD'); });
  document.getElementById('lbBbcode').addEventListener('click', () => { navigator.clipboard.writeText('[img]'+origin+'/'+lbKey+'[/img]'); toast('已复制 BBCode'); });
  document.getElementById('lbStats').addEventListener('click', () => { document.getElementById('lightbox').classList.remove('show'); openStatsModal(lbKey); });

  // 可见性切换：管理端此前只能删，不能改公开状态（用户端有，管理端缺）。
  // 后端 /api/image/{key}/visibility 认 admin token，无需额外接口。
  document.getElementById('lbVis').addEventListener('click', async () => {
    const btn = document.getElementById('lbVis');
    btn.disabled = true;
    try {
      const r = await adminFetch('/api/image/' + encodeURIComponent(lbKey) + '/visibility', { method:'PATCH', headers: authH() });
      if (!r.ok) { const d = await r.json().catch(()=>({})); toast('操作失败：' + (d.error || ('HTTP ' + r.status)), 'error'); return; }
      const { isPublic } = await r.json();
      await syncImageMeta(lbKey, { isPublic });
      toast(isPublic ? '已设为公开' : '已设为私密');
    } catch { toast('操作失败：网络错误', 'error'); }
    finally { btn.disabled = false; }
  });

  // 标签编辑：复用后端 /api/image/{key}/tags（同样认 admin token）
  document.getElementById('lbTag').addEventListener('click', () => openAdminTagEditor(lbKey));

  document.getElementById('lbDelete').addEventListener('click', async () => {
    if (!confirm('确认删除？')) return;
    try { await doDelete(lbKey); }
    catch (e) { toast('删除失败：' + (e && e.message ? e.message : '未知错误'), 'error'); return; }
    allImages = allImages.filter(i => i.key !== lbKey);
    renderGallery();
    document.getElementById('lightbox').classList.remove('show');
    toast('已删除');
  });

  // ── Admin Pages ───────────────────────────────────────────────────────────────
  let adminEditingSlug = null;

  // Vditor editor management (mirrors the front-end page editor)
  let apmVditorGen = 0;
  let apmVditorLoading = null;
  function getApmContent() {
    return apmVditorInst ? apmVditorInst.getValue() : document.getElementById('apmContent').value;
  }
  function ensureApmVditor() {
    if (window.Vditor) return Promise.resolve(true);
    if (apmVditorLoading) return apmVditorLoading;
    if (!document.getElementById('apmVditorCss')) {
      const l = document.createElement('link');
      l.id = 'apmVditorCss'; l.rel = 'stylesheet';
      l.href = 'https://cdn.jsdelivr.net/npm/vditor/dist/index.css';
      document.head.appendChild(l);
    }
    apmVditorLoading = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/vditor/dist/index.min.js';
      s.onload = () => resolve(true);
      s.onerror = () => { apmVditorLoading = null; resolve(false); };
      document.body.appendChild(s);
    });
    return apmVditorLoading;
  }

  async function initApmVditor(content) {
    const gen = ++apmVditorGen;
    const seed = () => {
      const ta = document.getElementById('apmContent');
      if (ta && ta.value) return ta.value;
      return content || '';
    };
    const ok = await ensureApmVditor();
    if (gen !== apmVditorGen) return;
    if (!ok || !window.Vditor) {
      const ta = document.getElementById('apmContent');
      ta.value = seed(); ta.style.display = '';
      return;
    }
    if (apmVditorInst) {
      if (gen !== apmVditorGen) return;
      apmVditorInst.setValue(seed());
      return;
    }

    const box = document.getElementById('apmVditor');
    box.style.display = 'flex';
    document.getElementById('apmContent').style.display = 'none';

    const finalContent = seed();
    // 与前台同一套算法：中部区域可滚动，用 scrollHeight（内容总高）而非
    // clientHeight（可视区）来分配编辑器高度，见 page.js initVditor 的注释。
    const modalBody = box.closest('.modal-body');
    let editorH = 420;
    const vh = window.innerHeight;
    if (modalBody) {
      const used = Array.from(modalBody.children).reduce((sum, el) => {
        if (el === box.parentElement) return sum;
        return sum + el.getBoundingClientRect().height + 12;
      }, 0);
      const avail = modalBody.scrollHeight - used - 28;
      editorH = Math.max(240, Math.min(560, avail, vh - 320));
    } else {
      editorH = Math.min(560, Math.max(240, vh - 320));
    }

    apmVditorInst = new Vditor('apmVditor', {
      height: editorH,
      mode: 'sv',
      theme: 'dark',
      lang: 'zh_CN',
      cdn: 'https://cdn.jsdelivr.net/npm/vditor',
      cache: { enable: false },
      value: finalContent,
      outline: { enable: false },
      preview: {
        theme: { current: 'dark' },
        hljs: { style: 'native', lineNumber: false },
        markdown: { toc: false, mark: true },
      },
      counter: { enable: true, type: 'text' },
      tab: '  ',
      toolbar: [
        'headings', 'bold', 'italic', 'strike', '|',
        'list', 'ordered-list', 'check', 'outdent', 'indent', '|',
        'quote', 'line', 'code', 'inline-code', 'insert-before', 'insert-after', '|',
        'link', 'table', 'upload', '|',
        'undo', 'redo', '|',
        'fullscreen', 'edit-mode',
      ],
      toolbarConfig: { pin: true },
      upload: {
        url: '/upload',
        fieldName: 'file',
        headers: adminToken ? { Authorization: 'Bearer ' + adminToken } : {},
        accept: 'image/*',
        multiple: false,
        filename: name => name.replace(/[^\w一-龥.\-]/g, '_'),
        format: (files, responseText) => {
          try {
            const data = JSON.parse(responseText);
            if (data.url) {
              return JSON.stringify({
                code: 0, msg: '',
                data: { errFiles: [], succMap: { [files[0]?.name || 'image']: data.url } },
              });
            }
          } catch {}
          return JSON.stringify({ code: -1, msg: '上传失败' });
        },
      },
      after() {
        if (gen !== apmVditorGen) return;
        try {
          window.dispatchEvent(new Event('resize'));
          apmVditorInst && apmVditorInst.focus();
        } catch {}
        box.addEventListener('wheel', function(e) {
          const scroller = box.querySelector('.vditor-content') || box.querySelector('.vditor-sv') || box;
          if (!scroller) return;
          const atTop    = scroller.scrollTop === 0 && e.deltaY < 0;
          const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && e.deltaY > 0;
          if (!atTop && !atBottom) e.stopPropagation();
        }, { passive: true });
      },
    });
  }

  function destroyApmVditor() {
    apmVditorGen++;
    if (apmVditorInst) { try { apmVditorInst.destroy(); } catch {} apmVditorInst = null; }
    const box = document.getElementById('apmVditor');
    if (box) { box.style.display = 'none'; box.innerHTML = ''; }
    document.getElementById('apmContent').style.display = '';
  }

  function switchApmEditorToType(type, content) {
    if (type === 'markdown') {
      const ta = document.getElementById('apmContent');
      if (ta) ta.value = content || '';
      initApmVditor(content || '');
    } else {
      const prev = apmVditorInst ? apmVditorInst.getValue() : content;
      destroyApmVditor();
      document.getElementById('apmContent').value = prev || content || '';
      document.getElementById('apmContent').style.display = '';
    }
  }

  let adminAllPages = [], adminAllProjects = [], adminAllGroups = [];
  let adminPageSortKey = 'updated', adminPageSortAsc = false;
  let adminPageSelectMode = false;
  const adminPageSelected = new Set();

  async function loadAdminPages() {
    document.getElementById('adminPagesBody').innerHTML = '<tr><td colspan="10" class="text-center text-tx-3 p-6">加载中…</td></tr>';
    const res = await adminFetch('/admin/pages', { headers: authH() });
    if (!res.ok) return;
    const data = await res.json();
    adminAllPages = data.pages || [];
    adminAllProjects = data.projects || [];
    adminAllGroups = data.groups || [];
    updateAdminPageProjFilter();
    updateAdminPageGrpFilter(true);
    updateAdminOrgActions();
    renderAdminPages();
  }

  function updateAdminPageProjFilter() {
    const sel = document.getElementById('adminPageProjFilter');
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = '<option value="all">全部项目</option><option value="_none_">未分类</option>' +
      adminAllProjects.map(p => '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
    sel.value = adminAllProjects.some(p => p.id === cur) ? cur : 'all';
  }

  function updateAdminPageGrpFilter(preserveSelection) {
    const projSel = document.getElementById('adminPageProjFilter');
    const grpSel = document.getElementById('adminPageGrpFilter');
    if (!projSel || !grpSel) return;
    const cur = grpSel.value;
    const pid = projSel.value;
    const grps = pid && pid !== 'all' && pid !== '_none_' ? adminAllGroups.filter(g => g.projectId === pid) : [];
    grpSel.innerHTML = '<option value="all">全部分组</option>' +
      (grps.length ? '<option value="_none_">未分组</option>' : '') +
      grps.map(g => '<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join('');
    if (preserveSelection && (cur === '_none_' || grps.some(g => g.id === cur))) grpSel.value = cur;
  }

  // A single project+group is selected → pages in view share one reorder scope
  // (mirrors the backend's inScope() check in handleReorderPages).
  function currentAdminPageScope() {
    const projFilter = document.getElementById('adminPageProjFilter')?.value || 'all';
    const grpFilter = document.getElementById('adminPageGrpFilter')?.value || 'all';
    if (projFilter === '_none_') return { scoped: true, projectId: null, groupId: null };
    if (projFilter !== 'all') {
      const hasGroups = adminAllGroups.some(g => g.projectId === projFilter);
      if (!hasGroups) return { scoped: true, projectId: projFilter, groupId: null };
      if (grpFilter !== 'all') return { scoped: true, projectId: projFilter, groupId: grpFilter === '_none_' ? null : grpFilter };
    }
    return { scoped: false, projectId: null, groupId: null };
  }

  const ICON_EDIT = '<svg class="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2l3 3-8 8-3.5 1 1-3.5 8-8z"/></svg>';
  const ICON_TRASH = '<svg class="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L12 4"/></svg>';
  const ORG_ACTION_BTN = 'flex h-6 w-6 items-center justify-center rounded-xs border border-transparent bg-transparent text-tx-3 transition cursor-pointer hover:border-bd hover:bg-bg-5 hover:text-tx';
  const ORG_ACTION_BTN_DANGER = 'flex h-6 w-6 items-center justify-center rounded-xs border border-transparent bg-transparent text-tx-3 transition cursor-pointer hover:border-red-r hover:bg-red-g hover:text-red';

  // Edit/delete icons next to the project & group filters — they double as the
  // "currently selected" management target, so there's no separate tree UI to build.
  function updateAdminOrgActions() {
    const projFilter = document.getElementById('adminPageProjFilter')?.value || 'all';
    const grpFilter = document.getElementById('adminPageGrpFilter')?.value || 'all';
    const projActions = document.getElementById('adminProjActions');
    const grpActions = document.getElementById('adminGrpActions');
    if (projActions) {
      projActions.innerHTML = (projFilter !== 'all' && projFilter !== '_none_')
        ? \`<button class="\${ORG_ACTION_BTN}" title="编辑项目" onclick="adminEditProject(\${jsStr(projFilter)})">\${ICON_EDIT}</button><button class="\${ORG_ACTION_BTN_DANGER}" title="删除项目" onclick="adminDeleteProject(\${jsStr(projFilter)})">\${ICON_TRASH}</button>\`
        : '';
    }
    if (grpActions) {
      grpActions.innerHTML = (grpFilter !== 'all' && grpFilter !== '_none_')
        ? \`<button class="\${ORG_ACTION_BTN}" title="编辑分组" onclick="adminEditGroup(\${jsStr(grpFilter)})">\${ICON_EDIT}</button><button class="\${ORG_ACTION_BTN_DANGER}" title="删除分组" onclick="adminDeleteGroup(\${jsStr(grpFilter)})">\${ICON_TRASH}</button>\`
        : '';
    }
  }

  function renderAdminPages() {
    const q = (document.getElementById('adminPageSearch')?.value || '').toLowerCase();
    const projFilter = document.getElementById('adminPageProjFilter')?.value || 'all';
    const grpFilter = document.getElementById('adminPageGrpFilter')?.value || 'all';
    const typeFilter = document.getElementById('adminPageTypeFilter')?.value || 'all';
    const projMap = Object.fromEntries(adminAllProjects.map(p => [p.id, p.name]));
    const grpMap = Object.fromEntries(adminAllGroups.map(g => [g.id, g.name]));
    let filtered = adminAllPages;
    if (q) filtered = filtered.filter(p =>
      (p.title||'').toLowerCase().includes(q) || p.slug.toLowerCase().includes(q) || (p.owner||'').toLowerCase().includes(q)
    );
    if (typeFilter !== 'all') filtered = filtered.filter(p => p.type === typeFilter);
    if (projFilter === '_none_') filtered = filtered.filter(p => !p.projectId);
    else if (projFilter !== 'all') filtered = filtered.filter(p => p.projectId === projFilter);
    if (grpFilter === '_none_') filtered = filtered.filter(p => !p.groupId);
    else if (grpFilter !== 'all') filtered = filtered.filter(p => p.groupId === grpFilter);
    const pageScope = currentAdminPageScope();
    const sorted = [...filtered].sort((a, b) => {
      // Scoped to one project/group: always show true drag order, not the column sort
      // (the reorder API also bumps updatedAt, so sorting by "updated" here would
      // immediately re-shuffle rows right after a drag and make it look broken).
      if (pageScope.scoped) return (a.sort ?? 0) - (b.sort ?? 0);
      let va, vb;
      switch (adminPageSortKey) {
        case 'title': va = (a.title||'').toLowerCase(); vb = (b.title||'').toLowerCase(); return adminPageSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
        case 'type': va = a.type||''; vb = b.type||''; return adminPageSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
        case 'owner': va = (a.owner||'').toLowerCase(); vb = (b.owner||'').toLowerCase(); return adminPageSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
        case 'status': va = a.isPublic ? 0 : 1; vb = b.isPublic ? 0 : 1; return adminPageSortAsc ? va - vb : vb - va;
        case 'updated': default: va = a.updatedAt||0; vb = b.updatedAt||0; return adminPageSortAsc ? va - vb : vb - va;
      }
    });
    const TYPE_LABEL = { markdown: '<span class="bg-blue-g text-blue px-2 py-1 rounded-xs text-xs">MD</span>', html: '<span class="bg-amber-g text-amber px-2 py-1 rounded-xs text-xs">HTML</span>' };
    const selMode = adminPageSelectMode;
    const checkCol = (selMode ? 'pg-check-col selecting' : 'pg-check-col') + ' hidden w-9 text-center [&.selecting]:table-cell';
    const scope = pageScope;
    document.getElementById('pgDragHead')?.classList.toggle('scoped', true);
    document.getElementById('adminPageReorderHint')?.classList.toggle('hidden', false);
    const dragCol = 'pg-drag-col scoped hidden w-[28px] text-center [&.scoped]:table-cell';
    // 页面行取值只算一次：桌面 tr 与移动卡片共用
    const pgModelOf = p => ({
      slug: p.slug,
      title: p.title || p.slug,
      typeBadge: TYPE_LABEL[p.type] || p.type,
      owner: p.owner || '—',
      projectName: p.projectId ? (projMap[p.projectId] || '--') : '--',
      groupName: p.groupId ? (grpMap[p.groupId] || '--') : '--',
      isPublic: !!p.isPublic,
      updated: timeAgo(p.updatedAt)
    });
    document.getElementById('adminPagesBody').innerHTML = sorted.length
      ? sorted.map(p => { const m = pgModelOf(p); return \`<tr data-slug="\${escAttr(m.slug)}" draggable="true" class="pg-drag-row" data-project-id="\${escAttr(p.projectId||'')}" data-group-id="\${escAttr(p.groupId||'')}">
          <td class="\${dragCol} cursor-grab select-none text-tx-3 active:cursor-grabbing pointer-events-none">⠿</td>
          <td class="\${checkCol}"><input type="checkbox" class="h-4 w-4 cursor-pointer accent-tx-2" data-slug="\${escAttr(m.slug)}" \${adminPageSelected.has(m.slug)?'checked':''} onchange="adminPageToggleSel(\${jsStr(m.slug)},this.checked)"></td>
          <td>
            <div class="font-medium text-sm">\${esc(m.title)}</div>
            <div class="font-mono text-xs text-tx-3">/p/\${esc(m.slug)}</div>
          </td>
          <td>\${m.typeBadge}</td>
          <td class="text-sm text-tx-2">@\${esc(m.owner)}</td>
          <td class="text-sm text-tx-2">\${esc(m.projectName)}</td>
          <td class="text-sm text-tx-2">\${esc(m.groupName)}</td>
          <td>\${m.isPublic ? '<span class="text-green text-sm">公开</span>' : '<span class="text-tx-3 text-sm">私密</span>'}</td>
          <td class="text-sm text-tx-2">\${m.updated}</td>
          <td class="whitespace-nowrap">
            <a href="/p/\${escAttr(m.slug)}" target="_blank" draggable="false" class="inline-flex min-h-7 items-center rounded-sm border border-bd bg-bg-4 px-2 py-1 text-xs font-semibold text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx no-underline" onclick="event.stopPropagation()">预览</a>
            <button class="inline-flex min-h-7 items-center rounded-sm border border-bd bg-bg-4 px-2 py-1 text-xs font-semibold text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" onclick="event.stopPropagation();adminEditPage(\${jsStr(m.slug)})">编辑</button>
            <button class="inline-flex min-h-7 items-center rounded-sm border border-bd bg-bg-4 px-2 py-1 text-xs font-semibold text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx" data-title="\${escAttr(m.title)}" onclick="event.stopPropagation();openPageStatsModal(\${jsStr(m.slug)},this.dataset.title)">统计</button>
            <button class="inline-flex min-h-7 items-center rounded-sm border border-red-r bg-red-g px-2 py-1 text-xs font-semibold text-red transition hover:bg-red-r" onclick="event.stopPropagation();adminDeletePage(\${jsStr(m.slug)})">删除</button>
          </td>
        </tr>\`; }).join('')
      : '<tr><td colspan="10" class="text-center text-tx-3 p-6">暂无页面</td></tr>';
    document.getElementById('adminPagesCards').innerHTML = sorted.length
      ? sorted.map(p => cardFromAdminPage(pgModelOf(p))).join('')
      : cardEmpty('暂无页面');
    // update select-all checkbox state
    const allCbs = document.querySelectorAll('#adminPagesBody .pg-check');
    const visSlugs = [...allCbs].map(cb => cb.dataset.slug);
    const allSel = visSlugs.length > 0 && visSlugs.every(s => adminPageSelected.has(s));
    const saCb = document.getElementById('adminPageSelectAll');
    if (saCb) saCb.checked = allSel;
    initAdminPageDnD(scope);
  }

  // ── Drag-to-reorder: always available, cross-scope move when project/group differs ──
  let adminDragSlug = null, adminDragProjectId = null, adminDragGroupId = null;
  function initAdminPageDnD(scope) {
    if (adminPageSelectMode) return;
    document.querySelectorAll('#adminPagesBody tr.pg-drag-row').forEach(row => {
      row.addEventListener('dragstart', (e) => {
        if (e.target.closest('button, a, input, select')) { e.preventDefault(); return; }
        adminDragSlug = row.dataset.slug;
        adminDragProjectId = row.dataset.projectId || '';
        adminDragGroupId = row.dataset.groupId || '';
        row.classList.add('opacity-30');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', row.dataset.slug);
      });
      row.addEventListener('dragend', () => {
        row.classList.remove('opacity-30');
        document.querySelectorAll('#adminPagesBody tr').forEach(r => r.classList.remove('border-t-2', 'border-t-accent', 'shadow-[inset_0_3px_0_0_var(--color-accent)]'));
        adminDragSlug = null;
        adminDragProjectId = null;
        adminDragGroupId = null;
      });
      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!adminDragSlug || row.dataset.slug === adminDragSlug) return;
        document.querySelectorAll('#adminPagesBody tr').forEach(r => r.classList.remove('border-t-2', 'border-t-accent', 'shadow-[inset_0_3px_0_0_var(--color-accent)]'));
        row.classList.add('border-t-2', 'border-t-accent', 'shadow-[inset_0_3px_0_0_var(--color-accent)]');
      });
      row.addEventListener('drop', async (e) => {
        e.preventDefault();
        row.classList.remove('border-t-2', 'border-t-accent');
        if (!adminDragSlug || row.dataset.slug === adminDragSlug) return;
        const tgtProjectId = row.dataset.projectId || '';
        const tgtGroupId = row.dataset.groupId || '';
        const tbody = row.parentElement;
        const sameScope = adminDragProjectId === tgtProjectId && adminDragGroupId === tgtGroupId;
        if (sameScope) {
          // optimistic local reorder
          const fromRow = tbody.querySelector('tr[data-slug="' + CSS.escape(adminDragSlug) + '"]');
          if (fromRow) tbody.insertBefore(fromRow, row.nextSibling);
          const order = [...tbody.querySelectorAll('tr.pg-drag-row')].map(r => r.dataset.slug);
          adminFetch('/admin/pages/reorder', {
            method: 'PATCH', headers: authH(),
            body: JSON.stringify({ projectId: tgtProjectId || null, groupId: tgtGroupId || null, order }),
          }).catch(() => {});
        } else {
          // optimistic move: update row dataset + move visually
          row.dataset.projectId = tgtProjectId;
          row.dataset.groupId = tgtGroupId;
          // move/page persist, then reorder
          try { await adminFetch('/admin/pages/' + encodeURIComponent(adminDragSlug), {
            method: 'PATCH', headers: authH(),
            body: JSON.stringify({ projectId: tgtProjectId || null, groupId: tgtGroupId || null }),
          }); } catch {}
          const order = [...tbody.querySelectorAll('tr.pg-drag-row')].map(r => r.dataset.slug).filter(id => id !== adminDragSlug);
          const to = order.indexOf(row.dataset.slug);
          if (to !== -1) order.splice(to, 0, adminDragSlug);
          else order.push(adminDragSlug);
          adminFetch('/admin/pages/reorder', {
            method: 'PATCH', headers: authH(),
            body: JSON.stringify({ projectId: tgtProjectId || null, groupId: tgtGroupId || null, order }),
          }).catch(() => {});
        }
      });
    });
    initAdminTouchDnD();
  }

  // ── Admin touch drag support (long-press to activate, elementFromPoint for drop targets) ──
  function initAdminTouchDnD() {
    if (adminPageSelectMode) return;
    let tState = null, tGhost = null, tTimer = null;
    document.querySelectorAll('#adminPagesBody tr.pg-drag-row').forEach(row => {
      row.addEventListener('touchstart', (e) => {
        if (e.target.closest('button, a, input, select')) return;
        tTimer = setTimeout(() => {
          tState = { slug: row.dataset.slug, projectId: row.dataset.projectId || '', groupId: row.dataset.groupId || '', el: row };
          const r = row.getBoundingClientRect();
          tGhost = row.cloneNode(true);
          Object.assign(tGhost.style, {
            position: 'fixed', left: r.left + 'px', top: r.top + 'px',
            width: r.width + 'px', opacity: '0.7', pointerEvents: 'none',
            zIndex: '9999', transform: 'scale(1.02)',
            border: '2px dashed var(--color-accent)', borderRadius: '6px',
          });
          document.body.appendChild(tGhost);
          row.classList.add('opacity-30');
          document.body.style.overflow = 'hidden';
        }, 300);
      }, { passive: true });
      row.addEventListener('touchmove', (e) => {
        if (!tState) { clearTimeout(tTimer); return; }
        e.preventDefault();
        const t = e.touches[0];
        if (tGhost) { tGhost.style.left = (t.clientX - 20) + 'px'; tGhost.style.top = (t.clientY - 20) + 'px'; }
        document.querySelectorAll('#adminPagesBody tr').forEach(r => r.classList.remove('border-t-2', 'border-t-accent', 'shadow-[inset_0_3px_0_0_var(--color-accent)]'));
        const under = document.elementFromPoint(t.clientX, t.clientY);
        const tr = under?.closest('#adminPagesBody tr.pg-drag-row');
        if (tr && tr !== row) tr.classList.add('border-t-2', 'border-t-accent', 'shadow-[inset_0_3px_0_0_var(--color-accent)]');
      }, { passive: false });
      row.addEventListener('touchend', async (e) => {
        clearTimeout(tTimer);
        if (!tState) return;
        if (tGhost) { tGhost.remove(); tGhost = null; }
        document.body.style.overflow = '';
        const t = e.changedTouches[0];
        const under = document.elementFromPoint(t.clientX, t.clientY);
        const target = under?.closest('#adminPagesBody tr.pg-drag-row');
        if (target && target !== row) {
          const tgtProjectId = target.dataset.projectId || '';
          const tgtGroupId = target.dataset.groupId || '';
          const sameScope = tState.projectId === tgtProjectId && tState.groupId === tgtGroupId;
          if (sameScope) {
            const fromRow = row.parentElement.querySelector('tr[data-slug="' + CSS.escape(tState.slug) + '"]');
            if (fromRow) {
              if (target.nextSibling) target.parentElement.insertBefore(fromRow, target.nextSibling);
              else target.parentElement.appendChild(fromRow);
            }
            const order = [...row.parentElement.querySelectorAll('tr.pg-drag-row')].map(r => r.dataset.slug);
            adminFetch('/admin/pages/reorder', {
              method: 'PATCH', headers: authH(),
              body: JSON.stringify({ projectId: tgtProjectId || null, groupId: tgtGroupId || null, order }),
            }).catch(() => {});
          } else {
            target.dataset.projectId = tgtProjectId;
            target.dataset.groupId = tgtGroupId;
            const fromRow = row.parentElement.querySelector('tr[data-slug="' + CSS.escape(tState.slug) + '"]');
            if (fromRow) target.parentElement.insertBefore(fromRow, target);
            try { await adminFetch('/admin/pages/' + encodeURIComponent(tState.slug), {
              method: 'PATCH', headers: authH(),
              body: JSON.stringify({ projectId: tgtProjectId || null, groupId: tgtGroupId || null }),
            }); } catch {}
            const order = [...row.parentElement.querySelectorAll('tr.pg-drag-row')].map(r => r.dataset.slug).filter(id => id !== tState.slug);
            const to = order.indexOf(target.dataset.slug);
            if (to !== -1) order.splice(to, 0, tState.slug);
            else order.push(tState.slug);
            adminFetch('/admin/pages/reorder', {
              method: 'PATCH', headers: authH(),
              body: JSON.stringify({ projectId: tgtProjectId || null, groupId: tgtGroupId || null, order }),
            }).catch(() => {});
          }
        }
        row.classList.remove('opacity-30');
        document.querySelectorAll('#adminPagesBody tr').forEach(r => r.classList.remove('border-t-2', 'border-t-accent', 'shadow-[inset_0_3px_0_0_var(--color-accent)]'));
        tState = null;
      });
    });
  }

  window.adminPageSort = function(key) {
    if (adminPageSortKey === key) adminPageSortAsc = !adminPageSortAsc;
    else { adminPageSortKey = key; adminPageSortAsc = key === 'title' || key === 'owner'; }
    renderAdminPages();
  };

  window.adminPageToggleSel = function(slug, checked) {
    if (checked) adminPageSelected.add(slug); else adminPageSelected.delete(slug);
    document.getElementById('adminPageSelCount').textContent = '已选 ' + adminPageSelected.size;
    const allCbs = document.querySelectorAll('#adminPagesBody .pg-check');
    const visSlugs = [...allCbs].map(cb => cb.dataset.slug);
    const saCb = document.getElementById('adminPageSelectAll');
    if (saCb) saCb.checked = visSlugs.length > 0 && visSlugs.every(s => adminPageSelected.has(s));
  };

  // ── Page select mode toggle ──
  document.getElementById('pageSelectToggle')?.addEventListener('click', () => {
    adminPageSelectMode = !adminPageSelectMode;
    if (!adminPageSelectMode) adminPageSelected.clear();
    const bar = document.getElementById('adminPageBulkBar');
    const btn = document.getElementById('pageSelectToggle');
    const headCol = document.getElementById('pgCheckHead');
    bar.style.display = adminPageSelectMode ? 'flex' : 'none';
    btn.textContent = adminPageSelectMode ? '退出选择' : '选择';
    btn.className = adminPageSelectMode ? BTN_PRIMARY_TOGGLE : BTN_GHOST_TOGGLE;
    if (headCol) headCol.classList.toggle('selecting', adminPageSelectMode);
    document.getElementById('adminPageSelCount').textContent = '已选 0';
    renderAdminPages();
  });

  document.getElementById('adminPageSelectAll')?.addEventListener('change', function() {
    const allCbs = document.querySelectorAll('#adminPagesBody .pg-check');
    if (this.checked) allCbs.forEach(cb => { adminPageSelected.add(cb.dataset.slug); cb.checked = true; });
    else { allCbs.forEach(cb => cb.checked = false); adminPageSelected.clear(); }
    document.getElementById('adminPageSelCount').textContent = '已选 ' + adminPageSelected.size;
  });

  document.getElementById('adminPageCancelSel')?.addEventListener('click', () => {
    adminPageSelectMode = false;
    adminPageSelected.clear();
    document.getElementById('adminPageBulkBar').style.display = 'none';
    document.getElementById('pageSelectToggle').textContent = '选择';
    document.getElementById('pageSelectToggle').className = BTN_GHOST_TOGGLE;
    const headCol = document.getElementById('pgCheckHead');
    if (headCol) headCol.classList.remove('selecting');
    renderAdminPages();
  });

  // ── Page batch delete ──
  async function runAdminPagePool(items, limit, worker) {
    let ok = 0, fail = 0;
    const executing = new Set();
    for (const item of items) {
      if (executing.size >= limit) await Promise.race(executing);
      const p = worker(item).then(r => { ok++; return r; }).catch(() => { fail++; });
      executing.add(p); p.finally(() => executing.delete(p));
    }
    await Promise.all(executing);
    return { ok, fail };
  }

  document.getElementById('adminPageBulkDelete')?.addEventListener('click', async () => {
    const slugs = [...adminPageSelected];
    if (!slugs.length) return;
    if (!confirm('确认删除选中的 ' + slugs.length + ' 个页面？')) return;
    const btn = document.getElementById('adminPageBulkDelete');
    btn.textContent = '删除中…'; btn.disabled = true;
    await runAdminPagePool(slugs, 6, async slug => {
      await adminFetch('/admin/pages/' + encodeURIComponent(slug), { method:'DELETE', headers:authH() });
    });
    toast('已删除 ' + slugs.length + ' 个页面');
    adminPageSelected.clear();
    loadAdminPages();
  });

  // ── Page batch visibility ──
  async function adminPageBulkPatch(body, label) {
    const slugs = [...adminPageSelected];
    if (!slugs.length) return;
    await runAdminPagePool(slugs, 6, async slug => {
      await adminFetch('/admin/pages/' + encodeURIComponent(slug), { method:'PATCH', headers:authH(), body:JSON.stringify(body) });
    });
    toast(label + ' ' + slugs.length + ' 个页面');
    adminPageSelected.clear();
    loadAdminPages();
  }
  document.getElementById('adminPageBulkPublic')?.addEventListener('click', () => adminPageBulkPatch({ isPublic: true }, '已设为公开'));
  document.getElementById('adminPageBulkPrivate')?.addEventListener('click', () => adminPageBulkPatch({ isPublic: false }, '已设为私密'));

  // ── Page batch move ──
  document.getElementById('adminPageBulkMove')?.addEventListener('click', () => {
    const slugs = [...adminPageSelected];
    if (!slugs.length) return;
    const modal = document.getElementById('adminPageBulkMoveModal');
    document.getElementById('apgMoveCount').textContent = slugs.length;
    const sel = document.getElementById('apgMoveProject');
    sel.innerHTML = '<option value="">-- 无 --</option>' +
      adminAllProjects.map(p => '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
    document.getElementById('apgMoveGroup').innerHTML = '<option value="">-- 无 --</option>';
    modal.classList.add('show');
  });

  document.getElementById('apgMoveProject')?.addEventListener('change', function() {
    const pid = this.value;
    const gSel = document.getElementById('apgMoveGroup');
    const grps = pid ? adminAllGroups.filter(g => g.projectId === pid) : [];
    gSel.innerHTML = '<option value="">-- 无 --</option>' + grps.map(g => '<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join('');
  });

  document.getElementById('apgMoveConfirm')?.addEventListener('click', async () => {
    const slugs = [...adminPageSelected];
    const projectId = document.getElementById('apgMoveProject').value || null;
    const groupId = document.getElementById('apgMoveGroup').value || null;
    document.getElementById('adminPageBulkMoveModal').classList.remove('show');
    await runAdminPagePool(slugs, 6, async slug => {
      await adminFetch('/admin/pages/' + encodeURIComponent(slug), { method:'PATCH', headers:{...authH(),'Content-Type':'application/json'}, body:JSON.stringify({projectId,groupId}) });
    });
    toast('已移动 ' + slugs.length + ' 个页面');
    adminPageSelected.clear();
    loadAdminPages();
  });
  ['apgMoveClose','apgMoveCancel'].forEach(id => document.getElementById(id)?.addEventListener('click', () => document.getElementById('adminPageBulkMoveModal').classList.remove('show')));

  // ── New/edit group modal ──
  let adminEditingGroupId = null;
  document.getElementById('adminNewGroupBtn')?.addEventListener('click', () => {
    adminEditingGroupId = null;
    document.getElementById('apgGrpModalTitle').textContent = '新建分组';
    document.getElementById('apgNewGrpConfirm').textContent = '创建';
    const sel = document.getElementById('apgNewGrpProject');
    sel.innerHTML = '<option value="">-- 独立分组 --</option>' +
      adminAllProjects.map(p => '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
    document.getElementById('apgNewGrpName').value = '';
    document.getElementById('adminNewGroupModal').classList.add('show');
  });
  window.adminEditGroup = function(id) {
    const grp = adminAllGroups.find(g => g.id === id);
    if (!grp) return;
    adminEditingGroupId = id;
    document.getElementById('apgGrpModalTitle').textContent = '编辑分组';
    document.getElementById('apgNewGrpConfirm').textContent = '保存';
    const sel = document.getElementById('apgNewGrpProject');
    sel.innerHTML = '<option value="">-- 独立分组 --</option>' +
      adminAllProjects.map(p => '<option value="'+esc(p.id)+'"'+(p.id===grp.projectId?' selected':'')+'>'+esc(p.name)+'</option>').join('');
    document.getElementById('apgNewGrpName').value = grp.name;
    document.getElementById('adminNewGroupModal').classList.add('show');
  };
  window.adminDeleteGroup = async function(id) {
    const grp = adminAllGroups.find(g => g.id === id);
    if (!grp) return;
    if (!confirm('确认删除分组「' + grp.name + '」？其下页面将变为未分组')) return;
    await adminFetch('/admin/groups/' + encodeURIComponent(id), { method:'DELETE', headers:authH() });
    toast('分组已删除');
    document.getElementById('adminPageGrpFilter').value = 'all';
    loadAdminPages();
  };
  document.getElementById('apgNewGrpConfirm')?.addEventListener('click', async () => {
    const projectId = document.getElementById('apgNewGrpProject').value || null;
    const name = document.getElementById('apgNewGrpName').value.trim();
    if (!name) { toast('请输入分组名称'); return; }
    const isEdit = !!adminEditingGroupId;
    const url = isEdit ? '/admin/groups/' + encodeURIComponent(adminEditingGroupId) : '/admin/groups';
    const meth = isEdit ? 'PATCH' : 'POST';
    const body = isEdit ? { name, projectId } : (projectId ? { projectId, name } : { name });
    const res = await adminFetch(url, { method: meth, headers: authH(), body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { toast('失败: ' + (data.error || '')); return; }
    document.getElementById('adminNewGroupModal').classList.remove('show');
    toast(isEdit ? '分组已更新' : '分组已创建');
    loadAdminPages();
  });
  ['apgNewGrpClose','apgNewGrpCancel'].forEach(id => document.getElementById(id)?.addEventListener('click', () => document.getElementById('adminNewGroupModal').classList.remove('show')));

  // ── New/edit/delete project modal ──
  let adminEditingProjectId = null;
  document.getElementById('adminNewProjectBtn')?.addEventListener('click', () => {
    adminEditingProjectId = null;
    document.getElementById('apjModalTitle').textContent = '新建项目';
    document.getElementById('apjModalSave').textContent = '创建';
    document.getElementById('apjName').value = '';
    document.getElementById('adminProjectModal').classList.add('show');
  });
  window.adminEditProject = function(id) {
    const proj = adminAllProjects.find(p => p.id === id);
    if (!proj) return;
    adminEditingProjectId = id;
    document.getElementById('apjModalTitle').textContent = '编辑项目';
    document.getElementById('apjModalSave').textContent = '保存';
    document.getElementById('apjName').value = proj.name;
    document.getElementById('adminProjectModal').classList.add('show');
  };
  window.adminDeleteProject = async function(id) {
    const proj = adminAllProjects.find(p => p.id === id);
    if (!proj) return;
    if (!confirm('确认删除项目「' + proj.name + '」？其下所有文档将变为未分类')) return;
    await adminFetch('/admin/projects/' + encodeURIComponent(id), { method:'DELETE', headers:authH() });
    toast('项目已删除');
    document.getElementById('adminPageProjFilter').value = 'all';
    loadAdminPages();
  };
  document.getElementById('apjModalSave')?.addEventListener('click', async () => {
    const name = document.getElementById('apjName').value.trim();
    if (!name) { toast('请输入项目名称'); return; }
    const isEdit = !!adminEditingProjectId;
    const url = isEdit ? '/admin/projects/' + encodeURIComponent(adminEditingProjectId) : '/admin/projects';
    const meth = isEdit ? 'PATCH' : 'POST';
    const res = await adminFetch(url, { method: meth, headers: authH(), body: JSON.stringify({ name }) });
    if (!res.ok) { toast('失败'); return; }
    document.getElementById('adminProjectModal').classList.remove('show');
    toast(isEdit ? '项目已更新' : '项目已创建');
    loadAdminPages();
  });
  ['apjModalClose','apjModalCancel'].forEach(id => document.getElementById(id)?.addEventListener('click', () => document.getElementById('adminProjectModal').classList.remove('show')));

  // ── Import ──
  let adminImportFile = null, adminImportMd = '';
  document.getElementById('adminImportBtn')?.addEventListener('click', () => {
    adminImportFile = null; adminImportMd = '';
    document.getElementById('aimDropZone').style.display = '';
    document.getElementById('aimPreview').style.display = 'none';
    document.getElementById('aimSave').disabled = true;
    document.getElementById('adminImportModal').classList.add('show');
  });
  document.getElementById('aimDropZone')?.addEventListener('click', () => document.getElementById('aimFileInput').click());
  document.getElementById('aimFileInput')?.addEventListener('change', (e) => { const f = e.target.files[0]; if (f) processAdminImportFile(f); });
  document.getElementById('aimDropZone')?.addEventListener('dragover', (e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--accent)'; });
  document.getElementById('aimDropZone')?.addEventListener('dragleave', (e) => { e.currentTarget.style.borderColor = ''; });
  document.getElementById('aimDropZone')?.addEventListener('drop', (e) => {
    e.preventDefault(); e.currentTarget.style.borderColor = '';
    const f = e.dataTransfer.files[0]; if (f) processAdminImportFile(f);
  });
  function adminParseFrontmatter(text) {
    const match = text.match(/^---\\r?\\n([\\s\\S]*?)\\r?\\n---\\r?\\n?/);
    if (!match) return { metadata: {}, content: text };
    const yaml = match[1];
    const metadata = {};
    for (const line of yaml.split('\\n')) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).trim();
      const val = line.slice(colonIdx + 1).trim();
      if (key === 'isPublic') metadata[key] = val === 'true';
      else metadata[key] = val;
    }
    return { metadata, content: text.slice(match[0].length) };
  }
  function adminSlugFromFile(filename) {
    return filename.replace(/\\.(md|markdown|html?|htm)$/i, '').replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 120) || 'imported-' + Date.now();
  }
  function processAdminImportFile(file) {
    adminImportFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      adminImportMd = e.target.result;
      const { metadata } = adminParseFrontmatter(adminImportMd);
      const isHtml = /\.(html?|htm)$/i.test(file.name);
      document.getElementById('aimTitle').value = metadata.title || file.name.replace(/\\.(md|markdown|html?|htm)$/i, '');
      document.getElementById('aimSlug').value = metadata.slug || adminSlugFromFile(file.name);
      document.getElementById('aimType').value = metadata.type || (isHtml ? 'html' : 'markdown');
      document.getElementById('aimPublic').checked = metadata.isPublic !== false;
      const projSel = document.getElementById('aimProject');
      projSel.innerHTML = '<option value="">-- 无 --</option>' + adminAllProjects.map(p => '<option value="'+esc(p.id)+'"'+(p.id===metadata.projectId?' selected':'')+'>'+esc(p.name)+'</option>').join('');
      adminUpdateImportGroupSelect(metadata.projectId || '', metadata.groupId || '');
      document.getElementById('aimDropZone').style.display = 'none';
      document.getElementById('aimPreview').style.display = '';
      document.getElementById('aimSave').disabled = false;
    };
    reader.readAsText(file);
  }
  function adminUpdateImportGroupSelect(projectId, selectedId) {
    const sel = document.getElementById('aimGroup');
    const grps = projectId ? adminAllGroups.filter(g => g.projectId === projectId) : [];
    sel.innerHTML = '<option value="">-- 无 --</option>' + grps.map(g => '<option value="'+esc(g.id)+'"'+(g.id===selectedId?' selected':'')+'>'+esc(g.name)+'</option>').join('');
  }
  document.getElementById('aimProject')?.addEventListener('change', function() { adminUpdateImportGroupSelect(this.value, ''); });
  document.getElementById('aimSave')?.addEventListener('click', async () => {
    if (!adminImportFile || !adminImportMd) return;
    const fd = new FormData();
    fd.append('file', adminImportFile);
    fd.append('title', document.getElementById('aimTitle').value.trim());
    fd.append('slug', document.getElementById('aimSlug').value.trim());
    fd.append('type', document.getElementById('aimType').value);
    fd.append('isPublic', document.getElementById('aimPublic').checked ? 'true' : 'false');
    const pid = document.getElementById('aimProject').value;
    const gid = document.getElementById('aimGroup').value;
    if (pid) fd.append('projectId', pid);
    if (gid) fd.append('groupId', gid);
    const res = await adminFetch('/admin/pages/import', { method: 'POST', headers: { Authorization: 'Bearer ' + adminToken }, body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { toast('导入失败: ' + (data.error || '')); return; }
    document.getElementById('adminImportModal').classList.remove('show');
    toast('页面已导入');
    loadAdminPages();
  });
  ['aimClose','aimCancel'].forEach(id => document.getElementById(id)?.addEventListener('click', () => document.getElementById('adminImportModal').classList.remove('show')));

  // ── Page filters ──
  document.getElementById('adminPageSearch')?.addEventListener('input', renderAdminPages);
  document.getElementById('adminPageProjFilter')?.addEventListener('change', () => { updateAdminPageGrpFilter(); updateAdminOrgActions(); renderAdminPages(); });
  document.getElementById('adminPageGrpFilter')?.addEventListener('change', () => { updateAdminOrgActions(); renderAdminPages(); });
  document.getElementById('adminPageTypeFilter')?.addEventListener('change', renderAdminPages);
  initCustomSelect(document.getElementById('adminPageProjFilter'));
  initCustomSelect(document.getElementById('adminPageGrpFilter'));
  initCustomSelect(document.getElementById('adminPageTypeFilter'));

  function genApmPwd() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(6);
    crypto.getRandomValues(arr);
    document.getElementById('apmPassword').value = Array.from(arr, b => chars[b % chars.length]).join('');
  }
  document.getElementById('apmPwdGen').addEventListener('click', genApmPwd);
  document.getElementById('apmPublic').addEventListener('change', function() {
    const sec = document.getElementById('apmPwdSection');
    if (!this.checked) {
      sec.style.display = '';
      if (!document.getElementById('apmPassword').value) genApmPwd();
    } else {
      sec.style.display = 'none';
    }
  });

  document.getElementById('adminNewPageBtn').addEventListener('click', () => adminOpenPageModal(null));

  async function adminEditPage(slug) {
    const res = await adminFetch('/admin/pages/' + encodeURIComponent(slug), { headers: authH() });
    if (!res.ok) { toast('获取页面失败'); return; }
    const p = await res.json();
    adminOpenPageModal(p);
  }

  async function adminDeletePage(slug) {
    if (!confirm('确认删除页面 /p/' + slug + '？')) return;
    await adminFetch('/admin/pages/' + encodeURIComponent(slug), { method:'DELETE', headers:authH() });
    toast('已删除'); loadAdminPages();
  }

  function adminUpdateProjectSelect(selectedId) {
    const sel = document.getElementById('apmProject');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- 无 --</option>' +
      adminAllProjects.map(p => '<option value="'+esc(p.id)+'"'+(p.id===selectedId?' selected':'')+'>'+esc(p.name)+'</option>').join('');
  }

  function adminUpdateGroupSelect(projectId, selectedGroupId) {
    const sel = document.getElementById('apmGroup');
    if (!sel) return;
    const grps = adminAllGroups.filter(g => g.projectId === projectId);
    sel.innerHTML = '<option value="">-- 无 --</option>' +
      grps.map(g => '<option value="'+esc(g.id)+'"'+(g.id===selectedGroupId?' selected':'')+'>'+esc(g.name)+'</option>').join('');
  }

  // 同前台：中部区域可滚动，Vditor 初始化的 focus 会把 .modal-body 滚到编辑器处，
  // 表现为「一打开就看不到标题和 Slug」。多个时间点复位，保留焦点。
  function adminResetPageModalScroll() {
    const body = document.querySelector('#adminPageModal .modal-body');
    if (body && body.scrollTop) body.scrollTop = 0;
  }
  function adminScheduleScrollReset() {
    [0, 120, 300, 600, 1000].forEach(ms => setTimeout(adminResetPageModalScroll, ms));
  }

  function adminOpenPageModal(page) {
    adminEditingSlug = page?.slug ?? null;
    const modal = document.getElementById('adminPageModal');
    document.getElementById('apmTitle').value   = page?.title   ?? '';
    const slugEl = document.getElementById('apmSlug');
    slugEl.value = page?.slug ?? '';
    slugEl.readOnly = !!page;
    slugEl.style.opacity = page ? '0.5' : '';
    const type = page?.type ?? 'markdown';
    document.getElementById('apmType').value = type;
    const isPublic = page?.isPublic !== false;
    document.getElementById('apmPublic').checked = isPublic;
    const pwdSec = document.getElementById('apmPwdSection');
    const pwdInput = document.getElementById('apmPassword');
    if (!isPublic) {
      pwdSec.style.display = '';
      pwdInput.value = page?.accessPassword || '';
      if (!pwdInput.value) genApmPwd();
    } else {
      pwdSec.style.display = 'none';
      pwdInput.value = '';
    }
    adminUpdateProjectSelect(page?.projectId || '');
    adminUpdateGroupSelect(page?.projectId || '', page?.groupId || '');
    document.getElementById('apmSave').textContent = page ? '保存' : '创建';
    document.getElementById('apmSlugPreview').textContent = page ? location.origin + '/p/' + page.slug : location.origin + '/p/你的后缀';
    modal.classList.add('show');
    adminScheduleScrollReset();
    switchApmEditorToType(type, page?.content ?? '');
  }

  document.getElementById('apmSlug').addEventListener('input', () => {
    const s = document.getElementById('apmSlug').value;
    document.getElementById('apmSlugPreview').textContent = s ? location.origin + '/p/' + s : '';
  });

  document.getElementById('apmType').addEventListener('change', () => {
    const type = document.getElementById('apmType').value;
    const currentContent = getApmContent();
    switchApmEditorToType(type, currentContent);
  });

  document.getElementById('apmProject')?.addEventListener('change', () => {
    adminUpdateGroupSelect(document.getElementById('apmProject').value, '');
  });

  document.getElementById('apmSave').addEventListener('click', async () => {
    const slug    = document.getElementById('apmSlug').value.trim();
    const title   = document.getElementById('apmTitle').value.trim();
    const type    = document.getElementById('apmType').value;
    const content = type === 'markdown' && apmVditorInst
      ? apmVditorInst.getValue()
      : document.getElementById('apmContent').value;
    const isPublic = document.getElementById('apmPublic').checked;
    const accessPassword = !isPublic ? (document.getElementById('apmPassword').value.trim() || null) : null;
    const projectId = document.getElementById('apmProject')?.value || null;
    const groupId = document.getElementById('apmGroup')?.value || null;
    if (!slug || !content) { toast('Slug 和内容不能为空'); return; }
    const isEdit = !!adminEditingSlug;
    const url  = isEdit ? '/admin/pages/' + encodeURIComponent(adminEditingSlug) : '/admin/pages';
    const meth = isEdit ? 'PATCH' : 'POST';
    const body = isEdit
      ? { title, content, type, isPublic, accessPassword, projectId, groupId }
      : { slug, title, content, type, isPublic, accessPassword, projectId, groupId };
    const res = await adminFetch(url, { method:meth, headers:authH(), body:JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) { toast('失败: ' + data.error); return; }
    destroyApmVditor();
    document.getElementById('adminPageModal').classList.remove('show');
    toast(isEdit ? '已保存' : '页面已创建');
    loadAdminPages();
  });
  function closeApmModal() {
    document.getElementById('adminPageModal').classList.remove('show');
    destroyApmVditor();
    document.getElementById('apmPwdSection').style.display = 'none';
    document.getElementById('apmPassword').value = '';
  }
  ['apmClose','apmCancel'].forEach(id => document.getElementById(id).addEventListener('click', closeApmModal));

  // ── Admin Protos ──────────────────────────────────────────────────────────────
  async function loadAdminProtos() {
    const tbody = document.getElementById('adminProtosBody');
    const empty = document.getElementById('adminProtosEmpty');
    tbody.innerHTML = '<tr><td colspan="10" class="text-center text-tx-3 p-6">加载中…</td></tr>';
    document.getElementById('adminProtosCards').innerHTML = cardEmpty('加载中…');
    empty.style.display = 'none';
    try {
      const res = await adminFetch('/admin/protos', { headers: authH() });
      if (!res.ok) { tbody.innerHTML = '<tr><td colspan="10" class="text-center text-tx-3 p-6">加载失败</td></tr>'; return; }
      const { protos } = await res.json();
      if (!protos.length) { tbody.innerHTML = ''; empty.style.display = 'block'; document.getElementById('adminProtosCards').innerHTML = ''; return; }
      // 原型行取值只算一次：桌面 tr 与移动卡片共用
      const protoModelOf = p => {
        const url = location.origin + '/proto/' + p.protoId + '/';
        const previewUrl = url + (p.accessPassword ? '?pwd=' + encodeURIComponent(p.accessPassword) : '');
        const lock = p.hasPassword ? '<span class="inline-flex items-center bg-amber-g text-amber rounded-xs px-2 py-1"><svg class="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V4.5a3 3 0 0 1 6 0V7"/></svg></span>' : '';
        const priv = p.isPrivate ? '<span class="bg-white/[.06] text-tx-2 rounded text-2xs px-1 py-px">私有</span>' : '';
        const verCount = (p.versions ?? []).length;
        const visits = p.visitCount ?? 0;
        return {
          id: p.protoId,
          title: p.title || p.protoId,
          owner: p.owner || '—',
          files: p.fileCount ?? '—',
          size: fmtSize(p.totalSize || 0),
          badges: lock + priv,
          pwdCell: p.hasPassword
            ? '<div class="font-mono text-sm text-amber">' + esc(p.accessPassword || '••••••') + '</div><div class="text-2xs text-tx-3 mt-1">有效期：' + formatExpiry(p.passwordExpiry) + '</div>'
            : '<span class="text-tx-3 text-sm">无</span>',
          verBadge: '<span class="font-mono text-xs text-tx-2">v' + (p.version || 1) + (verCount > 1 ? ' (' + verCount + ')' : '') + '</span>',
          visitText: visits > 0 ? visits.toLocaleString() : '—',
          created: fmtDate(p.createdAt),
          updated: timeAgo(p.updatedAt || p.createdAt),
          previewUrl: previewUrl
        };
      };
      tbody.innerHTML = protos.map(p => { const m = protoModelOf(p); return \`<tr>
          <td>
            <div class="font-medium text-md flex items-center gap-1 flex-wrap">\${esc(m.title)} \${m.badges}</div>
            <div class="font-mono text-2xs text-tx-3">\${esc(m.id)}</div>
          </td>
          <td class="text-sm text-tx-2">@\${esc(m.owner)}</td>
          <td class="text-sm text-tx-2">\${m.files}</td>
          <td class="text-sm text-tx-2">\${m.size}</td>
          <td>\${m.pwdCell}</td>
          <td>\${m.verBadge}</td>
          <td class="font-mono text-sm font-bold text-tx">\${m.visitText}</td>
          <td class="text-sm text-tx-2 whitespace-nowrap">\${m.created}</td>
          <td class="text-sm text-tx-2 whitespace-nowrap">\${m.updated}</td>
          <td class="whitespace-nowrap">
            <a href="\${escAttr(m.previewUrl)}" target="_blank" class="inline-flex min-h-8 items-center justify-center gap-1 rounded-sm border border-bd bg-bg-4 px-3 py-2 text-sm font-semibold leading-tight text-tx-2 transition hover:border-bd-2 hover:bg-bg-hover hover:text-tx !px-2 !py-1 !text-xs no-underline">预览</a>
            <button class="inline-flex min-h-8 items-center justify-center gap-2 rounded-sm border border-red-r bg-red-g px-3 py-2 text-sm font-semibold leading-tight text-red transition hover:bg-red-r !px-2 !py-1 !text-xs" onclick="adminDeleteProto(\${jsStr(m.id)})">删除</button>
          </td>
        </tr>\`; }).join('');
      document.getElementById('adminProtosCards').innerHTML = protos.length
        ? protos.map(p => cardFromAdminProto(protoModelOf(p))).join('')
        : cardEmpty('暂无原型');
    } catch { tbody.innerHTML = '<tr><td colspan="10" class="text-center text-tx-3 p-6">加载失败</td></tr>'; }
  }

  async function adminDeleteProto(protoId) {
    if (!confirm('确认删除此原型？将同时删除所有相关文件，此操作无法撤销。')) return;
    const res = await adminFetch('/admin/protos/' + encodeURIComponent(protoId), { method: 'DELETE', headers: authH() });
    if (!res.ok) { const d = await res.json().catch(()=>{}); toast('删除失败: ' + (d?.error || '')); return; }
    toast('已删除'); loadAdminProtos();
  }

  document.getElementById('refreshAdminProtos').addEventListener('click', loadAdminProtos);

  // 后台原型仅作管理（列表 / 删除 / 改元信息 / 统计 / 版本），上传走用户端，
  // 故后台不再含上传逻辑，也无需注入原型上传引擎或 fflate。

  // ── R2 Stats ─────────────────────────────────────────────────────────────────
  // ── CF 额度面板 ───────────────────────────────────────────────────────────────
  async function loadCfQuota() {
    try {
      const res = await adminFetch('/admin/cf-quota', { headers: authH() });
      if (!res.ok) return;
      const d = await res.json();

      const isCfApi = d.source === 'cf-api';

      // 数据来源标识
      const badge = document.getElementById('cfSourceBadge');
      if (badge) {
        badge.textContent = isCfApi ? 'CF API 精确' : '自追踪估算';
        badge.style.background    = isCfApi ? 'rgba(34,197,94,.12)' : 'rgba(251,191,36,.1)';
        badge.style.color         = isCfApi ? 'var(--color-green)' : 'var(--color-amber)';
        badge.style.borderColor   = isCfApi ? 'rgba(34,197,94,.25)' : 'rgba(251,191,36,.2)';
      }

      // Workers 今日请求
      const reqToday = d.workers.reqToday ?? 0;
      document.getElementById('cfReqVal').textContent    = fmtNum(reqToday);
      document.getElementById('cfReqLeft').textContent   = fmtNum(Math.max(0, d.workers.limit - reqToday));
      document.getElementById('cfReqMethod').textContent = isCfApi ? 'CF API 精确' : '1% 采样 × 100';
      applyCfQuota('cfReqBar','cfReqPct', reqToday, d.workers.limit);

      // R2 存储（始终是实时精确扫描）
      const stBytes = d.r2.storageBytes, stLimit = d.r2.storageLimitBytes;
      document.getElementById('cfStorageVal').textContent  = fmtSize(stBytes);
      document.getElementById('cfStorageLeft').textContent = fmtSize(Math.max(0, stLimit - stBytes));
      applyCfQuota('cfStorageBar','cfStoragePct', stBytes, stLimit);

      // R2 Class A
      const r2a = d.r2.classAMonth ?? 0;
      document.getElementById('cfR2AVal').textContent  = fmtNum(r2a);
      document.getElementById('cfR2ALeft').textContent = fmtNum(Math.max(0, d.r2.classALimit - r2a));
      applyCfQuota('cfR2ABar','cfR2APct', r2a, d.r2.classALimit);

      // R2 Class B
      const r2b = d.r2.classBMonth ?? 0;
      document.getElementById('cfR2BVal').textContent  = fmtNum(r2b);
      document.getElementById('cfR2BLeft').textContent = fmtNum(Math.max(0, d.r2.classBLimit - r2b));
      applyCfQuota('cfR2BBar','cfR2BPct', r2b, d.r2.classBLimit);

      // 这两个元素在额度卡片改版时已移除：直接链式取属性会抛 TypeError，
      // 被下面的 catch 吞掉后，紧跟其后的 renderD1Usage() 就永远不执行了。
      const cfDayEl = document.getElementById('cfDay');
      if (cfDayEl) cfDayEl.textContent = d.day;
      const cfMonthEl = document.getElementById('cfMonth');
      if (cfMonthEl) cfMonthEl.textContent = d.month;

      // D1 的行读取/写入也来自这份，交给 D1 面板统一渲染（避免两处各写一套）
      renderD1Usage(d.d1, isCfApi);
    } catch(e) { console.error('CF quota error', e); }
  }

  // ── D1 面板 ─────────────────────────────────────────────────────────────────
  // 数据来自两条腿，各司其职：
  //   · /admin/cf-quota  → 额度用量（行读取/写入，CF API 或自追踪，同口径）
  //   · /admin/d1-stats  → 库本身（行数、体积、前缀分布、30 天趋势、最近写入）
  // 拆开的原因是后者要扫一遍表，不该跟「刷新额度」绑在一起；面板上「重新统计」
  // 按钮就是只刷这一条。
  let d1LastMeta = null;   // 缓存库规模，用量刷新时不必重扫
  // 已经画到面板上的用量来源。CF Analytics 覆盖所有客户端（含 wrangler 手工执行），
  // 比自追踪计数器权威；两个接口谁后返回不该决定显示哪一份，所以只允许 self → cf-api 升级。
  let d1UsageSource = null;

  /** 渲染用量四件套里的「行读取 / 行写入」+ 分布占比提示 */
  function renderD1Usage(u, isCfApi) {
    if (!u) return;
    if (!isCfApi && d1UsageSource === 'cf-api') return;   // 不拿自追踪覆盖精确值
    d1UsageSource = isCfApi ? 'cf-api' : 'self';
    const filled = isCfApi ? 'CF API 精确' : '本站自追踪';

    const paint = (valId, monthId, barId, pctId, leftId, today, month, limit) => {
      const el = (id) => document.getElementById(id);
      if (today == null) { if (el(valId)) el(valId).textContent = '—'; return; }
      el(valId).textContent  = fmtNum(today);
      el(leftId).textContent = fmtNum(Math.max(0, limit - today));
      el(monthId).textContent = month == null ? '—' : fmtNum(month);
      // 进度条口径：今日已用 / 日限（日限是硬上限，用今日值最直观）
      applyCfQuota(barId, pctId, today, limit);
      const m = el(valId).closest('.rounded-sm');
      if (m) m.title = '今日 ' + today.toLocaleString() + ' 行，日限 ' + limit.toLocaleString() + ' 行';
    };

    paint('d1ReadVal',  'd1ReadMonth',  'd1ReadBar',  'd1ReadPct',  'd1ReadLeft',
          u.rowsReadToday, u.rowsReadMonth, u.rowsReadDaily);
    paint('d1WriteVal', 'd1WriteMonth', 'd1WriteBar', 'd1WritePct', 'd1WriteLeft',
          u.rowsWrittenToday, u.rowsWrittenMonth, u.rowsWrittenDaily);

    const rm = document.getElementById('d1ReadMethod');
    const wm = document.getElementById('d1WriteMethod');
    if (rm) rm.textContent = filled;
    if (wm) wm.textContent = filled;
  }

  /** 进度条 + 百分比文案：规模类的卡片用「已用/上限」，没有「今日」概念 */
  function paintGauge(barId, pctId, used, limit) {
    applyCfQuota(barId, pctId, used, limit);
    const pctEl = document.getElementById(pctId);
    if (pctEl) pctEl.textContent = (limit > 0 ? (used / limit) * 100 : 0).toFixed(1) + '%';
  }

  async function loadD1Stats() {
    const btn = document.querySelector('[onclick="loadD1Stats()"]');
    if (btn) btn.disabled = true;
    try {
      const r = await adminFetch('/admin/d1-stats', { headers: authH() });
      if (r.status === 401) { handleUnauth(); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      renderD1Stats(d);
    } catch (e) {
      d1Notice('D1 数据加载失败：' + (e && e.message ? e.message : e) + '。额度用量仍可用，库规模需重新统计。', 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function d1Notice(msg, kind) {
    const el = document.getElementById('d1Notice');
    if (!el) return;
    if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
    el.classList.remove('hidden');
    el.textContent = msg;
    el.style.borderColor = kind === 'error' ? 'rgba(248,113,113,.35)' : '';
    el.style.background  = kind === 'error' ? 'rgba(248,113,113,.08)' : '';
    el.style.color       = kind === 'error' ? 'var(--color-red)' : '';
  }

  /** 体积/行数的紧凑格式化：1023 → "1.0K" 这种在 170px 的卡片里更耐看 */
  const PALETTE = ['var(--color-tx)', 'var(--color-tx-2)', 'var(--color-tx-3)', 'var(--color-brand)',
                   'var(--color-green)', 'var(--color-amber)', 'var(--color-red)', 'var(--color-blue)',
                   'var(--color-bd-2)', 'var(--color-bd)'];

  function renderD1Stats(d) {
    const L = d.limits || {};

    if (!d.available) {
      // 没有 D1 绑定：说明这套部署仍跑在 KV 上（回滚状态）或本地 Node 环境。
      // 四张卡全部回到 —，不能留着上一轮的数（用户会以为是真值）。
      d1Notice(d.reason === 'kv'
        ? '当前环境没有 D1 绑定（env.DB），元数据仍存放在 Workers KV 上，库规模与用量不可用。'
        : '当前环境没有可用的元数据存储，D1 数据不可用。', 'error');
      ['d1ReadVal', 'd1WriteVal', 'd1RowsVal', 'd1SizeVal', 'd1RowAvg',
       'd1ReadMonth', 'd1WriteMonth', 'd1SizePct', 'd1GeneratedAt'].forEach(id => {
        const e = document.getElementById(id);
        if (e) e.textContent = '—';
      });
      ['d1ReadLeft', 'd1WriteLeft', 'd1SizeLeft'].forEach(id => {
        const e = document.getElementById(id);
        if (e) e.textContent = '—';
      });
      // 进度条归零，别留着上一轮的宽度
      ['d1ReadBar', 'd1WriteBar', 'd1SizeBar'].forEach(id => {
        const e = document.getElementById(id);
        if (e) e.style.width = '0%';
      });
      renderD1Distribution({ totalRows: 0, byPrefix: [], unknownRows: 0 });
      const distHint = document.getElementById('d1DistHint');
      if (distHint) distHint.textContent = '不可用';
      renderD1Trend(null);
      return;
    }

    // 用量（可能已由 /admin/cf-quota 填过；这里再用同一份接口兜底一次，避免竞态）
    // 来源以后端标注的 usageSource 为准：配了 CF_D1_DB_ID 时这条腿也是 CF Analytics，
    // 与额度卡片同源；没配时才是自追踪。renderD1Usage 拒绝降级覆盖。
    if (d.usage) {
      renderD1Usage({
        rowsReadToday:    d.usage.today.rowsRead,
        rowsReadMonth:    d.usage.month.rowsRead,
        rowsWrittenToday: d.usage.today.rowsWritten,
        rowsWrittenMonth: d.usage.month.rowsWritten,
        ...L,
      }, d.usageSource === 'cf-api');
    }

    const m = d.meta;
    if (!m) {
      d1Notice('读取 D1 元数据失败' + (d.metaError ? '：' + d.metaError : '') +
               '。若尚未建表，先执行 docs/d1-schema.sql。', 'error');
      return;
    }
    d1Notice('');
    d1LastMeta = m;

    // 元数据条目
    document.getElementById('d1RowsVal').textContent  = fmtNum(m.totalRows);
    document.getElementById('d1RowAvg').textContent   = m.totalRows > 0 ? fmtSize(Math.round(m.totalBytes / m.totalRows)) : '—';
    const rowsPct = document.getElementById('d1RowsPct');
    if (rowsPct) rowsPct.textContent = '全部元数据行';
    const rowsHint = document.getElementById('d1RowsHint');
    if (rowsHint) rowsHint.textContent = '无固定上限';

    // 存储占用
    const sizeEl = document.getElementById('d1SizeVal');
    sizeEl.textContent = fmtSize(m.totalBytes);
    document.getElementById('d1SizeLeft').textContent = fmtSize(Math.max(0, (L.storageBytes || 0) - m.totalBytes));
    paintGauge('d1SizeBar', 'd1SizePct', m.totalBytes, L.storageBytes || 1);

    // 按前缀分布
    renderD1Distribution(m);

    // 30 天趋势
    renderD1Trend(d.usage, d.usageSource);

    // 最近写入 / 最早
    document.getElementById('d1LastWrite').textContent  = fmtAgo(m.lastWriteAt);
    document.getElementById('d1LastWrite').title        = m.lastWriteAt ? new Date(m.lastWriteAt).toLocaleString() : '';
    document.getElementById('d1FirstWrite').textContent = fmtAgo(m.firstWriteAt);
    document.getElementById('d1FirstWrite').title       = m.firstWriteAt ? new Date(m.firstWriteAt).toLocaleString() : '';
    document.getElementById('d1GeneratedAt').textContent = d.generatedAt ? new Date(d.generatedAt).toLocaleTimeString() : '—';
  }

  /** "3 分钟前" 这种相对时间；后端存的是 ms 时间戳 */
  function fmtAgo(ts) {
    if (!ts) return '—';
    const diff = Date.now() - ts;
    if (diff < 0) return '刚刚';
    const s = Math.floor(diff / 1000);
    if (s < 60) return s + ' 秒前';
    const m = Math.floor(s / 60);
    if (m < 60) return m + ' 分钟前';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    const dd = Math.floor(h / 24);
    if (dd < 30) return dd + ' 天前';
    return new Date(ts).toLocaleDateString();
  }

  function renderD1Distribution(m) {
    const bar    = document.getElementById('d1DistBar');
    const legend = document.getElementById('d1DistLegend');
    const hint   = document.getElementById('d1DistHint');
    if (!bar || !legend) return;

    const groups = (m.byPrefix || []).filter(g => g.count > 0);
    const total  = m.totalRows;

    if (!total) {
      bar.innerHTML = '<div class="h-full bg-tx-3/20" style="width:100%"></div>';
      legend.innerHTML = '<span class="text-2xs text-tx-3">库里还没有任何元数据</span>';
      if (hint) hint.textContent = '0 条';
      return;
    }
    // 空态文案由调用方按场景覆盖（例如「不可用」），这里只在有数据时写提示

    // 排序后取前 8，其余并成「其他」—— 图例不无限拉长
    const sorted = [...groups].sort((a, b) => b.count - a.count);
    const head = sorted.slice(0, 8);
    const tail = sorted.slice(8);
    const restCount = tail.reduce((s, g) => s + g.count, 0) + (m.unknownRows || 0);

    const segs = head.map((g, i) => ({ label: g.label, count: g.count, color: PALETTE[i % PALETTE.length] }));
    if (restCount > 0) segs.push({ label: m.unknownRows ? '其他' : '其余', count: restCount, color: PALETTE[8] });

    // 单段小于 0.4% 的用 2px 的最小可点击宽度，否则会直接消失
    bar.innerHTML = segs.map(sg => {
      const w = Math.max(0.6, (sg.count / total) * 100);
      return '<div class="h-full transition-[width] duration-500" style="width:' + w.toFixed(2) +
             '%;background:' + sg.color + '" title="' + esc(sg.label) + ' ' + sg.count.toLocaleString() +
             ' 条（' + (sg.count / total * 100).toFixed(1) + '%）"></div>';
    }).join('');

    legend.innerHTML = segs.map(sg =>
      '<span class="inline-flex items-center gap-2 text-2xs text-tx-3">' +
        '<i class="h-2 w-2 shrink-0 rounded-xs" style="background:' + sg.color + '"></i>' +
        '<span class="text-tx-2">' + esc(sg.label) + '</span>' +
        '<span class="font-mono">' + fmtNum(sg.count) + '</span>' +
      '</span>',
    ).join('');

    if (hint) {
      const biggest = head[0];
      hint.textContent = biggest
        ? total.toLocaleString() + ' 条 · 最多的是' + biggest.label + ' ' + (biggest.count / total * 100).toFixed(0) + '%'
        : total.toLocaleString() + ' 条';
    }
  }

  // 趋势图：行写入（实线，左轴）与行读取（虚线，右轴千分位）。
  // 两者量级差 50 倍（10 万 vs 500 万），同一根 Y 轴会把写入压成一条贴地的线，
  // 所以分开缩放。纯 SVG 手绘，不引第三方库。
  function renderD1Trend(usage, usageSource) {
    const host = document.getElementById('d1Trend');
    const foot = document.getElementById('d1TrendFoot');
    if (!host) return;

    const isCf = usageSource === 'cf-api';
    const days = usage && usage.days ? usage.days : [];
    if (days.length < 2) {
      host.innerHTML = '<div class="flex h-full items-center justify-center text-2xs text-tx-3">暂无按天数据</div>';
      if (foot) foot.innerHTML = '<span>D1 不可用，无用量数据</span>';
      return;
    }

    const W = 100, H = 30;              // viewBox 单位，靠 preserveAspectRatio 拉伸
    const writes = days.map(p => p.rowsWritten);
    const reads  = days.map(p => p.rowsRead);
    const maxW = Math.max(1, ...writes);
    const maxR = Math.max(1, ...reads);
    const active = writes.some(v => v > 0) || reads.some(v => v > 0);

    if (!active) {
      host.innerHTML = '<div class="flex h-full items-center justify-center text-2xs text-tx-3">近期没有用量数据</div>';
      if (foot) foot.innerHTML = isCf
        ? '<span>CF Analytics · 按 UTC 天汇总</span>'
        : '<span>数据积累中 · 自部署起按 UTC 天累计</span>';
      return;
    }

    const path = (vals, max) => vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * W;
      const y = H - (v / max) * (H - 2) - 1;
      return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
    }).join(' ');

    const lastDay = days[days.length - 1];
    host.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="h-full w-full overflow-visible">' +
        '<line x1="0" y1="' + (H - 1) + '" x2="' + W + '" y2="' + (H - 1) + '" stroke="var(--color-bd)" stroke-width=".3" vector-effect="non-scaling-stroke"/>' +
        '<path d="' + path(writes, maxW) + '" fill="none" stroke="var(--color-brand)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".9"/>' +
        '<path d="' + path(reads, maxR) + '" fill="none" stroke="var(--color-tx-3)" stroke-width="1.2" stroke-dasharray="3 2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
      '</svg>';

    if (foot) foot.innerHTML =
      '<span>今日写入 <b class="font-mono font-semibold text-tx-2">' + fmtNum(lastDay.rowsWritten) + '</b> 行</span>' +
      '<span>今日读取 <b class="font-mono font-semibold text-tx-2">' + fmtNum(lastDay.rowsRead) + '</b> 行</span>' +
      '<span>30 天写入 <b class="font-mono font-semibold text-tx-2">' + fmtNum(writes.reduce((a, b) => a + b, 0)) + '</b> 行</span>' +
      '<span>峰值 <b class="font-mono font-semibold text-tx-2">' + fmtNum(maxW) + '</b> 行/天</span>';
  }


  function applyCfQuota(barId, pctId, used, limit) {
    const pct   = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
    const bar   = document.getElementById(barId);
    const pctEl = document.getElementById(pctId);
    if (bar) {
      bar.style.width = pct.toFixed(1) + '%';
      bar.className   = CF_FILL_BASE + (pct >= 90 ? ' alert' : pct >= 70 ? ' warn' : '');
    }
    if (pctEl && pctEl.tagName !== 'SPAN') pctEl.textContent = pct.toFixed(1) + '%';
  }

  async function loadR2Stats() {
    try {
      const res = await adminFetch('/admin/r2-stats', { headers: authH() });
      if (!res.ok) return;
      const d = await res.json();
      document.getElementById('r2Storage').textContent  = fmtSize(d.storage);
      document.getElementById('r2Objects').textContent  = d.objects.toLocaleString();
      document.getElementById('r2Writes').textContent   = d.writes.toLocaleString();
      document.getElementById('r2Reads').textContent    = d.reads.toLocaleString();
      document.getElementById('r2FreeGb').textContent   = d.freeGb.toFixed(2) + ' GB';
      document.getElementById('r2Members').textContent  = d.members;
      const usedPct = Math.min(100, (d.storage / 10737418240) * 100);
      const bar = document.getElementById('r2FreeBar');
      bar.style.width      = usedPct.toFixed(2) + '%';
      bar.style.background = usedPct >= 90 ? 'var(--color-red)' : usedPct >= 70 ? 'var(--color-amber)' : 'var(--color-accent)';
      // Donut chart (r=22, circumference ≈ 138.23)
      const circumference = 2 * Math.PI * 22;
      const arc = document.getElementById('r2DonutArc');
      arc.setAttribute('stroke-dashoffset', (circumference * (1 - usedPct / 100)).toFixed(2));
      arc.setAttribute('stroke', usedPct >= 90 ? 'var(--color-red)' : usedPct >= 70 ? 'var(--color-amber)' : 'var(--color-accent)');
      document.getElementById('r2DonutLabel').textContent = usedPct.toFixed(1) + '%';
    } catch {}
  }

  // ── Member Stats ──────────────────────────────────────────────────────────────
  let memberData = [], memberSortKey = 'total', memberSortAsc = false;

  async function loadMemberStats() {
    document.getElementById('memberTableBody').innerHTML =
      '<tr><td colspan="7" class="text-center text-tx-3 p-8">加载中…</td></tr>';
    document.getElementById('memberCards').innerHTML = '<div class="rounded-md border border-bd bg-bg-3 p-6 text-center text-sm text-tx-3">加载中…</div>';
    const res = await adminFetch('/admin/member-stats', { headers: authH() });
    if (!res.ok) return;
    const { users } = await res.json();
    memberData = users;
    renderMemberStats();
  }

  function memberSort(key) {
    if (memberSortKey === key) memberSortAsc = !memberSortAsc;
    else { memberSortKey = key; memberSortAsc = false; }
    renderMemberStats();
  }

  function renderMemberStats() {
    const sorted = [...memberData].sort((a, b) => {
      let av, bv;
      if      (memberSortKey === 'today')   { av = a.uploads.today;  bv = b.uploads.today; }
      else if (memberSortKey === 'total')   { av = a.uploads.total;  bv = b.uploads.total; }
      else if (memberSortKey === 'pages')   { av = a.pages;          bv = b.pages; }
      else if (memberSortKey === 'created') { av = a.createdAt ?? 0; bv = b.createdAt ?? 0; }
      else                                  { av = a.username;       bv = b.username; }
      if (typeof av === 'string') return memberSortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      return memberSortAsc ? av - bv : bv - av;
    });

    const activeToday = memberData.filter(u => u.uploads.today > 0).length;
    const sumToday    = memberData.reduce((s, u) => s + u.uploads.today, 0);
    const sumTotal    = memberData.reduce((s, u) => s + u.uploads.total, 0);
    document.getElementById('mbTotal').textContent    = memberData.length;
    document.getElementById('mbActive').textContent   = activeToday;
    document.getElementById('mbSumToday').textContent = sumToday;
    document.getElementById('mbSumTotal').textContent = sumTotal;

    if (!sorted.length) {
      document.getElementById('memberTableBody').innerHTML =
        '<tr><td colspan="7" class="text-center text-tx-3 p-8">暂无成员账号</td></tr>';
      document.getElementById('memberCards').innerHTML =
        '<div class="rounded-md border border-bd bg-bg-3 p-6 text-center text-sm text-tx-3">暂无成员账号</div>';
      return;
    }

    document.getElementById('memberTableBody').innerHTML = sorted.map(u => {
      const m = memberModel(u);
      return '<tr>'
        + '<td class="font-medium">' + m.disabledBadge + esc(u.username) + '</td>'
        + '<td>' + m.statusDot + '</td>'
        + '<td class="min-w-28">' + m.todayCell + '</td>'
        + '<td class="min-w-28">' + m.totalCell + '</td>'
        + '<td class="text-center" style="color:' + m.pagesStyle + '">' + m.pages + '</td>'
        + '<td>' + m.permsList + '</td>'
        + '<td class="text-sm text-tx-2">' + m.created + '</td>'
        + '</tr>';
    }).join('');

    document.getElementById('memberCards').innerHTML = sorted.map(cardFromMember).join('');
  }

  // 成员行的取值只算一次：桌面 td 与移动卡片共用同一份
  function memberModel(u) {
    const p = u.permissions;
    const disabledBadge = u.disabled ? '<span class="inline-flex items-center rounded-xs border border-red-r bg-red-g px-2 py-1 text-2xs font-semibold text-red mr-1">已禁用</span>' : '';
    const statusDot = u.disabled
      ? '<span class="text-red text-xs">● 已禁用</span>'
      : '<span class="text-green text-xs">● 正常</span>';

    // Today quota bar
    const dLim = p ? p.dailyUploadLimit : -1;
    const dPct = dLim > 0 ? Math.min(100, u.uploads.today / dLim * 100) : 0;
    const dClass = dPct >= 100 ? ' full' : dPct >= 80 ? ' warn' : '';
    let todayCell;
    if (dLim === -1) {
      todayCell = '<span class="text-sm">' + u.uploads.today + ' <span class="text-tx-3">/ ∞</span></span>';
    } else {
      todayCell = '<div class="text-sm">' + u.uploads.today + ' <span class="text-tx-3">/ ' + dLim + '</span></div>'
        + '<div class="mt-1 h-1 w-22 rounded-sm bg-bd"><div class="quota-fill h-1 rounded-sm bg-brand transition-[width] [&.warn]:bg-amber [&.full]:bg-red' + dClass + '" style="width:' + dPct.toFixed(0) + '%"></div></div>';
    }

    // Total quota bar
    const tLim = p ? p.maxTotalUploads : -1;
    const tPct = tLim > 0 ? Math.min(100, u.uploads.total / tLim * 100) : 0;
    const tClass = tPct >= 100 ? ' full' : tPct >= 80 ? ' warn' : '';
    let totalCell;
    if (tLim === -1) {
      totalCell = '<span class="text-sm">' + u.uploads.total + ' <span class="text-tx-3">/ ∞</span></span>';
    } else {
      totalCell = '<div class="text-sm">' + u.uploads.total + ' <span class="text-tx-3">/ ' + tLim + '</span></div>'
        + '<div class="mt-1 h-1 w-22 rounded-sm bg-bd"><div class="quota-fill h-1 rounded-sm bg-brand transition-[width] [&.warn]:bg-amber [&.full]:bg-red' + tClass + '" style="width:' + tPct.toFixed(0) + '%"></div></div>';
    }

    const permsList = p ? [
      p.canUpload ? '<span class="inline-flex items-center rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">上传</span>' : '<span class="inline-flex items-center rounded-xs border border-bd bg-white/[.04] px-2 py-1 text-2xs font-semibold text-tx-3">禁止上传</span>',
      p.canDelete ? '<span class="inline-flex items-center rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">删除</span>' : '',
      p.canEdit   ? '<span class="inline-flex items-center rounded-xs border border-green-r bg-green-g px-2 py-1 text-2xs font-semibold text-green">编辑</span>' : '',
    ].filter(Boolean).join(' ') : '—';

    return {
      disabledBadge: disabledBadge,
      statusDot: statusDot,
      todayCell: todayCell,
      totalCell: totalCell,
      todayText: u.uploads.today + ' / ' + (dLim === -1 ? '∞' : dLim),
      totalText: u.uploads.total + ' / ' + (tLim === -1 ? '∞' : tLim),
      pages: u.pages,
      pagesStyle: u.pages ? 'var(--tx)' : 'var(--tx-3)',
      permsList: permsList,
      created: u.createdAt ? timeAgo(u.createdAt) : '—'
    };
  }

  function cardFromMember(u) {
    const m = memberModel(u);
    return mobCard({
      title: esc(u.username),
      badge: m.disabledBadge,
      meta: mobMetaJoin([m.statusDot, '今日 ' + m.todayText, '累计 ' + m.totalText, m.pages + ' 页'])
    });
  }

  // ── Utils ─────────────────────────────────────────────────────────────────────
  function handleUnauth() {
    if (expiryTimerId) { clearInterval(expiryTimerId); expiryTimerId = null; }
    document.getElementById('expiryBanner').classList.remove('show');
    localStorage.removeItem(TOKEN_KEY); adminToken = null;
    toast('登录已过期，请重新登录', 'error');
    setTimeout(showLogin, 1200);
  }
  function fmtSizeParts(b) { if(b<1048576) return {val:(b/1024).toFixed(1),unit:'KB'}; if(b<1073741824) return {val:(b/1048576).toFixed(1),unit:'MB'}; return {val:(b/1073741824).toFixed(2),unit:'GB'}; }
  function copyProtoAddr(btn) { const url = btn.dataset.url; const pwd = btn.dataset.pwd; copyText(pwd ? '内容：' + url + '\\n密码：' + pwd : url, btn); }
  function formatExpiry(ts) { if(!ts) return '永久'; return new Date(ts).toLocaleDateString('zh-CN') + ' 到期'; }
  // ── 移动端：底部 Tab / 动作 Sheet / 卡片（<768）────────────────────────────────
  // 卡片与桌面表格同源：同一份接口数据、同一批动作函数，只是换了个壳。
  let mobSheetActions = [];

  function mobDots() {
    return '<svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  }
  function mobMetaJoin(parts) {
    const arr = (parts || []).filter(v => v !== '' && v !== null && v !== undefined);
    return arr.join('<span class="px-1 text-tx-3/60">·</span>');
  }
  // 卡片：标题（1–2 行截断）+ 徽章 / 元信息一行 / 右侧 ⋯（44×44 热区）
  function mobCard(o) {
    const btn = o.kind
      ? '<button type="button" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border-none bg-transparent text-tx-3 transition active:bg-bg-hover" aria-label="更多操作" onclick="mobOpenCard(' + jsStr(o.kind) + ',' + jsStr(o.key) + ',' + jsStr(o.extra || '') + ')">' + mobDots() + '</button>'
      : '';
    return '<div class="rounded-md border border-bd bg-bg-3 p-3">'
      + '<div class="flex items-start gap-2">'
      + (o.thumb ? '<div class="shrink-0">' + o.thumb + '</div>' : '')
      + '<div class="min-w-0 flex-1">'
      + '<div class="flex min-w-0 items-center gap-2"><div class="min-w-0 truncate text-sm font-semibold leading-5 text-tx">' + o.title + '</div>' + (o.badge || '') + '</div>'
      + (o.meta ? '<div class="mt-1 flex flex-wrap items-center gap-y-1 text-xs leading-5 text-tx-3">' + o.meta + '</div>' : '')
      + '</div>' + btn + '</div></div>';
  }
  // 访问日志：桌面表格与移动时间线卡片共用一份 model
  function logModel(a) {
    const t = new Date(a.ts);
    return {
      full: t.toLocaleString('zh-CN'),
      day: t.toLocaleDateString('zh-CN'),
      hm: t.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      ip: a.ip,
      country: a.country,
      city: [a.city, a.region].filter(x => x && x !== '—').join(' '),
      org: a.org !== '—' && a.org ? a.org : ''
    };
  }
  // 时间线卡片：左侧时间主线，右侧「IP」+ 一行「国家 · 城市 · ISP」
  function cardFromLog(m) {
    return mobTimeCard({
      time: '<span class="block">' + esc(m.day) + '</span><span class="block text-tx-2">' + esc(m.hm) + '</span>',
      title: '<span class="font-mono">' + esc(m.ip) + '</span>',
      meta: mobMetaJoin([esc(m.country), esc(m.city), esc(m.org)])
    });
  }
  function cardEmpty(text) {
    return '<div class="rounded-md border border-bd bg-bg-3 p-6 text-center text-sm text-tx-3">' + esc(text) + '</div>';
  }
  // 仪表盘 Top10 三张表的卡片（模型来自 loadDashboard 里的 imgModel/pgModel/prModel）
  function cardFromHomeImg(m, badge, origin) {
    return mobCard({
      kind: 'homeImg', key: m.key, badge: badge,
      thumb: '<img class="h-9 w-9 rounded-xs border border-bd-2 object-cover" src="' + escAttr(origin + '/' + m.key) + '" loading="lazy" alt="">',
      title: '<span class="font-mono">' + esc(m.key) + '</span>',
      meta: mobMetaJoin(['总访问 ' + m.count, '最后 ' + m.last])
    });
  }
  function cardFromHomePage(m, badge) {
    return mobCard({
      kind: 'homePage', key: m.slug, extra: m.title, badge: badge,
      title: esc(m.title),
      meta: mobMetaJoin(['<span class="font-mono">/p/' + esc(m.slug) + '</span>', '总访问 ' + m.count, '最后 ' + m.last])
    });
  }
  function cardFromHomeProto(m, badge) {
    return mobCard({
      kind: 'homeProto', key: m.id, badge: badge,
      extra: JSON.stringify({ t: m.title, u: m.previewUrl }),
      title: esc(m.title),
      meta: mobMetaJoin(['@' + esc(m.owner), '总访问 ' + m.count, '最后 ' + m.last])
    });
  }
  // 后台页面管理卡片：模型来自 renderAdminPages 的 pgModelOf
  function cardFromAdminPage(m) {
    return mobCard({
      kind: 'adminPage', key: m.slug, extra: m.title, badge: m.typeBadge,
      title: esc(m.title),
      meta: mobMetaJoin([
        '<span class="font-mono">/p/' + esc(m.slug) + '</span>',
        esc(m.projectName) + (m.groupName !== '--' ? ' · ' + esc(m.groupName) : ''),
        m.isPublic ? '公开' : '私密',
        m.updated
      ])
    });
  }
  // 原型管理卡片：模型来自 loadAdminProtos 的 protoModel
  function cardFromAdminProto(m) {
    return mobCard({
      kind: 'adminProto', key: m.id, extra: m.previewUrl,
      title: esc(m.title),
      badge: m.badges,
      meta: mobMetaJoin(['@' + esc(m.owner), m.files + ' 个文件', m.size, '访问 ' + m.visitText, m.updated])
    });
  }
  // 回收站卡片：模型来自 renderTrash 的回收站行
  function cardFromTrash(m) {
    return mobCard({
      kind: 'trash', key: m.kindKey, title: esc(m.title), badge: m.badge,
      thumb: m.thumb,
      meta: mobMetaJoin([m.sub, '删除 ' + m.deletedText, m.leftText, '归属 ' + esc(m.owner)])
    });
  }
  // 时间线卡片：时间在左主线，右侧一行「操作者 · 动作 · 对象」+ 一行元信息
  function mobTimeCard(o) {
    return '<div class="flex gap-3 rounded-md border border-bd bg-bg-3 p-3">'
      + '<div class="w-[76px] shrink-0 font-mono text-xs leading-5 text-tx-3">' + o.time + '</div>'
      + '<div class="min-w-0 flex-1"><div class="break-words text-sm font-semibold leading-5 text-tx">' + o.title + '</div>'
      + (o.meta ? '<div class="mt-1 break-words text-xs leading-5 text-tx-3">' + o.meta + '</div>' : '')
      + '</div></div>';
  }

  function mobOpenSheet(title, actions) {
    mobSheetActions = actions || [];
    document.getElementById('mobSheetTitle').textContent = title || '操作';
    const list = document.getElementById('mobSheetList');
    if (!mobSheetActions.length) {
      list.innerHTML = '<div class="px-3 py-6 text-center text-sm text-tx-3">没有可执行的操作</div>';
    } else {
      list.innerHTML = mobSheetActions.map(function (a, i) {
        return '<button type="button" class="flex min-h-11 w-full items-center justify-between gap-2 rounded-sm border-none bg-transparent px-3 text-left text-md font-semibold transition active:bg-bg-hover ' + (a.danger ? 'text-red' : 'text-tx-2') + '" data-mobact="' + i + '">' + esc(a.label) + '</button>';
      }).join('');
    }
    const sheet = document.getElementById('mobSheet');
    if (!sheet.classList.contains('show')) {
      sheet.classList.add('show');
      lockScroll();          // 与 mobSheetClose 成对，重复打开不会叠加锁
    }
  }
  function mobSheetClose() {
    const el = document.getElementById('mobSheet');
    if (!el.classList.contains('show')) return;
    el.classList.remove('show');
    unlockScroll();
  }
  // 「更多」Sheet：回收站 / 用户 / 成员 / 审计 / 设置 + 退出登录
  function mobOpenMore() {
    mobOpenSheet('更多', [
      { label: '回收站', run: function () { switchSection('trash'); } },
      { label: '用户管理', run: function () { switchSection('users'); } },
      { label: '成员统计', run: function () { switchSection('members'); } },
      { label: '审计日志', run: function () { switchSection('audit'); } },
      { label: '系统设置', run: function () { switchSection('settings'); } },
      { label: '退出登录', danger: true, run: function () { document.getElementById('logoutBtn').click(); } }
    ]);
  }
  document.getElementById('mobSheetClose').addEventListener('click', mobSheetClose);
  document.getElementById('mobSheetList').addEventListener('click', function (e) {
    const b = e.target.closest('[data-mobact]');
    if (!b) return;
    const a = mobSheetActions[Number(b.getAttribute('data-mobact'))];
    if (!a) return;
    mobSheetClose();
    if (typeof a.run === 'function') a.run();
  });

  // 卡片「⋯」的动作表：与桌面行内按钮一一对应（同一个全局函数、同一套 confirm）
  function mobOpenCard(kind, key, extra) {
    const acts = [];
    if (kind === 'homeImg') {
      acts.push({ label: '访问统计', run: function () { openStatsModal(key); } });
    } else if (kind === 'homePage') {
      acts.push({ label: '访问统计', run: function () { openPageStatsModal(key, extra || key); } });
    } else if (kind === 'homeProto') {
      // extra 是 {t: 标题, u: 预览地址} 的 JSON，避免把带密码的地址塞两遍
      let pm = {};
      try { pm = JSON.parse(extra || '{}') || {}; } catch (err) { pm = {}; }
      const purl = pm.u || (location.origin + '/proto/' + key + '/');
      acts.push({ label: '预览', run: function () { window.open(purl, '_blank'); } });
      acts.push({ label: '复制地址', run: function () { copyText(purl); } });
      acts.push({ label: '访问统计', run: function () { openProtoStatsModal(key, pm.t || key); } });
    } else if (kind === 'user') {
      acts.push({ label: '编辑', run: function () { openEditUser(key); } });
      acts.push({ label: '删除', danger: true, run: function () { deleteUser(key); } });
    } else if (kind === 'adminPage') {
      acts.push({ label: '预览', run: function () { window.open('/p/' + key, '_blank'); } });
      acts.push({ label: '编辑', run: function () { adminEditPage(key); } });
      acts.push({ label: '访问统计', run: function () { openPageStatsModal(key, key); } });
      acts.push({ label: '删除', danger: true, run: function () { adminDeletePage(key); } });
    } else if (kind === 'adminProto') {
      acts.push({ label: '预览', run: function () { window.open(extra || (location.origin + '/proto/' + key + '/'), '_blank'); } });
      acts.push({ label: '删除', danger: true, run: function () { adminDeleteProto(key); } });
    } else if (kind === 'trash') {
      const sep = key.indexOf('|');
      const t = key.slice(0, sep), id = key.slice(sep + 1);
      acts.push({ label: '恢复', run: function () { window.adminRestoreTrash(t, id); } });
      acts.push({ label: '彻底删除', danger: true, run: function () { window.adminPurgeTrash(t, id); } });
    }
    mobOpenSheet(extra && kind === 'adminPage' ? '页面操作' : '操作', acts);
  }

  document.addEventListener('keydown', e => {
    if (e.key==='Escape') {
      mobSheetClose();
      closeSidebar();
      document.getElementById('lightbox').classList.remove('show');
      document.getElementById('statsModal').classList.remove('show');
      document.getElementById('pageStatsModal').classList.remove('show');
      document.getElementById('protoStatsModal').classList.remove('show');
      document.getElementById('protoVersionModal').classList.remove('show');
      document.getElementById('userModal').classList.remove('show');
      if (document.getElementById('adminPageModal').classList.contains('show')) {
        closeApmModal();
      }
    }
  });
</script>
</body>
</html>`;
}
