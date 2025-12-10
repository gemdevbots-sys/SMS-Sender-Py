import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useHeadquarter } from '../context/HeadquarterContext';
import { LayoutDashboard, Users, MessageSquare, History, LogOut, Plus, Trash2, Settings, Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { Transition } from '@headlessui/react';

export const Layout = () => {
  const { user, logout } = useAuth();
  const { headquarters, selectedHqId, setSelectedHqId, addHeadquarter, removeHeadquarter } = useHeadquarter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleAddHq = async () => {
    const name = prompt("Введите название штаба:");
    if (name) await addHeadquarter(name);
  };

  const handleDeleteHq = async (e, id) => {
      e.stopPropagation();
      if(window.confirm("Вы уверены? Это удалит всех участников и историю.")) {
          await removeHeadquarter(id);
      }
  }

  const SidebarContent = () => (
      <>
        <div className="p-4 border-b flex items-center justify-between">
            <h1 className="text-xl font-bold text-blue-600">АСУ-Оповещение</h1>
            <button className="md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
                <X size={24}/>
            </button>
        </div>

        <div className="p-4 border-b">
            <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-gray-500 uppercase">Штабы</span>
                <button onClick={handleAddHq} className="text-blue-500 hover:bg-blue-50 p-1 rounded">
                    <Plus size={16} />
                </button>
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
                {headquarters.map(hq => (
                    <div
                        key={hq.id}
                        onClick={() => { setSelectedHqId(hq.id); setIsMobileMenuOpen(false); }}
                        className={clsx(
                            "flex items-center justify-between px-3 py-2 rounded cursor-pointer text-sm",
                            selectedHqId === hq.id ? "bg-blue-50 text-blue-700" : "hover:bg-gray-50 text-gray-700"
                        )}
                    >
                        <span className="truncate">{hq.name}</span>
                        {selectedHqId === hq.id && (
                             <button onClick={(e) => handleDeleteHq(e, hq.id)} className="text-red-400 hover:text-red-600">
                                <Trash2 size={12}/>
                             </button>
                        )}
                    </div>
                ))}
                {headquarters.length === 0 && <p className="text-sm text-gray-400 italic">Нет штабов</p>}
            </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <NavLink to="/" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => clsx("flex items-center space-x-3 px-3 py-2 rounded transition", isActive ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100")}>
            <LayoutDashboard size={20} />
            <span>Главная</span>
          </NavLink>
          <NavLink to="/participants" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => clsx("flex items-center space-x-3 px-3 py-2 rounded transition", isActive ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100")}>
            <Users size={20} />
            <span>Участники</span>
          </NavLink>
          <NavLink to="/logs" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => clsx("flex items-center space-x-3 px-3 py-2 rounded transition", isActive ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100")}>
            <History size={20} />
            <span>Журнал</span>
          </NavLink>
          <NavLink to="/settings" onClick={() => setIsMobileMenuOpen(false)} className={({isActive}) => clsx("flex items-center space-x-3 px-3 py-2 rounded transition", isActive ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100")}>
            <Settings size={20} />
            <span>Настройки</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t bg-gray-50">
          <div className="flex items-center space-x-3 mb-3">
             <div className="w-8 h-8 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold">
                 {user?.full_name ? user.full_name[0] : user?.email[0]}
             </div>
             <div className="overflow-hidden">
                 <p className="text-sm font-medium text-gray-900 truncate">{user?.full_name || 'Оператор'}</p>
                 <p className="text-xs text-gray-500 truncate">{user?.email}</p>
             </div>
          </div>
          <button onClick={logout} className="flex items-center space-x-2 text-gray-600 hover:text-red-600 w-full px-2 py-1 text-sm">
             <LogOut size={16} />
             <span>Выйти</span>
          </button>
        </div>
      </>
  );

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full bg-white shadow z-20 p-4 flex justify-between items-center">
          <h1 className="text-lg font-bold text-blue-600">АСУ-Оповещение</h1>
          <button onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={24} />
          </button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-white shadow-md flex-col z-10">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar (Drawer) */}
      <Transition
        show={isMobileMenuOpen}
        enter="transition-opacity duration-300"
        enterFrom="opacity-0"
        enterTo="opacity-100"
        leave="transition-opacity duration-300"
        leaveFrom="opacity-100"
        leaveTo="opacity-0"
        className="fixed inset-0 z-40 flex md:hidden"
      >
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="relative bg-white w-64 h-full flex flex-col shadow-xl">
              <SidebarContent />
          </div>
      </Transition>

      <main className="flex-1 overflow-auto pt-16 md:pt-0">
        <header className="hidden md:block bg-white shadow-sm p-4 sticky top-0 z-10">
             <h2 className="text-xl font-semibold text-gray-800">
                 {headquarters.find(h => h.id === selectedHqId)?.name || 'Дашборд'}
             </h2>
        </header>
        {/* Mobile Header Title */}
        <header className="md:hidden bg-gray-50 p-4 sticky top-0 z-9">
             <h2 className="text-lg font-semibold text-gray-800">
                 {headquarters.find(h => h.id === selectedHqId)?.name || 'Дашборд'}
             </h2>
        </header>

        <div className="p-4 md:p-6">
            <Outlet />
        </div>
      </main>
    </div>
  );
};
