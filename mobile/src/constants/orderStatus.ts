export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export const ORDER_STATUS: {
  value: OrderStatus;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  variant: 'veg' | 'nonveg' | 'vegan' | 'gf' | 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  description: string;
}[] = [
    { value: 'pending', label: 'Order Placed', shortLabel: 'Pending', color: '#D97706', bgColor: '#FEF3C7', variant: 'pending', description: 'Awaiting kitchen confirmation' },
    { value: 'confirmed', label: 'Confirmed', shortLabel: 'Confirmed', color: '#0284C7', bgColor: '#E0F2FE', variant: 'confirmed', description: 'Accepted by kitchen' },
    { value: 'preparing', label: 'Preparing', shortLabel: 'Preparing', color: '#7C3AED', bgColor: '#F3E8FF', variant: 'preparing', description: 'Freshly preparing your order' },
    { value: 'ready', label: 'Ready for Pickup', shortLabel: 'Ready', color: '#16A34A', bgColor: '#DCFCE7', variant: 'ready', description: 'Ready at counter — scan QR to collect' },
    { value: 'completed', label: 'Collected', shortLabel: 'Completed', color: '#475569', bgColor: '#F1F5F9', variant: 'completed', description: 'Handed over at counter' },
    { value: 'cancelled', label: 'Cancelled', shortLabel: 'Cancelled', color: '#DC2626', bgColor: '#FEE2E2', variant: 'cancelled', description: 'Order was cancelled' },
  ];

export const VENDOR_KANBAN_ORDER: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'completed'];

export const EMPLOYEE_STATUS_ORDER: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];

export const STATUS_FLOW: Record<OrderStatus, { next: OrderStatus | null; nextLabel: string }> = {
  pending: { next: 'confirmed', nextLabel: 'Confirm Order' },
  confirmed: { next: 'preparing', nextLabel: 'Start Preparing' },
  preparing: { next: 'ready', nextLabel: 'Mark Ready' },
  ready: { next: 'completed', nextLabel: 'Complete Handoff' },
  completed: { next: null, nextLabel: '' },
  cancelled: { next: null, nextLabel: '' },
};

export function normalizeOrderStatus(status?: string): OrderStatus {
  const s = (status || 'pending').toLowerCase();
  if (s === 'confirmed' || s === 'preparing' || s === 'ready' || s === 'completed' || s === 'cancelled') {
    return s;
  }
  return 'pending';
}

export function getNextStatus(status: OrderStatus | string): OrderStatus | null {
  return STATUS_FLOW[normalizeOrderStatus(status)]?.next ?? null;
}

export function getNextStatusLabel(status: OrderStatus | string): string {
  return STATUS_FLOW[normalizeOrderStatus(status)]?.nextLabel ?? '';
}

export function getStatusConfig(status: OrderStatus | string) {
  const normalized = normalizeOrderStatus(status);
  const info = ORDER_STATUS.find(s => s.value === normalized) || ORDER_STATUS[0];
  return {
    label: info.label,
    shortLabel: info.shortLabel,
    color: info.color,
    bgColor: info.bgColor,
    variant: info.variant,
  };
}

export function getStatusInfo(status: OrderStatus | string) {
  const normalized = normalizeOrderStatus(status);
  return ORDER_STATUS.find(s => s.value === normalized) || ORDER_STATUS[0];
}

export function getStatusColor(status: OrderStatus): string {
  return getStatusInfo(status).color;
}

export function getStatusLabel(status: OrderStatus): string {
  return getStatusInfo(status).label;
}

export function canTransitionFromTo(from: OrderStatus, to: OrderStatus): boolean {
  const validTransitions: Record<OrderStatus, OrderStatus[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'],
    ready: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };
  return validTransitions[from]?.includes(to) ?? false;
}
