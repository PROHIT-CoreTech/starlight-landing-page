window.CosignModules = window.CosignModules || {};

window.CosignModules.initLiveContent = function initLiveContent() {
  const apiBase = window.STARLIGHT_API_BASE || "/api";

  const isSafeRenderUrl = (url) => {
    const val = String(url || "").trim();
    if (!val) return false;
    if (val.startsWith("assets/")) return !val.includes("..") && !val.includes("\\");
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (_err) {
      return false;
    }
  };

  const createArrowSvg = () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "btn-arrow product-card-arrow");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    svg.setAttribute("viewBox", "0 0 12 12");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M2.5 9.5L9.5 2.5M9.5 2.5H3.5M9.5 2.5V8.5");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("stroke-linecap", "square");
    path.setAttribute("stroke-linejoin", "miter");

    svg.appendChild(path);
    return svg;
  };

  const renderReviews = (reviews) => {
    if (!Array.isArray(reviews) || !reviews.length) return;

    const wordmarks = reviews.filter((r) => r.type === "WORDMARK");
    const testimonials = reviews.filter((r) => r.type === "TESTIMONIAL");

    // 1. Update client wordmarks strip
    const wordmarksContainer = document.getElementById("client-wordmarks");
    if (wordmarksContainer && wordmarks.length) {
      const splitIndex = Math.ceil(wordmarks.length / 2);
      const rows =
        wordmarks.length > 7
          ? [wordmarks.slice(0, splitIndex), wordmarks.slice(splitIndex)]
          : [wordmarks];

      wordmarksContainer.replaceChildren();
      rows.forEach((items, idx) => {
        const rowEl = document.createElement("div");
        rowEl.className = idx === rows.length - 1 ? "client-row client-row-bottom" : "client-row";

        items.forEach((item) => {
          if (item.logo_url && isSafeRenderUrl(item.logo_url)) {
            const img = document.createElement("img");
            img.className = "client-wordmark-img";
            img.src = item.logo_url;
            img.alt = item.company || item.name;
            const slot = document.createElement("span");
            slot.className = "client-name";
            slot.appendChild(img);
            rowEl.appendChild(slot);
          } else {
            const span = document.createElement("span");
            span.className = "client-name";
            span.textContent = item.company || item.name;
            rowEl.appendChild(span);
          }
        });

        wordmarksContainer.appendChild(rowEl);
      });
    }

    // 2. Render live client testimonial cards
    const testimonialsSection = document.getElementById("client-testimonials");
    const grid = document.getElementById("testimonials-grid");
    if (testimonialsSection && grid && testimonials.length) {
      grid.replaceChildren();

      testimonials.forEach((item) => {
        const card = document.createElement("article");
        card.className = "testimonial-card";

        if (item.rating && item.rating >= 1 && item.rating <= 5) {
          const stars = document.createElement("div");
          stars.className = "testimonial-rating";
          stars.setAttribute("aria-label", `${item.rating} out of 5 stars`);
          stars.textContent = `${"★".repeat(item.rating)}${"☆".repeat(5 - item.rating)}`;
          card.appendChild(stars);
        }

        if (item.quote) {
          const quote = document.createElement("p");
          quote.className = "testimonial-quote";
          quote.textContent = `"${item.quote}"`;
          card.appendChild(quote);
        }

        const meta = document.createElement("div");
        meta.className = "testimonial-meta";

        const author = document.createElement("div");
        author.className = "testimonial-author";

        const name = document.createElement("span");
        name.className = "testimonial-name";
        name.textContent = item.name;
        author.appendChild(name);

        if (item.company) {
          const company = document.createElement("span");
          company.className = "testimonial-company";
          company.textContent = item.company;
          author.appendChild(company);
        }

        meta.appendChild(author);

        if (item.logo_url && isSafeRenderUrl(item.logo_url)) {
          const logo = document.createElement("img");
          logo.className = "testimonial-logo";
          logo.src = item.logo_url;
          logo.alt = item.company || item.name;
          meta.appendChild(logo);
        }

        card.appendChild(meta);
        grid.appendChild(card);
      });

      testimonialsSection.classList.remove("is-hidden");
    }
  };

  const renderProducts = (products) => {
    if (!Array.isArray(products) || !products.length) return;
    const grid = document.getElementById("product-grid");
    if (!grid) return;

    grid.replaceChildren();
    products.forEach((p) => {
      const card = document.createElement("a");
      card.href = "#enquire";
      card.className = "product-card";
      // Architectural Signage tab shows all products by default; specific categories filter cleanly
      const cats = p.category === "architectural" ? "architectural" : `architectural ${p.category}`;
      card.dataset.categories = cats;

      const media = document.createElement("div");
      media.className = "product-card-media";
      if (p.image_url && isSafeRenderUrl(p.image_url)) {
        const img = document.createElement("img");
        img.src = p.image_url;
        img.alt = p.title;
        img.width = 306;
        img.height = 236;
        media.appendChild(img);
      }

      const footer = document.createElement("div");
      footer.className = "product-card-footer";

      const copy = document.createElement("div");
      copy.className = "product-card-copy";

      const title = document.createElement("h3");
      title.className = "product-card-title";
      title.textContent = p.title;
      copy.appendChild(title);

      if (p.subtitle) {
        const subtitle = document.createElement("p");
        subtitle.className = "product-card-subtitle";
        subtitle.textContent = p.subtitle;
        copy.appendChild(subtitle);
      }

      footer.append(copy, createArrowSvg());
      card.append(media, footer);
      grid.appendChild(card);
    });

    const activeTab = document.querySelector(".product-tab.is-active");
    if (activeTab && typeof window.CosignModules.activateProductCategory === "function") {
      window.CosignModules.activateProductCategory(activeTab.dataset.category);
    }
  };

  const renderGallery = (items) => {
    if (!Array.isArray(items) || !items.length) return;

    const heroItem = items.find((i) => i.section === "HERO" && isSafeRenderUrl(i.image_url));
    if (heroItem) {
      const heroImg = document.querySelector(".hero-media img");
      if (heroImg) {
        heroImg.src = heroItem.image_url;
        if (heroItem.alt_text) heroImg.alt = heroItem.alt_text;
      }
    }

    const industryItem = items.find((i) => i.section === "INDUSTRY" && isSafeRenderUrl(i.image_url));
    if (industryItem) {
      const industryImg = document.getElementById("industry-feature-img");
      if (industryImg) {
        industryImg.src = industryItem.image_url;
        if (industryItem.alt_text) industryImg.alt = industryItem.alt_text;
      }
    }

    const gallerySection = document.getElementById("project-gallery");
    const galleryGrid = document.getElementById("gallery-grid");
    const galleryPhotos = items.filter((i) => i.section === "GALLERY" && isSafeRenderUrl(i.image_url));
    if (gallerySection && galleryGrid && galleryPhotos.length) {
      galleryGrid.replaceChildren();
      galleryPhotos.forEach((item) => {
        const card = document.createElement("figure");
        card.className = "gallery-card";

        const media = document.createElement("div");
        media.className = "gallery-card-media";
        const img = document.createElement("img");
        img.src = item.image_url;
        img.alt = item.alt_text || item.title;
        media.appendChild(img);

        const caption = document.createElement("figcaption");
        caption.className = "gallery-card-title";
        caption.textContent = item.title;

        card.append(media, caption);
        galleryGrid.appendChild(card);
      });
      gallerySection.classList.remove("is-hidden");
    }
  };

  // Load live Supabase content without breaking static fallback if API is offline
  Promise.allSettled([
    fetch(`${apiBase}/reviews`).then((r) => (r.ok ? r.json() : null)),
    fetch(`${apiBase}/products`).then((r) => (r.ok ? r.json() : null)),
    fetch(`${apiBase}/gallery`).then((r) => (r.ok ? r.json() : null)),
  ]).then(([revRes, prodRes, galRes]) => {
    if (revRes.status === "fulfilled" && revRes.value?.reviews) {
      renderReviews(revRes.value.reviews);
    }
    if (prodRes.status === "fulfilled" && prodRes.value?.products) {
      renderProducts(prodRes.value.products);
    }
    if (galRes.status === "fulfilled" && galRes.value?.items) {
      renderGallery(galRes.value.items);
    }
  });
};
