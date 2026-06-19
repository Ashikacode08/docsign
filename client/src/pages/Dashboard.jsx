import { useState, useEffect, useRef } from 'react';
import api from '../utils/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [docs, setDocs] = useState([]);
  const [filter, setFilter] = useState('');
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState({});
  const [signerForms, setSignerForms] = useState({});
  const [msg, setMsg] = useState('');
  const fileRef = useRef();

  const load = async () => {
    const { data } = await api.get('/docs' + (filter ? `?status=${filter}` : ''));
    setDocs(data);
  };

  useEffect(() => { load(); }, [filter]);

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('pdf', file);
    fd.append('name', file.name);
    try {
      await api.post('/docs/upload', fd);
      load();
      setMsg('Document uploaded!');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Upload failed');
    } finally { setUploading(false); }
  };

  const deleteDoc = async (id) => {
    if (!confirm('Delete this document?')) return;
    await api.delete(`/docs/${id}`);
    load();
  };

  const finalize = async (id) => {
    try {
      const { data } = await api.post('/signatures/finalize', { documentId: id });
      setMsg('PDF finalized: ' + data.finalizedPath);
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Finalize failed');
    }
  };

  const sendLink = async (docId) => {
    const form = signerForms[docId] || {};
    if (!form.email) return setMsg('Enter signer email');
    setSending(s => ({ ...s, [docId]: true }));
    try {
      const { data } = await api.post('/signatures/send-link', {
        documentId: docId, signerEmail: form.email, signerName: form.name || '',
      });
      setMsg('Link sent! ' + data.signingUrl);
      setSignerForms(f => ({ ...f, [docId]: {} }));
    } catch (err) {
      setMsg(err.response?.data?.message || 'Send failed');
    } finally { setSending(s => ({ ...s, [docId]: false })); }
  };

  const statusBadge = (s) => {
    const cls = { pending: 'bg-yellow-100 text-yellow-800', signed: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800' };
    return <span className={`text-xs px-2 py-1 rounded-full font-medium ${cls[s] || ''}`}>{s}</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">DocSign</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{user?.name}</span>
          <button onClick={logout} className="text-sm text-gray-500 hover:text-red-500">Logout</button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto py-8 px-4">
        {msg && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800 break-all">
            {msg} <button className="ml-2 text-blue-400 hover:text-blue-600" onClick={() => setMsg('')}>✕</button>
          </div>
        )}

        <div className="flex gap-3 mb-6 flex-wrap">
          <button onClick={() => fileRef.current.click()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium text-sm">
            {uploading ? 'Uploading…' : '+ Upload PDF'}
          </button>
          <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={upload} />
          {['', 'pending', 'signed', 'rejected'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-2 rounded-lg text-sm border ${filter === s ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>

        {docs.length === 0 && (
          <div className="text-center py-16 text-gray-400">No documents yet. Upload a PDF to get started.</div>
        )}

        <div className="space-y-4">
          {docs.map(doc => (
            <div key={doc._id} className="bg-white rounded-xl shadow-sm border p-5">
              <div className="flex justify-between items-start flex-wrap gap-2">
                <div>
                  <h3 className="font-semibold text-gray-800">{doc.name}</h3>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(doc.createdAt).toLocaleDateString()} · {doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {statusBadge(doc.status)}
                  <a href={`/uploads/${doc.filePath}`} target="_blank" rel="noreferrer"
                    className="text-xs text-blue-600 hover:underline">View</a>
                  {doc.finalizedPath && (
                    <a href={`/uploads/${doc.finalizedPath}`} target="_blank" rel="noreferrer"
                      className="text-xs text-green-600 hover:underline">Download Signed</a>
                  )}
                  <button onClick={() => finalize(doc._id)}
                    className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-100">Finalize PDF</button>
                  <button onClick={() => deleteDoc(doc._id)}
                    className="text-xs text-red-400 hover:text-red-600">Delete</button>
                </div>
              </div>

              {/* Send signing link */}
              <div className="mt-3 pt-3 border-t flex gap-2 flex-wrap">
                <input className="border rounded px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                  placeholder="Signer email" value={signerForms[doc._id]?.email || ''}
                  onChange={e => setSignerForms(f => ({ ...f, [doc._id]: { ...f[doc._id], email: e.target.value } }))} />
                <input className="border rounded px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                  placeholder="Signer name (optional)" value={signerForms[doc._id]?.name || ''}
                  onChange={e => setSignerForms(f => ({ ...f, [doc._id]: { ...f[doc._id], name: e.target.value } }))} />
                <button onClick={() => sendLink(doc._id)} disabled={sending[doc._id]}
                  className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 disabled:opacity-50">
                  {sending[doc._id] ? 'Sending…' : 'Send Signing Link'}
                </button>
              </div>

              {/* Signers list */}
              {doc.signers?.length > 0 && (
                <div className="mt-2 space-y-1">
                  {doc.signers.map((s, i) => (
                    <div key={i} className="text-xs text-gray-500 flex gap-2">
                      <span>{s.email}</span>{statusBadge(s.status)}
                      {s.signedAt && <span>{new Date(s.signedAt).toLocaleDateString()}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
