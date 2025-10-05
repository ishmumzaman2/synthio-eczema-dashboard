/*
Note by Ishmum Zaman
Created a reusable Timeline component to render a customer's chronological journey (calls, SMS, orders, reviews).
Why: The manager requested a detailed per-person view with a journey timeline; this component fulfills that UI need.
Purpose: Presentational only--receives typed events and displays them with icons, timestamps, and optional links/transcripts.
*/

import React from 'react';
import { TimelineEvent } from '../types';
import { Phone, MessageSquare, Package, Truck, CheckCircle, FileText, Info } from 'lucide-react';

const typeToIcon = (type: TimelineEvent['type']) => {
  switch (type) {
    case 'form_submitted':
      return { Icon: Info, className: 'text-indigo-500' };
    case 'call_incoming':
    case 'call_outgoing':
    case 'ai_screening':
      return { Icon: Phone, className: 'text-blue-500' };
    case 'sms_sent':
    case 'sms_received':
      return { Icon: MessageSquare, className: 'text-green-500' };
    case 'order_placed':
      return { Icon: Package, className: 'text-amber-600' };
    case 'order_fulfilled':
      return { Icon: Package, className: 'text-amber-700' };
    case 'order_delivered':
      return { Icon: Truck, className: 'text-emerald-600' };
    case 'review_captured':
      return { Icon: CheckCircle, className: 'text-emerald-600' };
    case 'webhook_received':
    case 'stage_updated':
    case 'note':
    default:
      return { Icon: FileText, className: 'text-gray-500' };
  }
};

const detailLabels: Record<string, string> = {
  order_name: 'Order',
  order_id: 'Order ID',
  shipment_status: 'Shipment',
  fulfillment_status: 'Fulfillment',
  financial_status: 'Payment',
  updated_at: 'Updated',
  carrier: 'Carrier',
  tracking_number: 'Tracking #',
  tracking_url: 'Tracking link',
  call_duration: 'Call duration',
  call_started_at: 'Call started',
  call_ended_at: 'Call ended',
  call_ended_reason: 'Ended reason',
  message_count: 'Messages',
};

const detailOrder = [
  'order_name',
  'order_id',
  'shipment_status',
  'fulfillment_status',
  'financial_status',
  'carrier',
  'tracking_number',
  'tracking_url',
  'updated_at',
  'call_duration',
  'call_started_at',
  'call_ended_at',
  'call_ended_reason',
  'message_count',
];

const formatDetailLabel = (key: string) => detailLabels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const formatDetailValue = (key: string, value: unknown): React.ReactNode => {
  if (value === null || value === undefined) return null;
  if (key === 'tracking_url' && typeof value === 'string') {
    return (
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800"
      >
        Track package
      </a>
    );
  }
  if (typeof value === 'string' && key.endsWith('_at')) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString();
    }
  }
  if (typeof value === 'string') {
    return value;
  }
  return String(value);
};

const buildDetailsList = (details: Record<string, unknown>) => {
  const entries = Object.entries(details).filter(([, value]) => value !== null && value !== undefined && value !== '');
  const used = new Set<string>();
  const ordered: Array<[string, unknown]> = [];

  detailOrder.forEach((key) => {
    const match = entries.find(([entryKey]) => entryKey === key);
    if (match) {
      ordered.push(match);
      used.add(key);
    }
  });

  entries.forEach(([key, value]) => {
    if (!used.has(key)) {
      ordered.push([key, value]);
    }
  });

  return ordered;
};

export const Timeline: React.FC<{ events: TimelineEvent[] }> = ({ events }) => {
  const sortedEvents = [...events].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-200" />
      <ul className="space-y-4">
        {sortedEvents.map((e) => {
          const { Icon, className } = typeToIcon(e.type);
          const time = new Date(e.timestamp).toLocaleString();
          const detailEntries = e.details ? buildDetailsList(e.details) : [];

          return (
            <li key={e.id} className="relative pl-12">
              <div className="absolute left-2 top-1.5 bg-white">
                <Icon className={`${className}`} size={18} />
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-medium text-gray-800">{e.title}</div>
                  <div className="text-xs text-gray-500 whitespace-nowrap">{time}</div>
                </div>
                {e.summary && <div className="text-sm text-gray-600 mt-1">{e.summary}</div>}
                {detailEntries.length > 0 && (
                  <dl className="mt-2 grid grid-cols-1 gap-y-1 gap-x-4 text-sm text-gray-600 sm:grid-cols-2">
                    {detailEntries.map(([key, value]) => {
                      const formattedValue = formatDetailValue(key, value);
                      if (!formattedValue) return null;
                      return (
                        <div key={key} className="flex flex-col">
                          <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{formatDetailLabel(key)}</dt>
                          <dd className="text-sm text-gray-700">{formattedValue}</dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
                {e.recording_url && (
                  <a
                    href={e.recording_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm mt-2 inline-block"
                  >
                    Play recording
                  </a>
                )}
                {e.transcript && (
                  <details className="mt-2">
                    <summary className="text-sm font-medium text-gray-700 cursor-pointer">View transcript</summary>
                    <div className="mt-2 p-2 bg-gray-50 rounded text-sm text-gray-600 whitespace-pre-wrap">{e.transcript}</div>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default Timeline;
