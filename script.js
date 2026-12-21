const state = {
  months: 0,
  leadRate: 40,
  prospectRate: 20,
  currency: "$",
  language: "en",
};

const translations = {
  en: {
    language: "Language",
    currency: "Currency",
    campaignStart: "Campaign Start",
    campaignEnd: "Campaign End",
    totalRevenue: "Total Revenue",
    avgOrderValue: "Avg. Order Value",
    months: "Months",
    prospects: "Prospects",
    leads: "Leads",
    customers: "Customers",
    leadResponseRate: "Lead Response Rate",
    prospectResponseRate: "Prospect Response Rate",
    peopleUnit: "people",
    monthPrefix: "Month #",
    chartDescription: "Prospects by month",
    responseRates: "Response rates",
    missingDates: "Please select both start and end dates",
    invalidYear: "Enter a valid year between {min} and {max}",
    reversedDates: "Start date cannot be after end date",
    maximumDuration: "Maximum campaign duration is 24 months",
    revenueInvalid: "Revenue must be greater than 0",
    orderValueInvalid: "Order value must be greater than 0",
  },
  bg: {
    language: "Език",
    currency: "Валута",
    campaignStart: "Начало на кампанията",
    campaignEnd: "Край на кампанията",
    totalRevenue: "Общи приходи",
    avgOrderValue: "Средна стойност на поръчка",
    months: "Месеци",
    prospects: "Потенциални клиенти",
    leads: "Лийдове",
    customers: "Клиенти",
    leadResponseRate: "Процент отговори от лийдове",
    prospectResponseRate: "Процент отговори от потенциални клиенти",
    peopleUnit: "души",
    monthPrefix: "Месец #",
    chartDescription: "Потенциални клиенти по месеци",
    responseRates: "Проценти на отговор",
    missingDates: "Моля, изберете начална и крайна дата",
    invalidYear: "Въведете валидна година между {min} и {max}",
    reversedDates: "Началната дата не може да бъде след крайната дата",
    maximumDuration: "Максималната продължителност на кампанията е 24 месеца",
    revenueInvalid: "Приходите трябва да бъдат по-големи от 0",
    orderValueInvalid: "Средната стойност на поръчка трябва да бъде по-голяма от 0",
  },
  es: {
    language: "Idioma",
    currency: "Moneda",
    campaignStart: "Inicio de campaña",
    campaignEnd: "Fin de campaña",
    totalRevenue: "Ingresos totales",
    avgOrderValue: "Valor medio de pedido",
    months: "Meses",
    prospects: "Prospectos",
    leads: "Leads",
    customers: "Clientes",
    leadResponseRate: "Tasa de respuesta de leads",
    prospectResponseRate: "Tasa de respuesta de prospectos",
    peopleUnit: "personas",
    monthPrefix: "Mes #",
    chartDescription: "Prospectos por mes",
    responseRates: "Tasas de respuesta",
    missingDates: "Selecciona las fechas de inicio y fin",
    invalidYear: "Introduce un año válido entre {min} y {max}",
    reversedDates: "La fecha de inicio no puede ser posterior a la fecha de fin",
    maximumDuration: "La duración máxima de la campaña es de 24 meses",
    revenueInvalid: "Los ingresos deben ser mayores que 0",
    orderValueInvalid: "El valor medio del pedido debe ser mayor que 0",
  },
};

function getTranslation(key) {
  return translations[state.language][key];
}

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dayInMilliseconds = 86400000;
const currentYear = new Date().getFullYear();
const minYear = currentYear - 10;
const maxYear = currentYear + 10;

function isYearOutOfRange(dateStr) {
  const yearMatch = /^(\d{4})-/.exec(dateStr);
  if (!yearMatch) {
    return false;
  }

  const year = Number(yearMatch[1]);
  return year < minYear || year > maxYear;
}

function parseCampaignDate(dateStr) {
  if (typeof dateStr !== "string" || !datePattern.test(dateStr)) {
    return null;
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  if (year < minYear || year > maxYear) {
    return null;
  }

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function getCampaignMonths(startDateStr, endDateStr) {
  const startDate = parseCampaignDate(startDateStr);
  const endDate = parseCampaignDate(endDateStr);

  if (!startDate || !endDate) {
    throw new RangeError(`Campaign dates must be valid dates between ${minYear} and ${maxYear}.`);
  }

  const startUtc = Date.UTC(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate(),
  );
  const endUtc = Date.UTC(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate(),
  );
  const diffDays = (endUtc - startUtc) / dayInMilliseconds;
  return Math.max(1, Math.round(diffDays / 30));
}

function exceedsMaximumDuration(startDate, endDate) {
  const maxYear = startDate.getFullYear() + 2;
  const month = startDate.getMonth();
  const maxDay = Math.min(
    startDate.getDate(),
    new Date(maxYear, month + 1, 0).getDate(),
  );
  const maxEndDate = new Date(maxYear, month, maxDay);

  return endDate > maxEndDate;
}

function updateSliderUI(slider, outputEl) {
  outputEl.textContent = `${Number(slider.value).toFixed(2)}%`;
  const min = 0.01;
  const max = 100;
  const fillPercent = ((Number(slider.value) - min) / (max - min)) * 100;
  slider.style.setProperty("--value", `${fillPercent}%`);
}

const chartPlot = document.querySelector(".plot");
if (!chartPlot) {
  throw new Error("The monthly chart plot is missing.");
}

function renderChartRows(monthsCount, prospectsTotal, leadsTotal, customersTotal, axisMax) {
  if (!Number.isInteger(monthsCount) || monthsCount < 1) {
    throw new RangeError("The chart requires at least one month.");
  }

  const gridLines = chartPlot.querySelector(".grid-lines");
  if (!gridLines) {
    throw new Error("The monthly chart grid lines are missing.");
  }

  const axisLabels = document.querySelectorAll(".x-axis span");
  if (axisLabels.length < 2) {
    throw new Error("The monthly chart X-axis labels are missing.");
  }
  axisLabels.forEach((label, index) => {
    const value = Math.round(axisMax * (index / (axisLabels.length - 1)));
    label.textContent = `${value} ${getTranslation("peopleUnit")}`;
  });

  chartPlot.querySelectorAll(".month-row").forEach((row) => row.remove());

  const rows = document.createDocumentFragment();
  for (let month = 1; month <= monthsCount; month += 1) {
    const ratio = month / monthsCount;
    const prospects = Math.round(prospectsTotal * ratio);
    const leads = Math.round(leadsTotal * ratio);
    const customers = Math.round(customersTotal * ratio);

    const row = document.createElement("div");
    row.className = "month-row";

    const monthNumber = document.createElement("span");
    monthNumber.className = "month-number";
    monthNumber.textContent = String(month);

    const barTrack = document.createElement("div");
    barTrack.className = "bar-track";
    barTrack.style.setProperty(
      "--prospects-width",
      `${Math.min(100, (prospects / axisMax) * 100)}%`,
    );
    barTrack.style.setProperty(
      "--leads-width",
      `${Math.min(100, (leads / axisMax) * 100)}%`,
    );
    barTrack.style.setProperty(
      "--customers-width",
      `${Math.min(100, (customers / axisMax) * 100)}%`,
    );

    const prospectsBar = document.createElement("span");
    prospectsBar.className = "bar bar-prospects prospects";

    const leadsBar = document.createElement("span");
    leadsBar.className = "bar bar-leads leads";

    const customersBar = document.createElement("span");
    customersBar.className = "bar bar-customers customers";

    const tooltip = document.createElement("div");
    tooltip.className = "tooltip row-tooltip";
    tooltip.setAttribute(
      "aria-label",
      `${getTranslation("monthPrefix")}${month}: ${getTranslation("prospects")} ${prospects}, ${getTranslation("leads")} ${leads}, ${getTranslation("customers")} ${customers}`,
    );

    const tooltipTitle = document.createElement("strong");
    tooltipTitle.textContent = `${getTranslation("monthPrefix")}${month}`;
    tooltip.append(tooltipTitle);

    for (const [label, value] of [
      [getTranslation("prospects"), prospects],
      [getTranslation("leads"), leads],
      [getTranslation("customers"), customers],
    ]) {
      const tooltipValue = document.createElement("span");
      tooltipValue.textContent = `${label}: ${value}`;
      tooltip.append(tooltipValue);
    }

    barTrack.append(prospectsBar, leadsBar, customersBar, tooltip);
    row.append(monthNumber, barTrack);
    rows.append(row);
  }

  chartPlot.insertBefore(rows, gridLines);
  chartPlot.classList.toggle("is-scrollable", monthsCount > 12);
}

const campaignStartInput = document.getElementById("campaign-start");
const campaignEndInput = document.getElementById("campaign-end");
const campaignDateWarning = document.getElementById("campaign-date-warning");
const revenueInput = document.getElementById("total-revenue");
const orderValueInput = document.getElementById("order-value");
const revenueWarning = document.getElementById("revenue-warning");
const orderValueWarning = document.getElementById("order-value-warning");
const currencySelect = document.getElementById("currency");
const currencyPrefixes = document.querySelectorAll(".input-prefix span");
let lastCampaignDates;
let campaignWarningKey = "";

function setCampaignWarning(key) {
  campaignWarningKey = key;
  campaignDateWarning.textContent = key
    ? getTranslation(key)
      .replace("{min}", String(minYear))
      .replace("{max}", String(maxYear))
    : "";
}

function updateCurrency() {
  const currency = state.currency;
  const paddingLeft = currency.length === 1
    ? "29px"
    : `${29 + (currency.length - 1) * 10}px`;

  currencyPrefixes.forEach((prefix) => {
    prefix.textContent = currency;
    prefix.nextElementSibling.style.paddingLeft = paddingLeft;
  });
}

currencySelect.addEventListener("change", () => {
  state.currency = currencySelect.value;
  updateCurrency();
  localStorage.setItem("leadPredictorCurrency", state.currency);
});
updateCurrency();

function updateFieldValidation(input, warning, value, messageKey) {
  const isInvalid = !Number.isFinite(value) || value <= 0;
  warning.textContent = isInvalid ? getTranslation(messageKey) : "";
  if (isInvalid) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
}

function formatPercentage(value) {
  if (!Number.isFinite(value)) {
    return "0%";
  }

  return `${Number(value.toFixed(1))}%`;
}

function updateCalculator() {
  const revenueValue = revenueInput.valueAsNumber;
  const orderValue = orderValueInput.valueAsNumber;
  updateFieldValidation(
    revenueInput,
    revenueWarning,
    revenueValue,
    "revenueInvalid",
  );
  updateFieldValidation(
    orderValueInput,
    orderValueWarning,
    orderValue,
    "orderValueInvalid",
  );
  const revenue = Number.isFinite(revenueValue) && revenueValue > 0
    ? revenueValue
    : 0;
  let customers = 0;
  let leads = 0;
  let prospects = 0;
  let conversionRate = 0;

  if (
    Number.isFinite(orderValue) &&
    orderValue > 0 &&
    Number.isFinite(state.leadRate) &&
    state.leadRate > 0 &&
    Number.isFinite(state.prospectRate) &&
    state.prospectRate > 0
  ) {
    customers = revenue / orderValue;
    leads = (customers * 100) / state.leadRate;
    prospects = (leads * 100) / state.prospectRate;

    if (![customers, leads, prospects].every(Number.isFinite)) {
      customers = 0;
      leads = 0;
      prospects = 0;
    } else if (prospects > 0) {
      conversionRate = (customers / prospects) * 100;
    }
  }

  const axisMax = Math.max(120, Math.ceil(prospects / 20) * 20);
  const chartAxisMax = Number.isFinite(axisMax) ? axisMax : prospects;
  const metricCards = document.querySelectorAll(".metric-list .metric-card");
  if (metricCards.length !== 3) {
    throw new Error("The three calculator metric cards are missing.");
  }

  const metrics = [
    { value: prospects, percentage: prospects > 0 ? 100 : 0 },
    { value: leads, percentage: prospects > 0 ? state.prospectRate : 0 },
    { value: customers, percentage: conversionRate },
  ];

  metricCards.forEach((card, index) => {
    const valueElement = card.querySelector(".metric-value");
    const percentageElement = card.querySelector(".metric-percent");
    if (!valueElement || !percentageElement) {
      throw new Error("A calculator metric card is missing its value or percentage.");
    }

    const metric = metrics[index];
    valueElement.textContent = String(Math.round(metric.value));
    percentageElement.textContent = formatPercentage(metric.percentage);
    card.style.setProperty("--bar-width", `${metric.percentage}%`);
  });

  renderChartRows(state.months, prospects, leads, customers, chartAxisMax);
}

function setCampaignMonths(months) {
  state.months = months;
  updateCalculator();
  console.log("Campaign months:", state.months);
}

function updateCampaignMonths() {
  const startDateStr = campaignStartInput.value;
  const endDateStr = campaignEndInput.value;
  const currentDates = `${startDateStr}\u0000${endDateStr}`;

  if (currentDates === lastCampaignDates) {
    return;
  }
  lastCampaignDates = currentDates;

  campaignStartInput.min = `${minYear}-01-01`;
  campaignStartInput.max = endDateStr;
  campaignEndInput.min = startDateStr;
  campaignEndInput.max = `${maxYear}-12-31`;

  if (!startDateStr || !endDateStr) {
    const warningKey = "missingDates";
    setCampaignWarning(warningKey);
    campaignStartInput.setAttribute("aria-invalid", String(!startDateStr));
    campaignEndInput.setAttribute("aria-invalid", String(!endDateStr));
    setCampaignMonths(1);
    console.warn(getTranslation(warningKey));
    return;
  }

  const startYearOutOfRange = isYearOutOfRange(startDateStr);
  const endYearOutOfRange = isYearOutOfRange(endDateStr);
  if (startYearOutOfRange || endYearOutOfRange) {
    const warningKey = "invalidYear";
    setCampaignWarning(warningKey);
    campaignStartInput.setAttribute("aria-invalid", String(startYearOutOfRange));
    campaignEndInput.setAttribute("aria-invalid", String(endYearOutOfRange));
    setCampaignMonths(1);
    console.warn(campaignDateWarning.textContent);
    return;
  }

  const startDate = parseCampaignDate(startDateStr);
  const endDate = parseCampaignDate(endDateStr);

  if (!startDate || !endDate) {
    const warningKey = "missingDates";
    setCampaignWarning(warningKey);
    campaignStartInput.setAttribute("aria-invalid", String(!startDate));
    campaignEndInput.setAttribute("aria-invalid", String(!endDate));
    setCampaignMonths(1);
    console.warn(getTranslation(warningKey));
    return;
  }

  if (startDate > endDate) {
    const warningKey = "reversedDates";
    setCampaignWarning(warningKey);
    campaignStartInput.setAttribute("aria-invalid", "true");
    campaignEndInput.setAttribute("aria-invalid", "true");
    setCampaignMonths(1);
    console.warn(getTranslation(warningKey));
    return;
  }

  setCampaignWarning("");
  campaignStartInput.removeAttribute("aria-invalid");
  campaignEndInput.removeAttribute("aria-invalid");

  const calculatedMonths = getCampaignMonths(startDateStr, endDateStr);
  if (calculatedMonths > 24 || exceedsMaximumDuration(startDate, endDate)) {
    const warningKey = "maximumDuration";
    setCampaignWarning(warningKey);
    setCampaignMonths(24);
    console.warn(getTranslation(warningKey));
  } else {
    setCampaignMonths(calculatedMonths);
  }
}

const languageFlags = {
  en: '<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#fff"/><path fill="#b22234" d="M0 0h20v1.08H0zm0 2.15h20v1.08H0zm0 2.15h20v1.08H0zm0 2.15h20v1.08H0zm0 2.15h20v1.08H0zm0 2.15h20v1.08H0zm0 2.15h20V14H0z"/><path fill="#3c3b6e" d="M0 0h9v7.5H0z"/><g fill="#fff"><circle cx="1.5" cy="1.2" r=".35"/><circle cx="3.5" cy="1.2" r=".35"/><circle cx="5.5" cy="1.2" r=".35"/><circle cx="7.5" cy="1.2" r=".35"/><circle cx="2.5" cy="2.5" r=".35"/><circle cx="4.5" cy="2.5" r=".35"/><circle cx="6.5" cy="2.5" r=".35"/><circle cx="1.5" cy="3.8" r=".35"/><circle cx="3.5" cy="3.8" r=".35"/><circle cx="5.5" cy="3.8" r=".35"/><circle cx="7.5" cy="3.8" r=".35"/><circle cx="2.5" cy="5.1" r=".35"/><circle cx="4.5" cy="5.1" r=".35"/><circle cx="6.5" cy="5.1" r=".35"/><circle cx="1.5" cy="6.4" r=".35"/><circle cx="3.5" cy="6.4" r=".35"/><circle cx="5.5" cy="6.4" r=".35"/><circle cx="7.5" cy="6.4" r=".35"/></g></svg>',
  bg: '<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#d62612"/><path fill="#fff" d="M0 0h20v4.67H0z"/><path fill="#00966e" d="M0 4.67h20v4.66H0z"/></svg>',
  es: '<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" fill="#aa151b"/><path fill="#f1bf00" d="M0 3.5h20v7H0z"/></svg>',
};

function setLanguage(lang) {
  if (!Object.prototype.hasOwnProperty.call(translations, lang)) {
    throw new RangeError(`Unsupported language: ${lang}`);
  }

  state.language = lang;
  document.documentElement.lang = lang;
  const languageSelect = document.getElementById("language");
  languageSelect.value = lang;
  document.querySelector(".language-flag").innerHTML = languageFlags[lang];

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    element.textContent = getTranslation(key);
  });
  document.querySelector(".chart-card").setAttribute(
    "aria-label",
    getTranslation("chartDescription"),
  );
  document.querySelector(".sliders-card").setAttribute(
    "aria-label",
    getTranslation("responseRates"),
  );

  updateCalculator();
  setCampaignWarning(campaignWarningKey);
  localStorage.setItem("leadPredictorLanguage", lang);
}

document.getElementById("language").addEventListener("change", (event) => {
  setLanguage(event.currentTarget.value);
});

campaignStartInput.addEventListener("input", updateCampaignMonths);
campaignStartInput.addEventListener("change", updateCampaignMonths);
campaignEndInput.addEventListener("input", updateCampaignMonths);
campaignEndInput.addEventListener("change", updateCampaignMonths);

document.addEventListener("DOMContentLoaded", () => {
  const savedCurrency = localStorage.getItem("leadPredictorCurrency");
  const savedCurrencyIsAvailable = Array.from(currencySelect.options)
    .some((option) => option.value === savedCurrency);
  if (savedCurrency && savedCurrencyIsAvailable) {
    currencySelect.value = savedCurrency;
  }
  state.currency = currencySelect.value;
  updateCurrency();

  const leadRateSlider = document.getElementById("lead-rate");
  const prospectRateSlider = document.getElementById("prospect-rate");
  const leadRateOutput = document.querySelector('output[for="lead-rate"]');
  const prospectRateOutput = document.querySelector('output[for="prospect-rate"]');

  if (!leadRateSlider || !prospectRateSlider || !leadRateOutput || !prospectRateOutput) {
    throw new Error("The response rate sliders or outputs are missing.");
  }

  for (const slider of [leadRateSlider, prospectRateSlider]) {
    slider.min = "0.01";
    slider.max = "100";
    slider.step = "0.01";
  }

  leadRateSlider.value = "40";
  prospectRateSlider.value = "20";
  state.leadRate = 40;
  state.prospectRate = 20;

  updateSliderUI(leadRateSlider, leadRateOutput);
  updateSliderUI(prospectRateSlider, prospectRateOutput);
  updateCalculator();

  leadRateSlider.addEventListener("input", () => {
    updateSliderUI(leadRateSlider, leadRateOutput);
    state.leadRate = Number(leadRateSlider.value);
    updateCalculator();
  });
  prospectRateSlider.addEventListener("input", () => {
    updateSliderUI(prospectRateSlider, prospectRateOutput);
    state.prospectRate = Number(prospectRateSlider.value);
    updateCalculator();
  });
});

revenueInput.addEventListener("input", updateCalculator);
orderValueInput.addEventListener("input", updateCalculator);

updateCampaignMonths();
const savedLanguage = localStorage.getItem("leadPredictorLanguage");
setLanguage(
  savedLanguage && Object.prototype.hasOwnProperty.call(translations, savedLanguage)
    ? savedLanguage
    : "en",
);