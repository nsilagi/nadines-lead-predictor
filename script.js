const state = {
  months: 0,
};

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

function renderChartRows(monthsCount) {
  if (!Number.isInteger(monthsCount) || monthsCount < 1) {
    throw new RangeError("The chart requires at least one month.");
  }

  const gridLines = chartPlot.querySelector(".grid-lines");
  if (!gridLines) {
    throw new Error("The monthly chart grid lines are missing.");
  }

  chartPlot.querySelectorAll(".month-row").forEach((row) => row.remove());

  const rows = document.createDocumentFragment();
  for (let month = 1; month <= monthsCount; month += 1) {
    const ratio = month / monthsCount;
    const prospects = Math.round(125 * ratio);
    const leads = Math.round(25 * ratio);
    const customers = Math.round(10 * ratio);

    const row = document.createElement("div");
    row.className = "month-row";

    const monthNumber = document.createElement("span");
    monthNumber.className = "month-number";
    monthNumber.textContent = String(month);

    const barTrack = document.createElement("div");
    barTrack.className = "bar-track";
    barTrack.style.setProperty(
      "--prospects-width",
      `${Math.min(100, (prospects / 120) * 100)}%`,
    );
    barTrack.style.setProperty(
      "--leads-width",
      `${Math.min(100, (leads / 120) * 100)}%`,
    );
    barTrack.style.setProperty(
      "--customers-width",
      `${Math.min(100, (customers / 120) * 100)}%`,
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
      `Month #${month}: Prospects ${prospects}, Leads ${leads}, Customers ${customers}`,
    );

    const tooltipTitle = document.createElement("strong");
    tooltipTitle.textContent = `Month #${month}`;
    tooltip.append(tooltipTitle);

    for (const [label, value] of [
      ["Prospects", prospects],
      ["Leads", leads],
      ["Customers", customers],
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
let lastCampaignDates;

function setCampaignMonths(months) {
  state.months = months;
  renderChartRows(state.months);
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
    const warning = "Please select both start and end dates";
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", String(!startDateStr));
    campaignEndInput.setAttribute("aria-invalid", String(!endDateStr));
    setCampaignMonths(1);
    console.warn(warning);
    return;
  }

  const startYearOutOfRange = isYearOutOfRange(startDateStr);
  const endYearOutOfRange = isYearOutOfRange(endDateStr);
  if (startYearOutOfRange || endYearOutOfRange) {
    const warning = `Enter a valid year between ${minYear} and ${maxYear}`;
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", String(startYearOutOfRange));
    campaignEndInput.setAttribute("aria-invalid", String(endYearOutOfRange));
    setCampaignMonths(1);
    console.warn(warning);
    return;
  }

  const startDate = parseCampaignDate(startDateStr);
  const endDate = parseCampaignDate(endDateStr);

  if (!startDate || !endDate) {
    const warning = "Please select both start and end dates";
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", String(!startDate));
    campaignEndInput.setAttribute("aria-invalid", String(!endDate));
    setCampaignMonths(1);
    console.warn(warning);
    return;
  }

  if (startDate > endDate) {
    const warning = "Start date cannot be after end date";
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", "true");
    campaignEndInput.setAttribute("aria-invalid", "true");
    setCampaignMonths(1);
    console.warn(warning);
    return;
  }

  campaignDateWarning.textContent = "";
  campaignStartInput.removeAttribute("aria-invalid");
  campaignEndInput.removeAttribute("aria-invalid");

  const calculatedMonths = getCampaignMonths(startDateStr, endDateStr);
  if (calculatedMonths > 24 || exceedsMaximumDuration(startDate, endDate)) {
    const warning = "Maximum campaign duration is 24 months";
    campaignDateWarning.textContent = warning;
    setCampaignMonths(24);
    console.warn(warning);
  } else {
    setCampaignMonths(calculatedMonths);
  }
}

campaignStartInput.addEventListener("input", updateCampaignMonths);
campaignStartInput.addEventListener("change", updateCampaignMonths);
campaignEndInput.addEventListener("input", updateCampaignMonths);
campaignEndInput.addEventListener("change", updateCampaignMonths);

document.addEventListener("DOMContentLoaded", () => {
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

  leadRateSlider.addEventListener("input", () => {
    updateSliderUI(leadRateSlider, leadRateOutput);
    state.leadRate = Number(leadRateSlider.value);
  });
  prospectRateSlider.addEventListener("input", () => {
    updateSliderUI(prospectRateSlider, prospectRateOutput);
    state.prospectRate = Number(prospectRateSlider.value);
  });
});

updateCampaignMonths();