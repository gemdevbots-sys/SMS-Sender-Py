import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../context/AuthContext';
import { useHeadquarter } from '../context/HeadquarterContext';
import { Search, RotateCcw, ChevronLeft, ChevronRight, FileDown } from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import * as XLSX from 'xlsx';

export const Logs = () => {
    const { selectedHqId } = useHeadquarter();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(0);
    const LIMIT = 50;

    useEffect(() => {
        if (selectedHqId) {
            fetchLogs();
        }
    }, [selectedHqId, page]);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/sms/logs?headquarter_id=${selectedHqId}&limit=${LIMIT}&skip=${page * LIMIT}`);
            setLogs(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = () => {
         const ws = XLSX.utils.json_to_sheet(logs.map(l => ({
             "Дата": format(new Date(l.created_at), 'dd.MM.yyyy HH:mm'),
             "Имя": l.participant_name,
             "Телефон": l.phone_number,
             "Сообщение": l.message_text,
             "Статус": l.status,
             "Ошибка": l.error_message || ''
         })));
         const wb = XLSX.utils.book_new();
         XLSX.utils.book_append_sheet(wb, ws, "SMS_Logs");
         XLSX.writeFile(wb, "sms_logs.xlsx");
    }

    const filteredLogs = logs.filter(log =>
        (log.phone_number.includes(searchTerm)) ||
        (log.message_text.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (log.participant_name && log.participant_name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (!selectedHqId) return <div className="text-center mt-10 text-gray-500">Выберите штаб</div>;

    return (
        <div className="bg-white rounded shadow p-6">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-xl font-bold">Журнал отправлений</h2>
                <div className="flex space-x-2">
                    <button onClick={handleExport} className="bg-gray-100 p-2 rounded hover:bg-gray-200 flex items-center text-sm">
                        <FileDown size={18} className="mr-1"/> Экспорт
                    </button>
                    <button onClick={fetchLogs} className="bg-gray-100 p-2 rounded hover:bg-gray-200">
                        <RotateCcw size={18}/>
                    </button>
                </div>
            </div>

            <div className="mb-4 relative">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
                <input
                    type="text"
                    placeholder="Поиск по телефону, имени или тексту..."
                    className="w-full pl-10 pr-4 py-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Дата</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Получатель</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Телефон</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Сообщение</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статус</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Инфо</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                             <tr><td colSpan="6" className="text-center py-4">Загрузка...</td></tr>
                        ) : filteredLogs.length === 0 ? (
                             <tr><td colSpan="6" className="text-center py-4 text-gray-500">Записей не найдено</td></tr>
                        ) : (
                            filteredLogs.map(log => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                        {format(new Date(log.created_at), 'dd MMM HH:mm', { locale: ru })}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap font-medium">
                                        {log.participant_name || '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">{log.phone_number}</td>
                                    <td className="px-6 py-4">
                                        <p className="w-64 truncate" title={log.message_text}>{log.message_text}</p>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={clsx(
                                            "px-2 inline-flex text-xs leading-5 font-semibold rounded-full",
                                            log.status === 'delivered' ? "bg-green-100 text-green-800" :
                                            log.status === 'failed' ? "bg-red-100 text-red-800" :
                                            log.status === 'sent' ? "bg-blue-100 text-blue-800" :
                                            "bg-yellow-100 text-yellow-800"
                                        )}>
                                            {log.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500">
                                        {log.error_message || (log.status === 'delivered' ? 'OK' : '-')}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

             <div className="mt-4 flex justify-between items-center">
                <button
                    disabled={page === 0}
                    onClick={() => setPage(p => p - 1)}
                    className="flex items-center px-4 py-2 bg-gray-100 rounded disabled:opacity-50 hover:bg-gray-200 text-sm"
                >
                    <ChevronLeft size={16} className="mr-1"/> Назад
                </button>
                <span className="text-sm text-gray-500">Страница {page + 1}</span>
                <button
                    disabled={logs.length < LIMIT}
                    onClick={() => setPage(p => p + 1)}
                    className="flex items-center px-4 py-2 bg-gray-100 rounded disabled:opacity-50 hover:bg-gray-200 text-sm"
                >
                    Вперед <ChevronRight size={16} className="ml-1"/>
                </button>
            </div>
        </div>
    );
};
