import { CITIES, WEATHER_CODES } from "./cities.js";
import CONFIG from "./config.js";

// 기상청 API 설정
const { API_KEY, API_BASE_URL } = CONFIG;

// DOM 요소
const citySelect = document.getElementById("citySelect");
const weatherIcon = document.getElementById("weatherIcon");
const temperature = document.getElementById("temperature");
const weatherStatus = document.getElementById("weatherStatus");
const humidity = document.getElementById("humidity");
const precipitation = document.getElementById("precipitation");
const windSpeed = document.getElementById("windSpeed");
const todayForecast = document.getElementById("todayForecast");
const tomorrowForecast = document.getElementById("tomorrowForecast");
const loading = document.getElementById("loading");
const error = document.getElementById("error");
const errorMessage = document.getElementById("errorMessage");
const retryBtn = document.getElementById("retryBtn");

let currentCity = null;

// 초기화
function init() {
  populateCitySelect();
  setupEventListeners();

  // 저장된 도시가 있으면 불러오기
  const savedCity = localStorage.getItem("selectedCity");
  if (savedCity) {
    citySelect.value = savedCity;
    const city = CITIES.find((c) => c.name === savedCity);
    if (city) {
      currentCity = city;
      fetchWeather(city);
    }
  }
}

// 도시 선택 목록 채우기
function populateCitySelect() {
  CITIES.forEach((city) => {
    const option = document.createElement("option");
    option.value = city.name;
    option.textContent = city.name;
    citySelect.appendChild(option);
  });
}

// 이벤트 리스너 설정
function setupEventListeners() {
  citySelect.addEventListener("change", (e) => {
    const cityName = e.target.value;
    if (cityName) {
      const city = CITIES.find((c) => c.name === cityName);
      if (city) {
        currentCity = city;
        localStorage.setItem("selectedCity", cityName);
        fetchWeather(city);
      }
    }
  });

  retryBtn.addEventListener("click", () => {
    hideError();
    if (currentCity) {
      fetchWeather(currentCity);
    }
  });
}

// 날씨 데이터 가져오기
async function fetchWeather(city) {
  showLoading();
  hideError();

  try {
    const { baseDate, baseTime } = getBaseDateTime();

    const params = new URLSearchParams({
      serviceKey: API_KEY,
      pageNo: "1",
      numOfRows: "300",
      dataType: "JSON",
      base_date: baseDate,
      base_time: baseTime,
      nx: city.nx.toString(),
      ny: city.ny.toString(),
    });

    const response = await fetch(`${API_BASE_URL}?${params}`);
    const data = await response.json();

    if (data.response?.header?.resultCode !== "00") {
      throw new Error(data.response?.header?.resultMsg || "API 오류가 발생했습니다.");
    }

    const items = data.response?.body?.items?.item;
    if (!items || items.length === 0) {
      throw new Error("날씨 데이터를 찾을 수 없습니다.");
    }

    processWeatherData(items);
  } catch (err) {
    console.error("날씨 데이터 조회 실패:", err);
    showError(err.message || "날씨 정보를 가져오는데 실패했습니다.");
  } finally {
    hideLoading();
  }
}

// 기준 날짜/시간 계산 (단기예보 발표시간 기준)
function getBaseDateTime() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();

  // 단기예보 발표시간: 02:00, 05:00, 08:00, 11:00, 14:00, 17:00, 20:00, 23:00
  const baseTimes = ["0200", "0500", "0800", "1100", "1400", "1700", "2000", "2300"];
  const baseHours = [2, 5, 8, 11, 14, 17, 20, 23];

  let baseTimeIndex = 0;
  const currentMinutes = hours * 60 + minutes;

  // API 제공 시간 (발표 후 약 10분)을 고려하여 이전 발표 시간 선택
  for (let i = baseHours.length - 1; i >= 0; i--) {
    if (currentMinutes >= baseHours[i] * 60 + 10) {
      baseTimeIndex = i;
      break;
    }
  }

  // 만약 첫 번째 발표시간(02:00) 이전이면 전날 23:00 데이터 사용
  let baseDate = formatDate(now);
  if (currentMinutes < 2 * 60 + 10) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    baseDate = formatDate(yesterday);
    baseTimeIndex = 7; // 23:00
  }

  return {
    baseDate,
    baseTime: baseTimes[baseTimeIndex],
  };
}

// 날짜 포맷 (YYYYMMDD)
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

// 날씨 데이터 처리
function processWeatherData(items) {
  // 데이터를 시간별로 그룹화
  const hourlyData = {};

  items.forEach((item) => {
    const key = `${item.fcstDate}_${item.fcstTime}`;
    if (!hourlyData[key]) {
      hourlyData[key] = {
        date: item.fcstDate,
        time: item.fcstTime,
      };
    }
    hourlyData[key][item.category] = item.fcstValue;
  });

  const sortedTimes = Object.keys(hourlyData).sort();

  // 현재 시간 이후의 첫 번째 데이터를 현재 날씨로 표시
  const now = new Date();
  const currentHour = now.getHours();
  const currentDate = formatDate(now);
  const currentTimeStr = String(currentHour).padStart(2, "0") + "00";

  // 내일 날짜 계산
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDate = formatDate(tomorrow);

  let currentWeatherData = null;
  const todayData = [];
  const tomorrowData = [];

  sortedTimes.forEach((key) => {
    const data = hourlyData[key];
    const dataTime = `${data.date}_${data.time}`;
    const currentTime = `${currentDate}_${currentTimeStr}`;

    // 현재 시간 이후 데이터만 처리
    if (dataTime >= currentTime) {
      if (!currentWeatherData) {
        currentWeatherData = data;
      }

      // 오늘/내일 분리
      if (data.date === currentDate) {
        todayData.push(data);
      } else if (data.date === tomorrowDate) {
        tomorrowData.push(data);
      }
    }
  });

  if (currentWeatherData) {
    updateCurrentWeather(currentWeatherData);
  }

  updateForecastCards(todayForecast, todayData);
  updateForecastCards(tomorrowForecast, tomorrowData);
}

// 현재 날씨 업데이트
function updateCurrentWeather(data) {
  const temp = data.TMP || data.T1H || "--";
  const sky = data.SKY || "1";
  const pty = data.PTY || "0";
  const reh = data.REH || "--";
  const pop = data.POP || "0";
  const wsd = data.WSD || "--";

  temperature.textContent = `${temp}°`;
  humidity.textContent = `${reh}%`;
  precipitation.textContent = `${pop}%`;
  windSpeed.textContent = `${wsd}m/s`;

  // 날씨 상태 및 아이콘
  const { text, icon } = getWeatherInfo(pty, sky);
  weatherIcon.textContent = icon;
  weatherStatus.textContent = text;
}

// 날씨 정보 가져오기
function getWeatherInfo(pty, sky) {
  const ptyNum = parseInt(pty);
  const skyNum = parseInt(sky);

  // 강수 형태가 있으면 우선
  if (ptyNum > 0 && WEATHER_CODES.PTY[ptyNum]) {
    return WEATHER_CODES.PTY[ptyNum];
  }

  // 하늘 상태
  if (WEATHER_CODES.SKY[skyNum]) {
    return WEATHER_CODES.SKY[skyNum];
  }

  return { text: "맑음", icon: "☀️" };
}

// 시간별 예보 카드 업데이트
function updateForecastCards(container, data) {
  if (data.length === 0) {
    container.innerHTML = '<p class="placeholder">예보 데이터가 없습니다.</p>';
    return;
  }

  container.innerHTML = data
    .map((item) => {
      const time = item.time.substring(0, 2) + ":00";
      const temp = item.TMP || item.T1H || "--";
      const pop = item.POP || "0";
      const pcp = item.PCP || "강수없음";
      const { text: skyText, icon } = getWeatherInfo(item.PTY || "0", item.SKY || "1");

      // 강수량 표시 형식
      const rainAmount = pcp === "강수없음" ? "-" : pcp;

      return `
        <div class="forecast-card">
          <span class="time">${time}</span>
          <span class="icon">${icon}</span>
          <span class="temp">${temp}°</span>
          <span class="sky">${skyText}</span>
          <div class="rain-info">
            <span class="rain-prob">강수 ${pop}%</span>
            <span class="rain-amount">${rainAmount}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

// UI 유틸리티 함수
function showLoading() {
  loading.classList.add("show");
}

function hideLoading() {
  loading.classList.remove("show");
}

function showError(message) {
  errorMessage.textContent = message;
  error.classList.add("show");
}

function hideError() {
  error.classList.remove("show");
}

// 앱 시작
init();
