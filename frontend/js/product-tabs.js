window.CosignModules = window.CosignModules || {};

window.CosignModules.initProductTabs = function initProductTabs() {
  const productTabs = document.querySelectorAll(".product-tab");
  const tabTargetLinks = document.querySelectorAll("[data-tab-target]");
  const productSection = document.getElementById("architectural-signage");

  if (!productTabs.length) return;

  const activateCategory = (category, shouldFocus = false) => {
    let activeTab = null;

    productTabs.forEach((item) => {
      const isActive = item.dataset.category === category;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-selected", String(isActive));
      if (isActive) activeTab = item;
    });

    // Query live so dynamically loaded Supabase products filter seamlessly
    document.querySelectorAll(".product-card").forEach((card) => {
      const categories = (card.dataset.categories || "").split(" ");
      const matches = categories.includes(category);
      card.classList.toggle("is-hidden", !matches);
    });

    if (shouldFocus && activeTab) {
      activeTab.focus({ preventScroll: true });
    }
  };

  window.CosignModules.activateProductCategory = activateCategory;

  productTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activateCategory(tab.dataset.category);
    });
  });

  // Wire header, footer, and "View all products" links to the matching tab
  tabTargetLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetCategory = link.dataset.tabTarget;
      if (!targetCategory) return;

      event.preventDefault();
      activateCategory(targetCategory, true);

      if (productSection) {
        productSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // Handle direct hash navigation — keep Architectural Signage active & focused
  if (window.location.hash === "#display-products" || window.location.hash === "#architectural-signage") {
    activateCategory("architectural", true);
  }
};
