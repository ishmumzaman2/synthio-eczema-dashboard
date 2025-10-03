import { useEffect, useState, useMemo, useCallback } from 'react';
import { ChevronDown, X } from 'lucide-react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection
} from 'reactflow';
import 'reactflow/dist/style.css';
import { CustomNode } from './CustomNode';
import { getFunnelStructure, getFunnelMetrics } from '../services/api';

interface WorkflowNode {
  id: string;
  label: string;
  description: string;
  type: 'start' | 'process' | 'action' | 'success' | 'end';
  category: string;
  position: { x: number; y: number };
  style?: {
    shape?: string;
    color?: string;
  };
}

interface WorkflowConnection {
  id: string;
  from: string;
  to: string;
  label?: string;
  conditions?: string[];
  style?: {
    color?: string;
    weight?: string;
    dash?: string;
  };
}

interface Filter {
  id: string;
  label: string;
}

interface WorkflowStructure {
  metadata: {
    version: string;
    title: string;
    description: string;
    lastUpdated: string;
  };
  workflow: {
    nodes: WorkflowNode[];
    connections: WorkflowConnection[];
  };
  analytics?: {
    keyMetrics?: any;
    dropoffPoints?: any[];
    categories?: any;
  };
}

interface CardMetric {
  label: string;
  node_id: string;
  format: 'number' | 'percentage' | 'currency';
}

interface CardMetrics {
  id: string;
  title: string;
  metrics: CardMetric[];
}

interface MetricsData {
  timestamp: string;
  filters: Filter[];
  card_metrics: CardMetrics[];
  data: {
    [key: string]: {
      [nodeId: string]: number;
    };
  };
  computed_metrics?: {
    conversion_rates?: {
      [key: string]: {
        [metric: string]: number;
      };
    };
  };
}

const nodeTypes = {
  custom: CustomNode,
};

export const Dashboard = () => {
  const [workflowStructure, setWorkflowStructure] = useState<WorkflowStructure | null>(null);
  const [metricsData, setMetricsData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<string>('overall');
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isOpen, setIsOpen] = useState(false);

  const tableHeaderClass = "text-left py-3 px-4 font-medium text-gray-700";
  const tableCellClass = "py-3 px-4 text-gray-700";
  const tableRowClass = "border-b border-gray-100 hover:bg-gray-50";

  const getRateClass = (rate: any) => {
    if (rate >= 80) return "bg-green-100 text-green-800";
    if (rate >= 60) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load workflow structure and metrics (API if available, else static)
        const structure = await getFunnelStructure();
        setWorkflowStructure(structure);

        // Load dynamic metrics data from backend
        // TODO: Replace this with actual API call to backend
        // Example: const metricsResponse = await fetch('/api/workflow-metrics');
        const metrics = await getFunnelMetrics();
        setMetricsData(metrics);

      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Create nodes and edges for React Flow
  const { flowNodes, flowEdges } = useMemo(() => {
    if (!workflowStructure || !metricsData) return { flowNodes: [], flowEdges: [] };

    const currentMetrics = metricsData.data[selectedFilter];
    if (!currentMetrics) return { flowNodes: [], flowEdges: [] };

    // Create nodes using workflow definition + current metrics
    const flowNodes: Node[] = workflowStructure.workflow.nodes.map((workflowNode) => ({
      id: workflowNode.id,
      type: 'custom',
      position: workflowNode.position,
      data: {
        label: workflowNode.label,
        count: currentMetrics[workflowNode.id] || 0,
        type: workflowNode.type,
        description: workflowNode.description,
        category: workflowNode.category
      }
    }));

    // Create edges using workflow connections with enhanced styling
    const flowEdges: Edge[] = workflowStructure.workflow.connections.map((connection, index) => ({
      id: connection.id || `e${index}`,
      source: connection.from,
      target: connection.to,
      type: 'smoothstep',
      animated: true,
      label: connection.label,
      style: {
        stroke: connection.style?.color || '#3b82f6',
        strokeWidth: connection.style?.weight === 'bold' ? 3 : 2,
        strokeDasharray: connection.style?.dash === 'dashed' ? '8 8' : undefined
      },
      sourceHandle: 'bottom',
      targetHandle: 'top'
    }));

    return { flowNodes, flowEdges };
  }, [workflowStructure, metricsData, selectedFilter]);

  // Update nodes and edges when data changes
  useEffect(() => {
    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [flowNodes, flowEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
    setIsSidebarOpen(true);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isDropdownOpen) {
        const target = event.target as Element;
        if (!target.closest('.dropdown-container')) {
          setIsDropdownOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  const calculateConversionRate = (current: number, previous: number) => {
    return previous > 0 ? ((current / previous) * 100).toFixed(1) : '0.0';
  };

  const getFilterDisplayName = (filterId: string) => {
    const filter = metricsData?.filters.find(f => f.id === filterId);
    return filter?.label || filterId;
  };

  const getNodeStyle = (type: string) => {
    switch (type) {
      case 'start':
        return 'bg-blue-100 border border-opacity-30 border-blue-600 ';
      case 'process':
        return 'bg-gray-100 border border-opacity-30 border-gray-500 ';
      case 'action':
        return 'bg-green-100 border border-opacity-30 border-green-600 ';
      case 'success':
        return 'bg-green-100 border border-opacity-30 border-green-300 ';
      case 'end':
        return 'bg-red-100 border border-opacity-30 border-red-600 ';
      default:
        return 'bg-white border border-opacity-30 border-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  if (!workflowStructure || !metricsData) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-red-500">Error loading dashboard data</div>
      </div>
    );
  }

  const currentMetrics = metricsData.data[selectedFilter];

  return (
    <div className="w-full h-full bg-gray-50 overflow-y-auto">
      <div className="p-8 max-w-7xl mx-auto">
        {/* Header with Title and Filter Dropdown */}
        <div className="mb-8 flex items-start justify-end mx-auto">
          {/* Filter Dropdown */}
          <div className="relative dropdown-container !text-gray-600 w-48">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center justify-between px-4 py-2 w-full bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:border-blue-100"
            >
              <span>{getFilterDisplayName(selectedFilter)}</span>
              <ChevronDown
                size={16}
                className={`transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-full bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                <div className="py-1">
                  {metricsData.filters.map((filter) => (
                    <button
                      key={filter.id}
                      onClick={() => {
                        setSelectedFilter(filter.id);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${selectedFilter === filter.id
                        ? 'bg-blue-50 text-blue-600 font-medium'
                        : 'text-gray-700'
                        }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>


        {/* Dynamic Metrics Cards */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          {metricsData.card_metrics.map((card) => (
            <div 
              key={card.id}
              className="border border-gray-200 bg-white rounded-lg p-6 shadow-sm hover:border-blue-300 transition-colors duration-300 hover:shadow-md"
            >
              <h2 className="text-lg font-semibold mb-2">{card.title}</h2>
              <hr className="mb-4" />
              {card.metrics.map((metric, index) => (
                <div 
                  key={metric.node_id}
                  className={`flex justify-between ${index < card.metrics.length - 1 ? 'mb-3' : ''}`}
                >
                  <span className="text-gray-600">{metric.label}:</span>
                  <span className="text-lg font-bold">
                    {currentMetrics[metric.node_id]?.toLocaleString() || 0}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>


        {/* React Flow Flowchart */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden border-gray-200 mb-8">
          <div className="h-[2200px] relative overflow-hidden">
            <ReactFlow
              nodes={nodes}
              edges={edges.map(edge => ({ ...edge, label: undefined }))}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              nodeTypes={nodeTypes}
              defaultViewport={{ x: 0, y: 0, zoom: 1 }}
              minZoom={1}
              maxZoom={1}
              attributionPosition="bottom-left"
              className="bg-white"
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable={false}
              zoomOnScroll={false}
              zoomOnPinch={false}
              zoomOnDoubleClick={false}
              panOnDrag={false}
              panOnScroll={false}
              preventScrolling={false}
            >
              <Background color="#e5e7eb" gap={20} />

              {/* Title positioned above the flowchart */}
              <div
                style={{
                  position: 'absolute',
                  top: '20px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 10,
                  backgroundColor: 'white',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  fontSize: '18px',
                  fontWeight: 'bold',
                  color: '#4B5563'
                }}
              >
                {workflowStructure.metadata?.title || 'AI Customer Engagement Workflow'}
              </div>
            </ReactFlow>
          </div>
        </div>

        {/* Conversion Analysis Table */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          {/* Collapsible Header */}
          <div
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setIsOpen(!isOpen)}
          >
            <h2 className="text-xl font-semibold text-gray-800">Conversion Analysis</h2>
            {isOpen ? (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </div>

          {isOpen && (
            <>
              {/* Table */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className={tableHeaderClass}>Stage</th>
                      <th className={tableHeaderClass}>Count</th>
                      <th className={tableHeaderClass}>Conversion Rate</th>
                      <th className={tableHeaderClass}>Drop-off</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workflowStructure.workflow.nodes.map((workflowNode, index) => {
                      const currentCount = currentMetrics[workflowNode.id] || 0;
                      const previousNode = index > 0 ? workflowStructure.workflow.nodes[index - 1] : null;
                      const previousCount = previousNode ? (currentMetrics[previousNode.id] || 0) : 0;
                      const conversionRate = previousCount > 0
                        ? calculateConversionRate(currentCount, previousCount)
                        : "100.0";
                      const dropOff = previousCount > 0 ? previousCount - currentCount : 0;

                      return (
                        <tr key={workflowNode.id} className={tableRowClass}>
                          <td className="py-3 px-4 font-medium text-gray-800">{workflowNode.label}</td>
                          <td className={tableCellClass}>{currentCount.toLocaleString()}</td>
                          <td className={tableCellClass}>
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRateClass(parseFloat(conversionRate))}`}
                            >
                              {conversionRate}%
                            </span>
                          </td>
                          <td className={tableCellClass}>
                            {index > 0 ? dropOff.toLocaleString() : "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

             
            </>
          )}
        </div>

         {/* Overall Performance */}
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-medium text-blue-900 mb-2">Overall Performance</h3>
                <p className="text-sm text-blue-700">
                  Total conversion rate from reach to subscriptions:{" "}
                  <span className="font-bold">
                    {calculateConversionRate(
                      currentMetrics["subscribing"] || 0,
                      currentMetrics["intake_form"] || 0
                    )}
                    %
                  </span>{" "}
                  ({(currentMetrics["subscribing"] || 0)} out of{" "}
                  {(currentMetrics["intake_form"] || 0)} customers)
                </p>
              </div>

        {/* Node Details Sidebar */}
        {isSidebarOpen && selectedNode && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-end z-50">
            <div className="bg-white w-96 h-full shadow-xl overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-800">Node Details</h3>
                  <button
                    onClick={() => setIsSidebarOpen(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Label</h4>
                    <p className="text-gray-600">{selectedNode.data.label}</p>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Count</h4>
                    <p className="text-2xl font-bold text-gray-800">{selectedNode.data.count.toLocaleString()}</p>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Type</h4>
                    <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full ${getNodeStyle(selectedNode.data.type)}`}>
                      {selectedNode.data.type}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-700 mb-2">Description</h4>
                    <p className="text-gray-600 text-sm">
                      This step represents {selectedNode.data.label.toLowerCase()} in the customer journey process.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
