import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchDashboardOverview } from '../services/dashboardService';
import { fetchDailySchedule } from '../services/aiService';
import { fetchNotes } from '../services/noteService';
import { fetchTasks } from '../services/taskService';
import { useAuth } from './AuthContext';
import { getErrorMessage } from '../utils/error';

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const { user } = useAuth();
  return <Workspace key={user?._id || user?.email || 'guest'} signedIn={Boolean(user)}>{children}</Workspace>;
}

function Workspace({ children, signedIn }) {
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(signedIn);
  const [error, setError] = useState('');

  const loadWorkspace = useCallback((signal) => {
    if (!signedIn) return Promise.resolve();
    return Promise.all([
        fetchTasks(),
        fetchNotes(),
        fetchDashboardOverview(),
        fetchDailySchedule(),
    ]).then(([tasksData, notesData, dashboardData, scheduleData]) => {
      if (signal?.aborted) return;
      setTasks(tasksData);
      setNotes(notesData);
      setDashboard(dashboardData);
      setSchedule(scheduleData);
      setError('');
    }).catch((error) => {
      if (!signal?.aborted) setError(getErrorMessage(error, 'Unable to load your workspace right now.'));
    }).finally(() => {
      if (!signal?.aborted) setLoading(false);
    });
  }, [signedIn]);

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [loadWorkspace]);

  const refresh = useCallback(() => {
    if (signedIn) setLoading(true);
    return loadWorkspace();
  }, [loadWorkspace, signedIn]);

  const value = useMemo(
    () => ({
      tasks,
      setTasks,
      notes,
      setNotes,
      dashboard,
      setDashboard,
      schedule,
      setSchedule,
      loading,
      error,
      refresh,
    }),
    [dashboard, error, loading, notes, schedule, tasks, refresh]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return context;
}
