import { AppBootstrap, Category, MenuItem, Order, Settings } from '../types';

const env = (import.meta as ImportMeta & { env?: Record<string, string> }).env;
//const API_BASE_URL = (env?.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const API_BASE_URL = (env?.VITE_API_BASE_URL || 'https://posapi-rosy.vercel.app').replace(/\/$/, '');
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    },
    ...init
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.message || 'Request failed');
  }

  return payload as T;
}

export async function fetchBootstrap(): Promise<AppBootstrap> {
  const response = await request<{ success: boolean; data: AppBootstrap }>('/api/pos/bootstrap');
  return response.data;
}

export async function savePosSettings(settings: Settings): Promise<Settings> {
  const response = await request<{ success: boolean; data: Settings }>('/api/pos/settings', {
    method: 'PUT',
    body: JSON.stringify(settings)
  });
  return response.data;
}

export async function createPosMenuItem(menuItem: Omit<MenuItem, 'id'>): Promise<MenuItem> {
  const response = await request<{ success: boolean; data: MenuItem }>('/api/pos/menu-items', {
    method: 'POST',
    body: JSON.stringify(menuItem)
  });
  return response.data;
}

export async function createPosCategory(name: string): Promise<Category> {
  const response = await request<{ success: boolean; data: Category }>('/api/pos/categories', {
    method: 'POST',
    body: JSON.stringify({ name })
  });
  return response.data;
}

export async function updatePosCategory(id: string, name: string): Promise<Category> {
  const response = await request<{ success: boolean; data: Category }>(`/api/pos/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name })
  });
  return response.data;
}

export async function deletePosCategory(id: string): Promise<void> {
  await request<{ success: boolean; message: string }>(`/api/pos/categories/${id}`, {
    method: 'DELETE'
  });
}

export async function deletePosMenuItem(id: string): Promise<void> {
  await request<{ success: boolean; message: string }>(`/api/pos/menu-items/${id}`, {
    method: 'DELETE'
  });
}

export async function createPosOrder(order: Order): Promise<void> {
  await request<{ success: boolean; message: string }>('/api/pos/orders', {
    method: 'POST',
    body: JSON.stringify(order)
  });
}
