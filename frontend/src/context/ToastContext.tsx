import React, { createContext, useContext, useState } from 'react';
import { Transition } from '@headlessui/react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import clsx from 'clsx';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 5000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 space-y-2">
        {toasts.map((toast) => (
          <Transition
            key={toast.id}
            show={true}
            enter="transform ease-out duration-300 transition"
            enterFrom="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
            enterTo="translate-y-0 opacity-100 sm:translate-x-0"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className={clsx(
                "flex items-center w-full max-w-sm overflow-hidden bg-white rounded-lg shadow-md border-l-4",
                toast.type === 'success' ? "border-green-500" :
                toast.type === 'error' ? "border-red-500" : "border-blue-500"
            )}>
               <div className="p-3">
                   {toast.type === 'success' && <CheckCircle className="text-green-500" size={20} />}
                   {toast.type === 'error' && <AlertCircle className="text-red-500" size={20} />}
                   {toast.type === 'info' && <Info className="text-blue-500" size={20} />}
               </div>
               <div className="w-0 flex-1 p-2">
                  <p className="text-sm font-medium text-gray-900">{toast.message}</p>
               </div>
               <div className="p-2">
                  <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-gray-600">
                      <X size={16} />
                  </button>
               </div>
            </div>
          </Transition>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
