// 주요 도시 좌표 데이터 (기상청 격자 좌표)
const CITIES = [
  { name: "서울", nx: 60, ny: 127 },
  { name: "부산", nx: 98, ny: 76 },
  { name: "대구", nx: 89, ny: 90 },
  { name: "인천", nx: 55, ny: 124 },
  { name: "광주", nx: 58, ny: 74 },
  { name: "대전", nx: 67, ny: 100 },
  { name: "울산", nx: 102, ny: 84 },
  { name: "세종", nx: 66, ny: 103 },
  { name: "수원", nx: 60, ny: 121 },
  { name: "춘천", nx: 73, ny: 134 },
  { name: "강릉", nx: 92, ny: 131 },
  { name: "청주", nx: 69, ny: 106 },
  { name: "전주", nx: 63, ny: 89 },
  { name: "포항", nx: 102, ny: 94 },
  { name: "제주", nx: 52, ny: 38 },
];

// 날씨 코드 매핑
const WEATHER_CODES = {
  PTY: {
    0: { text: "없음", icon: "" },
    1: { text: "비", icon: "🌧️" },
    2: { text: "비/눈", icon: "🌨️" },
    3: { text: "눈", icon: "❄️" },
    4: { text: "소나기", icon: "🌦️" },
  },
  SKY: {
    1: { text: "맑음", icon: "☀️" },
    3: { text: "구름많음", icon: "⛅" },
    4: { text: "흐림", icon: "☁️" },
  },
};

export { CITIES, WEATHER_CODES };
