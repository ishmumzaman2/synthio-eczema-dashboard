import { Home, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export const SideBar = () => {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  // Debug logging
  console.log('Current location:', location.pathname);

  return (
    <div className="w-full h-full p-6">
     <img
          src="/assets/newlogo.png"
          alt={"synthioLabs-logo"}
          className={"w-40 h-auto"}
        />
      <ul className="space-y-2 text-sm mt-8">
        <li>
          <Link 
            to="/" 
            className={`flex items-center space-x-2 p-2 transition-colors rounded-md w-full ${
              isActive('/') 
                ? 'bg-blue-100 text-blue-700 border-l-2 border-blue-600' 
                : 'text-gray-500 hover:bg-blue-50 hover:text-blue-600'
            }`}
          >
            <Home size={18}/>
            <span>Dashboard</span>
          </Link>
        </li>
        <li>
          <Link 
            to="/crm" 
            className={`flex items-center space-x-2 p-2 transition-colors rounded-md w-full ${
              isActive('/crm') 
                ? 'bg-blue-100 text-blue-700 border-l-2 border-blue-600' 
                : 'text-gray-500 hover:bg-blue-50 hover:text-blue-600'
            }`}
          >
            <User size={18} />
            <span>CRM</span>
          </Link>
        </li>
      </ul>
    </div>
  )
}