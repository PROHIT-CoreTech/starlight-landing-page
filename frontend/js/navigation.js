window.CosignModules = window.CosignModules || {};

window.CosignModules.initNavigation = function initNavigation() {
  const navToggle = document.querySelector(".nav-toggle");
  const productNav = document.querySelector(".product-nav");
  const navLinks = document.querySelectorAll(".product-nav-link");

  if (navToggle && productNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = productNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.forEach((item) => item.classList.remove("is-active"));
      link.classList.add("is-active");

      if (productNav && navToggle && productNav.classList.contains("is-open")) {
        productNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  });
};
