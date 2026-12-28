window.CosignModules = window.CosignModules || {};

window.CosignModules.initEnquiryForm = function initEnquiryForm() {
  const quantityOptions = document.querySelectorAll(".quantity-option");

  const syncQuantitySelection = () => {
    quantityOptions.forEach((item) => {
      const itemRadio = item.querySelector('input[type="radio"]');
      item.classList.toggle("is-selected", Boolean(itemRadio && itemRadio.checked));
    });
  };

  quantityOptions.forEach((option) => {
    const radio = option.querySelector('input[type="radio"]');
    if (!radio) return;
    radio.addEventListener("change", syncQuantitySelection);
  });

  const enquiryForm = document.getElementById("enquiry-form");
  const enquiryStatus = document.getElementById("enquiry-status");

  if (!enquiryForm || !enquiryStatus) return;

  const validators = {
    "enquiry-industry": (el) => {
      if (!el.value) return "Please select an industry.";
      return "";
    },
    "enquiry-name": (el) => {
      const value = el.value.trim();
      if (!value) return "Please enter your full name.";
      if (value.length < 2) return "Name must be at least 2 characters.";
      if (value.length > 100) return "Name must be 100 characters or fewer.";
      if (!/^[a-zA-Z\s'.-]+$/.test(value)) {
        return "Name should contain only letters and basic punctuation.";
      }
      return "";
    },
    "enquiry-phone": (el) => {
      const value = el.value.trim();
      if (!value) return "Please enter your phone number.";
      if (!/^[+\d\s()-]+$/.test(value)) {
        return "Phone number can only include digits, +, spaces, hyphens, or brackets.";
      }
      const digitsOnly = value.replace(/\D/g, "");
      if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        return "Please enter a valid phone number (10 to 15 digits).";
      }
      return "";
    },
    "enquiry-email": (el) => {
      const value = el.value.trim();
      if (!value) return "Please enter your email address.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        return "Please enter a valid email address (e.g. you@company.com).";
      }
      return "";
    },
    "enquiry-city": (el) => {
      const value = el.value.trim();
      if (!value) return "Please enter your city.";
      if (value.length < 2) return "City must be at least 2 characters.";
      if (value.length > 100) return "City must be 100 characters or fewer.";
      return "";
    },
    "enquiry-brief": (el) => {
      if (el.value.length > 1000) {
        return "Project brief must be 1,000 characters or fewer.";
      }
      return "";
    },
    "enquiry-consent": (el) => {
      if (!el.checked) {
        return "Please agree to the Privacy Policy to continue.";
      }
      return "";
    },
  };

  const setFieldError = (field, message) => {
    const errorEl = document.getElementById(`${field.id}-error`);
    const hasError = Boolean(message);

    field.classList.toggle("is-invalid", hasError);
    field.setAttribute("aria-invalid", String(hasError));

    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.toggle("is-visible", hasError);
    }
  };

  const validateField = (field) => {
    const rule = validators[field.id];
    if (!rule) return true;

    const message = rule(field);
    setFieldError(field, message);
    return !message;
  };

  const clearStatus = () => {
    enquiryStatus.textContent = "";
    enquiryStatus.classList.remove("is-error");
  };

  // Validate on blur, and clear/update immediately once touched as the user edits
  const touched = new Set();

  Object.keys(validators).forEach((id) => {
    const field = document.getElementById(id);
    if (!field) return;

    field.addEventListener("blur", () => {
      touched.add(id);
      validateField(field);
    });

    const eventType =
      field.tagName === "SELECT" || field.type === "checkbox" ? "change" : "input";

    field.addEventListener(eventType, () => {
      if (touched.has(id) || field.classList.contains("is-invalid")) {
        validateField(field);
      }
      clearStatus();
    });
  });

  const briefField = document.getElementById("enquiry-brief");
  const briefCounter = document.getElementById("enquiry-brief-counter");
  const updateBriefCounter = () => {
    if (briefField && briefCounter) {
      briefCounter.textContent = `${briefField.value.length} / 1000`;
    }
  };
  if (briefField) {
    briefField.addEventListener("input", updateBriefCounter);
    updateBriefCounter();
  }

  enquiryForm.addEventListener("submit", (event) => {
    event.preventDefault();

    let firstInvalidField = null;
    let invalidCount = 0;

    Object.keys(validators).forEach((id) => {
      const field = document.getElementById(id);
      if (!field) return;

      touched.add(id);
      const isValid = validateField(field);

      if (!isValid) {
        invalidCount += 1;
        if (!firstInvalidField) firstInvalidField = field;
      }
    });

    if (invalidCount > 0) {
      enquiryStatus.textContent =
        invalidCount === 1
          ? "Please fix the highlighted field before submitting your enquiry."
          : `Please fix the ${invalidCount} highlighted fields before submitting your enquiry.`;
      enquiryStatus.classList.add("is-error");

      if (firstInvalidField) {
        firstInvalidField.focus({ preventScroll: true });
        firstInvalidField.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    const name = document.getElementById("enquiry-name").value.trim();
    const industry = document.getElementById("enquiry-industry").value;
    const phone = document.getElementById("enquiry-phone").value.trim();
    const email = document.getElementById("enquiry-email").value.trim();
    const city = document.getElementById("enquiry-city").value.trim();
    const brief = document.getElementById("enquiry-brief").value.trim();
    const selectedQty = enquiryForm.querySelector('input[name="sign-quantity"]:checked');
    const qtyLabel = selectedQty ? selectedQty.value : "20-100";

    const apiBase = window.STARLIGHT_API_BASE || "/api";

    const submitBtn = enquiryForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    (async () => {
      try {
        const response = await fetch(`${apiBase}/enquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            industry,
            sign_quantity: qtyLabel,
            name,
            phone,
            email,
            city,
            brief,
            consent: true,
          }),
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload.error || "Unable to submit enquiry right now.");
        }

        enquiryStatus.classList.remove("is-error");
        enquiryStatus.textContent = `Thank you, ${name}. Your ${industry} enquiry (${qtyLabel} signs) has been saved. Our team will reach out shortly.`;

        // Only clear the form after a confirmed save
        enquiryForm.reset();
        updateBriefCounter();
        touched.clear();
        Object.keys(validators).forEach((id) => {
          const field = document.getElementById(id);
          if (field) setFieldError(field, "");
        });
        syncQuantitySelection();
      } catch (err) {
        enquiryStatus.classList.add("is-error");
        enquiryStatus.textContent = `Could not submit your enquiry right now (${err.message}). Your details are still here — please try again.`;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    })();
  });
};
