/* ==========================================================================
   Front-Half 6-Slide Renderer (F1 ~ F6)
   - Renders crisp projector-grade vector SVG charts, exact Excel numbers,
     and clickable full-resolution original document plates (Slides 5,8,11,14,18,21)
   - Matches the clean neutral architectural exhibition system (zero slop cards)
   ========================================================================== */

function svgDonutF2() {
  // 73.35% 도급예정액 (537.2M) vs 26.65% 관급자재비 (195.2M)
  const r = 64, c = 2 * Math.PI * r;
  const p1 = 0.7335 * c;
  const p2 = 0.2665 * c;
  return `
  <div class="f-chart-block">
    <div class="f-chart-head">총공사비 예산 구성 비율 (설계 7.32억 원)</div>
    <div class="f-donut-wrap">
      <svg viewBox="0 0 180 180" width="164" height="164" aria-label="총공사비 비율 도넛 차트">
        <circle cx="90" cy="90" r="${r}" fill="none" stroke="#D8DAD6" stroke-width="26"/>
        <circle cx="90" cy="90" r="${r}" fill="none" stroke="#1E4D38" stroke-width="26"
          stroke-dasharray="${p1.toFixed(1)} ${(c - p1).toFixed(1)}" transform="rotate(-90 90 90)"/>
        <circle cx="90" cy="90" r="${r}" fill="none" stroke="#6C8B74" stroke-width="26"
          stroke-dasharray="${p2.toFixed(1)} ${(c - p2).toFixed(1)}" stroke-dashoffset="${(-p1).toFixed(1)}" transform="rotate(-90 90 90)"/>
        <text x="90" y="84" text-anchor="middle" font-size="11.5" fill="#4B535E">설계 총공사비</text>
        <text x="90" y="104" text-anchor="middle" font-size="19" font-weight="700" fill="#12151A">7.32억</text>
      </svg>
      <div class="f-donut-legend">
        <div class="f-leg-item">
          <span class="f-swatch" style="background:#1E4D38"></span>
          <div>
            <div class="f-leg-name">도급예정액 (시공사 계약분)</div>
            <div class="f-leg-val">537,200,000원 <strong>73.35%</strong></div>
          </div>
        </div>
        <div class="f-leg-item">
          <span class="f-swatch" style="background:#6C8B74"></span>
          <div>
            <div class="f-leg-name">관급자재비 (발주처 직접구매)</div>
            <div class="f-leg-val">195,183,000원 <strong>26.65%</strong></div>
          </div>
        </div>
      </div>
    </div>

    <div class="f-chart-head" style="margin-top:16px">도급예정액 (537.2백만 원) 세부 구성</div>
    <svg viewBox="0 0 520 148" class="f-svg-wide" aria-label="도급예정액 세부 가로 막대 차트">
      ${[
        { lbl: '순공사원가', val: 368.0, pct: '68.5%', col: '#1E4D38' },
        { lbl: '사급자재비', val: 99.0,  pct: '18.4%', col: '#4F775A' },
        { lbl: '부가가치세', val: 48.8,  pct: '9.1%',  col: '#6F7A85' },
        { lbl: '관리비·이윤', val: 21.4, pct: '4.0%',  col: '#9AA3AD' }
      ].map((d, i) => {
        const y = 10 + i * 34;
        const w = (d.val / 420) * 320;
        return `
          <text x="0" y="${y + 17}" font-size="13.5" font-weight="600" fill="#22272F">${d.lbl}</text>
          <rect x="96" y="${y + 3}" width="${w.toFixed(1)}" height="20" fill="${d.col}" rx="1"/>
          <text x="${(104 + w).toFixed(1)}" y="${y + 18}" font-size="13.5" font-weight="700" fill="#14171C">${d.val.toFixed(1)}백만 (${d.pct})</text>
        `;
      }).join('')}
    </svg>
  </div>`;
}

function svgGroupedBarsF4() {
  const items = [
    { lbl: '총공사비',   s: 732, j: 657, diff: '-10.3%' },
    { lbl: '도급액',     s: 537, j: 461, diff: '-14.1%' },
    { lbl: '순공사원가', s: 368, j: 315, diff: '-14.4%' },
    { lbl: '관급자재',   s: 195, j: 195, diff: '0.0%'   },
    { lbl: '사급자재',   s: 99,  j: 87,  diff: '-12.5%' },
    { lbl: '관리·이윤',  s: 21,  j: 18,  diff: '-17.0%' }
  ];
  const baseY = 230, scale = 185 / 800;
  return `
  <div class="f-chart-block">
    <div class="f-chart-head-row">
      <span class="f-chart-head">설계원가 vs 준공원가 핵심 비목 비교 (백만 원)</span>
      <span class="f-mini-leg"><i style="background:#9EA8B3"></i>설계 <i style="background:#1E4D38;margin-left:10px"></i>준공</span>
    </div>
    <svg viewBox="0 0 560 264" class="f-svg-wide" aria-label="설계 대 준공원가 비교 차트">
      ${[0, 200, 400, 600, 800].map(v => {
        const y = baseY - v * scale;
        return `<line x1="36" y1="${y}" x2="548" y2="${y}" stroke="rgba(20,23,28,0.10)" stroke-dasharray="3 3"/>
                <text x="30" y="${y + 4}" text-anchor="end" font-size="11" fill="#5D6570">${v}</text>`;
      }).join('')}
      ${items.map((d, i) => {
        const gx = 54 + i * 82;
        const hs = d.s * scale, hj = d.j * scale;
        const isZero = d.diff === '0.0%';
        return `
          <rect x="${gx}" y="${(baseY - hs).toFixed(1)}" width="24" height="${hs.toFixed(1)}" fill="#9EA8B3"/>
          <rect x="${gx + 26}" y="${(baseY - hj).toFixed(1)}" width="24" height="${hj.toFixed(1)}" fill="#1E4D38"/>
          <text x="${gx + 12}" y="${(baseY - hs - 5).toFixed(1)}" text-anchor="middle" font-size="11" fill="#5A636E">${d.s}</text>
          <text x="${gx + 38}" y="${(baseY - hj - 5).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#14171C">${d.j}</text>
          <text x="${gx + 25}" y="${(baseY - Math.max(hs, hj) - 21).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${isZero ? '#5D6570' : '#B6441E'}">${d.diff}</text>
          <text x="${gx + 25}" y="${baseY + 20}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1C2128">${d.lbl}</text>
        `;
      }).join('')}
    </svg>
  </div>`;
}

function svgDirectCostF5() {
  const cats = [
    { lbl: '식재기반조성', s: 136.6, j: 119.7, pct: '40.4%' },
    { lbl: '시설물·포장',  s: 105.5, j: 92.3,  pct: '31.2%' },
    { lbl: '식재공사',     s: 89.9,  j: 78.8,  pct: '26.6%' },
    { lbl: '부대(크레인)', s: 6.1,   j: 5.3,   pct: '1.8%'  }
  ];
  return `
  <div class="f-chart-block">
    <div class="f-chart-head-row">
      <span class="f-chart-head">직접공사비 3요소 구성 (백만 원)</span>
      <span class="f-mini-leg">
        <i style="background:#1E4D38"></i>재료 82.1%
        <i style="background:#C27829;margin-left:8px"></i>노무 16.9%
        <i style="background:#B6441E;margin-left:8px"></i>경비 1.1%
      </span>
    </div>
    <svg viewBox="0 0 540 88" class="f-svg-wide" aria-label="직접공사비 3요소 누적 막대">
      ${[
        { lbl: '설계 (338.1)', m: 277.6, l: 56.9, e: 3.6, y: 8 },
        { lbl: '준공 (296.2)', m: 243.1, l: 49.9, e: 3.2, y: 48 }
      ].map(r => {
        const s = 380 / 355;
        const wm = r.m * s, wl = r.l * s, we = Math.max(5, r.e * s);
        return `
          <text x="0" y="${r.y + 19}" font-size="13" font-weight="700" fill="#14171C">${r.lbl}</text>
          <rect x="108" y="${r.y + 3}" width="${wm.toFixed(1)}" height="24" fill="#1E4D38"/>
          <text x="${(108 + wm / 2).toFixed(1)}" y="${r.y + 19}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#FFFFFF">재료 ${r.m}</text>
          <rect x="${(108 + wm).toFixed(1)}" y="${r.y + 3}" width="${wl.toFixed(1)}" height="24" fill="#C27829"/>
          <text x="${(108 + wm + wl / 2).toFixed(1)}" y="${r.y + 19}" text-anchor="middle" font-size="11" font-weight="600" fill="#FFFFFF">${r.l}</text>
          <rect x="${(108 + wm + wl).toFixed(1)}" y="${r.y + 3}" width="${we.toFixed(1)}" height="24" fill="#B6441E"/>
          <text x="${(114 + wm + wl + we).toFixed(1)}" y="${r.y + 19}" font-size="11.5" font-weight="600" fill="#9E3716">${r.e}</text>
        `;
      }).join('')}
    </svg>

    <div class="f-chart-head-row" style="margin-top:14px">
      <span class="f-chart-head">4대 공종별 직접공사비 비중 (식재기반조성 40.4% 1위)</span>
      <span class="f-mini-leg"><i style="background:#B5BEC7"></i>설계 <i style="background:#16635B;margin-left:10px"></i>준공</span>
    </div>
    <svg viewBox="0 0 540 166" class="f-svg-wide" aria-label="4대 공종별 비교 막대">
      ${cats.map((c, i) => {
        const y = 8 + i * 39;
        const ws = (c.s / 155) * 300;
        const wj = (c.j / 155) * 300;
        return `
          <text x="0" y="${y + 21}" font-size="13.5" font-weight="600" fill="#1A1F26">${c.lbl}</text>
          <rect x="108" y="${y + 2}" width="${ws.toFixed(1)}" height="12" fill="#B5BEC7"/>
          <rect x="108" y="${y + 16}" width="${wj.toFixed(1)}" height="14" fill="#16635B"/>
          <text x="${(115 + wj).toFixed(1)}" y="${y + 28}" font-size="13" font-weight="700" fill="#124E48">준공 ${c.j}백만 (${c.pct})</text>
        `;
      }).join('')}
    </svg>
  </div>`;
}

function svgFourDiffsF6() {
  const items = [
    { lbl: '① 잔디분리막', sub: '63m → 0m', s: 54.8, j: 0, jCol: '#B6441E', tag: '전량 삭제' },
    { lbl: '② 지중지주',   sub: '6조 → 0조', s: 180.0, j: 0, jCol: '#B6441E', tag: '전량 삭제' },
    { lbl: '③ 맥문동 식재', sub: '0 → 2,300본', s: 0, j: 226.6, jCol: '#1E6B47', tag: '긴급 추가' },
    { lbl: '④ 조류호텔',   sub: '2기 정산/현장0', s: 200.0, j: 175.0, jCol: '#6941A5', tag: '정산·누락' }
  ];
  const baseY = 200, scale = 158 / 250;
  return `
  <div class="f-chart-block">
    <div class="f-chart-head-row">
      <span class="f-chart-head">세부 내역 대조 4대 결정적 변경 (단위: 만 원)</span>
      <span class="f-mini-leg"><i style="background:#9EA8B3"></i>설계 <i style="background:#1E6B47;margin-left:8px"></i>추가 <i style="background:#6941A5;margin-left:8px"></i>정산/누락</span>
    </div>
    <svg viewBox="0 0 540 242" class="f-svg-wide" aria-label="4대 결정적 변경 막대 차트">
      ${[0, 50, 100, 150, 200, 250].map(v => {
        const y = baseY - v * scale;
        return `<line x1="36" y1="${y}" x2="528" y2="${y}" stroke="rgba(20,23,28,0.10)" stroke-dasharray="3 3"/>
                <text x="30" y="${y + 4}" text-anchor="end" font-size="11" fill="#5D6570">${v}</text>`;
      }).join('')}
      ${items.map((d, i) => {
        const gx = 56 + i * 118;
        const hs = d.s * scale, hj = d.j * scale;
        const topY = baseY - Math.max(hs, hj);
        return `
          <rect x="${gx}" y="${(baseY - hs).toFixed(1)}" width="34" height="${Math.max(1, hs).toFixed(1)}" fill="#9EA8B3"/>
          <rect x="${gx + 38}" y="${(baseY - hj).toFixed(1)}" width="34" height="${Math.max(1, hj).toFixed(1)}" fill="${d.jCol}"/>
          <text x="${gx + 17}" y="${(baseY - hs - 5).toFixed(1)}" text-anchor="middle" font-size="11.5" fill="#4F5762">${d.s.toFixed(1)}</text>
          <text x="${gx + 55}" y="${(baseY - hj - 5).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="${d.jCol}">${d.j.toFixed(1)}</text>
          <text x="${gx + 36}" y="${(topY - 22).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${d.jCol}">${d.tag}</text>
          <text x="${gx + 36}" y="${baseY + 19}" text-anchor="middle" font-size="13" font-weight="700" fill="#14171C">${d.lbl}</text>
          <text x="${gx + 36}" y="${baseY + 35}" text-anchor="middle" font-size="11" fill="#525A66">${d.sub}</text>
        `;
      }).join('')}
    </svg>
  </div>`;
}

function renderDocPlate(doc, compact = false) {
  return `
    <figure class="f-doc-plate${compact ? ' is-compact' : ''}" data-doc-src="${doc.src}" data-doc-cap="${doc.cap}">
      <div class="f-doc-bar">
        <span>${doc.label}</span>
        <span class="f-doc-hint">클릭 확대</span>
      </div>
      <img src="${doc.src}" alt="${doc.cap}" decoding="async" />
    </figure>
  `;
}

export function renderFrontSlide(container, wp, openLightbox) {
  let html = '';

  if (wp.frontKind === 'COVER') {
    html = `
    <div class="f-photo-cover">
      <img class="f-photo-bg" src="${wp.bgImage}" alt="부산법원종합청사 5층 옥상정원 전경" />
      <div class="f-photo-scrim"></div>
      <div class="f-photo-content">
        <h1 class="f-photo-title">${wp.title}</h1>
        <div class="f-photo-authors">${wp.authors}</div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'TOC') {
    html = `
    <div class="f-shell f-toc-shell">
      <div class="f-header">
        <h1 class="f-title">목차</h1>
      </div>
      <div class="f-toc-grid">
        <div class="f-toc-col">
          <div class="f-toc-group">전반부 · 공사 개요 및 원가·내역 분석</div>
          <div class="f-toc-item"><strong>공사 정보 및 배경</strong><span>5층 인공지반 옥상녹화 개요 · 5단 적층 · 특별시방서 조건</span></div>
          <div class="f-toc-item"><strong>원가내역서 (설계예산)</strong><span>설계 총공사비 7.32억 · 도급(73.4%) vs 관급(26.6%)</span></div>
          <div class="f-toc-item"><strong>준공내역서 소개</strong><span>낙찰률 87.5%(0.875) 적용 원리 · 엑셀 14개 시트 구성</span></div>
          <div class="f-toc-item"><strong>준공원가내역서 · 직접공사비</strong><span>최종 6.57억 정산 · 법정경비 실비 · 식재기반조성(40.4%) 1위</span></div>
          <div class="f-toc-item"><strong>계산내역 잘 보기</strong><span>118 vs 114품목 대조 · 4대 결정적 변경 및 예산 상계</span></div>
        </div>
        <div class="f-toc-col">
          <div class="f-toc-group">중·후반부 · 3D 공간 · 시공 원리 및 10년 차 현장 대조</div>
          <div class="f-toc-item"><strong>대상지 위치 · 공간 구획 · 일조 분석</strong><span>90° 위성 및 3D 매스 · 7개 구획 · 6개 녹지구적 · 17층 청사 음영</span></div>
          <div class="f-toc-item"><strong>시설물 시공 원리 및 현장 현황</strong><span>데크·소담원·그린커튼·편의가구·생태거점 · 포장/데크 단면 분해</span></div>
          <div class="f-toc-item"><strong>우배수·방수 구조와 중앙 잔디 고사</strong><span>지중 X-Ray · 외곽 편중 배수 · 경량토 부직포 폐색 단면</span></div>
          <div class="f-toc-item"><strong>식재 3층(초본·관목·교목) 및 신기술 세덤</strong><span>맥문동 보식 · 홍가시·먼나무 강전정 · GRS-GCU · 바이오유니트</span></div>
          <div class="f-toc-item"><strong>인공습지(환경신기술 477호) 및 종합 개선안</strong><span>8단계 순차 적층 · 개방수면 육화·어류 폐사 · 4대 복원 처방</span></div>
        </div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'F1') {
    const layers = [
      { n: '5층 식재·시설물층', d: '조형소나무(3)·먼나무(8)·초화·세덤박스(2,930EA / 593㎡)·데크 A·B·C·파고라', col: '#1E4D38', fg: '#fff' },
      { n: '4층 인공경량토양층', d: '적재하중 200kg/㎡ 대응 K-Soil 161㎥ + 피트머스계 41㎥ (비중 0.4~0.7)', col: '#356E50', fg: '#fff' },
      { n: '3층 여과·배수층',   d: '부직포일체형 THK30(356㎡) + 담수형 THK20(868㎡) + 배수통기망(400m) + 점검구 12개소', col: '#1C6278', fg: '#fff' },
      { n: '2층 방근·복합방수층', d: 'SMART-GREEN(내근시트+FRP도막) 바닥 1,895㎡ · 벽체(H300) 113㎡', col: '#2D3C4E', fg: '#fff' },
      { n: '1층 기존 5층 슬래브', d: '건축물 콘크리트 슬래브 + 기존 방수바탕면 처리(190㎡, 바닥의 10%)', col: '#BFC5CD', fg: '#14171C' }
    ];
    html = `
    <div class="f-shell f-cover">
      <div class="f-cover-top">
        <div class="f-meta">${wp.meta}</div>
        <h1 class="f-cover-title">${wp.title}</h1>
        <p class="f-cover-sub">${wp.subtitle}</p>
        <div class="f-kpi-row">
          <div><div class="f-kpi-v">732,383,000원</div><div class="f-kpi-l">설계 총공사비 (2015.12 · 도급 5.37억 + 관급 1.95억)</div></div>
          <div><div class="f-kpi-v">656,599,000원</div><div class="f-kpi-l">준공 총공사비 (도급정산 4.61억 · 낙찰률 87.5%)</div></div>
          <div><div class="f-kpi-v">1,895㎡</div><div class="f-kpi-l">청사 5층 방수바닥 · 적재하중 ~200kg/㎡</div></div>
          <div><div class="f-kpi-v">14개 시트</div><div class="f-kpi-l">설계 118품목 vs 준공 114품목 · 4대 결정적 변경</div></div>
        </div>
      </div>

      <div class="f-two-col">
        <div class="f-spec-col">
          <div class="f-sec-h">6대 공사 개요 및 특별시방서 3대 핵심 조건</div>
          <div class="f-kv"><span>식재·기반</span><div>조형소나무(3)·먼나무(8)·세덤박스(593㎡) · 복합방수(1,895㎡)·인공토(202㎥)·배수판</div></div>
          <div class="f-kv"><span>포장·부대</span><div>데크 A·B·C·관찰데크·현무암판석(130㎡)·인공습지 · 25t 크레인(72hr)·사급(9,900만)·관급(1.95억)</div></div>
          <div class="f-kv"><span>하중·방수</span><div>비중 0.4~0.7 경량토 필수(시방 1-7) · 자착식 내근시트+FRP 복합방수 및 배수층 일체화(1-3, 1-4)</div></div>
          <div class="f-kv"><span>강풍·건조</span><div>얕은 토심·5층 풍압 대응 무천공 고정기초·지주 계획 및 자동관수·스프링클러 설비(1-4, 1-5)</div></div>
        </div>
        <div class="f-stack-col">
          <div class="f-sec-h">옥상조경 인공지반 5단 적층 구조 (시공 순서: 하부 → 상부)</div>
          <div class="f-stack">
            ${layers.map(l => `
              <div class="f-layer" style="background:${l.col};color:${l.fg}">
                <strong>${l.n}</strong><span>${l.d}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'F2') {
    const rows = [
      ['재료비 소계', '277,594,131', '직접재료비 합계'],
      ['노무비 소계', '63,216,016', '직노 5,690만 + 간노(×11.1%)'],
      ['경비 소계', '27,153,570', '기계경비 + 4대보험 + 안전비 외'],
      ['순공사원가 (계)', '367,963,717', '재료비 + 노무비 + 경비', true],
      ['일반관리비·이윤', '21,399,919', '관리비 3%(1,104만) + 이윤(1,036만)'],
      ['사급자재비', '99,000,000', '시공사 구매 7종 (회랑·파고라·호텔·관수)', 'warn'],
      ['부가가치세 (10%)', '48,836,364', '공급가액(488,363,636) × 10%'],
      ['도급예정액', '537,200,000', '시공사 계약 예정 총액 (73.4%)', true],
      ['관급자재비', '195,183,000', '발주처 직접구매 (세덤 2,930EA·의자 7EA)'],
      ['설계 총공사비', '732,383,000', '도급예정액 + 관급자재비 (100%)', 'strong']
    ];
    html = `
    <div class="f-shell">
      <div class="f-header">
        <div class="f-meta">${wp.meta}</div>
        <h1 class="f-title">${wp.title}</h1>
      </div>
      <div class="f-two-col">
        <div>
          ${svgDonutF2()}
          <div class="f-note-line"><strong>사급자재(9,900만)</strong> 시공사 구매 7종(회랑·파고라 3종·조류/곤충호텔·자동관수) &nbsp;|&nbsp; <strong>관급자재(1.95억)</strong> 법원 조달청 직접구매(세덤박스 2,930EA·의자 7EA)</div>
        </div>
        <div class="f-right-stack">
          <table class="f-tbl">
            <thead><tr><th>원가 비목 (원가계산서 9~33행)</th><th class="r">설계 금액 (원)</th><th>산출 기준 · 비고</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr class="${r[3] === true ? 'is-sub' : r[3] === 'warn' ? 'is-hi' : r[3] === 'strong' ? 'is-tot' : ''}">
                <td>${r[0]}</td><td class="r mono">${r[1]}</td><td>${r[2]}</td>
              </tr>`).join('')}
            </tbody>
          </table>
          ${renderDocPlate(wp.docs[0])}
        </div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'F3') {
    html = `
    <div class="f-shell">
      <div class="f-header">
        <div class="f-meta">${wp.meta}</div>
        <h1 class="f-title">${wp.title}</h1>
      </div>
      <div class="f-steps-3">
        <div><div class="f-st-k">설계내역서 (공사 전)</div><div class="f-st-v">물가자료·조달청·견적 100% · 118품목 (도급 5.37억)</div></div>
        <div><div class="f-st-k">계약 낙찰률 (0.875) + 변경</div><div class="f-st-v">전 품목 단가 × 87.5% 일괄 적용 + 현장 추가·삭제 반영</div></div>
        <div><div class="f-st-k">준공내역서 (최종 정산)</div><div class="f-st-v">실제 시공 114품목 확정 + 법정경비 실비정산 (도급 4.61억)</div></div>
      </div>
      <div class="f-two-col">
        <div class="f-right-stack">
          <table class="f-tbl">
            <thead><tr><th>구분 · 품명</th><th>규격</th><th class="r">설계 단가</th><th class="r">준공 단가 (×0.875)</th><th class="r">준공 합계</th></tr></thead>
            <tbody>
              <tr><td>조형소나무 (3주)</td><td>H3.0×W1.5×R12</td><td class="r mono">1,088,827</td><td class="r mono"><strong>952,723</strong></td><td class="r mono">2,858,169</td></tr>
              <tr><td>먼나무 (8주)</td><td>H2.5×R6</td><td class="r mono">153,076</td><td class="r mono"><strong>133,941</strong></td><td class="r mono">1,071,528</td></tr>
              <tr><td>시중노임 (2015 상)</td><td>조경공 / 방수공 / 보통</td><td class="r mono" colspan="3">124,463원 · 101,093원 · 89,566원 / 인</td></tr>
            </tbody>
          </table>
          <table class="f-tbl">
            <thead><tr><th>엑셀 14개 시트 분류</th><th>포함 시트명</th><th>역할</th></tr></thead>
            <tbody>
              <tr><td>설계 총괄 (3)</td><td>원가계산서(전체) · 총괄내역서 · 내역서(118품목)</td><td>설계 7.32억 산출</td></tr>
              <tr class="is-hi"><td>신규 추가 (1)</td><td>신규수목일위대가 (제129호표 맥문동)</td><td>준공 신설 단가</td></tr>
              <tr><td>단가·일위대가 (7)</td><td>일위대가 5종 + 노임(28직종) · 단가표</td><td>품셈·물가 근거</td></tr>
              <tr class="is-sub"><td>준공 정산 (3)</td><td>준공내역서(114) · 총괄(준공) · 원가(준공)</td><td>낙찰 87.5% 정산</td></tr>
            </tbody>
          </table>
          <div class="f-note-line"><strong>시방서 1.4 설계변경 원칙:</strong> 수량 변동 없는 품목은 정확히 -12.5% 감액. 수량이 0이 되거나 신설된 품목이 실제 시공 중 설계변경 포인트입니다.</div>
        </div>
        <div class="f-right-stack">
          ${renderDocPlate(wp.docs[0])}
        </div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'F4') {
    const rows = [
      ['직접재료비', '277,594,131', '243,135,681', '-12.4%'],
      ['노무비 소계', '63,216,016', '55,481,054', '-12.2%'],
      ['경비 소계 (법정 실비)', '27,153,570', '16,457,676', '-39.4%', 'warn'],
      ['순공사원가', '367,963,717', '315,074,411', '-14.4%', true],
      ['일반관리비 + 이윤', '21,399,919', '17,769,680', '-17.0%'],
      ['사급자재비 (7종)', '99,000,000', '86,625,000', '-12.5%'],
      ['부가가치세 (10%)', '48,836,364', '41,946,909', '-14.1%'],
      ['도급액 (최종 지급)', '537,200,000', '461,416,000', '-14.1%', true],
      ['관급자재비 (변동 없음)', '195,183,000', '195,183,000', '0.0%'],
      ['최종 총공사비', '732,383,000', '656,599,000', '-10.3%', 'strong']
    ];
    html = `
    <div class="f-shell">
      <div class="f-header">
        <div class="f-meta">${wp.meta}</div>
        <h1 class="f-title">${wp.title}</h1>
      </div>
      <div class="f-two-col">
        <div>
          ${svgGroupedBarsF4()}
          <div class="f-note-line is-warn"><strong>왜 경비 소계만 -39.4% 감액됐나?</strong> 법정경비는 준공 시 영수증 실비정산: 산업안전보건관리비 618.8만 → 55.5만 · 건강보험 96.7만 → 37.0만 · 퇴직공제 130.9만 → 31.1만 · 기계보증 44.0만 → 0원</div>
        </div>
        <div class="f-right-stack">
          <table class="f-tbl">
            <thead><tr><th>원가 비목 (6~33행)</th><th class="r">설계 (원)</th><th class="r">준공 (원)</th><th class="r">증감률</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr class="${r[4] === true ? 'is-sub' : r[4] === 'warn' ? 'is-hi' : r[4] === 'strong' ? 'is-tot' : ''}">
                <td>${r[0]}</td><td class="r mono">${r[1]}</td><td class="r mono">${r[2]}</td><td class="r mono"><strong>${r[3]}</strong></td>
              </tr>`).join('')}
            </tbody>
          </table>
          ${renderDocPlate(wp.docs[0])}
        </div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'F5') {
    const rows = [
      ['1. 식재공사', '57,939,705', '20,888,573', '0', '78,828,278 (26.6%)'],
      ['2. 시설물·포장', '71,004,722', '21,246,188', '73,478', '92,324,388 (31.2%)'],
      ['3. 식재기반조성', '113,538,070', '6,180,446', '27,170', '119,745,686 (40.4%)', 'warn'],
      ['4. 부대공사 (양중)', '653,184', '1,622,736', '3,053,304', '5,329,224 (1.8%)'],
      ['직접공사비 합계', '243,135,681', '49,937,943', '3,153,952', '296,227,576 (100%)', 'strong']
    ];
    html = `
    <div class="f-shell">
      <div class="f-header">
        <div class="f-meta">${wp.meta}</div>
        <h1 class="f-title">${wp.title}</h1>
      </div>
      <div class="f-two-col">
        <div>
          ${svgDirectCostF5()}
          <div class="f-note-line">
            <strong>옥상조경 3대 특징:</strong> ① 식재기반조성(방수 6,539만·인공토 2,414만·배수 2,711만)이 <strong>40.4% 1위</strong> · ② 식재 노무비(2,089만)의 <strong>55.7%(1,164만)</strong>가 세덤박스(593㎡) 설치 인건비 · ③ 기계경비(315만)의 <strong>96.8%</strong>가 5층 양중 25t 크레인(72hr) 집중
          </div>
        </div>
        <div class="f-right-stack">
          <table class="f-tbl">
            <thead><tr><th>4대 공종 (준공)</th><th class="r">재료비</th><th class="r">노무비</th><th class="r">경비</th><th class="r">준공 합계 (비중)</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr class="${r[5] === 'warn' ? 'is-hi' : r[5] === 'strong' ? 'is-tot' : ''}">
                <td>${r[0]}</td><td class="r mono">${r[1]}</td><td class="r mono">${r[2]}</td><td class="r mono">${r[3]}</td><td class="r mono"><strong>${r[4]}</strong></td>
              </tr>`).join('')}
            </tbody>
          </table>
          ${renderDocPlate(wp.docs[0])}
        </div>
      </div>
    </div>`;
  } else if (wp.frontKind === 'F6') {
    html = `
    <div class="f-shell">
      <div class="f-header">
        <div class="f-meta">${wp.meta}</div>
        <h1 class="f-title">${wp.title}</h1>
      </div>
      <div class="f-two-col">
        <div>
          ${svgFourDiffsF6()}
          <table class="f-tbl" style="margin-top:10px">
            <thead><tr><th>4대 결정적 변경 항목</th><th>설계 → 준공 변동</th><th>10년 차 현장 연결 포인트</th></tr></thead>
            <tbody>
              <tr><td>① 잔디분리막 (설계 77행)</td><td class="mono">63m (54.8만) → <strong>삭제</strong></td><td>경계 차단 부재 · 잡초 침투·잔디 붕괴</td></tr>
              <tr><td>② 내풍압 지중지주 (75행)</td><td class="mono">6조 (180만) → <strong>삭제</strong></td><td>소형 삼각지주목 47조 10년 방치·강전정</td></tr>
              <tr class="is-sub"><td>③ 맥문동 신설 (준공 42행)</td><td class="mono">0 → <strong>2,300본 (226.6만)</strong></td><td>제129호표 신설(본당 985원, ~52.3㎡)</td></tr>
              <tr class="is-hi"><td>④ 조류호텔 사급 (129행)</td><td class="mono">2기 (<strong>175만 정산</strong>)</td><td>새집 40개 정산 완료 · 현장 완전 누락</td></tr>
            </tbody>
          </table>
          <div class="f-note-line"><strong>예산 상계(맞교환) 발견:</strong> 삭제 ①+② 설계 234.8만(낙찰 87.5% 환산 <strong>205.5만 감액</strong>) ↔ 신규 맥문동 <strong>226.6만 증액</strong>으로 총액 변동 최소화</div>
        </div>
        <div class="f-doc-pair">
          ${renderDocPlate(wp.docs[0], true)}
          ${renderDocPlate(wp.docs[1], true)}
        </div>
      </div>
    </div>`;
  }

  container.innerHTML = html;

  // Bind fullscreen lightbox click on every original Excel document plate!
  container.querySelectorAll('.f-doc-plate').forEach((el) => {
    el.addEventListener('click', () => {
      openLightbox(el.dataset.docSrc, el.dataset.docCap);
    });
  });
}
