// 인천 지역 샘플 밸브 데이터 (실제 데이터로 교체하세요)
// 실제 사용 시: 이 파일을 본인의 CSV에서 추출한 데이터로 교체
const VALVE_DATA = [
  { id: "V-001", name: "송도1호밸브",   lat: 37.3893, lng: 126.6433, type: "게이트", size: "300mm", note: "송도국제대로 교차로" },
  { id: "V-002", name: "송도2호밸브",   lat: 37.3856, lng: 126.6512, type: "버터플라이", size: "400mm", note: "센트럴파크 인근" },
  { id: "V-003", name: "송도3호밸브",   lat: 37.3812, lng: 126.6587, type: "게이트", size: "200mm", note: "" },
  { id: "V-004", name: "송도4호밸브",   lat: 37.3934, lng: 126.6378, type: "체크", size: "250mm", note: "지상돌출 주의" },
  { id: "V-005", name: "구월동1호",     lat: 37.4486, lng: 126.7065, type: "게이트", size: "300mm", note: "" },
  { id: "V-006", name: "구월동2호",     lat: 37.4523, lng: 126.7102, type: "버터플라이", size: "500mm", note: "주배관" },
  { id: "V-007", name: "남동산단1호",   lat: 37.4378, lng: 126.7234, type: "게이트", size: "400mm", note: "산업단지 진입" },
  { id: "V-008", name: "남동산단2호",   lat: 37.4412, lng: 126.7298, type: "게이트", size: "350mm", note: "" },
  { id: "V-009", name: "연수동1호",     lat: 37.4115, lng: 126.6789, type: "체크", size: "200mm", note: "맨홀내부" },
  { id: "V-010", name: "연수동2호",     lat: 37.4067, lng: 126.6845, type: "버터플라이", size: "300mm", note: "" }
];

// 점검 상태 옵션
const STATUS_OPTIONS = [
  { value: "normal",  label: "✅ 정상",     color: "#22c55e" },
  { value: "warning", label: "⚠️ 점검필요",  color: "#f59e0b" },
  { value: "danger",  label: "🚨 긴급보수",  color: "#ef4444" },
  { value: "leak",    label: "💧 누수발견",  color: "#3b82f6" }
];
