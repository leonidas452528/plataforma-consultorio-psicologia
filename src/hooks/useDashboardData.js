import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { API_URL } from '@/lib/api';

const API_BASE_URL = `${API_URL}/api`;

/**
 * Hook personalizado para obtener los datos del dashboard.
 * @param {object} dateRange - Objeto con las fechas `from` y `to`.
 * @returns {{kpi: object, distribucion: Array, demografia: object, loading: boolean}}
 */
export const useDashboardData = (dateRange) => {
  const [kpi, setKpi] = useState({ total: 0, avgPerDay: 0 });
  const [distribucion, setDistribucion] = useState([]);
  const [demografia, setDemografia] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!dateRange.from || !dateRange.to) return;
    setLoading(true);

    const startDate = format(dateRange.from, 'yyyy-MM-dd');
    const endDate = format(dateRange.to, 'yyyy-MM-dd');

    try {
      const [distRes, demoRes] = await Promise.all([
        fetch(`${API_BASE_URL}/analisis/distribucion?fecha_inicio=${startDate}&fecha_fin=${endDate}`),
        fetch(`${API_BASE_URL}/analisis/demografia?fecha_inicio=${startDate}&fecha_fin=${endDate}`),
      ]);

      const distData = await distRes.json();
      const demoData = await demoRes.json();

      if (distData.success) {
        setDistribucion(distData.data);
        const total = distData.data.reduce((acc, item) => acc + item.count, 0);
        const days = (dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 3600 * 24) + 1;
        setKpi({ total, avgPerDay: (total / days).toFixed(1) });
      }

      if (demoData.success) {
        setDemografia(demoData.data);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { kpi, distribucion, demografia, loading };
};