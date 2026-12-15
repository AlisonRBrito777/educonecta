import { api } from '../api/client';
import { useFetch } from './useFetch';

export function useSubjects() {
  const { data, loading, reload } = useFetch(() => api('/subjects'), []);
  return { subjects: data || [], loading, reload };
}
