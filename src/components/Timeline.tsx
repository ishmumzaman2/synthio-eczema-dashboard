/*
Note by Ishmum Zaman —
Created a reusable Timeline component to render a customer’s chronological journey (calls, SMS, orders, reviews).
Why: The manager requested a detailed per-person view with a journey timeline; this component fulfills that UI need.
Purpose: Presentational only—receives typed events and displays them with icons, timestamps, and optional links/transcripts.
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

export const Timeline: React.FC<{ events: TimelineEvent[] }> = ({ events }) => {
  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-200" />
      <ul className="space-y-4">
        {events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()).map((e) => {
          const { Icon, className } = typeToIcon(e.type);
          const time = new Date(e.timestamp).toLocaleString();
          return (
            <li key={e.id} className="relative pl-12">
              <div className="absolute left-2 top-1.5 bg-white">
                <Icon className={`${className}`} size={18} />
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-gray-800">{e.title}</div>
                  <div className="text-xs text-gray-500">{time}</div>
                </div>
                {e.summary && <div className="text-sm text-gray-600 mt-1">{e.summary}</div>}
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
                    <div className="mt-2 p-2 bg-gray-50 rounded text-sm text-gray-600">{e.transcript}</div>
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
