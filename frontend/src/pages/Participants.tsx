import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../context/AuthContext';
import { useHeadquarter } from '../context/HeadquarterContext';
import { useToast } from '../context/ToastContext';
import { Plus, Search, Trash2, Edit2, FileUp, FileDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog } from '@headlessui/react';
import * as XLSX from 'xlsx';

export const Participants = () => {
    const { selectedHqId } = useHeadquarter();
    const { addToast } = useToast();
    const [participants, setParticipants] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Pagination
    const [page, setPage] = useState(0);
    const LIMIT = 50;

    // Modal states
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingParticipant, setEditingParticipant] = useState(null);
    const [formData, setFormData] = useState({ full_name: '', phone_number: '', position: '' });

    useEffect(() => {
        if (selectedHqId) {
            fetchParticipants();
        } else {
            setParticipants([]);
        }
    }, [selectedHqId, page]); // Refetch on page change

    const fetchParticipants = async () => {
        setLoading(true);
        try {
            // Note: API supports pagination (skip/limit).
            // Ideally backend would return total count for better pagination UI,
            // but for now we implement simple next/prev
            const res = await axios.get(`${API_URL}/headquarters/${selectedHqId}/participants?skip=${page * LIMIT}&limit=${LIMIT}`);
            setParticipants(res.data);
        } catch (err) {
            console.error(err);
            addToast("Ошибка загрузки участников", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Удалить участника?")) return;
        try {
            await axios.delete(`${API_URL}/participants/${id}`);
            setParticipants(participants.filter(p => p.id !== id));
            addToast("Участник удален", "success");
        } catch (err) {
            addToast("Ошибка удаления", "error");
        }
    };

    const handleEdit = (participant) => {
        setEditingParticipant(participant);
        setFormData({
            full_name: participant.full_name,
            phone_number: participant.phone_number,
            position: participant.position || ''
        });
        setIsAddOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editingParticipant) {
                const res = await axios.put(`${API_URL}/participants/${editingParticipant.id}`, formData);
                setParticipants(participants.map(p => p.id === editingParticipant.id ? res.data : p));
                addToast("Участник обновлен", "success");
            } else {
                const res = await axios.post(`${API_URL}/participants/?headquarter_id=${selectedHqId}`, formData);
                setParticipants([...participants, res.data]);
                addToast("Участник добавлен", "success");
            }
            closeModal();
        } catch (err) {
            addToast("Ошибка сохранения", "error");
        }
    };

    const openAddModal = () => {
        setFormData({ full_name: '', phone_number: '', position: '' });
        setEditingParticipant(null);
        setIsAddOpen(true);
    };

    const closeModal = () => {
        setIsAddOpen(false);
        setEditingParticipant(null);
    };

    // Excel Import
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                setLoading(true);
                addToast(`Начат импорт ${data.length} записей...`, "info");

                const promises = data.map(async (row) => {
                     const name = row['ФИО'] || row['Name'];
                     const phone = row['Телефон'] || row['Phone'];
                     const position = row['Должность'] || row['Position'];

                     if (name && phone) {
                         try {
                             await axios.post(`${API_URL}/participants/?headquarter_id=${selectedHqId}`, {
                                 full_name: name,
                                 phone_number: String(phone),
                                 position: position || ''
                             });
                         } catch (err) {
                             console.warn("Skipped row", row);
                         }
                     }
                });

                await Promise.all(promises);

                fetchParticipants();
                addToast("Импорт завершен", "success");
            } catch (e) {
                addToast("Ошибка чтения файла", "error");
            } finally {
                setLoading(false);
            }
        };
        reader.readAsBinaryString(file);
    };

    // Excel Export
    const handleExport = () => {
         const ws = XLSX.utils.json_to_sheet(participants.map(p => ({
             "ФИО": p.full_name,
             "Телефон": p.phone_number,
             "Должность": p.position,
             "Последний статус": p.last_sms_status,
             "Дата": p.last_sms_date
         })));
         const wb = XLSX.utils.book_new();
         XLSX.utils.book_append_sheet(wb, ws, "Participants");
         XLSX.writeFile(wb, "participants.xlsx");
    }

    const filteredParticipants = participants.filter(p =>
        p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.phone_number.includes(searchTerm)
    );

    if (!selectedHqId) return <div className="text-center mt-10 text-gray-500">Выберите штаб для работы</div>;

    return (
        <div className="bg-white rounded shadow p-6">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-xl font-bold">Участники</h2>
                <div className="flex space-x-2">
                    <label className="cursor-pointer bg-green-50 text-green-700 px-3 py-2 rounded flex items-center hover:bg-green-100 text-sm">
                        <FileUp size={16} className="mr-2"/> Импорт
                        <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload}/>
                    </label>
                    <button onClick={handleExport} className="bg-gray-100 text-gray-700 px-3 py-2 rounded flex items-center hover:bg-gray-200 text-sm">
                        <FileDown size={16} className="mr-2"/> Экспорт
                    </button>
                    <button onClick={openAddModal} className="bg-blue-600 text-white px-4 py-2 rounded flex items-center hover:bg-blue-700 text-sm">
                        <Plus size={16} className="mr-2"/> Добавить
                    </button>
                </div>
            </div>

            <div className="mb-4 relative">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
                <input
                    type="text"
                    placeholder="Поиск по ФИО или телефону..."
                    className="w-full pl-10 pr-4 py-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ФИО</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Телефон</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Должность</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статус</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan="5" className="text-center py-4">Загрузка...</td></tr>
                        ) : filteredParticipants.length === 0 ? (
                            <tr><td colSpan="5" className="text-center py-4 text-gray-500">Нет участников</td></tr>
                        ) : (
                            filteredParticipants.map(p => (
                                <tr key={p.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap">{p.full_name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{p.phone_number}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">{p.position || '-'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {p.last_sms_status ? (
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                                                ${p.last_sms_status === 'sent' ? 'bg-orange-100 text-orange-800' :
                                                  p.last_sms_status === 'delivered' ? 'bg-green-100 text-green-800' :
                                                  p.last_sms_status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                                                {p.last_sms_status}
                                            </span>
                                        ) : <span className="text-gray-400 text-sm">Не отправлялось</span>}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button onClick={() => handleEdit(p)} className="text-blue-600 hover:text-blue-900 mr-4"><Edit2 size={16}/></button>
                                        <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-900"><Trash2 size={16}/></button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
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
                    disabled={participants.length < LIMIT}
                    onClick={() => setPage(p => p + 1)}
                    className="flex items-center px-4 py-2 bg-gray-100 rounded disabled:opacity-50 hover:bg-gray-200 text-sm"
                >
                    Вперед <ChevronRight size={16} className="ml-1"/>
                </button>
            </div>

            {/* Modal */}
            <Dialog open={isAddOpen} onClose={closeModal} className="fixed z-10 inset-0 overflow-y-auto">
                <div className="flex items-center justify-center min-h-screen px-4">
                    <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />

                    <div className="bg-white rounded max-w-md w-full mx-auto p-6 z-20 shadow-xl">
                        <Dialog.Title className="text-lg font-bold mb-4">{editingParticipant ? 'Редактировать' : 'Добавить'} участника</Dialog.Title>
                        <form onSubmit={handleSave}>
                            <div className="mb-4">
                                <label className="block text-gray-700 text-sm font-bold mb-2">ФИО</label>
                                <input
                                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                    value={formData.full_name}
                                    onChange={e => setFormData({...formData, full_name: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-gray-700 text-sm font-bold mb-2">Телефон</label>
                                <input
                                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                    value={formData.phone_number}
                                    onChange={e => setFormData({...formData, phone_number: e.target.value})}
                                    required
                                    placeholder="79000000000"
                                />
                            </div>
                             <div className="mb-6">
                                <label className="block text-gray-700 text-sm font-bold mb-2">Должность</label>
                                <input
                                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                    value={formData.position}
                                    onChange={e => setFormData({...formData, position: e.target.value})}
                                />
                            </div>
                            <div className="flex justify-end">
                                <button type="button" onClick={closeModal} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded mr-2">
                                    Отмена
                                </button>
                                <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                                    Сохранить
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </Dialog>
        </div>
    );
};
