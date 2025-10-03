/*
Note by Ishmum Zaman —
I wanted to work on the frontend first since I'm still learning FASTAPI, so created a small API helper to fetch per-customer timelines from static JSON for now.
Why: Keep fetch logic in one place so components stay simple and we can later swap to FastAPI without UI changes.
Purpose: Provide getCustomerTimeline(id) that returns typed TimelineEvent[] used by the CRM Timeline tab.
*/

import { TimelineEvent } from '../types';
import type { CRMData, FunnelStructure, MetricsData } from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_BASE?.replace(/\/$/, '') || '';

export async function getCustomerTimeline(id: string): Promise<TimelineEvent[]> {
  // Prefer backend API if configured, fall back to static file
  const apiUrl = API_BASE ? `${API_BASE}/api/customers/${id}/timeline` : '';
  const staticUrl = `/data/timeline/${id}.json`;

  const tryFetch = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? (data as TimelineEvent[]) : (data.events as TimelineEvent[]);
  };

  if (apiUrl) {
    try {
      return await tryFetch(apiUrl);
    } catch (_) {
      // fall back
    }
  }
  return await tryFetch(staticUrl);
}

export async function getCustomers(): Promise<CRMData> {
  const apiUrl = API_BASE ? `${API_BASE}/api/customers` : '';
  const staticUrl = `/data/crm.json`;

  const tryFetch = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as CRMData;
  };

  if (apiUrl) {
    try {
      return await tryFetch(apiUrl);
    } catch (_) {
      // fall back to static
    }
  }
  return await tryFetch(staticUrl);
}

export async function getFunnelStructure(): Promise<FunnelStructure> {
  const apiUrl = API_BASE ? `${API_BASE}/api/funnel/structure` : '';
  const staticUrl = `/data/workflow-structure.json`;

  const tryFetch = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as FunnelStructure;
  };

  if (apiUrl) {
    try {
      return await tryFetch(apiUrl);
    } catch (_) {}
  }
  return await tryFetch(staticUrl);
}

export async function getFunnelMetrics(): Promise<MetricsData> {
  const apiUrl = API_BASE ? `${API_BASE}/api/funnel/metrics` : '';
  const staticUrl = `/data/workflow-metrics.json`;

  const tryFetch = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as MetricsData;
  };

  if (apiUrl) {
    try {
      return await tryFetch(apiUrl);
    } catch (_) {}
  }
  return await tryFetch(staticUrl);
}
