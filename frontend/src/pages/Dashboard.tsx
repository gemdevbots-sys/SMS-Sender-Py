import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../context/AuthContext';
import { useHeadquarter } from '../context/HeadquarterContext';
import { useToast } from '../context/ToastContext';
import { Send, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { Dialog } from '@headlessui/react';
import clsx from 'clsx';

export const Dashboard = () => {
    const { selectedHqId, selectedHq } = useHeadquarter();
    const { addToast } = useToast();
    const [stats, setStats] = useState({ total: 0, sent: 0, delivered: 0, failed: 0 });
    const [recentLogs, setRecentLogs] = useState([]);
    const [balance, setBalance] = useState("Loading...");

    // SMS Modal
    const [isSmsOpen, setIsSmsOpen] = useState(false);
    const [messageText, setMessageText] = useState('');
    const [templates, setTemplates] = useState([]);
    const [isSending, setIsSending] = useState(false);

    useEffect(() => {
        if (selectedHqId) {
            fetchStats();
            fetchLogs();
            fetchTemplates();
        }
        fetchBalance();
    }, [selectedHqId]);

    const fetchStats = async () => {
        try {
            const res = await axios.get(`${API_URL}/headquarters/${selectedHqId}/participants`);
            const parts = res.data;
            setStats({
                total: parts.length,
                sent: parts.filter(p => p.last_sms_status === 'sent').length,
                delivered: parts.filter(p => p.last_sms_status === 'delivered').length,
                failed: parts.filter(p => p.last_sms_status === 'failed').length
            });
        } catch (e) { console.error(e); }
    };

    const fetchLogs = async () => {
        try {
            const res = await axios.get(`${API_URL}/sms/logs?headquarter_id=${selectedHqId}&limit=5`);
            setRecentLogs(res.data);
        } catch (e) { console.error(e); }
    };

    const fetchTemplates = async () => {
        try {
            const res = await axios.get(`${API_URL}/headquarters/${selectedHqId}/templates`);
            setTemplates(res.data);
        } catch (e) { console.error(e); }
    };

    const fetchBalance = async () => {
        try {
            const res = await axios.get(`${API_URL}/balance`);
            const creds = res.data?.response?.data?.credits;
            setBalance(creds ? `${creds} RUB` : "Error");
        } catch (e) { setBalance("Error"); }
    };

    const handleSendSms = async () => {
        if (!messageText) return addToast("Введите текст", "error");
        setIsSending(true);
        try {
            const res = await axios.get(`${API_URL}/headquarters/${selectedHqId}/participants`);
            const allIds = res.data.map(p => p.id);

            if (allIds.length === 0) {
                addToast("Нет участников для отправки", "error");
                setIsSending(false);
                return;
            }

            await axios.post(`${API_URL}/sms/send`, {
                headquarter_id: selectedHqId,
                participant_ids: allIds,
                message_text: messageText
            });

            addToast("Рассылка запущена", "success");
            setIsSmsOpen(false);
            setMessageText("");
            fetchStats();
            fetchLogs();
        } catch (e) {
            addToast("Ошибка отправки: " + e.message, "error");
        } finally {
            setIsSending(false);
        }
    };

    const handleRetry = async (logId) => {
        try {
            await axios.post(`${API_URL}/sms/retry/${logId}`);
            addToast("Повторная отправка...", "info");
            fetchLogs();
        } catch (e) {
            addToast("Ошибка повторной отправки", "error");
        }
    };

    if (!selectedHqId) return <div className="p-8 text-center text-gray-500">Выберите или создайте штаб для начала работы.</div>;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="col-span-1 lg:col-span-2 space-y-6">
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     <div className="bg-white p-4 rounded shadow border-l-4 border-blue-500">
                         <p className="text-gray-500 text-sm">Всего участников</p>
                         <p className="text-2xl font-bold">{stats.total}</p>
                     </div>
                     <div className="bg-white p-4 rounded shadow border-l-4 border-green-500">
                         <p className="text-gray-500 text-sm">Доставлено</p>
                         <p className="text-2xl font-bold">{stats.delivered}</p>
                     </div>
                     <div className="bg-white p-4 rounded shadow border-l-4 border-orange-400">
                         <p className="text-gray-500 text-sm">В процессе</p>
                         <p className="text-2xl font-bold">{stats.sent}</p>
                     </div>
                     <div className="bg-white p-4 rounded shadow border-l-4 border-red-500">
                         <p className="text-gray-500 text-sm">Ошибки</p>
                         <p className="text-2xl font-bold">{stats.failed}</p>
                     </div>
                 </div>

                 <div className="bg-white p-6 rounded shadow">
                     <h3 className="text-lg font-bold mb-4">Быстрые действия</h3>
                     <div className="flex gap-4">
                         <button onClick={() => setIsSmsOpen(true)} className="flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 transition w-full md:w-auto">
                             <Send size={20} className="mr-2"/> Массовая рассылка
                         </button>
                         <button onClick={fetchStats} className="flex items-center justify-center px-4 py-3 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition">
                             <RefreshCw size={20}/>
                         </button>
                     </div>
                 </div>

                 <div className="bg-white p-6 rounded shadow">
                     <h3 className="text-lg font-bold mb-4">Последние отправки</h3>
                     <div className="space-y-3">
                         {recentLogs.length === 0 && <p className="text-gray-400 text-sm">История пуста</p>}
                         {recentLogs.map(log => (
                             <div key={log.id} className="flex items-center justify-between border-b pb-2">
                                 <div>
                                     <p className="font-medium text-sm">{log.participant_name || log.phone_number}</p>
                                     <p className="text-xs text-gray-500 truncate max-w-md">{log.message_text}</p>
                                 </div>
                                 <div className="flex items-center space-x-2">
                                     <span className={clsx(
                                         "text-xs px-2 py-1 rounded font-semibold",
                                         log.status === 'delivered' ? "bg-green-100 text-green-700" :
                                         log.status === 'failed' ? "bg-red-100 text-red-700" :
                                         "bg-orange-100 text-orange-700"
                                     )}>
                                         {log.status}
                                     </span>
                                     {log.status === 'failed' && (
                                         <button onClick={() => handleRetry(log.id)} className="text-blue-500 hover:text-blue-700 text-xs underline">
                                             Повторить
                                         </button>
                                     )}
                                 </div>
                             </div>
                         ))}
                     </div>
                 </div>
            </div>

            <div className="col-span-1 space-y-6">
                <div className="bg-gray-800 text-white p-6 rounded shadow">
                    <h3 className="text-lg font-bold mb-2">Статус системы</h3>
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-gray-400 text-sm">Баланс SMS</span>
                        <span className="font-bold text-green-400">{balance}</span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">Сервер API</span>
                        <span className="flex items-center text-green-400 text-sm"><CheckCircle size={14} className="mr-1"/> Online</span>
                    </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded text-sm text-yellow-800">
                    <div className="flex items-center font-bold mb-2"><AlertTriangle size={16} className="mr-2"/> Внимание</div>
                    <p>Система работает в тестовом режиме. SMS отправляются через симуляцию (MOCK_MODE).</p>
                </div>
            </div>

            <Dialog open={isSmsOpen} onClose={() => setIsSmsOpen(false)} className="fixed z-10 inset-0 overflow-y-auto">
                <div className="flex items-center justify-center min-h-screen px-4">
                    <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />
                    <div className="bg-white rounded max-w-lg w-full mx-auto p-6 z-20 shadow-xl">
                        <Dialog.Title className="text-lg font-bold mb-4">Массовая рассылка</Dialog.Title>
                        <div className="mb-4">
                            <p className="text-sm text-gray-600 mb-2">Штаб: <span className="font-bold">{selectedHq?.name}</span></p>
                            <p className="text-sm text-gray-600 mb-4">Получателей: <span className="font-bold">{stats.total}</span></p>

                            {templates.length > 0 && (
                                <div className="mb-3">
                                    <label className="text-xs text-gray-500 block mb-1">Выбрать шаблон</label>
                                    <select
                                        className="w-full border p-2 rounded text-sm"
                                        onChange={(e) => {
                                            if (e.target.value) setMessageText(e.target.value);
                                        }}
                                        defaultValue=""
                                    >
                                        <option value="" disabled>-- Выберите шаблон --</option>
                                        {templates.map(t => (
                                            <option key={t.id} value={t.content}>{t.title}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <label className="block text-gray-700 text-sm font-bold mb-2">Текст сообщения</label>
                            <textarea
                                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 h-32 resize-none"
                                value={messageText}
                                onChange={e => setMessageText(e.target.value)}
                                placeholder="Введите текст уведомления..."
                            ></textarea>
                            <p className="text-xs text-gray-400 text-right mt-1">{messageText.length} символов</p>
                        </div>
                        <div className="flex justify-end">
                            <button onClick={() => setIsSmsOpen(false)} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded mr-2">
                                Отмена
                            </button>
                            <button
                                onClick={handleSendSms}
                                disabled={isSending}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded flex items-center disabled:opacity-50"
                            >
                                {isSending ? "Отправка..." : "Отправить"}
                            </button>
                        </div>
                    </div>
                </div>
            </Dialog>
        </div>
    );
};
