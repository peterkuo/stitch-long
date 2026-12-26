'use strict';

// Generates 3 realistic mobile chat screenshots locally on Canvas so visitors can try
// cropping status bars / bottom input bars, overlap alignment, and seamless export in one click.
(() => {
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const chars = [...text];
    const lines = [];
    let current = '';
    for (const ch of chars) {
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function createSampleScreenshots(lang = 'zh-TW') {
    const zh = lang === 'zh-TW' || lang === 'zh-CN';
    const W = 540;
    const H = 960;
    const STATUS_H = 54;
    const HEADER_H = 66;
    const TOP_CHROME = STATUS_H + HEADER_H; // 120px
    const BOTTOM_CHROME = 86;
    const CONTENT_H = H - TOP_CHROME - BOTTOM_CHROME; // 754px

    const chatTitle = zh ? '週末山屋行程' : 'Weekend Cabin Trip';
    const chatSub = zh ? '4 位成員 · 本機範例截圖' : '4 members · Local demo';
    const placeholder = zh ? '輸入訊息…' : 'Message…';
    const sendLabel = zh ? '傳送' : 'Send';
    const dayTag = zh ? '今天 09:30' : 'Today 09:30';

    const messages = zh ? [
      { side: 'other', who: 'Lin', time: '09:31', text: '週六我們幾點在火車站集合？天氣預報說下午山區有機會起霧。' },
      { side: 'me', time: '09:33', text: '我想早一點出發，08:15 在南出口便利商店門口碰面比較剛好。' },
      { side: 'other', who: 'Chen', time: '09:34', text: '沒問題！我會把保溫瓶、行動電源跟兩份雨衣放進背包。' },
      { side: 'other', who: 'Wu', time: '09:36', text: '對了，早餐大家想先在站前買飯糰，還是上車再吃三明治？' },
      { side: 'me', time: '09:38', text: '站前飯糰吧，順便可以買熱茶。如果人太多就改超商。' },
      { side: 'other', who: 'Lin', time: '09:40', text: '我查了一下步道口接駁車，整點跟半點各有一班，車程約 20 分鐘。' },
      { side: 'me', time: '09:42', text: '太棒了，這樣我們 09:30 前應該就能抵達登山口開始走。' },
      { side: 'other', who: 'Chen', time: '09:45', text: '我把離線地圖也下載好了，到山上沒訊號也能看路線。' },
      { side: 'other', who: 'Wu', time: '09:48', text: '晚餐火鍋要買什麼料？我下午下班可以順路先去市場採買。' },
      { side: 'me', time: '09:50', text: '高麗菜、嫩豆腐、玉米筍、菇類還有肉片各兩盒應該就很夠吃！' },
      { side: 'other', who: 'Lin', time: '09:52', text: '收到，那我帶咖啡豆跟手沖壺，隔天早上在陽台喝應該很舒服。' },
      { side: 'me', time: '09:55', text: '對了，山屋有附吹風機跟基本餐具，大家記得帶自己的牙刷與水杯。' },
      { side: 'other', who: 'Chen', time: '09:57', text: '我也會順便帶一副撲克牌跟露營燈，晚上吃完飯可以泡茶聊天。' },
      { side: 'other', who: 'Wu', time: '09:58', text: '剛確認氣象局最新資訊，週日早上是晴朗多雲，展望應該非常棒！' },
      { side: 'me', time: '10:00', text: '完美，週六早上見！記得多帶一件薄外套。' }
    ] : [
      { side: 'other', who: 'Lin', time: '09:31', text: 'What time should we meet at the station on Saturday? Looks misty in the afternoon.' },
      { side: 'me', time: '09:33', text: 'Let us head out early — 08:15 outside the south exit corner shop works well.' },
      { side: 'other', who: 'Chen', time: '09:34', text: 'Sounds good! I will pack the thermos, power bank, and two spare rain ponchos.' },
      { side: 'other', who: 'Wu', time: '09:36', text: 'Should we grab rice balls near the station or sandwiches on the train?' },
      { side: 'me', time: '09:38', text: 'Station rice balls and hot tea sounds great. Corner shop if the line is long.' },
      { side: 'other', who: 'Lin', time: '09:40', text: 'Trailhead shuttle runs every 30 minutes and takes around 20 minutes.' },
      { side: 'me', time: '09:42', text: 'Awesome, we should reach the trailhead before 09:30 and start hiking.' },
      { side: 'other', who: 'Chen', time: '09:45', text: 'Offline maps are already saved in case signal drops near the ridge.' },
      { side: 'other', who: 'Wu', time: '09:48', text: 'What should I pick up for hotpot dinner? I can swing by the market today.' },
      { side: 'me', time: '09:50', text: 'Cabbage, soft tofu, baby corn, mushrooms, and two packs of sliced beef.' },
      { side: 'other', who: 'Lin', time: '09:52', text: 'I will bring coffee beans and a pour-over dripper for Sunday morning.' },
      { side: 'me', time: '09:55', text: 'The cabin has a hairdryer and dishes, so just pack your own cup and toiletries.' },
      { side: 'other', who: 'Chen', time: '09:57', text: 'I will toss in a deck of cards and a warm lantern for tea after dinner.' },
      { side: 'other', who: 'Wu', time: '09:58', text: 'Forecast says clear skies Sunday morning — great view from the ridge.' },
      { side: 'me', time: '10:00', text: 'Perfect — see you Saturday morning! Remember a light windbreaker.' }
    ];

    // Pre-layout full continuous chat strip
    const measureCanvas = document.createElement('canvas');
    measureCanvas.width = W;
    measureCanvas.height = 100;
    const mctx = measureCanvas.getContext('2d');
    mctx.font = '400 22px system-ui, -apple-system, sans-serif';

    const bubbleLayouts = [];
    let yCursor = 24;
    yCursor += 44; // date pill

    for (const msg of messages) {
      const maxTextW = 310;
      const lines = wrapLines(mctx, msg.text, maxTextW);
      const lineH = 31;
      const textW = Math.max(...lines.map(l => mctx.measureText(l).width), 48);
      const bw = Math.min(358, textW + 36);
      const bh = lines.length * lineH + 26;
      const topPad = msg.side === 'other' ? 24 : 0;
      bubbleLayouts.push({ msg, lines, y: yCursor + topPad, w: bw, h: bh, labelY: yCursor });
      yCursor += topPad + bh + 22;
    }
    const TOTAL_CHAT_H = Math.max(CONTENT_H + 100, yCursor + 24);

    // Paint continuous chat content once onto offscreen canvas
    const feedCanvas = document.createElement('canvas');
    feedCanvas.width = W;
    feedCanvas.height = TOTAL_CHAT_H;
    const fctx = feedCanvas.getContext('2d');
    fctx.fillStyle = '#ecefe9';
    fctx.fillRect(0, 0, W, TOTAL_CHAT_H);

    // Subtle paper grain horizontal guide lines (helps visual continuity & overlap matching)
    fctx.fillStyle = '#e4e8e0';
    for (let gy = 0; gy < TOTAL_CHAT_H; gy += 64) {
      fctx.fillRect(0, gy, W, 1);
    }

    // Date pill
    fctx.font = '500 16px system-ui, -apple-system, sans-serif';
    const dayW = fctx.measureText(dayTag).width + 32;
    fctx.fillStyle = '#d8dfd7';
    roundRect(fctx, (W - dayW) / 2, 20, dayW, 32, 16);
    fctx.fill();
    fctx.fillStyle = '#405047';
    fctx.textAlign = 'center';
    fctx.textBaseline = 'middle';
    fctx.fillText(dayTag, W / 2, 36);

    for (const b of bubbleLayouts) {
      const isMe = b.msg.side === 'me';
      if (!isMe) {
        // Minimal monochrome initial avatar
        fctx.fillStyle = '#b9c8bf';
        fctx.beginPath();
        fctx.arc(38, b.y + 20, 18, 0, Math.PI * 2);
        fctx.fill();
        fctx.fillStyle = '#25332b';
        fctx.font = '600 15px system-ui, -apple-system, sans-serif';
        fctx.textAlign = 'center';
        fctx.textBaseline = 'middle';
        fctx.fillText(b.msg.who[0], 38, b.y + 20);

        fctx.fillStyle = '#5a6860';
        fctx.font = '500 15px system-ui, -apple-system, sans-serif';
        fctx.textAlign = 'left';
        fctx.textBaseline = 'top';
        fctx.fillText(b.msg.who, 68, b.labelY + 2);
      }

      const bx = isMe ? W - 26 - b.w : 66;
      fctx.fillStyle = isMe ? '#2f5d50' : '#fffef9';
      roundRect(fctx, bx, b.y, b.w, b.h, 18);
      fctx.fill();
      if (!isMe) {
        fctx.strokeStyle = '#d9ded7';
        fctx.lineWidth = 1.5;
        fctx.stroke();
      }

      fctx.fillStyle = isMe ? '#f8f8f3' : '#232b26';
      fctx.font = '400 22px system-ui, -apple-system, sans-serif';
      fctx.textAlign = 'left';
      fctx.textBaseline = 'top';
      b.lines.forEach((line, idx) => {
        fctx.fillText(line, bx + 18, b.y + 13 + idx * 31);
      });

      fctx.fillStyle = '#68746d';
      fctx.font = '400 14px system-ui, -apple-system, sans-serif';
      fctx.textAlign = isMe ? 'right' : 'left';
      fctx.textBaseline = 'bottom';
      fctx.fillText(b.msg.time, isMe ? bx - 10 : bx + b.w + 10, b.y + b.h - 4);
    }

    // Slice into 3 overlapping screenshots with realistic fixed chrome (status bar, header, bottom input bar)
    const maxStart = Math.max(0, TOTAL_CHAT_H - CONTENT_H);
    const offsets = [0, Math.round(maxStart * 0.5), maxStart];
    const times = ['09:41', '09:42', '09:43'];

    return offsets.map((scrollY, index) => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');

      // Middle feed slice
      ctx.drawImage(feedCanvas, 0, scrollY, W, CONTENT_H, 0, TOP_CHROME, W, CONTENT_H);

      // Fixed top status bar + app header
      ctx.fillStyle = '#faf9f5';
      ctx.fillRect(0, 0, W, TOP_CHROME);
      ctx.fillStyle = '#d8d8cf';
      ctx.fillRect(0, TOP_CHROME - 1, W, 1);

      // Status bar
      ctx.fillStyle = '#222824';
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(times[index], 28, 28);

      // Minimal signal bars & battery icon
      ctx.fillStyle = '#222824';
      for (let b = 0; b < 4; b++) {
        const bh = 6 + b * 3;
        ctx.fillRect(W - 96 + b * 7, 36 - bh, 4, bh);
      }
      ctx.strokeStyle = '#222824';
      ctx.lineWidth = 2;
      roundRect(ctx, W - 56, 20, 28, 15, 4);
      ctx.stroke();
      ctx.fillRect(W - 53, 23, 20, 9);
      ctx.fillRect(W - 26, 24, 3, 7);

      // Header back chevron + title
      ctx.strokeStyle = '#2c382f';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(34, STATUS_H + 22);
      ctx.lineTo(22, STATUS_H + 33);
      ctx.lineTo(34, STATUS_H + 44);
      ctx.stroke();

      ctx.fillStyle = '#222824';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(chatTitle, 52, STATUS_H + 14);
      ctx.fillStyle = '#657069';
      ctx.font = '400 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(chatSub, 52, STATUS_H + 42);

      // Fixed bottom composer bar
      const by = H - BOTTOM_CHROME;
      ctx.fillStyle = '#faf9f5';
      ctx.fillRect(0, by, W, BOTTOM_CHROME);
      ctx.fillStyle = '#d8d8cf';
      ctx.fillRect(0, by, W, 1);

      ctx.fillStyle = '#edebe4';
      roundRect(ctx, 20, by + 16, W - 122, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#737c76';
      ctx.font = '400 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(placeholder, 40, by + 37);

      ctx.fillStyle = '#2f5d50';
      roundRect(ctx, W - 88, by + 16, 68, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#fffef9';
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sendLabel, W - 54, by + 37);

      // Home indicator bar
      ctx.fillStyle = '#333b36';
      roundRect(ctx, (W - 150) / 2, H - 14, 150, 5, 3);
      ctx.fill();

      return {
        name: (zh ? '對話截圖-' : 'chat-demo-') + (index + 1) + '.png',
        canvas: c,
        width: W,
        height: H,
        scrollOffset: scrollY
      };
    });
  }

  if (typeof window !== 'undefined') window.createSampleScreenshots = createSampleScreenshots;
})();
