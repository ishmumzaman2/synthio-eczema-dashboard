/*
Note by Ishmum Zaman —
Modified the CRM to add a Timeline tab, preload timeline data for the selected customer, and support deep linking (/crm/:id).
Why: Fulfill the “detailed view for each person and their journey timeline” requirement without needing the backend yet. Some parts are done with help of codex.
Purpose: Users can pick a customer from the table, view Overview/Calls, and see a unified timeline sourced from static JSON for now.
*/

import { useEffect, useState } from 'react';
import { Eye, Phone, MessageSquare, X, Search } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

// Timeline imports: presentational component, fetch helper, and event type.
// Timeline.tsx only renders what it receives; all data fetching happens here in CRM.
import Timeline from './Timeline';
import { getCustomerTimeline, getCustomers } from '../services/api';
import type { TimelineEvent } from '../types';

// Simple markdown renderer component
const MarkdownRenderer = ({ content }: { content: string }) => {
  const renderMarkdown = (text: string) => {
    return text
      .replace(/## (.*$)/gim, '<h2 class="text-lg font-semibold text-gray-800 mb-3 mt-4">$1</h2>')
      .replace(/### (.*$)/gim, '<h3 class="text-md font-medium text-gray-700 mb-2 mt-3">$1</h3>')
      .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-semibold text-gray-800">$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em class="italic">$1</em>')
      .replace(/- (.*$)/gim, '<li class="ml-4 mb-1">$1</li>')
      .replace(/\n/gim, '<br />')
      .replace(/(<li.*<\/li>)/gim, '<ul class="list-disc list-inside space-y-1 mb-3">$1</ul>')
      .replace(/<\/li><br \/><li/gim, '</li><li');
  };

  return (
    <div 
      className="prose prose-sm max-w-none text-gray-700"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
    />
  );
};

interface Customer {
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
    overall: {
      title: string;
      call_summary: {
        title: string;
        markdown_content: string;
      };
    };
    internal: {
      title: string;
      conversations_summary: Array<{
        date: string;
        summary: string;
        type: string;
        recording_url?: string;
      }>;
      reviews_obtained: Array<{
        date: string;
        review_text: string;
      }>;
      call_recordings: Array<{
        title: string;
        description: string;
        recording_url: string;
        transcript: string;
        summary: string;
      }>;
    };
  };
}

interface CRMData {
  customers: Customer[];
}

export const CRM = () => {
  const navigate = useNavigate();
  const { id: routeCustomerId } = useParams<{ id: string }>();
  const [data, setData] = useState<CRMData | null>(null);
  const [loading, setLoading] = useState(true);
  // Which customer is selected in the list; null means details panel is closed
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  // Active details tab: Overview (summary), Calls (legacy lists), or Timeline (unified event feed)
  const [activeTab, setActiveTab] = useState<'overview' | 'calls' | 'timeline'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [page, setPage] = useState<number>(1);
  const perPage = 50;

  // Timeline UI state for the selected customer
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[] | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const crmData = await getCustomers();
        console.log('CRM data loaded:', crmData);
        setData(crmData);
      } catch (error) {
        console.error('Error loading CRM data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // If route has /crm/:id, auto-select that customer once data is loaded
  useEffect(() => {
    if (!data || !routeCustomerId) return;
    const match = data.customers.find(c => c.id === routeCustomerId);
    if (match) {
      setSelectedCustomer(match);
    }
  }, [data, routeCustomerId]);

  // When a customer is picked from the list, reset to the Overview tab
  // and asynchronously fetch that customer's timeline from a static JSON file
  // located at /public/data/timeline/{id}.json via getCustomerTimeline(id).
  // Later, this helper will call the FastAPI endpoint with the same shape.
  useEffect(() => {
    if (selectedCustomer) {
      setActiveTab('overview');
      setTimelineLoading(true);
      setTimelineError(null);
      getCustomerTimeline(selectedCustomer.id)
        .then((events) => setTimelineEvents(events))
        .catch((e) => {
          console.error('Error loading timeline:', e);
          setTimelineEvents(null);
          // A missing file (404) is normal for now if we don't have a sample timeline
          setTimelineError('No timeline available yet');
        })
        .finally(() => setTimelineLoading(false));
    }
  }, [selectedCustomer]);

  // Reset to first page when filters/search or data change to keep pagination consistent
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, data]);

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'review pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'screening failed':
        return 'bg-red-100 text-red-800';
      case 'eligible':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getScreeningColor = (result: string) => {
    switch (result.toLowerCase()) {
      case 'eligible':
        return 'bg-green-100 text-green-800';
      case 'not eligible':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="p-8 w-full h-full flex items-center justify-center">
        <div className="text-gray-500">Loading CRM data...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 w-full h-full flex items-center justify-center">
        <div className="text-red-500">Error loading CRM data</div>
      </div>
    );
  }

  const uniqueStatuses = Array.from(new Set(data.customers.map(c => c.current_status.value)));
  const filteredCustomers = data.customers.filter((customer) => {
    const matchesStatus = statusFilter === 'All' || customer.current_status.value.toLowerCase() === statusFilter.toLowerCase();
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      query === '' ||
      customer.name.toLowerCase().includes(query) ||
      customer.id.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  const total = filteredCustomers.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const startIndex = (page - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, total);
  const visibleCustomers = filteredCustomers.slice(startIndex, endIndex);

  return (
    <div className="w-full h-full bg-gray-50 overflow-y-auto">
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Customer Relationship Management</h1>
          <p className="text-gray-600 text-md opacity-80">Manage customer interactions and track engagement</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-500">Total Customers</h3>
            <p className="text-2xl font-bold text-gray-900">{data.customers.length}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-500">Eligible Customers</h3>
            <p className="text-2xl font-bold text-green-600">
              {data.customers.filter(c => c.screening_result.value === 'Eligible').length}
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-500">Reviews Obtained</h3>
            <p className="text-2xl font-bold text-blue-600">
              {data.customers.reduce((acc, c) => acc + c.tabs.internal.reviews_obtained.length, 0)}
            </p>
          </div>
        </div>


        {/* Filter Bar */}
        <div className=" py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-gray-100">
          <div className="relative w-full md:w-96">
            {/* Search icon */}
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            {/* Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or ID"
              className="w-full pl-9 pr-9 py-2 border border-gray-300 rounded-lg text-sm outline-none hover:border-blue-500 focus:border-blue-500 transition-colors"
            />

            {/* Clear icon */}
            {searchQuery && (
              <X
                size={16}
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer hover:text-gray-600"
              />
            )}
          </div>

          {/* Status filters */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter('All')}
              className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${statusFilter === 'All'
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                }`}
            >
              All
            </button>
            {uniqueStatuses.map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${statusFilter.toLowerCase() === status.toLowerCase()
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
        {/* Filters + Customer Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Screening Result
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Contacted
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Current Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {visibleCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{customer.name}</div>
                        <div className="text-sm text-gray-500">{customer.id}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getScreeningColor(customer.screening_result.value)}`}>
                        {customer.screening_result.value}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(customer.last_contacted.timestamp)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(customer.current_status.value)}`}>
                        {customer.current_status.value}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button
                        onClick={() => { setSelectedCustomer(customer); navigate(`/crm/${customer.id}`); }}
                        className="inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                      >
                        <Eye className="mr-1" size={14} />
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Pagination Controls */}
            <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
              <div>
                Showing <span className="font-medium">{total === 0 ? 0 : startIndex + 1}</span>–<span className="font-medium">{endIndex}</span> of <span className="font-medium">{total}</span>
              </div>
              <div className="space-x-2">
                <button
                  className={`px-3 py-1 rounded border ${page === 1 ? 'text-gray-400 border-gray-200 cursor-not-allowed' : 'text-gray-700 border-gray-300 hover:bg-gray-50'}`}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </button>
                <span className="mx-1">Page {page} of {totalPages}</span>
                <button
                  className={`px-3 py-1 rounded border ${page >= totalPages ? 'text-gray-400 border-gray-200 cursor-not-allowed' : 'text-gray-700 border-gray-300 hover:bg-gray-50'}`}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Details Dialog */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800">
                Customer Details
              </h2>
              <div className='flex items-center space-x-4'>
                {/* options */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === 'overview'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    {selectedCustomer.tabs.overall.title}
                  </button>
                  <button
                    onClick={() => setActiveTab('calls')}
                    className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === 'calls'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    {selectedCustomer.tabs.internal.title}
                  </button>
                  {/* New Timeline tab: unified, chronological event feed */}
                  <button
                    onClick={() => setActiveTab('timeline')}
                    className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === 'timeline'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    Timeline
                  </button>
                </div>
                {/* close */}
                <button
                  onClick={() => { setSelectedCustomer(null); navigate('/crm'); }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <div className="px-6 py-4 space-y-6">

              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Customer Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h3 className="font-medium text-gray-800 mb-2">Customer Information</h3>
                      <div className="space-y-2 text-sm">
                        <div><span className="font-medium">Name:</span> {selectedCustomer.name}</div>
                        <div>
                          <span className="font-medium">Screening Result:</span>{' '}
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getScreeningColor(selectedCustomer.screening_result.value)}`}>
                            {selectedCustomer.screening_result.value}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium">Current Status:</span>{' '}
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedCustomer.current_status.value)}`}>
                            {selectedCustomer.current_status.value}
                          </span>
                        </div>
                        <div><span className="font-medium">Last Contacted:</span> {formatDate(selectedCustomer.last_contacted.timestamp)}</div>
                      </div>
                    </div>
                  </div>

                   {/* Reviews */}
                  {selectedCustomer.tabs.internal.reviews_obtained.length > 0 && (
                    <div>
                      <h3 className="font-medium text-gray-800 mb-3">Reviews Obtained</h3>
                      <div className="space-y-3">
                        {selectedCustomer.tabs.internal.reviews_obtained.map((review, index) => (
                          <div key={index} className="bg-green-50 border border-green-200 rounded-lg p-3">
                            <div className="text-sm text-gray-500 mb-1">{review.date}</div>
                            <p className="text-sm text-gray-700">"{review.review_text}"</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Call Summary */}
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="font-medium text-gray-800 mb-3">{selectedCustomer.tabs.overall.call_summary.title}</h3>
                    <MarkdownRenderer content={selectedCustomer.tabs.overall.call_summary.markdown_content} />
                  </div>
                </div>
              )}

              {activeTab === 'calls' && (
                <div className="space-y-6">

                   {/* Conversations Summary */}
                  <div>
                    <h3 className="font-medium text-gray-800 mb-3">Conversation History</h3>
                    <div className="space-y-3">
                      {selectedCustomer.tabs.internal.conversations_summary.map((conversation, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              {conversation.type === 'call' ? (
                                <Phone size={16} className="text-blue-500" />
                              ) : (
                                <MessageSquare size={16} className="text-green-500" />
                              )}
                              <span className="font-medium text-sm">{conversation.type.toUpperCase()}</span>
                            </div>
                            <span className="text-sm text-gray-500">{conversation.date}</span>
                          </div>
                          <p className="text-sm text-gray-700">{conversation.summary}</p>
                          {conversation.recording_url && (
                            <a
                              href={conversation.recording_url}
                              className="text-blue-600 hover:text-blue-800 text-sm mt-2 inline-block"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Listen to recording →
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                 

                  {/* Call Recordings */}
                  <div>
                    <h3 className="font-medium text-gray-800 mb-3">Call Recordings</h3>
                    <div className="space-y-3">
                      {selectedCustomer.tabs.internal.call_recordings.map((recording, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-gray-800">{recording.title}</h4>
                            <a
                              href={recording.recording_url}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Play Recording
                            </a>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{recording.description}</p>
                          <div className="bg-gray-50 p-3 rounded text-sm">
                            <div className="font-medium text-gray-700 mb-1">Summary:</div>
                            <p className="text-gray-600">{recording.summary}</p>
                          </div>
                          <details className="mt-3">
                            <summary className="text-sm font-medium text-gray-700 cursor-pointer hover:text-gray-900">
                              View Transcript
                            </summary>
                            <div className="mt-2 p-3 bg-gray-50 rounded text-sm text-gray-600">
                              {recording.transcript}
                            </div>
                          </details>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {activeTab === 'timeline' && (
                <div>
                  {/* 4 simple states: loading, error, has events, empty */}
                  {timelineLoading && (
                    <div className="text-sm text-gray-500">Loading timeline…</div>
                  )}
                  {!timelineLoading && timelineError && (
                    <div className="text-sm text-gray-500">{timelineError}</div>
                  )}
                  {!timelineLoading && !timelineError && timelineEvents && timelineEvents.length > 0 && (
                    <Timeline events={timelineEvents} />
                  )}
                  {!timelineLoading && !timelineError && (!timelineEvents || timelineEvents.length === 0) && (
                    <div className="text-sm text-gray-500">No timeline events to display.</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
