window.CosignModules = window.CosignModules || {};

window.CosignModules.initBackToTop = function initBackToTop() {
  const button = document.getElementById("back-to-top");
  if (!button) return;

  const SHOW_AFTER_PX = 400;

  const toggleVisibility = () => {
    const isVisible = window.scrollY > SHOW_AFTER_PX;
    button.classList.toggle("is-visible", isVisible);
  };

  window.addEventListener("scroll", toggleVisibility, { passive: true });
  toggleVisibility();

  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
};
