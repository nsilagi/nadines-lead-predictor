const state = {
  months: 0,
};

function getCampaignMonths(startDateStr, endDateStr) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (
    typeof startDateStr !== "string" ||
    typeof endDateStr !== "string" ||
    !datePattern.test(startDateStr) ||
    !datePattern.test(endDateStr)
  ) {
    throw new TypeError("Campaign dates must use the YYYY-MM-DD format.");
  }

  const startDate = new Date(`${startDateStr}T00:00:00Z`);
  const endDate = new Date(`${endDateStr}T00:00:00Z`);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    startDate.toISOString().slice(0, 10) !== startDateStr ||
    endDate.toISOString().slice(0, 10) !== endDateStr
  ) {
    throw new RangeError("Campaign dates must be valid calendar dates.");
  }

  const diffDays = (endDate.getTime() - startDate.getTime()) / 86400000;
  return Math.max(1, Math.round(diffDays / 30));
}

const campaignStartInput = document.getElementById("campaign-start");
const campaignEndInput = document.getElementById("campaign-end");
let lastCampaignDates;

function updateCampaignMonths() {
  const startDateStr = campaignStartInput.value;
  const endDateStr = campaignEndInput.value;
  const currentDates = `${startDateStr}\u0000${endDateStr}`;

  if (currentDates === lastCampaignDates) {
    return;
  }
  lastCampaignDates = currentDates;

  if (!startDateStr || !endDateStr) {
    console.warn("Set both campaign dates to calculate the campaign months.");
    return;
  }

  state.months = getCampaignMonths(startDateStr, endDateStr);
  console.log("Campaign months:", state.months);
}

campaignStartInput.addEventListener("input", updateCampaignMonths);
campaignStartInput.addEventListener("change", updateCampaignMonths);
campaignEndInput.addEventListener("input", updateCampaignMonths);
campaignEndInput.addEventListener("change", updateCampaignMonths);

updateCampaignMonths();