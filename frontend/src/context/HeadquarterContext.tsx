import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from './AuthContext';

const HeadquarterContext = createContext(null);

export const HeadquarterProvider = ({ children }) => {
  const [headquarters, setHeadquarters] = useState([]);
  const [selectedHqId, setSelectedHqId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchHeadquarters();
  }, []);

  const fetchHeadquarters = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/headquarters/`);
      setHeadquarters(response.data);
      if (response.data.length > 0 && !selectedHqId) {
        setSelectedHqId(response.data[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch HQs", error);
    } finally {
      setLoading(false);
    }
  };

  const addHeadquarter = async (name) => {
    try {
      const response = await axios.post(`${API_URL}/headquarters/`, { name });
      setHeadquarters([...headquarters, response.data]);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const removeHeadquarter = async (id) => {
      try {
          await axios.delete(`${API_URL}/headquarters/${id}`);
          const newHqs = headquarters.filter(h => h.id !== id);
          setHeadquarters(newHqs);
          if (selectedHqId === id && newHqs.length > 0) {
              setSelectedHqId(newHqs[0].id);
          } else if (newHqs.length === 0) {
              setSelectedHqId(null);
          }
      } catch (error) {
          throw error;
      }
  }

  const selectedHq = headquarters.find(h => h.id === selectedHqId);

  return (
    <HeadquarterContext.Provider value={{
      headquarters,
      selectedHqId,
      selectedHq,
      setSelectedHqId,
      addHeadquarter,
      removeHeadquarter,
      fetchHeadquarters,
      loading
    }}>
      {children}
    </HeadquarterContext.Provider>
  );
};

export const useHeadquarter = () => useContext(HeadquarterContext);
