const API_BASE = window.STARLIGHT_API_BASE || "/api";

const TOKEN_KEY = "starlight_admin_token";

const authView = document.getElementById("admin-auth-view");
const appView = document.getElementById("admin-app-view");
const loginForm = document.getElementById("admin-login-form");
const loginFeedback = document.getElementById("login-feedback");
const userEmailEl = document.getElementById("admin-user-email");
const logoutBtn = document.getElementById("admin-logout-btn");
const apiBadge = document.getElementById("admin-api-badge");
const toastEl = document.getElementById("admin-toast");

const navItems = document.querySelectorAll(".admin-nav-item");
const panels = document.querySelectorAll(".admin-panel");
const pageTitle = document.getElementById("admin-page-title");

const state = {
  token: sessionStorage.getItem(TOKEN_KEY) || "",
  products: [],
  reviews: [],
  gallery: [],
  enquiries: [],
};

const showToast = (msg, isError = false) => {
  toastEl.textContent = msg || "";
  toastEl.classList.toggle("is-error", isError);
};

const setBadge = (text, offline = false) => {
  apiBadge.textContent = text;
  apiBadge.classList.toggle("is-offline", offline);
};

const resolveImageSrc = (url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `../frontend/${url.replace(/^\/+/, "")}`;
};

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.token) {
      clearSession();
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function clearSession() {
  state.token = "";
  sessionStorage.removeItem(TOKEN_KEY);
  authView.classList.remove("is-hidden");
  appView.classList.add("is-hidden");
}

function setLoggedIn(email) {
  userEmailEl.textContent = email || "";
  authView.classList.add("is-hidden");
  appView.classList.remove("is-hidden");
}

// Helper for safe DOM cell creation (never uses innerHTML)
function makeCell(text) {
  const td = document.createElement("td");
  td.textContent = text ?? "";
  return td;
}

function makeStatusPill(isPublished) {
  const td = document.createElement("td");
  const span = document.createElement("span");
  span.className = `admin-pill${isPublished ? "" : " is-muted"}`;
  span.textContent = isPublished ? "Published" : "Draft";
  td.appendChild(span);
  return td;
}

function makeThumbCell(url, alt) {
  const td = document.createElement("td");
  if (url) {
    const img = document.createElement("img");
    img.className = "admin-thumb";
    img.src = resolveImageSrc(url);
    img.alt = alt || "";
    td.appendChild(img);
  } else {
    td.textContent = "—";
  }
  return td;
}

function makeActionButtons(onEdit, onDelete) {
  const td = document.createElement("td");
  const wrap = document.createElement("div");
  wrap.className = "admin-row-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "admin-btn admin-btn-secondary admin-btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", onEdit);

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "admin-btn admin-btn-danger";
  delBtn.textContent = "Delete";
  delBtn.addEventListener("click", onDelete);

  wrap.append(editBtn, delBtn);
  td.appendChild(wrap);
  return td;
}

// Navigation
navItems.forEach((item) => {
  item.addEventListener("click", () => {
    const target = item.dataset.panel;
    navItems.forEach((btn) => btn.classList.toggle("is-active", btn === item));
    panels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.id === `panel-${target}`);
    });
    if (pageTitle) pageTitle.textContent = item.textContent.trim();
  });
});

// Rendering
function renderCounts() {
  document.getElementById("count-products").textContent = String(state.products.length);
  document.getElementById("count-reviews").textContent = String(state.reviews.length);
  document.getElementById("count-gallery").textContent = String(state.gallery.length);
  const newCount = state.enquiries.filter((e) => e.status === "NEW").length;
  document.getElementById("count-enquiries").textContent = String(newCount);
}

function renderProducts() {
  const tbody = document.getElementById("products-tbody");
  tbody.replaceChildren();
  state.products.forEach((p) => {
    const tr = document.createElement("tr");
    tr.append(
      makeThumbCell(p.image_url, p.title),
      makeCell(p.title),
      makeCell(p.category),
      makeCell(String(p.sort_order ?? 0)),
      makeStatusPill(p.is_published),
      makeActionButtons(
        () => {
          document.getElementById("product-id").value = p.id;
          document.getElementById("product-title").value = p.title || "";
          document.getElementById("product-subtitle").value = p.subtitle || "";
          document.getElementById("product-category").value = p.category || "architectural";
          document.getElementById("product-order").value = p.sort_order ?? 0;
          document.getElementById("product-image-url").value = p.image_url || "";
          document.getElementById("product-published").checked = Boolean(p.is_published);
          document.getElementById("product-form-title").textContent = "Edit Product";
          document.getElementById("product-form").scrollIntoView({ behavior: "smooth", block: "start" });
        },
        async () => {
          if (!confirm(`Delete "${p.title}"?`)) return;
          try {
            await apiFetch(`/products/${p.id}`, { method: "DELETE" });
            showToast("Product deleted.");
            await loadAllData();
          } catch (err) {
            showToast(err.message, true);
          }
        }
      )
    );
    tbody.appendChild(tr);
  });
}

function renderReviews() {
  const tbody = document.getElementById("reviews-tbody");
  tbody.replaceChildren();
  state.reviews.forEach((r) => {
    const tr = document.createElement("tr");
    tr.append(
      makeCell(r.type),
      makeCell(r.name),
      makeCell(r.company),
      makeCell(r.rating ? `${r.rating}/5` : "—"),
      makeStatusPill(r.is_published),
      makeActionButtons(
        () => {
          document.getElementById("review-id").value = r.id;
          document.getElementById("review-type").value = r.type || "TESTIMONIAL";
          document.getElementById("review-name").value = r.name || "";
          document.getElementById("review-company").value = r.company || "";
          document.getElementById("review-rating").value = r.rating || "";
          document.getElementById("review-quote").value = r.quote || "";
          document.getElementById("review-order").value = r.sort_order ?? 0;
          document.getElementById("review-published").checked = Boolean(r.is_published);
          document.getElementById("review-form-title").textContent = "Edit Client / Review";
          document.getElementById("review-form").scrollIntoView({ behavior: "smooth", block: "start" });
        },
        async () => {
          if (!confirm(`Delete "${r.name}"?`)) return;
          try {
            await apiFetch(`/reviews/${r.id}`, { method: "DELETE" });
            showToast("Review deleted.");
            await loadAllData();
          } catch (err) {
            showToast(err.message, true);
          }
        }
      )
    );
    tbody.appendChild(tr);
  });
}

function renderGallery() {
  const tbody = document.getElementById("gallery-tbody");
  tbody.replaceChildren();
  state.gallery.forEach((item) => {
    const tr = document.createElement("tr");
    tr.append(
      makeThumbCell(item.image_url, item.alt_text || item.title),
      makeCell(item.section),
      makeCell(item.title),
      makeCell(String(item.sort_order ?? 0)),
      makeStatusPill(item.is_published),
      makeActionButtons(
        () => {
          document.getElementById("gallery-id").value = item.id;
          document.getElementById("gallery-section").value = item.section || "GALLERY";
          document.getElementById("gallery-title").value = item.title || "";
          document.getElementById("gallery-alt").value = item.alt_text || "";
          document.getElementById("gallery-order").value = item.sort_order ?? 0;
          document.getElementById("gallery-image-url").value = item.image_url || "";
          document.getElementById("gallery-published").checked = Boolean(item.is_published);
          document.getElementById("gallery-form-title").textContent = "Edit Gallery Photo";
          document.getElementById("gallery-form").scrollIntoView({ behavior: "smooth", block: "start" });
        },
        async () => {
          if (!confirm(`Delete "${item.title}"?`)) return;
          try {
            await apiFetch(`/gallery/${item.id}`, { method: "DELETE" });
            showToast("Gallery item deleted.");
            await loadAllData();
          } catch (err) {
            showToast(err.message, true);
          }
        }
      )
    );
    tbody.appendChild(tr);
  });
}

function renderEnquiries() {
  const tbody = document.getElementById("enquiries-tbody");
  tbody.replaceChildren();
  state.enquiries.forEach((e) => {
    const tr = document.createElement("tr");
    const dateText = e.created_at ? new Date(e.created_at).toLocaleDateString() : "—";
    const statusTd = document.createElement("td");
    const select = document.createElement("select");
    ["NEW", "CONTACTED", "QUOTED", "CLOSED"].forEach((optVal) => {
      const opt = document.createElement("option");
      opt.value = optVal;
      opt.textContent = optVal;
      opt.selected = e.status === optVal;
      select.appendChild(opt);
    });
    select.addEventListener("change", async () => {
      try {
        await apiFetch(`/enquiries/${e.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: select.value }),
        });
        showToast("Enquiry status updated.");
        await loadAllData();
      } catch (err) {
        showToast(err.message, true);
      }
    });
    statusTd.appendChild(select);

    tr.append(
      makeCell(dateText),
      makeCell(e.name),
      makeCell(e.industry),
      makeCell(e.sign_quantity),
      makeCell(`${e.phone} / ${e.email}`),
      makeCell(e.city),
      statusTd
    );
    tbody.appendChild(tr);
  });
}

async function loadAllData() {
  try {
    const [p, r, g, q] = await Promise.all([
      apiFetch("/products/admin"),
      apiFetch("/reviews/admin"),
      apiFetch("/gallery/admin"),
      apiFetch("/enquiries"),
    ]);
    state.products = p.products || [];
    state.reviews = r.reviews || [];
    state.gallery = g.items || [];
    state.enquiries = q.enquiries || [];
    setBadge("Supabase Connected", false);
    renderCounts();
    renderProducts();
    renderReviews();
    renderGallery();
    renderEnquiries();
  } catch (err) {
    setBadge("API Offline / Unconfigured", true);
    showToast(err.message, true);
  }
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

const clearFormInvalid = (form) => {
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
};

const markInvalid = (el) => {
  if (el) el.classList.add("is-invalid");
};

const isSafeImageUrl = (rawUrl) => {
  const val = String(rawUrl || "").trim();
  if (!val) return true;
  if (val.startsWith("assets/")) return !val.includes("..") && !val.includes("\\");
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_err) {
    return false;
  }
};

const validateImageFile = (file) => {
  if (!file) return "";
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "Only PNG, JPEG, and WebP images are allowed.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be 5 MB or smaller.";
  }
  return "";
};

const validateSortOrderInput = (val) => {
  const str = String(val || "0").trim();
  if (!/^\d+$/.test(str)) return "Sort order must be a whole number (0 or greater).";
  const num = Number(str);
  if (num > 9999) return "Sort order must be between 0 and 9999.";
  return "";
};

// Form Handlers
document.getElementById("product-cancel").addEventListener("click", () => {
  const form = document.getElementById("product-form");
  form.reset();
  clearFormInvalid(form);
  document.getElementById("product-id").value = "";
  document.getElementById("product-form-title").textContent = "Add Product";
});

document.getElementById("product-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  clearFormInvalid(form);

  const id = document.getElementById("product-id").value;
  const titleEl = document.getElementById("product-title");
  const subtitleEl = document.getElementById("product-subtitle");
  const orderEl = document.getElementById("product-order");
  const urlEl = document.getElementById("product-image-url");
  const fileEl = document.getElementById("product-file");
  const file = fileEl.files[0];

  const title = titleEl.value.trim();
  const subtitle = subtitleEl.value.trim();
  const imageUrl = urlEl.value.trim();
  const orderErr = validateSortOrderInput(orderEl.value);
  const fileErr = validateImageFile(file);

  if (title.length < 2 || title.length > 100) {
    markInvalid(titleEl);
    showToast("Product title must be between 2 and 100 characters.", true);
    titleEl.focus();
    return;
  }
  if (subtitle.length > 160) {
    markInvalid(subtitleEl);
    showToast("Subtitle must be 160 characters or fewer.", true);
    subtitleEl.focus();
    return;
  }
  if (orderErr) {
    markInvalid(orderEl);
    showToast(orderErr, true);
    orderEl.focus();
    return;
  }
  if (fileErr) {
    markInvalid(fileEl);
    showToast(fileErr, true);
    return;
  }
  if (!file && !isSafeImageUrl(imageUrl)) {
    markInvalid(urlEl);
    showToast("Image URL must start with https://, http://, or assets/.", true);
    urlEl.focus();
    return;
  }

  const fd = new FormData();
  fd.append("title", title);
  fd.append("category", document.getElementById("product-category").value);
  fd.append("subtitle", subtitle);
  fd.append("sort_order", orderEl.value || "0");
  fd.append("image_url", imageUrl);
  fd.append("is_published", String(document.getElementById("product-published").checked));
  if (file) fd.append("image", file);

  try {
    await apiFetch(id ? `/products/${id}` : "/products", {
      method: id ? "PUT" : "POST",
      body: fd,
    });
    document.getElementById("product-cancel").click();
    showToast(id ? "Product updated." : "Product created.");
    await loadAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById("review-cancel").addEventListener("click", () => {
  const form = document.getElementById("review-form");
  form.reset();
  clearFormInvalid(form);
  document.getElementById("review-id").value = "";
  document.getElementById("review-form-title").textContent = "Add Client / Review";
});

document.getElementById("review-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  clearFormInvalid(form);

  const id = document.getElementById("review-id").value;
  const type = document.getElementById("review-type").value;
  const nameEl = document.getElementById("review-name");
  const companyEl = document.getElementById("review-company");
  const ratingEl = document.getElementById("review-rating");
  const quoteEl = document.getElementById("review-quote");
  const orderEl = document.getElementById("review-order");
  const fileEl = document.getElementById("review-file");
  const file = fileEl.files[0];

  const name = nameEl.value.trim();
  const company = companyEl.value.trim();
  const ratingStr = ratingEl.value.trim();
  const quote = quoteEl.value.trim();
  const orderErr = validateSortOrderInput(orderEl.value);
  const fileErr = validateImageFile(file);

  if (name.length < 2 || name.length > 100) {
    markInvalid(nameEl);
    showToast("Client name must be between 2 and 100 characters.", true);
    nameEl.focus();
    return;
  }
  if (company.length > 120) {
    markInvalid(companyEl);
    showToast("Company name must be 120 characters or fewer.", true);
    companyEl.focus();
    return;
  }
  if (ratingStr && !/^[1-5]$/.test(ratingStr)) {
    markInvalid(ratingEl);
    showToast("Rating must be a whole number between 1 and 5.", true);
    ratingEl.focus();
    return;
  }
  if (type === "TESTIMONIAL" && quote.length < 10) {
    markInvalid(quoteEl);
    showToast("Please enter a quote of at least 10 characters for a Testimonial.", true);
    quoteEl.focus();
    return;
  }
  if (quote.length > 600) {
    markInvalid(quoteEl);
    showToast("Quote must be 600 characters or fewer.", true);
    quoteEl.focus();
    return;
  }
  if (orderErr) {
    markInvalid(orderEl);
    showToast(orderErr, true);
    orderEl.focus();
    return;
  }
  if (fileErr) {
    markInvalid(fileEl);
    showToast(fileErr, true);
    return;
  }

  const fd = new FormData();
  fd.append("type", type);
  fd.append("name", name);
  fd.append("company", company);
  fd.append("rating", ratingStr);
  fd.append("quote", quote);
  fd.append("sort_order", orderEl.value || "0");
  fd.append("is_published", String(document.getElementById("review-published").checked));
  if (file) fd.append("image", file);

  try {
    await apiFetch(id ? `/reviews/${id}` : "/reviews", {
      method: id ? "PUT" : "POST",
      body: fd,
    });
    document.getElementById("review-cancel").click();
    showToast(id ? "Review updated." : "Review created.");
    await loadAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById("gallery-cancel").addEventListener("click", () => {
  const form = document.getElementById("gallery-form");
  form.reset();
  clearFormInvalid(form);
  document.getElementById("gallery-id").value = "";
  document.getElementById("gallery-form-title").textContent = "Add Gallery Photo";
});

document.getElementById("gallery-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  clearFormInvalid(form);

  const id = document.getElementById("gallery-id").value;
  const titleEl = document.getElementById("gallery-title");
  const altEl = document.getElementById("gallery-alt");
  const orderEl = document.getElementById("gallery-order");
  const urlEl = document.getElementById("gallery-image-url");
  const fileEl = document.getElementById("gallery-file");
  const file = fileEl.files[0];

  const title = titleEl.value.trim();
  const altText = altEl.value.trim();
  const imageUrl = urlEl.value.trim();
  const orderErr = validateSortOrderInput(orderEl.value);
  const fileErr = validateImageFile(file);

  if (title.length < 2 || title.length > 120) {
    markInvalid(titleEl);
    showToast("Photo title must be between 2 and 120 characters.", true);
    titleEl.focus();
    return;
  }
  if (altText.length > 200) {
    markInvalid(altEl);
    showToast("Alt text must be 200 characters or fewer.", true);
    altEl.focus();
    return;
  }
  if (orderErr) {
    markInvalid(orderEl);
    showToast(orderErr, true);
    orderEl.focus();
    return;
  }
  if (fileErr) {
    markInvalid(fileEl);
    showToast(fileErr, true);
    return;
  }
  if (!file && !imageUrl) {
    markInvalid(urlEl);
    showToast("Please upload an image file or provide an image URL.", true);
    urlEl.focus();
    return;
  }
  if (!file && !isSafeImageUrl(imageUrl)) {
    markInvalid(urlEl);
    showToast("Image URL must start with https://, http://, or assets/.", true);
    urlEl.focus();
    return;
  }

  const fd = new FormData();
  fd.append("section", document.getElementById("gallery-section").value);
  fd.append("title", title);
  fd.append("alt_text", altText);
  fd.append("sort_order", orderEl.value || "0");
  fd.append("image_url", imageUrl);
  fd.append("is_published", String(document.getElementById("gallery-published").checked));
  if (file) fd.append("image", file);

  try {
    await apiFetch(id ? `/gallery/${id}` : "/gallery", {
      method: id ? "PUT" : "POST",
      body: fd,
    });
    document.getElementById("gallery-cancel").click();
    showToast(id ? "Gallery photo updated." : "Gallery photo added.");
    await loadAllData();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Login & Logout
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginFeedback.textContent = "";
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  try {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    state.token = data.token;
    sessionStorage.setItem(TOKEN_KEY, data.token);
    setLoggedIn(data.user?.email || email);
    await loadAllData();
  } catch (err) {
    loginFeedback.textContent = err.message;
  }
});

logoutBtn.addEventListener("click", async () => {
  if (state.token) {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch (_err) {
      // Clear local session even if token already expired
    }
  }
  clearSession();
  showToast("");
});

// Boot
(async function init() {
  if (!state.token) return;
  try {
    const data = await apiFetch("/auth/me");
    setLoggedIn(data.user?.email || "");
    await loadAllData();
  } catch (_err) {
    clearSession();
  }
})();
