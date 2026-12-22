window.CosignModules = window.CosignModules || {};

window.CosignModules.initIndustries = function initIndustries() {
  const industryLinks = document.querySelectorAll(".industry-link");
  const featureImg = document.getElementById("industry-feature-img");
  const featureLink = document.getElementById("industry-feature-link");
  const featureTitle = document.getElementById("industry-feature-title");
  const featureDesc = document.getElementById("industry-feature-description");
  const featureCta = document.getElementById("industry-feature-cta");

  if (!industryLinks.length) return;

  const ARROW_RIGHT_PATH = "M3.54 8.5H13.46M13.46 8.5L8.96 4M13.46 8.5L8.96 13";
  const ARROW_UP_RIGHT_PATH = "M4.96 12.04L12.04 4.96M12.04 4.96H5.67M12.04 4.96V11.33";

  industryLinks.forEach((btn) => {
    btn.addEventListener("click", () => {
      industryLinks.forEach((item) => {
        const isActive = item === btn;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-selected", String(isActive));

        const path = item.querySelector(".industry-icon path");
        if (path) {
          path.setAttribute("d", isActive ? ARROW_RIGHT_PATH : ARROW_UP_RIGHT_PATH);
        }
      });

      if (featureTitle && btn.dataset.title) {
        featureTitle.textContent = btn.dataset.title;
      }
      if (featureDesc && btn.dataset.description) {
        featureDesc.textContent = btn.dataset.description;
      }
      if (featureCta && btn.dataset.cta) {
        featureCta.textContent = btn.dataset.cta;
      }
      if (featureLink && btn.dataset.href) {
        featureLink.setAttribute("href", btn.dataset.href);
      }
      if (featureImg && btn.dataset.image) {
        featureImg.setAttribute("src", btn.dataset.image);
        if (btn.dataset.alt) {
          featureImg.setAttribute("alt", btn.dataset.alt);
        }
      }
    });
  });
};
