import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../utils/api.js';

export default function SignPage() {
  const { docId } = useParams();
  const [params] = useSearchParams();
  const token = params.get('token');
  const sigId = params.get('sigId');

  const [signatureData, setSignatureData] = useState('');
  const [reason, setReason] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  const respond = async (status) => {
    setError('');
    try {
      await api.patch(`/signatures/${sigId}/respond`, { status, signatureData, reason, token });
      setDone(status === 'signed' ? 'Document signed successfully!' : 'You have rejected this document.');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  if (done) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md text-center max-w-md">
        <div className="text-4xl mb-4">{done.includes('signed') ? '✅' : '❌'}</div>
        <p className="text-lg font-medium text-gray-800">{done}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Sign Document</h1>
        <p className="text-sm text-gray-500 mb-6">You have been requested to review and sign this document.</p>

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your signature (type your name)</label>
            <input className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 font-serif text-lg"
              placeholder="Type your full name" value={signatureData}
              onChange={e => setSignatureData(e.target.value)} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason (optional for rejection)</label>
            <textarea className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              rows={3} placeholder="Add a note..." value={reason}
              onChange={e => setReason(e.target.value)} />
          </div>

          <div className="flex gap-3">
            <button onClick={() => respond('signed')} disabled={!signatureData}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50">
              Sign Document
            </button>
            <button onClick={() => respond('rejected')}
              className="flex-1 bg-white border border-red-400 text-red-500 py-2 rounded-lg hover:bg-red-50 font-medium">
              Reject
            </button>
          </div>
        </div>

        <p className="mt-6 text-xs text-gray-400 text-center">
          Document ID: {docId} · This link is unique to you.
        </p>
      </div>
    </div>
  );
}
