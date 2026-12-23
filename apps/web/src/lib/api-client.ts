import type {
  AdminUserDto,
  CategoryDto,
  ComplaintDto,
  ComplaintInput,
  ComplaintReceiptDto,
  CouponDto,
  CustomerDetailDto,
  CustomerSummaryDto,
  DailySalesPoint,
  DashboardKpis,
  HomeVideo,
  LoginResponse,
  LowStockRow,
  OrderDto,
  OrderInput,
  OrderStatus,
  OrdersByStatusRow,
  PendingInvitationDto,
  ProductDto,
  ProductInput,
  RevenueByCategoryRow,
  SessionUser,
  SizeGuide,
  TeamDto,
  TeamInput,
  TopProductRow,
  UserRole,
} from '@phaway/shared';
import { API_URL } from '../config';
import { authSession, type AuthSession } from './auth-session';

/** Error HTTP con el mensaje que devuelve NestJS (string o lista de validaciones). */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }

  static async fromResponse(res: Response): Promise<ApiError> {
    let message = `Error ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) message = body.message.join('. ');
      else if (body.message) message = body.message;
    } catch {
      /* respuesta sin JSON */
    }
    return new ApiError(res.status, message);
  }
}

export interface ProductFilters {
  saleMode?: 'stock' | 'custom';
  category?: string;
  onSale?: boolean;
  q?: string;
}

/**
 * Unico punto de acceso HTTP al API. Los componentes nunca llaman a fetch directo:
 * usan esta clase (via los hooks de queries.ts).
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly session: AuthSession;

  constructor(baseUrl: string, session: AuthSession) {
    this.baseUrl = `${baseUrl.replace(/\/$/, '')}/api`;
    this.session = session;
  }

  // ---------- Publico ----------

  getCategories() {
    return this.request<CategoryDto[]>('GET', '/categories');
  }

  getProducts(filters: ProductFilters = {}) {
    const params = new URLSearchParams();
    if (filters.category) params.set('category', filters.category);
    if (filters.onSale !== undefined) params.set('onSale', String(filters.onSale));
    if (filters.q) params.set('q', filters.q);
    if (filters.saleMode) params.set('saleMode', filters.saleMode);
    const qs = params.toString();
    return this.request<ProductDto[]>('GET', `/products${qs ? `?${qs}` : ''}`);
  }

  getProduct(slug: string) {
    return this.request<ProductDto>('GET', `/products/${encodeURIComponent(slug)}`);
  }

  createComplaint(input: ComplaintInput) {
    return this.request<ComplaintReceiptDto>('POST', '/complaints', input);
  }

  adminListComplaints() {
    return this.request<ComplaintDto[]>('GET', '/admin/complaints');
  }

  adminAnswerComplaint(id: string, response: string) {
    return this.request<ComplaintDto>('PATCH', `/admin/complaints/${id}/answer`, { response });
  }

  getTeams() {
    return this.request<TeamDto[]>('GET', '/teams');
  }

  adminSaveTeam(input: TeamInput, id?: string) {
    return this.request<TeamDto>(id ? 'PATCH' : 'POST', id ? `/admin/teams/${id}` : '/admin/teams', input);
  }

  getCoverage() {
    return this.request<{ departments: string[] }>('GET', '/teams/coverage');
  }

  adminSetCoverage(departments: string[]) {
    return this.request<{ departments: string[] }>('PUT', '/admin/teams/coverage', { departments });
  }

  adminDeleteTeam(id: string) {
    return this.request<{ deleted: boolean }>('DELETE', `/admin/teams/${id}`);
  }

  // ---------- Auth ----------

  async login(email: string, password: string): Promise<SessionUser> {
    const res = await this.request<LoginResponse>('POST', '/auth/login', { email, password });
    this.session.save(res.accessToken, res.user);
    return res.user;
  }

  logout() {
    this.session.clear();
  }

  // ---------- Admin ----------

  adminListProducts() {
    return this.request<ProductDto[]>('GET', '/admin/products');
  }

  adminGetProduct(id: string) {
    return this.request<ProductDto>('GET', `/admin/products/${id}`);
  }

  adminCreateProduct(input: ProductInput) {
    return this.request<ProductDto>('POST', '/admin/products', input);
  }

  adminUpdateProduct(id: string, input: ProductInput) {
    return this.request<ProductDto>('PATCH', `/admin/products/${id}`, input);
  }

  adminDeleteProduct(id: string) {
    return this.request<{ deleted: boolean; deactivated: boolean }>(
      'DELETE',
      `/admin/products/${id}`,
    );
  }

  // ---------- Pedidos (admin) ----------

  adminListOrders(status?: OrderStatus) {
    return this.request<OrderDto[]>(
      'GET',
      `/admin/orders${status ? `?status=${status}` : ''}`,
    );
  }

  adminCreateOrder(input: OrderInput) {
    return this.request<OrderDto>('POST', '/admin/orders', input);
  }

  adminChangeOrderStatus(id: string, status: OrderStatus) {
    return this.request<OrderDto>('PATCH', `/admin/orders/${id}/status`, { status });
  }

  adminUpdateOrderPayment(id: string, paidAmount: string) {
    return this.request<OrderDto>('PATCH', `/admin/orders/${id}/payment`, { paidAmount });
  }

  async uploadImage(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const { url } = await this.request<{ url: string }>('POST', '/admin/uploads', form);
    return url;
  }

  async uploadVideo(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const { url } = await this.request<{ url: string }>('POST', '/admin/uploads/video', form);
    return url;
  }

  // ---------- Cuenta ----------

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.request<void>('POST', '/account/change-password', { currentPassword, newPassword });
  }

  async updateProfilePhoto(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const { avatarUrl } = await this.request<{ avatarUrl: string }>(
      'POST',
      '/account/profile-photo',
      form,
    );
    if (this.session.user) {
      this.session.save(this.session.token!, { ...this.session.user, avatarUrl });
    }
    return avatarUrl;
  }

  async removeProfilePhoto(): Promise<void> {
    await this.request<void>('DELETE', '/account/profile-photo');
    if (this.session.user) {
      this.session.save(this.session.token!, { ...this.session.user, avatarUrl: null });
    }
  }

  async forgotPassword(email: string): Promise<void> {
    await this.request<{ queued: true }>('POST', '/auth/forgot-password', { email });
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await this.request<void>('POST', '/auth/reset-password', { token, newPassword });
  }

  async acceptInvitation(token: string, password: string, name?: string): Promise<void> {
    await this.request<void>('POST', '/auth/accept-invitation', { token, password, name });
  }

  // ---------- Usuarios del panel (admin) ----------

  listUsers(): Promise<AdminUserDto[]> {
    return this.request<AdminUserDto[]>('GET', '/admin/users');
  }

  listInvitations(): Promise<PendingInvitationDto[]> {
    return this.request<PendingInvitationDto[]>('GET', '/admin/users/invitations');
  }

  async inviteUser(email: string, name: string, role: UserRole): Promise<void> {
    await this.request<{ queued: true }>('POST', '/admin/users/invitations', { email, name, role });
  }

  async resendInvitation(id: string): Promise<void> {
    await this.request<{ queued: true }>('POST', `/admin/users/invitations/${id}/resend`);
  }

  async cancelInvitation(id: string): Promise<void> {
    await this.request<void>('DELETE', `/admin/users/invitations/${id}`);
  }

  async setUserStatus(id: string, isActive: boolean): Promise<AdminUserDto> {
    return this.request<AdminUserDto>('PATCH', `/admin/users/${id}/status`, { isActive });
  }

  async setUserRole(id: string, role: UserRole): Promise<AdminUserDto> {
    return this.request<AdminUserDto>('PATCH', `/admin/users/${id}/role`, { role });
  }

  listCoupons(): Promise<CouponDto[]> {
    return this.request<CouponDto[]>('GET', '/admin/coupons');
  }

  createCoupon(input: {
    code: string;
    type: 'percent' | 'fixed';
    value: string;
    minimumAmount?: string;
    usageLimit?: number;
    startsAt?: string;
    expiresAt?: string;
  }): Promise<CouponDto> {
    return this.request<CouponDto>('POST', '/admin/coupons', input);
  }

  setCouponStatus(id: string, isActive: boolean): Promise<CouponDto> {
    return this.request<CouponDto>('PATCH', `/admin/coupons/${id}/status`, { isActive });
  }

  deleteCoupon(id: string): Promise<void> {
    return this.request<void>('DELETE', `/admin/coupons/${id}`);
  }

  async deleteUser(id: string): Promise<void> {
    await this.request<void>('DELETE', `/admin/users/${id}`);
  }

  // ---------- Analytics ----------

  dashboardKpis(threshold?: number): Promise<DashboardKpis> {
    const qs = threshold ? `?threshold=${threshold}` : '';
    return this.request<DashboardKpis>('GET', `/admin/analytics/kpis${qs}`);
  }

  dailySales(days: number): Promise<DailySalesPoint[]> {
    return this.request<DailySalesPoint[]>('GET', `/admin/analytics/daily-sales?days=${days}`);
  }

  topProducts(days: number, limit = 5): Promise<TopProductRow[]> {
    return this.request<TopProductRow[]>(
      'GET',
      `/admin/analytics/top-products?days=${days}&limit=${limit}`,
    );
  }

  ordersByStatus(): Promise<OrdersByStatusRow[]> {
    return this.request<OrdersByStatusRow[]>('GET', '/admin/analytics/orders-by-status');
  }

  revenueByCategory(days: number): Promise<RevenueByCategoryRow[]> {
    return this.request<RevenueByCategoryRow[]>(
      'GET',
      `/admin/analytics/revenue-by-category?days=${days}`,
    );
  }

  lowStock(threshold = 3): Promise<LowStockRow[]> {
    return this.request<LowStockRow[]>('GET', `/admin/analytics/low-stock?threshold=${threshold}`);
  }

  async exportAnalytics(
    report: 'daily-sales' | 'top-products' | 'orders-by-status' | 'revenue-by-category' | 'low-stock',
    days = 30,
  ): Promise<{ blob: Blob; filename: string }> {
    const token = this.session.token;
    const qs = new URLSearchParams({ report, days: String(days), limit: '20' });
    const res = await fetch(`${this.baseUrl}/admin/analytics/export?${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw await ApiError.fromResponse(res);
    const disposition = res.headers.get('Content-Disposition');
    const filenameMatch = disposition?.match(/filename="([^"]+)"/);
    return {
      blob: await res.blob(),
      filename: filenameMatch?.[1] ?? `${report}.csv`,
    };
  }

  // ---------- Clientes (derivados de pedidos) ----------

  listCustomers(q?: string): Promise<CustomerSummaryDto[]> {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.request<CustomerSummaryDto[]>('GET', `/admin/customers${qs}`);
  }

  customerDetail(phone: string): Promise<CustomerDetailDto> {
    return this.request<CustomerDetailDto>('GET', `/admin/customers/${encodeURIComponent(phone)}`);
  }

  // ---------- Ajustes ----------

  async getSizeGuide(): Promise<SizeGuide> {
    return this.request<SizeGuide>('GET', '/settings/size-guide');
  }

  async setSizeGuide(url: string | null): Promise<SizeGuide> {
    return this.request<SizeGuide>('PUT', '/admin/settings/size-guide', { url });
  }

  async getHomeVideo(): Promise<HomeVideo> {
    return this.request<HomeVideo>('GET', '/settings/home-video');
  }

  async setHomeVideo(url: string | null, posterUrl: string | null): Promise<HomeVideo> {
    return this.request<HomeVideo>('PUT', '/admin/settings/home-video', { url, posterUrl });
  }

  // ---------- Base ----------

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    const token = this.session.token;
    if (token) headers.Authorization = `Bearer ${token}`;

    let payload: BodyInit | undefined;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, { method, headers, body: payload });
    } catch {
      throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa que el API este encendido.');
    }
    if (res.status === 401 && token) {
      // Token vencido o invalido: cerrar sesion para forzar nuevo login.
      this.session.clear();
    }
    if (!res.ok) throw await ApiError.fromResponse(res);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
}

export const api = new ApiClient(API_URL, authSession);
