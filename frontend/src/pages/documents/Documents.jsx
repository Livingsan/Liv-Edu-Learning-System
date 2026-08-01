import { useState, useEffect, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { HiDocumentText, HiUpload, HiTrash, HiDownload, HiSearch, HiEye, HiPuzzle, HiCollection } from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { useNavigate } from 'react-router-dom'

export default function Documents() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  useEffect(() => { fetchDocs() }, [])

  const fetchDocs = async () => {
    try {
      const res = await api.get('/documents')
      setDocuments(res.data)
    } catch { toast.error('Failed to load documents') }
    finally { setLoading(false) }
  }

  const onDrop = useCallback(async (acceptedFiles) => {
    for (const file of acceptedFiles) {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      try {
        await api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
        toast.success(`"${file.name}" uploaded & indexed!`)
      } catch (e) {
        toast.error(e.response?.data?.detail || `Failed to upload ${file.name}`)
      }
    }
    setUploading(false)
    fetchDocs()
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'], 'text/markdown': ['.md'] }, multiple: true
  })

  const deleteDoc = async (id) => {
    if (!window.confirm('Delete this document?')) return
    try {
      await api.delete(`/documents/${id}`)
      toast.success('Document deleted')
      fetchDocs()
    } catch { toast.error('Delete failed') }
  }

  const filtered = documents.filter(d => d.original_name?.toLowerCase().includes(search.toLowerCase()))
  const fmtSize = (b) => b > 1024*1024 ? `${(b/(1024*1024)).toFixed(1)} MB` : `${(b/1024).toFixed(0)} KB`

  return (
    <div className="max-w-5xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2"><HiDocumentText className="text-blue-400" /> Documents</h1>
        <p className="page-subtitle">Upload and manage your study materials</p>
      </div>

      {/* Dropzone */}
      <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300
        ${isDragActive ? 'border-primary-500 bg-primary-500/10' : 'border-white/20 hover:border-primary-500/50 hover:bg-primary-500/5'}`}>
        <input {...getInputProps()} />
        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <LoadingSpinner />
            <p className="text-gray-400">Uploading & indexing...</p>
          </div>
        ) : (
          <>
            <HiUpload className={`text-5xl mx-auto mb-4 ${isDragActive ? 'text-primary-400' : 'text-gray-500'}`} />
            <p className="text-white font-semibold text-lg mb-1">{isDragActive ? 'Drop files here!' : 'Drag & drop files here'}</p>
            <p className="text-gray-500 text-sm">Supports PDF, TXT, MD — files are automatically indexed for AI search</p>
            <button type="button" className="btn-primary mt-4 text-sm py-2"><HiUpload /> Browse Files</button>
          </>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <HiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input className="input pl-10" placeholder="Search documents..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Document list */}
      {loading ? <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div> :
      filtered.length === 0 ? (
        <div className="card text-center py-16">
          <HiDocumentText className="text-5xl text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400">{search ? 'No documents match your search' : 'No documents yet. Upload your first file!'}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map(doc => (
            <div key={doc.id} className="card-hover">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-xl
                  ${doc.file_type === 'pdf' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
                  <HiDocumentText />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold truncate">{doc.original_name}</p>
                  <p className="text-gray-500 text-xs mt-1">{fmtSize(doc.file_size)} · {doc.chunks_count} chunks</p>
                  <div className="flex items-center gap-2 mt-2">
                    {doc.is_indexed ? <span className="badge-green text-xs">Indexed</span> : <span className="badge-gray text-xs">Not indexed</span>}
                    <span className="badge-gray text-xs uppercase">{doc.file_type}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => navigate('/ai/rag')} className="btn-secondary flex-1 text-xs py-2"><HiEye /> Ask AI</button>
                <button onClick={() => navigate(`/ai/quiz?doc=${doc.id}`)} className="btn-secondary flex-1 text-xs py-2"><HiPuzzle /> Quiz</button>
                <button onClick={() => navigate('/ai/summarizer')} className="btn-secondary flex-1 text-xs py-2"><HiCollection /> Summarize</button>
                <button onClick={() => deleteDoc(doc.id)} className="btn-danger text-xs py-2 px-3"><HiTrash /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

