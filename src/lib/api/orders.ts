/**
 * Typed frontend API wrappers for direct customer orders (/api/orders).
 */
import type { ServerOrderRecord } from '../../../packages/contracts/types/adminPlatform.ts';
import type { OrderRecord } from '../../../packages/contracts/types/order.ts';
import { apiRequest, type ApiRequestOptions } from './client.ts';

export interface CreateOrderPayload {
  customer: {
    fullName: string;
    phone: string;
    city: string;
    address?: string;
  };
  plate: {
    format: OrderRecord['plate']['format'];
    specialKind: OrderRecord['plate']['specialKind'];
    number: string;
    arabicLetter: string;
    prefectureCode: number;
    quantityMode: OrderRecord['plate']['quantityMode'];
    extraPairs: number;
    internationalBand: boolean;
  };
  accessoryIds: string[];
  paymentMethod: OrderRecord['paymentMethod'];
  isB2b: boolean;
  installationRequested: boolean;
}

export function mapOrderRecordToCreatePayload(order: OrderRecord): CreateOrderPayload {
  return {
    customer: {
      fullName: order.customer.fullName,
      phone: order.customer.whatsapp,
      city: order.customer.city,
      address: order.customer.address,
    },
    plate: {
      format: order.plate.format,
      specialKind: order.plate.specialKind,
      number: order.plate.number,
      arabicLetter: order.plate.arabicLetter,
      prefectureCode: order.plate.prefectureCode,
      quantityMode: order.plate.quantityMode,
      extraPairs: order.plate.extraPairs,
      internationalBand: order.plate.internationalBand,
    },
    accessoryIds: order.options.extraAccessoryIds ?? [],
    paymentMethod: order.paymentMethod,
    isB2b: Boolean(order.isB2b),
    installationRequested: Boolean(order.installationRequested),
  };
}

export function getOrders(options?: ApiRequestOptions): Promise<{ orders: ServerOrderRecord[] }> {
  return apiRequest<{ orders: ServerOrderRecord[] }>('/api/orders', {
    method: 'GET',
    ...options,
  });
}

export function createOrder(
  payload: CreateOrderPayload,
  options?: ApiRequestOptions
): Promise<{ order: ServerOrderRecord }> {
  return apiRequest<{ order: ServerOrderRecord }>('/api/orders', {
    method: 'POST',
    body: payload,
    ...options,
  });
}

export function getOrderById(
  id: string,
  options?: ApiRequestOptions
): Promise<{ order: ServerOrderRecord }> {
  return apiRequest<{ order: ServerOrderRecord }>(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'GET',
    ...options,
  });
}
