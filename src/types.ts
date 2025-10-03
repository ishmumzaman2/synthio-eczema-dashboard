//Ishmum Zaman

/*
Note by Ishmum Zaman —
Created this shared TypeScript types module to centralize data shapes (funnel, metrics, CRM, timeline). Initially chatgpt's idea, I wrote 
some main parts and then told chatgpt to replicate as needed. 
Why: Provide strong typing, editor autocomplete, and a stable contract between components and the future backend.
Purpose: Reduce bugs and simplify refactors by having one source of truth for interfaces the UI and API layer rely on.
*/

export type NodeType = 'start' | 'process' | 'action' | 'success' | 'end';

export interface PositionXY {
  x: number;
  y: number;
}

export interface FunnelNodeStyle {
  shape?: string;
  color?: string;
}

export interface FunnelNode {
  id: string;
  label: string;
  description: string;
  type: NodeType;
  category: string;
  position: PositionXY;
  style?: FunnelNodeStyle;
}

export interface FunnelConnectionStyle {
  color?: string;
  weight?: string;
  dash?: string;
}

export interface FunnelConnection {
  id: string;
  from: string;
  to: string;
  label?: string;
  conditions?: string[];
  style?: FunnelConnectionStyle;
}

export interface FunnelMetadata {
  version: string;
  title: string;
  description: string;
  lastUpdated: string;
}

export interface FunnelStructure {
  metadata: FunnelMetadata;
  workflow: {
    nodes: FunnelNode[];
    connections: FunnelConnection[];
  };
  analytics?: {
    keyMetrics?: any;
    dropoffPoints?: any[];
    categories?: any;
  };
}

export interface FilterOption {
  id: string;
  label: string;
}

export type MetricFormat = 'number' | 'percentage' | 'currency';

export interface MetricCardItem {
  label: string;
  node_id: string;
  format: MetricFormat;
}

export interface MetricCard {
  id: string;
  title: string;
  metrics: MetricCardItem[];
}

export interface MetricsData {
  timestamp: string;
  filters: FilterOption[];
  card_metrics: MetricCard[];
  data: {
    [range: string]: {
      [nodeId: string]: number;
    };
  };
  computed_metrics?: {
    conversion_rates?: {
      [range: string]: {
        [metric: string]: number;
      };
    };
  };
}

export interface CustomNodeData {
  label: string;
  count: number;
  type: NodeType;
}

export interface CRMCustomerTabOverview {
  title: string;
  call_summary: {
    title: string;
    markdown_content: string;
  };
}

export interface CRMConversationSummary {
  date: string;
  summary: string;
  type: string;
  recording_url?: string;
}

export interface CRMReviewObtained {
  date: string;
  review_text: string;
}

export interface CRMCallRecording {
  title: string;
  description: string;
  recording_url: string;
  transcript: string;
  summary: string;
}

export interface CRMCustomerTabInternal {
  title: string;
  conversations_summary: CRMConversationSummary[];
  reviews_obtained: CRMReviewObtained[];
  call_recordings: CRMCallRecording[];
}

export interface CRMCustomer {
  id: string;
  name: string;
  screening_result: {
    label: string;
    value: string;
  };
  last_contacted: {
    label: string;
    timestamp: string;
  };
  current_status: {
    label: string;
    value: string;
  };
  tabs: {
    overall: CRMCustomerTabOverview;
    internal: CRMCustomerTabInternal;
  };
}

export interface CRMData {
  customers: CRMCustomer[];
}

export type TimelineEventType =
  | 'form_submitted'
  | 'call_incoming'
  | 'call_outgoing'
  | 'ai_screening'
  | 'webhook_received'
  | 'sms_sent'
  | 'sms_received'
  | 'order_placed'
  | 'order_fulfilled'
  | 'order_delivered'
  | 'review_captured'
  | 'stage_updated'
  | 'note';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  timestamp: string;
  title: string;
  summary?: string;
  details?: Record<string, any>;
  recording_url?: string;
  transcript?: string;
  direction?: 'inbound' | 'outbound';
}
