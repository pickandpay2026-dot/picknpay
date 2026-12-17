const API_BASE_URL =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL
    : "http://127.0.0.1:8000";

export async function apiRequest(path, options = {}) {
  const { method = "GET", body, headers = {}, query = {}, token, signal } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  });
  const url = new URL(`${API_BASE_URL}${path}`);

  if (params.toString()) {
    url.search = params.toString();
  }

  const response = await fetch(url, {
    method,
    signal,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : { message: await response.text() };

  if (!response.ok) {
    const error = new Error(
      payload.message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    error.data = payload;
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("picknpay:unauthorized"));
    }
    throw error;
  }

  return payload;
}

export const http = {
  get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: "POST", body }),
  put: (path, body, options) =>
    apiRequest(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) =>
    apiRequest(path, { ...options, method: "PATCH", body }),
  del: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};

function notifyCartMutation(request) {
  return request.then((response) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("picknpay:cart-updated"));
    }
    return response;
  });
}

export const authApi = {
  register(userData) {
    return http.post("/api/register", userData);
  },
  login(credentials) {
    return http.post("/api/login", credentials);
  },
  me(token) {
    return http.get("/api/user", { token });
  },
  logout(token) {
    return http.post("/api/logout", undefined, { token });
  },
  getCart(token, options = {}) {
    return http.get("/api/cart", { ...options, token });
  },
  addCartItem(token, payload, options = {}) {
    return notifyCartMutation(http.post("/api/cart/items", payload, { ...options, token }));
  },
  updateCartItem(token, itemId, quantity, options = {}) {
    return notifyCartMutation(http.patch(`/api/cart/items/${itemId}`, { quantity }, { ...options, token }));
  },
  removeCartItem(token, itemId, options = {}) {
    return notifyCartMutation(http.del(`/api/cart/items/${itemId}`, { ...options, token }));
  },
  clearCart(token, options = {}) {
    return notifyCartMutation(http.del("/api/cart", { ...options, token }));
  },
  checkoutCart(token, delivery, options = {}) {
    return notifyCartMutation(http.post("/api/cart/checkout", delivery, { ...options, token }));
  },
  customerAvailableRiders(token, options = {}) {
    return http.get("/api/delivery/available-riders", { ...options, token });
  },
  customerOrders(token, options = {}) {
    const { search, ...requestOptions } = options;
    return http.get("/api/orders", {
      ...requestOptions,
      token,
      ...(search ? { query: { search } } : {}),
    });
  },
  customerOrder(token, orderId, options = {}) {
    return http.get(`/api/orders/${orderId}`, { ...options, token });
  },
  submitPaymentObligationReceipt(token, obligationId, payload, idempotencyKey, options = {}) {
    return http.post(`/api/payment-obligations/${obligationId}/manual-receipts`, payload, {
      ...options,
      token,
      headers: { ...(options.headers || {}), "Idempotency-Key": idempotencyKey },
    });
  },
  initiateOrderPayment(token, orderId, payload, options = {}) {
    return http.post(`/api/orders/${orderId}/payments`, payload, { ...options, token });
  },
  reconcilePayment(token, paymentId, options = {}) {
    return http.post(`/api/payments/${paymentId}/reconcile`, undefined, { ...options, token });
  },
  customerPayments(token, options = {}) {
    return http.get("/api/payments", { ...options, token });
  },
  cancelCustomerOrder(token, orderId, options = {}) {
    return http.post(`/api/orders/${orderId}/cancel`, undefined, { ...options, token });
  },
  merchantOrders(token, options = {}) {
    const { search, ...requestOptions } = options;
    return http.get("/api/merchant/orders", {
      ...requestOptions,
      token,
      ...(search ? { query: { search } } : {}),
    });
  },
  merchantOrder(token, orderId, options = {}) {
    return http.get(`/api/merchant/orders/${orderId}`, { ...options, token });
  },
  merchantPaymentDestinations(token, options = {}) {
    return http.get("/api/merchant/payment-destinations", { ...options, token });
  },
  createMerchantPaymentDestination(token, payload, options = {}) {
    return http.post("/api/merchant/payment-destinations", payload, { ...options, token });
  },
  suspendMerchantPaymentDestination(token, destinationId, options = {}) {
    return http.patch(`/api/merchant/payment-destinations/${destinationId}/suspend`, undefined, { ...options, token });
  },
  updateMerchantOrderItem(token, itemId, status, options = {}) {
    return http.patch(`/api/merchant/order-items/${itemId}/status`, { status }, { ...options, token });
  },
  forgotPassword(email) {
    return http.post("/api/forgot-password", { email });
  },
  resetPassword(payload) {
    return http.post("/api/reset-password", payload);
  },
  sendVerification(token) {
    return http.post("/api/email/verification-notification", undefined, { token });
  },
  adminDashboardSummary(token, days = 30, options = {}) {
    return http.get("/api/admin/dashboard/summary", {
      ...options,
      token,
      query: { days },
    });
  },
  adminDashboardActivity(token, limit = 10, options = {}) {
    return http.get("/api/admin/dashboard/activity", {
      ...options,
      token,
      query: { limit },
    });
  },
  adminCustomerStatistics(token, options = {}) {
    return http.get("/api/admin/customers/statistics", { ...options, token });
  },
  adminCustomers(token, query = {}, options = {}) {
    return http.get("/api/admin/customers", { ...options, token, query });
  },
  adminCustomer(token, customerId, options = {}) {
    return http.get(`/api/admin/customers/${customerId}`, { ...options, token });
  },
  updateAdminCustomerStatus(token, customerId, status, options = {}) {
    return http.patch(`/api/admin/customers/${customerId}/status`, { status }, { ...options, token });
  },
  submitMerchantApplication(token, payload, options = {}) {
    return http.post("/api/applications/merchant", payload, { ...options, token });
  },
  submitServiceProviderApplication(token, payload, options = {}) {
    return http.post("/api/applications/service-provider", payload, { ...options, token });
  },
  riderApplication(token, options = {}) {
    return http.get("/api/applications/rider", { ...options, token });
  },
  submitRiderApplication(token, payload, options = {}) {
    return http.post("/api/applications/rider", payload, { ...options, token });
  },
  merchantDashboard(token, options = {}) {
    return http.get("/api/merchant/dashboard", { ...options, token });
  },
  merchantShops(token, query = {}, options = {}) {
    return http.get("/api/merchant/shops", { ...options, token, query });
  },
  merchantShop(token, shopId, options = {}) {
    return http.get(`/api/merchant/shops/${shopId}`, { ...options, token });
  },
  updateMerchantShop(token, shopId, payload, options = {}) {
    return http.patch(`/api/merchant/shops/${shopId}`, payload, { ...options, token });
  },
  deleteMerchantShop(token, shopId, options = {}) {
    return http.del(`/api/merchant/shops/${shopId}`, { ...options, token });
  },
  createMerchantShop(token, payload, options = {}) {
    return http.post("/api/merchant/shops", payload, { ...options, token });
  },
  submitMerchantShop(token, shopId, options = {}) {
    return http.post(`/api/merchant/shops/${shopId}/submit`, undefined, { ...options, token });
  },
  merchantProducts(token, shopId, query = {}, options = {}) {
    return http.get(`/api/merchant/shops/${shopId}/products`, { ...options, token, query });
  },
  merchantProduct(token, productId, options = {}) {
    return http.get(`/api/merchant/products/${productId}`, { ...options, token });
  },
  createMerchantProduct(token, shopId, payload, options = {}) {
    return http.post(`/api/merchant/shops/${shopId}/products`, payload, { ...options, token });
  },
  updateMerchantProduct(token, productId, payload, options = {}) {
    if (typeof FormData !== "undefined" && payload instanceof FormData) {
      payload.set("_method", "PATCH");
      return http.post(`/api/merchant/products/${productId}`, payload, { ...options, token });
    }
    return http.patch(`/api/merchant/products/${productId}`, payload, { ...options, token });
  },
  deleteMerchantProduct(token, productId, options = {}) {
    return http.del(`/api/merchant/products/${productId}`, { ...options, token });
  },
  updateMerchantProductAvailability(token, productId, isAvailable, options = {}) {
    return http.patch(`/api/merchant/products/${productId}/availability`, { is_available: isAvailable }, { ...options, token });
  },
  submitMerchantProduct(token, productId, options = {}) {
    return http.post(`/api/merchant/products/${productId}/submit`, undefined, { ...options, token });
  },
  serviceProviderDashboard(token, options = {}) {
    return http.get("/api/service-provider/dashboard", { ...options, token });
  },
  serviceProviderBookings(token, query = {}, options = {}) {
    return http.get("/api/service-provider/bookings", { ...options, token, query });
  },
  updateServiceProviderBooking(token, bookingId, payload, options = {}) {
    return http.patch(`/api/service-provider/bookings/${bookingId}/status`, payload, { ...options, token });
  },
  serviceProviderSlots(token, query = {}, options = {}) {
    return http.get("/api/service-provider/slots", { ...options, token, query });
  },
  createServiceProviderSlot(token, serviceId, payload, options = {}) {
    return http.post(`/api/service-provider/services/${serviceId}/slots`, payload, { ...options, token });
  },
  updateServiceProviderSlot(token, slotId, status, options = {}) {
    return http.patch(`/api/service-provider/slots/${slotId}/availability`, { status }, { ...options, token });
  },
  serviceProviderListings(token, query = {}, options = {}) {
    return http.get("/api/service-provider/services", { ...options, token, query });
  },
  serviceProviderListing(token, serviceId, options = {}) {
    return http.get(`/api/service-provider/services/${serviceId}`, { ...options, token });
  },
  createServiceProviderListing(token, payload, options = {}) {
    return http.post("/api/service-provider/services", payload, { ...options, token });
  },
  updateServiceProviderListing(token, serviceId, payload, options = {}) {
    return http.patch(`/api/service-provider/services/${serviceId}`, payload, { ...options, token });
  },
  deleteServiceProviderListing(token, serviceId, options = {}) {
    return http.del(`/api/service-provider/services/${serviceId}`, { ...options, token });
  },
  updateServiceProviderAvailability(token, serviceId, isAvailable, options = {}) {
    return http.patch(`/api/service-provider/services/${serviceId}/availability`, { is_available: isAvailable }, { ...options, token });
  },
  submitServiceProviderListing(token, serviceId, options = {}) {
    return http.post(`/api/service-provider/services/${serviceId}/submit`, undefined, { ...options, token });
  },
  marketplaceShops(query = {}, options = {}) {
    return http.get("/api/marketplace/shops", { ...options, query });
  },
  marketplaceShop(shopId, options = {}) {
    return http.get(`/api/marketplace/shops/${shopId}`, options);
  },
  marketplaceProducts(query = {}, options = {}) {
    return http.get("/api/marketplace/products", { ...options, query });
  },
  marketplaceProduct(productId, options = {}) {
    return http.get(`/api/marketplace/products/${productId}`, options);
  },
  marketplaceServices(query = {}, options = {}) {
    return http.get("/api/marketplace/services", { ...options, query });
  },
  marketplaceService(serviceId, options = {}) {
    return http.get(`/api/marketplace/services/${serviceId}`, options);
  },
  marketplaceServiceSlots(serviceId, options = {}) {
    return http.get(`/api/marketplace/services/${serviceId}/slots`, options);
  },
  serviceBookings(token, query = {}, options = {}) {
    return http.get("/api/service-bookings", { ...options, token, query });
  },
  createServiceBooking(token, payload, options = {}) {
    return http.post("/api/service-bookings", payload, { ...options, token });
  },
  serviceBooking(token, bookingId, options = {}) {
    return http.get(`/api/service-bookings/${bookingId}`, { ...options, token });
  },
  cancelServiceBooking(token, bookingId, payload = {}, options = {}) {
    return http.patch(`/api/service-bookings/${bookingId}/cancel`, payload, { ...options, token });
  },
  adminBusinessOverview(token, options = {}) {
    return http.get("/api/admin/business/overview", { ...options, token });
  },
  adminMerchants(token, query = {}, options = {}) {
    return http.get("/api/admin/merchants", { ...options, token, query });
  },
  adminServiceProviders(token, query = {}, options = {}) {
    return http.get("/api/admin/service-providers", { ...options, token, query });
  },
  adminShops(token, query = {}, options = {}) {
    return http.get("/api/admin/shops", { ...options, token, query });
  },
  adminProducts(token, query = {}, options = {}) {
    return http.get("/api/admin/products", { ...options, token, query });
  },
  adminServices(token, query = {}, options = {}) {
    return http.get("/api/admin/services", { ...options, token, query });
  },
  adminPaymentDestinations(token, query = {}, options = {}) {
    return http.get("/api/admin/payment-destinations", { ...options, token, query });
  },
  adminManualPayments(token, query = {}, options = {}) {
    return http.get("/api/admin/manual-payments", { ...options, token, query });
  },
  adminPaymentRefunds(token, query = {}, options = {}) {
    return http.get("/api/admin/payment-refunds", { ...options, token, query });
  },
  adminServiceBookings(token, query = {}, options = {}) {
    return http.get("/api/admin/service-bookings", { ...options, token, query });
  },
  verifyPaymentDestination(token, destinationId, payload, options = {}) {
    return http.patch(`/api/admin/payment-destinations/${destinationId}/verify`, payload, { ...options, token });
  },
  rejectPaymentDestination(token, destinationId, payload, options = {}) {
    return http.patch(`/api/admin/payment-destinations/${destinationId}/reject`, payload, { ...options, token });
  },
  resolveManualPayment(token, paymentId, payload, options = {}) {
    return http.patch(`/api/admin/payments/${paymentId}/manual-resolution`, payload, { ...options, token });
  },
  resolvePaymentRefund(token, refundId, payload, options = {}) {
    return http.patch(`/api/admin/payment-refunds/${refundId}/resolve`, payload, { ...options, token });
  },
  adminRiders(token, query = {}, options = {}) {
    return http.get("/api/admin/riders", { ...options, token, query });
  },
  adminRider(token, riderId, options = {}) {
    return http.get(`/api/admin/riders/${riderId}`, { ...options, token });
  },
  adminRiderAction(token, riderId, action, payload = {}, options = {}) {
    return http.patch(`/api/admin/riders/${riderId}/${action}`, payload, { ...options, token });
  },
  adminDeliveries(token, query = {}, options = {}) {
    return http.get("/api/admin/deliveries", { ...options, token, query });
  },
  adminEligibleDeliveryOrders(token, options = {}) {
    return http.get("/api/admin/deliveries/eligible-orders", { ...options, token });
  },
  adminAvailableRiders(token, options = {}) {
    return http.get("/api/admin/deliveries/available-riders", { ...options, token });
  },
  assignDelivery(token, orderId, riderId, options = {}) {
    return http.post(`/api/admin/orders/${orderId}/delivery`, { rider_id: riderId }, { ...options, token });
  },
  reassignDelivery(token, deliveryId, payload, options = {}) {
    return http.patch(`/api/admin/deliveries/${deliveryId}/reassign`, payload, { ...options, token });
  },
  cancelDelivery(token, deliveryId, payload = {}, options = {}) {
    return http.patch(`/api/admin/deliveries/${deliveryId}/cancel`, payload, { ...options, token });
  },
  riderDeliveries(token, options = {}) {
    return http.get("/api/rider/deliveries", { ...options, token });
  },
  updateRiderDelivery(token, deliveryId, status, reason, options = {}) {
    return http.patch(`/api/rider/deliveries/${deliveryId}/status`, { status, ...(reason ? { reason } : {}) }, { ...options, token });
  },
  riderDashboard(token, options = {}) {
    return http.get("/api/rider/dashboard", { ...options, token });
  },
  updateRiderAvailability(token, availability, options = {}) {
    return http.patch("/api/rider/availability", { availability }, { ...options, token });
  },
  adminBusinessAction(token, resource, id, action, payload = {}, options = {}) {
    return http.patch(`/api/admin/${resource}/${id}/${action}`, payload, { ...options, token });
  },
};

export default http;
