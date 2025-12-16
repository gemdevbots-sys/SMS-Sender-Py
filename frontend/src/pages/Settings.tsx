import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../context/AuthContext';
import { useHeadquarter } from '../context/HeadquarterContext';
import { useToast } from '../context/ToastContext';
import { Trash2, Plus, Save } from 'lucide-react';

export const Settings = () => {
    const { selectedHqId, selectedHq, fetchHeadquarters } = useHeadquarter();
    const { addToast } = useToast();
    const [templates, setTemplates] = useState([]);
    const [newTemplate, setNewTemplate] = useState({ title: '', content: '' });

    // HQ Settings
    const [hqName, setHqName] = useState('');
    const [senderName, setSenderName] = useState('');
    const [priority, setPriority] = useState(1);

    useEffect(() => {
        if (selectedHqId && selectedHq) {
            fetchTemplates();
            setHqName(selectedHq.name || '');
            setSenderName(selectedHq.sender_name || '');
            setPriority(selectedHq.sms_priority || 1);
        }
    }, [selectedHqId, selectedHq]);

    const fetchTemplates = async () => {
        try {
            const res = await axios.get(`${API_URL}/headquarters/${selectedHqId}/templates`);
            setTemplates(res.data);
        } catch (e) { console.error(e); }
    };

    const handleSaveHq = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`${API_URL}/headquarters/${selectedHqId}`, {
                name: hqName,
                sender_name: senderName,
                sms_priority: parseInt(priority)
            });
            await fetchHeadquarters(); // Refresh context
            addToast("Настройки штаба сохранены", "success");
        } catch (e) {
            addToast("Ошибка сохранения настроек", "error");
        }
    }

    const handleAddTemplate = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post(`${API_URL}/templates/?headquarter_id=${selectedHqId}`, newTemplate);
            setTemplates([...templates, res.data]);
            setNewTemplate({ title: '', content: '' });
            addToast("Шаблон добавлен", "success");
        } catch (e) {
            addToast("Ошибка добавления", "error");
        }
    };

    const handleDeleteTemplate = async (id) => {
        try {
            await axios.delete(`${API_URL}/templates/${id}`);
            setTemplates(templates.filter(t => t.id !== id));
            addToast("Шаблон удален", "success");
        } catch (e) {
             addToast("Ошибка удаления", "error");
        }
    }

    if (!selectedHqId) return <div className="text-center text-gray-500 mt-10">Выберите штаб</div>;

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded shadow">
                <h2 className="text-lg font-bold mb-4">Настройки Штаба</h2>
                <form onSubmit={handleSaveHq}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Название</label>
                            <input
                                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                value={hqName}
                                onChange={e => setHqName(e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Имя отправителя (Sender Name)</label>
                            <input
                                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                value={senderName}
                                onChange={e => setSenderName(e.target.value)}
                                placeholder="SMS-PROSTO"
                            />
                        </div>
                         <div>
                            <label className="block text-gray-700 text-sm font-bold mb-2">Приоритет (1-4)</label>
                            <input
                                type="number"
                                min="1" max="4"
                                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                value={priority}
                                onChange={e => setPriority(e.target.value)}
                            />
                        </div>
                    </div>
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 flex items-center">
                        <Save size={16} className="mr-1"/> Сохранить настройки
                    </button>
                </form>
            </div>

            <div className="bg-white p-6 rounded shadow">
                <h2 className="text-lg font-bold mb-4">Шаблоны сообщений</h2>

                <form onSubmit={handleAddTemplate} className="mb-6 p-4 bg-gray-50 rounded border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                        <input
                            placeholder="Название шаблона"
                            className="border rounded p-2"
                            value={newTemplate.title}
                            onChange={e => setNewTemplate({...newTemplate, title: e.target.value})}
                            required
                        />
                        <input
                            placeholder="Текст сообщения"
                            className="border rounded p-2 md:col-span-2"
                            value={newTemplate.content}
                            onChange={e => setNewTemplate({...newTemplate, content: e.target.value})}
                            required
                        />
                    </div>
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 flex items-center">
                        <Plus size={16} className="mr-1"/> Добавить шаблон
                    </button>
                </form>

                <div className="space-y-2">
                    {templates.length === 0 && <p className="text-gray-400 italic">Нет шаблонов</p>}
                    {templates.map(t => (
                        <div key={t.id} className="flex justify-between items-center border p-3 rounded hover:bg-gray-50">
                            <div>
                                <p className="font-bold text-sm">{t.title}</p>
                                <p className="text-gray-600 text-sm">{t.content}</p>
                            </div>
                            <button onClick={() => handleDeleteTemplate(t.id)} className="text-red-400 hover:text-red-600">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
