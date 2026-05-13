// 인천 밸브 점검 시스템

const STORAGE_KEY = 'valve_inspections_v1';
const INSPECTOR_KEY = 'last_inspector';

let map;
let valveMarkers = {}; // id -> marker
let userMarker = null;
let currentValve = null;
let currentInspection = {
  status: null,
  inspector: '',
  photos: [],
  note: ''
};

// ===== 저장소 =====
function loadInspections() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}
function saveInspections(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ===== 토스트 =====
function toast(msg, duration = 2000) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

// ===== 헤더 통계 =====
function updateHeaderStats() {
  const all = loadInspections();
  const count = Object.values(all).reduce((sum, arr) => sum + arr.length, 0);
  const photoCount = Object.values(all).reduce((sum, arr) =>
    sum + arr.reduce((s, ins) => s + (ins.photos ? ins.photos.length : 0), 0), 0);
  document.getElementById('headerStats').textContent = `점검 ${count}건 · 사진 ${photoCount}장`;
}

// ===== 지도 초기화 =====
function initMap() {
  // 인천 중심
  map = L.map('map').setView([37.42, 126.68], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(map);

  // 밸브 마커
  VALVE_DATA.forEach(v => {
    const icon = createValveIcon(v.id);
    const marker = L.marker([v.lat, v.lng], { icon })
      .addTo(map)
      .on('click', () => openInspectModal(v));
    valveMarkers[v.id] = { marker, valve: v };
  });

  refreshMarkerStates();
}

function createValveIcon(valveId) {
  const inspections = loadInspections();
  const records = inspections[valveId] || [];
  const latest = records[records.length - 1];
  const statusClass = latest ? latest.status : '';
  const hasPhoto = latest && latest.photos && latest.photos.length > 0;

  return L.divIcon({
    className: 'valve-icon-wrapper',
    html: `<div class="valve-marker ${statusClass} ${hasPhoto ? 'has-photo' : ''}" style="position: relative;">🔧</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
}

function refreshMarkerStates() {
  Object.entries(valveMarkers).forEach(([id, obj]) => {
    obj.marker.setIcon(createValveIcon(id));
  });
  updateHeaderStats();
}

// ===== 위치 추적 =====
document.getElementById('locateBtn').addEventListener('click', () => {
  if (!navigator.geolocation) {
    toast('위치 서비스를 사용할 수 없습니다');
    return;
  }
  toast('현재 위치 확인 중...');
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude, accuracy } = pos.coords;
      if (userMarker) map.removeLayer(userMarker);
      userMarker = L.marker([latitude, longitude], {
        icon: L.divIcon({
          className: 'user-icon-wrapper',
          html: '<div class="user-marker"></div>',
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        })
      }).addTo(map);
      map.setView([latitude, longitude], 16);
      toast(`현재 위치 (정확도 ${Math.round(accuracy)}m)`);
    },
    err => {
      toast('위치를 가져올 수 없습니다: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

// ===== 점검 모달 =====
function openInspectModal(valve) {
  currentValve = valve;
  currentInspection = {
    status: null,
    inspector: localStorage.getItem(INSPECTOR_KEY) || '',
    photos: [],
    note: ''
  };

  document.getElementById('modalTitle').textContent = `🔧 ${valve.name}`;
  document.getElementById('modalSubtitle').textContent = `밸브 ID: ${valve.id}`;
  document.getElementById('inspectorInput').value = currentInspection.inspector;
  document.getElementById('noteInput').value = '';

  // 정보 표시
  document.getElementById('modalInfo').innerHTML = `
    <div class="label">종류</div><div class="value">${valve.type}</div>
    <div class="label">구경</div><div class="value">${valve.size}</div>
    <div class="label">좌표</div><div class="value">${valve.lat.toFixed(5)}, ${valve.lng.toFixed(5)}</div>
    <div class="label">비고</div><div class="value">${valve.note || '-'}</div>
  `;

  // 상태 버튼
  const statusContainer = document.getElementById('statusButtons');
  statusContainer.innerHTML = STATUS_OPTIONS.map(opt => `
    <button class="status-btn" data-status="${opt.value}">${opt.label}</button>
  `).join('');
  statusContainer.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      statusContainer.querySelectorAll('.status-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      currentInspection.status = btn.dataset.status;
    });
  });

  // 사진 영역 초기화
  renderPhotos();

  document.getElementById('inspectModal').classList.add('show');
}

function closeInspectModal() {
  document.getElementById('inspectModal').classList.remove('show');
  currentValve = null;
}

document.getElementById('cancelBtn').addEventListener('click', closeInspectModal);

// ===== 사진 처리 =====
function renderPhotos() {
  const area = document.getElementById('photoArea');
  area.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const div = document.createElement('div');
    div.className = 'photo-thumb';
    div.dataset.idx = i;
    if (currentInspection.photos[i]) {
      div.classList.add('has-image');
      const img = document.createElement('img');
      img.src = currentInspection.photos[i];
      const rm = document.createElement('div');
      rm.className = 'remove';
      rm.textContent = '×';
      rm.addEventListener('click', (e) => {
        e.stopPropagation();
        currentInspection.photos.splice(i, 1);
        renderPhotos();
      });
      div.appendChild(img);
      div.appendChild(rm);
    } else {
      div.textContent = '+';
      div.addEventListener('click', () => {
        const input = document.getElementById('photoInput');
        input.dataset.targetIdx = i;
        input.click();
      });
    }
    area.appendChild(div);
  }
}

document.getElementById('photoInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  // 이미지 압축
  const compressed = await compressImage(file);
  currentInspection.photos.push(compressed);
  renderPhotos();
  e.target.value = '';
});

function compressImage(file, maxSize = 1024, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = (height * maxSize) / width;
          width = maxSize;
        } else if (height > maxSize) {
          width = (width * maxSize) / height;
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ===== 저장 =====
document.getElementById('saveBtn').addEventListener('click', () => {
  if (!currentValve) return;
  const inspector = document.getElementById('inspectorInput').value.trim();
  const note = document.getElementById('noteInput').value.trim();

  if (!currentInspection.status) {
    toast('점검 상태를 선택해주세요');
    return;
  }
  if (!inspector) {
    toast('점검자 이름을 입력해주세요');
    return;
  }

  localStorage.setItem(INSPECTOR_KEY, inspector);

  const inspections = loadInspections();
  if (!inspections[currentValve.id]) inspections[currentValve.id] = [];

  // GPS 위치 함께 저장
  const saveRecord = (gpsLat, gpsLng, gpsAcc) => {
    inspections[currentValve.id].push({
      valveId: currentValve.id,
      valveName: currentValve.name,
      status: currentInspection.status,
      inspector,
      note,
      photos: currentInspection.photos,
      timestamp: new Date().toISOString(),
      valveLat: currentValve.lat,
      valveLng: currentValve.lng,
      gpsLat, gpsLng, gpsAcc
    });
    saveInspections(inspections);
    refreshMarkerStates();
    toast(`✅ ${currentValve.name} 점검 저장 완료`);
    closeInspectModal();
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => saveRecord(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
      () => saveRecord(null, null, null),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  } else {
    saveRecord(null, null, null);
  }
});

// ===== 메뉴 =====
document.getElementById('menuBtn').addEventListener('click', () => {
  document.getElementById('menuModal').classList.add('show');
});
document.getElementById('closeMenuBtn').addEventListener('click', () => {
  document.getElementById('menuModal').classList.remove('show');
});

// ===== 이력 =====
document.getElementById('viewHistoryBtn').addEventListener('click', () => {
  document.getElementById('menuModal').classList.remove('show');
  showHistory();
});
document.getElementById('closeHistoryBtn').addEventListener('click', () => {
  document.getElementById('historyModal').classList.remove('show');
});

function showHistory() {
  const all = loadInspections();
  const flat = [];
  Object.values(all).forEach(arr => arr.forEach(r => flat.push(r)));
  flat.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  document.getElementById('historyCount').textContent = `전체 ${flat.length}건`;

  const list = document.getElementById('historyList');
  if (flat.length === 0) {
    list.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 30px;">아직 점검 기록이 없습니다</p>';
  } else {
    const statusLabel = {
      normal: '✅ 정상',
      warning: '⚠️ 점검필요',
      danger: '🚨 긴급보수',
      leak: '💧 누수발견'
    };
    list.innerHTML = flat.map(r => `
      <div class="history-item ${r.status}">
        <div class="hi-top">
          <div class="hi-name">${r.valveName}</div>
          <div class="hi-date">${new Date(r.timestamp).toLocaleString('ko-KR')}</div>
        </div>
        <div class="hi-status">${statusLabel[r.status] || r.status} · ${r.inspector}</div>
        ${r.note ? `<div class="hi-note">${escapeHtml(r.note)}</div>` : ''}
        ${r.photos && r.photos.length ? `<div class="hi-photos">${r.photos.map(p => `<img src="${p}" />`).join('')}</div>` : ''}
      </div>
    `).join('');
  }
  document.getElementById('historyModal').classList.add('show');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ===== 내보내기 =====
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = loadInspections();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `valve_inspections_${dateStamp()}.json`);
  toast('JSON 파일이 다운로드됩니다');
});

document.getElementById('exportCsvBtn').addEventListener('click', () => {
  const all = loadInspections();
  const rows = [['밸브ID', '밸브명', '상태', '점검자', '메모', '점검시각', '밸브위도', '밸브경도', 'GPS위도', 'GPS경도', 'GPS정확도(m)', '사진수']];
  Object.values(all).forEach(arr => arr.forEach(r => {
    rows.push([
      r.valveId, r.valveName, r.status, r.inspector,
      (r.note || '').replace(/[\r\n,]/g, ' '),
      r.timestamp,
      r.valveLat, r.valveLng,
      r.gpsLat || '', r.gpsLng || '', r.gpsAcc || '',
      (r.photos || []).length
    ]);
  }));
  // BOM 추가 (한글 엑셀 호환)
  const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  downloadBlob(blob, `valve_inspections_${dateStamp()}.csv`);
  toast('CSV 파일이 다운로드됩니다');
});

document.getElementById('sendEmailBtn').addEventListener('click', () => {
  const all = loadInspections();
  const flat = [];
  Object.values(all).forEach(arr => arr.forEach(r => flat.push(r)));

  if (flat.length === 0) {
    toast('보낼 점검 기록이 없습니다');
    return;
  }

  const statusLabel = { normal: '정상', warning: '점검필요', danger: '긴급보수', leak: '누수발견' };
  const summary = flat.map(r =>
    `[${statusLabel[r.status] || r.status}] ${r.valveName} (${r.valveId})\n` +
    `  점검자: ${r.inspector}\n` +
    `  시각: ${new Date(r.timestamp).toLocaleString('ko-KR')}\n` +
    `  좌표: ${r.valveLat}, ${r.valveLng}\n` +
    (r.note ? `  메모: ${r.note}\n` : '') +
    (r.photos && r.photos.length ? `  사진: ${r.photos.length}장 (앱에서 확인)\n` : '')
  ).join('\n');

  const body = `밸브 점검 결과 요약\n총 ${flat.length}건\n생성: ${new Date().toLocaleString('ko-KR')}\n\n${summary}\n\n※ 사진을 포함한 전체 데이터는 메뉴 > 데이터 내보내기에서 JSON 파일로 받으세요.`;

  const subject = `[밸브점검] ${dateStamp()} 점검결과 ${flat.length}건`;
  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailto;
});

document.getElementById('clearBtn').addEventListener('click', () => {
  if (!confirm('모든 점검 기록을 정말 삭제하시겠습니까? 되돌릴 수 없습니다.')) return;
  if (!confirm('마지막 확인: 정말 삭제할까요?')) return;
  localStorage.removeItem(STORAGE_KEY);
  refreshMarkerStates();
  toast('모든 데이터가 삭제되었습니다');
  document.getElementById('menuModal').classList.remove('show');
});

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

function dateStamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

// 모달 배경 클릭 시 닫기
document.querySelectorAll('.modal-bg').forEach(bg => {
  bg.addEventListener('click', (e) => {
    if (e.target === bg) bg.classList.remove('show');
  });
});

// 시작
initMap();
