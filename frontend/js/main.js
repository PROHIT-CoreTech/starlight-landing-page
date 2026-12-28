document.addEventListener("DOMContentLoaded", () => {
  const modules = window.CosignModules || {};

  if (typeof modules.initNavigation === "function") modules.initNavigation();
  if (typeof modules.initProductTabs === "function") modules.initProductTabs();
  if (typeof modules.initIndustries === "function") modules.initIndustries();
  if (typeof modules.initEnquiryForm === "function") modules.initEnquiryForm();
  if (typeof modules.initBackToTop === "function") modules.initBackToTop();
  if (typeof modules.initLiveContent === "function") modules.initLiveContent();
});
