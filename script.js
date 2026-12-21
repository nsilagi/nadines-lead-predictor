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

const campaignStartInput = document.getElementById("campaign-start");
const campaignEndInput = document.getElementById("campaign-end");
const campaignDateWarning = document.getElementById("campaign-date-warning");
let lastCampaignDates;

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
    state.months = 1;
    console.warn(warning);
    console.log("Campaign months:", state.months);
    return;
  }

  const startYearOutOfRange = isYearOutOfRange(startDateStr);
  const endYearOutOfRange = isYearOutOfRange(endDateStr);
  if (startYearOutOfRange || endYearOutOfRange) {
    const warning = `Enter a valid year between ${minYear} and ${maxYear}`;
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", String(startYearOutOfRange));
    campaignEndInput.setAttribute("aria-invalid", String(endYearOutOfRange));
    state.months = 1;
    console.warn(warning);
    console.log("Campaign months:", state.months);
    return;
  }

  const startDate = parseCampaignDate(startDateStr);
  const endDate = parseCampaignDate(endDateStr);

  if (!startDate || !endDate) {
    const warning = "Please select both start and end dates";
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", String(!startDate));
    campaignEndInput.setAttribute("aria-invalid", String(!endDate));
    state.months = 1;
    console.warn(warning);
    console.log("Campaign months:", state.months);
    return;
  }

  if (startDate > endDate) {
    const warning = "Start date cannot be after end date";
    campaignDateWarning.textContent = warning;
    campaignStartInput.setAttribute("aria-invalid", "true");
    campaignEndInput.setAttribute("aria-invalid", "true");
    state.months = 1;
    console.warn(warning);
    console.log("Campaign months:", state.months);
    return;
  }

  campaignDateWarning.textContent = "";
  campaignStartInput.removeAttribute("aria-invalid");
  campaignEndInput.removeAttribute("aria-invalid");

  const calculatedMonths = getCampaignMonths(startDateStr, endDateStr);
  if (calculatedMonths > 24 || exceedsMaximumDuration(startDate, endDate)) {
    const warning = "Maximum campaign duration is 24 months";
    campaignDateWarning.textContent = warning;
    state.months = 24;
    console.warn(warning);
  } else {
    state.months = calculatedMonths;
  }

  console.log("Campaign months:", state.months);
}

campaignStartInput.addEventListener("input", updateCampaignMonths);
campaignStartInput.addEventListener("change", updateCampaignMonths);
campaignEndInput.addEventListener("input", updateCampaignMonths);
campaignEndInput.addEventListener("change", updateCampaignMonths);

updateCampaignMonths();