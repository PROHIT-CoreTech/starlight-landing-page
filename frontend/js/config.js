// Centralized API base URL for both public frontend/ and admin/ panel.
// Update the non-localhost value once backend/ is deployed to production.
(function setApiConfig() {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  window.STARLIGHT_API_BASE = isLocal ? "http://localhost:5000/api" : "/api";
})();
