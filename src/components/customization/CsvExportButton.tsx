'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import api, { getApiError } from '@/lib/api';
import { Download } from 'lucide-react';

export default function CsvExportButton({ endpoint, filename, params }: { endpoint: string; filename: string; params?: Record<string, string | number | undefined> }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const download = async () => {
    if (loading) return;
    setLoading(true); setError('');
    try {
      const response = await api.get(endpoint, { responseType: 'blob', params });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
    } catch (reason) { setError(getApiError(reason, 'Could not export records.').message); }
    finally { setLoading(false); }
  };
  return <div className="flex flex-col items-end gap-1"><Button type="button" variant="outline" size="sm" isLoading={loading} onClick={download}><Download className="mr-2 h-4 w-4" />Export CSV</Button>{error && <span role="alert" className="text-xs text-danger">{error}</span>}</div>;
}
