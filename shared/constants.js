// Shared constants across frontend, admin, and backend

export const API_ENDPOINTS = {
  auth: "/api/auth",
  products: "/api/products",
  reviews: "/api/reviews",
  gallery: "/api/gallery",
  enquiries: "/api/enquiries",
};

export const PRODUCT_CATEGORIES = [
  { key: "architectural", label: "Architectural Signage" },
  { key: "displays", label: "Poster Frames & Displays" },
  { key: "led", label: "LED Modules & Tools" },
];

export const ENQUIRY_STATUSES = ["NEW", "CONTACTED", "QUOTED", "CLOSED"];

export const SIGN_QUANTITIES = ["1-20", "20-100", "100+"];
