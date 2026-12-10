/* 中 / EN switch. Pages are authored in Chinese; in English mode every Chinese text node and
   title / aria-label / placeholder is looked up in I18N_EN (keyed by the Chinese original).
   Dynamically rendered UI is caught by a MutationObserver, so page code stays untouched. */
window.I18N_EN = {
  // index
  '番茄钟': 'Pomodoro', '考试倒计时': 'Exam countdown', '宠物': 'Pet',

  // shared bars
  '深色': 'Dark', '浅色': 'Light', '复制': 'Copy', '删除': 'Delete', '重置': 'Reset', '颜色': 'Color', '旋转': 'Rotate',

  // pomodoro
  '点卡片空白处：选中，上方出现档位 · 复制 · 删除；点纸面取消选中': 'Tap empty space on the card to select it: presets · copy · delete appear above; tap the paper to deselect',
  '− / +：每次 1 分钟；进行中也能加减，只影响这一次': '− / +: 1 minute per step; works while running too and only affects this round',
  '结束 → 00:00 完成态 → 读数翻回设定时长 → ▶ 开始新一轮': 'Finish → 00:00 done state → readout flips back to the set duration → ▶ starts a new round',
  '空格：开始 / 暂停': 'Space: start / pause',
  '音色': 'Tone', '试听': 'Preview', '开始': 'Start', '暂停': 'Pause', '结束': 'End', '倒数 5 秒': 'Last 5 s',
  '跳到最后 5 秒': 'Skip to last 5 s', '音效': 'Sound', '减少时长': 'Shorter', '增加时长': 'Longer',
  '清音': 'Clear', '木质': 'Wood', '电子': 'Digital', '马林巴': 'Marimba', '水滴': 'Droplet',

  // countdown
  '贴纸：点一下选中，拖动移动；四角等比缩放，底部手柄旋转': 'Sticker: tap to select, drag to move; corners scale, bottom handle rotates',
  '上方菜单：图标 · 标题 · 日期 · 颜色 · 复制 · 删除': 'Menu above: icon · title · date · color · copy · delete',
  '底部「模拟日期」：快进到前一天、当天，看状态切换': 'Bottom "Simulate date": jump to the day before or the day itself to see the states change',
  '模拟日期': 'Simulate date', '−1 天': '−1 day', '+1 天': '+1 day', '前一天': 'Day before', '当天': 'The day',
  '已过 3 天': '3 days after', '回到今天': 'Back to today', '+ 贴纸': '+ Sticker', '上个月': 'Previous month', '下个月': 'Next month',

  // pet page
  '手指：点一下 · 按住摸摸 · 拖动 · 甩出去 —— 每次从反应池里随机挑': 'Finger: tap · press and stroke · drag · fling — each picks a random reaction',
  '右侧面板：逐个检查交互表里的每个动作（Pencil 用模拟笔演示）': 'Right panel: review every action in the interaction spec (Pencil actions use a simulated pen)',
  '放着不管，它会自己活动；约 1 分钟犯困，3 分钟睡着': 'Leave it alone and it does its own thing; drowsy after ~1 min, asleep after 3',
  '+ 宠物': '+ Pet', '尺寸': 'Size', '换角色': 'Switch pet', '配饰': 'Accessory', '一页只养一只': 'One pet per page',
  '每只只能戴一件': 'One accessory each', '不戴': 'None', '无': 'None', '一页只能养一只宠物': 'Only one pet per page',
  '回形针': 'Paper clip', '铅笔': 'Pencil', '耳机': 'Headphones', '棒球帽': 'Baseball cap', '围巾': 'Scarf', '煎蛋': 'Fried egg',
  '嘻哈墨镜': 'Shades', '蝴蝶结': 'Bow', '派对尖帽': 'Party hat', '灯泡': 'Light bulb', '睡眠眼罩': 'Sleep mask',
  '小乌云': 'Rain cloud', '彩虹': 'Rainbow', '圣诞帽': 'Santa hat', '汗滴': 'Sweat drop', '气恼': 'Huff',

  // review panel
  '出场': 'Enter', '轻点': 'Tap', '抚摸': 'Stroke', '拖动 · 甩出': 'Drag · Fling', '悬停': 'Hover', '画 · 戳': 'Draw · Poke',
  '离场': 'Exit', '走动': 'Move', '姿态': 'Pose', '小动作': 'Fidget', '犯困 · 睡觉': 'Drowsy · Sleep', '对周围': 'Surroundings',
  '自动': 'Auto', '手指': 'Finger', '自主': 'Self',
  '叫醒': 'Wake', '夜里': 'Night', '彩蛋': 'Easter egg', '情境': 'Context', '摸久了': 'Long stroke', '连点': 'Rapid taps',
  '自主行为 开': 'Autonomous: on', '自主行为 关': 'Autonomous: off',
  '点按钮播放；手势触发的动作也会显示在这里': 'Click to play; actions triggered by gestures show up here too',
  '手势交互': 'Gestures',
  'Pencil 那两列用模拟笔演示；拖动的第一项是拿在手里的样子。': 'The two Pencil columns use a simulated pen; the first drag item is how it looks while held.',
  '自主行为 · 不依赖交互': 'Autonomous · no interaction needed',
  '每 6–15 秒挑一件；约 1 分钟犯困，3 分钟睡着，任何交互都会叫醒。': 'Picks one every 6–15 s; drowsy after ~1 min, asleep after 3; any interaction wakes it.',
};

(() => {
  const KEY = 'sw-lang', ATTRS = ['title', 'aria-label', 'placeholder'], HAN = /[\u3400-\u9fff]/;
  const pick = l => (l === 'en' || l === 'zh' ? l : null);
  let ls = null;
  try { ls = localStorage.getItem(KEY); } catch {}
  let inherited = null;
  try { if (window !== top) inherited = pick(parent.I18N && parent.I18N.lang); } catch {}
  const asked = pick(new URLSearchParams(location.search).get('lang'));
  let lang = asked || inherited || pick(ls) || (/^zh/i.test(navigator.language) ? 'zh' : 'en');
  if (asked) try { localStorage.setItem(KEY, asked); } catch {}

  // originals, so switching back to 中 restores exactly what the page rendered
  const textOrig = new WeakMap(), attrOrig = new WeakMap();
  let keys = null;
  function tr(s) {
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2], D = window.I18N_EN;
    if (D[core] != null) return m[1] + D[core] + m[3];
    // mixed strings like "轻点 · 连点 · 晕了" or "🍅 番茄钟": longest keys first; single characters only match whole strings
    keys ||= Object.keys(D).filter(k => k.length > 1).sort((a, b) => b.length - a.length);
    let out = core;
    for (const k of keys) if (out.includes(k)) out = out.split(k).join(D[k]);
    return m[1] + out + m[3];
  }
  const skip = n => { const p = n.parentNode; return !p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName); };

  function doText(n) {
    if (skip(n)) return;
    const v = n.nodeValue;
    if (lang === 'en') {
      if (!HAN.test(v)) return;
      textOrig.set(n, v);
      n.nodeValue = tr(v);
    } else if (textOrig.has(n)) {
      n.nodeValue = textOrig.get(n);
      textOrig.delete(n);
    }
  }
  function doAttrs(el) {
    let o = attrOrig.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v == null) continue;
      if (lang === 'en') {
        if (!HAN.test(v)) continue;
        (o ||= (attrOrig.set(el, {}), attrOrig.get(el)))[a] = v;
        el.setAttribute(a, tr(v));
      } else if (o && a in o) {
        el.setAttribute(a, o[a]);
        delete o[a];
      }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) doAttrs(root);
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = it.nextNode(); n; n = it.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
  }

  let busy = false;
  const mo = new MutationObserver(list => {
    if (busy || lang !== 'en') return;
    busy = true;
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') doText(m.target);
      else doAttrs(m.target);
    }
    mo.takeRecords();
    busy = false;
  });

  function apply() {
    document.documentElement.lang = lang;
    busy = true;
    walk(document.documentElement);
    mo.takeRecords();
    busy = false;
    if (pill) pill.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  function setLang(l, from) {
    l = pick(l);
    if (!l || l === lang) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch {}
    apply();
    // keep embedded demos in step (file:// frames are cross-origin, so message rather than reach in)
    if (from !== 'parent') for (const f of document.querySelectorAll('iframe')) f.contentWindow?.postMessage({ lang: l }, '*');
    if (from !== 'parent' && window !== top) parent.postMessage({ lang: l }, '*');
  }
  addEventListener('message', e => {
    if (!e.data || !e.data.lang) return;
    if (e.source === parent && window !== top) setLang(e.data.lang, 'parent');
    else if (window === top) setLang(e.data.lang);
  });
  addEventListener('storage', e => { if (e.key === KEY) setLang(e.newValue, 'parent'); });

  // floating 中 / EN pill, only on the top-level page (embedded demos follow the shell)
  let pill = null;
  function mountPill() {
    if (window !== top) return;
    const css = document.createElement('style');
    css.textContent = `
      #lang-pill { position: fixed; left: 16px; bottom: 16px; z-index: 1000; display: flex; gap: 2px; padding: 3px; border-radius: 999px;
        background: rgba(120, 120, 128, .16); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
        box-shadow: 0 0 0 .5px rgba(16, 24, 40, .1); font: 500 12px/1 Geist, -apple-system, "SF Pro Text", "PingFang SC", sans-serif; }
      #lang-pill button { height: 26px; min-width: 34px; padding: 0 10px; border: 0; border-radius: 999px; background: none; font: inherit;
        color: #8e8e98; cursor: pointer; transition: color .2s, background-color .2s; }
      #lang-pill button.on { background: #fff; color: #27272a; box-shadow: 0 1px 3px rgba(16, 24, 40, .14); }
      @media (max-width: 1000px) { #lang-pill { bottom: 128px; } }`;
    document.head.appendChild(css);
    pill = document.createElement('div');
    pill.id = 'lang-pill';
    pill.setAttribute('role', 'group');
    pill.innerHTML = '<button data-lang="zh" lang="zh">中</button><button data-lang="en" lang="en">EN</button>';
    pill.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
    document.body.appendChild(pill);
  }

  function start() {
    mountPill();
    // embedded demos can't see this page's ?lang, so hand it down whenever a frame (re)loads
    for (const f of document.querySelectorAll('iframe')) {
      const send = () => f.contentWindow?.postMessage({ lang }, '*');
      f.addEventListener('load', send);
      send();
    }
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    apply();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
  window.I18N = { get lang() { return lang; }, set: setLang };
})();
