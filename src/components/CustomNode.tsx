import { Handle, Position } from 'reactflow';

interface NodeData {
  label: string;
  count: number;
  type: 'start' | 'process' | 'action' | 'success' | 'end';
}

interface CustomNodeProps {
  data: NodeData;
}

export const CustomNode = ({ data }: CustomNodeProps) => {
  const getNodeStyle = (type: string) => {
    switch (type) {
      case 'start':
        return 'bg-blue-100 border-2 border-blue-600 text-blue-900';
      case 'process':
        return 'bg-gray-100 border-2 border-gray-500 text-gray-900';
      case 'action':
        return 'bg-green-100 border-2 border-green-600 text-green-900';
      case 'success':
        return 'bg-green-200 border-2 border-green-700 text-green-900';
      case 'end':
        return 'bg-red-100 border-2 border-red-600 text-red-900';
      default:
        return 'bg-white border-2 border-gray-400 text-gray-800';
    }
  };

  return (
    <>
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="w-3 h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="w-3 h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="target"
        position={Position.Right}
        id="right"
        className="w-3 h-3 !bg-gray-400 !border-2 !border-white"
      />
      
      <div className={`rounded-lg p-4 shadow-lg min-w-[200px] max-w-[280px] text-center ${getNodeStyle(data.type)} cursor-pointer hover:shadow-xl transition-shadow`}>
        <div className="font-semibold text-sm mb-2 leading-tight">{data.label}</div>
        <div className="text-xl font-bold">{data.count.toLocaleString()}</div>
      </div>
      
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="w-3 h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Left}
        id="left-source"
        className="w-3 h-3 !bg-gray-400 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right-source"
        className="w-3 h-3 !bg-gray-400 !border-2 !border-white"
      />
    </>
  );
};
