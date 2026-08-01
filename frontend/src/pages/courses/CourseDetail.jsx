import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { HiArrowLeft, HiBookOpen, HiCheck, HiChevronRight, HiClipboardList, HiDownload, HiPlus, HiX, HiVideoCamera, HiDocumentText, HiChat, HiTrash, HiPencil } from 'react-icons/hi'

export default function CourseDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeLesson, setActiveLesson] = useState(null)
  const [completing, setCompleting] = useState('')
  
  // Add Lesson State
  const [showAddLesson, setShowAddLesson] = useState(false)
  const [addingLesson, setAddingLesson] = useState(false)
  const [newLesson, setNewLesson] = useState({ title: '', content: '' })
  const [videoFile, setVideoFile] = useState(null)
  const [docFiles, setDocFiles] = useState([])
  const [uploadProgress, setUploadProgress] = useState('')

  useEffect(() => { fetchCourse() }, [id])

  const fetchCourse = async () => {
    try {
      const res = await api.get(`/courses/${id}`)
      setCourse(res.data)
      if (res.data.lessons?.length > 0) setActiveLesson(res.data.lessons[0])
    } catch { toast.error('Course not found'); navigate('/courses') }
    finally { setLoading(false) }
  }

  const completeLesson = async (lessonId) => {
    setCompleting(lessonId)
    try {
      await api.put(`/courses/lessons/${lessonId}/complete`)
      toast.success('Lesson completed! +10 XP 🎉')
      fetchCourse()
    } catch (e) { toast.error(e.response?.data?.detail || 'Error') }
    finally { setCompleting('') }
  }

  const handleFileUpload = async (file) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await api.post('/courses/upload-material', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return res.data.url
  }

  const handleAddLesson = async (e) => {
    e.preventDefault()
    setAddingLesson(true)
    try {
      let videoUrl = null
      const resourceUrls = []

      if (videoFile) {
        setUploadProgress('Uploading video...')
        videoUrl = await handleFileUpload(videoFile)
      }

      if (docFiles.length > 0) {
        for (let i = 0; i < docFiles.length; i++) {
          setUploadProgress(`Uploading document ${i + 1}/${docFiles.length}...`)
          const url = await handleFileUpload(docFiles[i])
          resourceUrls.push(url)
        }
      }

      setUploadProgress('Saving lesson...')
      const payload = {
        title: newLesson.title,
        content: newLesson.content
      }
      if (videoUrl) payload.video_url = videoUrl
      if (resourceUrls.length > 0) payload.resources = resourceUrls

      await api.put(`/courses/lessons/${activeLesson.id}`, payload)
      toast.success('Lesson updated successfully!')
      setShowAddLesson(false)
      setNewLesson({ title: '', content: '' })
      setVideoFile(null)
      setDocFiles([])
      fetchCourse()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to add lesson')
    } finally {
      setAddingLesson(false)
      setUploadProgress('')
    }
  }

  if (loading) return <div className="flex items-center justify-center h-96"><LoadingSpinner size="lg" /></div>
  if (!course) return null

  const canManage = user?.role === 'admin' || user?.role === 'lecturer'

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      {/* Back button */}
      <button onClick={() => navigate('/courses')} className="btn-secondary text-sm mb-5">
        <HiArrowLeft /> Back to Courses
      </button>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-5">
          <div className="card">
            <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
              <div>
                <h1 className="text-2xl font-display font-bold text-white mb-1">{course.title}</h1>
                <p className="text-gray-400 text-sm">{course.description}</p>
              </div>
              {/* Forum button lives here - always visible */}
              <button
                onClick={() => navigate(`/courses/${id}/forum`)}
                className="btn-primary text-sm flex items-center gap-2 shrink-0"
              >
                <HiChat /> Discussion Forum
              </button>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-400 flex-wrap">
              <span className="flex items-center gap-1"><HiBookOpen /> {course.lessons?.length || 0} Lessons</span>
              <span className="flex items-center gap-1"><HiClipboardList /> {course.assignments?.length || 0} Assignments</span>
              <span>By <span className="text-primary-400">{course.lecturer_name}</span></span>
              <span className="badge-gray capitalize">{course.level}</span>
            </div>
          </div>

          {/* Active lesson */}
          {activeLesson ? (
            <div className="card">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-semibold text-white">{activeLesson.title}</h2>
                  {canManage && (
                    <>
                      <button onClick={() => {
                        setNewLesson({ title: activeLesson.title, content: activeLesson.content || '' })
                        setShowAddLesson(true)
                      }} className="text-xs bg-blue-500/20 text-blue-400 px-3 py-1 rounded-lg hover:bg-blue-500/30 transition-colors flex items-center gap-1">
                        <HiPencil className="text-xs" /> Edit
                      </button>
                      <button onClick={async () => {
                        if (!window.confirm(`Delete lesson "${activeLesson.title}"?`)) return
                        try {
                          await api.delete(`/courses/lessons/${activeLesson.id}`)
                          toast.success('Lesson deleted')
                          fetchCourse()
                        } catch (e) { toast.error(e.response?.data?.detail || 'Failed to delete') }
                      }} className="text-xs bg-red-500/20 text-red-400 px-3 py-1 rounded-lg hover:bg-red-500/30 transition-colors flex items-center gap-1">
                        <HiTrash className="text-xs" /> Delete
                      </button>
                    </>
                  )}
                </div>
                {user?.role === 'student' && (
                  <button onClick={() => completeLesson(activeLesson.id)} disabled={completing === activeLesson.id}
                    className="btn-primary text-sm py-2">
                    {completing === activeLesson.id
                      ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <><HiCheck /> Mark Complete</>}
                  </button>
                )}
              </div>

              {/* Video Player */}
              {activeLesson.video_url && (
                <div className="aspect-video bg-black rounded-xl mb-6 overflow-hidden border border-white/10 shadow-lg">
                  <video 
                    src={`http://localhost:8000${activeLesson.video_url}`} 
                    controls 
                    className="w-full h-full object-contain bg-black"
                  >
                    Your browser does not support the video tag.
                  </video>
                </div>
              )}

              {/* Lesson Text Content */}
              <div className="prose-ai text-gray-300 leading-relaxed whitespace-pre-wrap mb-6">
                {activeLesson.content || 'No text content available for this lesson.'}
              </div>

              {/* Downloadable Resources */}
              {activeLesson.resources?.length > 0 && (
                <div className="mt-6 pt-6 border-t border-white/10">
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    <HiDocumentText className="text-primary-400" /> Lesson Materials
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {activeLesson.resources.map((res, idx) => {
                      const filename = res.split('/').pop() || `Document ${idx+1}`
                      return (
                        <a 
                          key={idx} 
                          href={`http://localhost:8000${res}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="flex items-center justify-between p-3 rounded-lg bg-dark-700/50 border border-white/5 hover:border-primary-500/30 hover:bg-dark-700 transition-all group"
                        >
                          <span className="text-sm text-gray-300 truncate pr-4">{filename}</span>
                          <HiDownload className="text-gray-500 group-hover:text-primary-400 flex-shrink-0" />
                        </a>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="card text-center py-16">
              <HiBookOpen className="text-5xl text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">No lessons available yet.</p>
            </div>
          )}

          {/* Assignments */}
          {course.assignments?.length > 0 && (
            <div className="card">
              <h3 className="section-title"><HiClipboardList /> Assignments</h3>
              <div className="space-y-3">
                {course.assignments.map(a => (
                  <div key={a.id} className="p-4 rounded-xl bg-dark-700/40 border border-white/10">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-white font-medium">{a.title}</p>
                        <p className="text-gray-400 text-sm mt-1">{a.description}</p>
                        <p className="text-gray-500 text-xs mt-2">Due: {new Date(a.due_date).toLocaleDateString()}</p>
                      </div>
                      <span className="badge-yellow text-xs whitespace-nowrap">{a.max_marks} marks</span>
                    </div>
                    {user?.role === 'student' && (
                      <textarea className="input mt-3 resize-none text-sm" rows={3} placeholder="Submit your answer here..." />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title text-base mb-0"><HiBookOpen /> Lessons</h3>
            </div>
            <div className="space-y-1">
              {course.lessons?.length === 0 && <p className="text-gray-500 text-sm">No lessons yet.</p>}
              {course.lessons?.map((lesson, i) => (
                <div key={lesson.id} className="relative group/lesson">
                  <button onClick={() => setActiveLesson(lesson)}
                    className={`w-full text-left flex items-center gap-3 p-3 rounded-xl transition-all text-sm
                      ${activeLesson?.id === lesson.id ? 'bg-primary-600/20 border border-primary-500/30 text-white' : 'hover:bg-dark-700/40 text-gray-400 hover:text-white'}`}>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                      ${activeLesson?.id === lesson.id ? 'bg-primary-600 text-white' : 'bg-dark-600 text-gray-400'}`}>
                      {i + 1}
                    </span>
                    <span className="truncate flex-1">{lesson.title}</span>
                    {lesson.video_url && <HiVideoCamera className="text-gray-500" title="Has Video" />}
                    {lesson.resources?.length > 0 && <HiDocumentText className="text-gray-500" title="Has Materials" />}
                    {activeLesson?.id === lesson.id && <HiChevronRight className="ml-auto flex-shrink-0 text-primary-400" />}
                  </button>
                  {/* Delete lesson quick button - visible on hover for managers */}
                  {canManage && (
                    <button
                      onClick={async (e) => {
                        e.stopPropagation()
                        if (!window.confirm(`Delete "${lesson.title}"?`)) return
                        try {
                          await api.delete(`/courses/lessons/${lesson.id}`)
                          toast.success('Lesson deleted')
                          if (activeLesson?.id === lesson.id) setActiveLesson(null)
                          fetchCourse()
                        } catch (e) { toast.error(e.response?.data?.detail || 'Failed') }
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-red-500 hover:bg-red-400 rounded flex items-center justify-center opacity-0 group-hover/lesson:opacity-100 transition-opacity"
                      title="Delete lesson"
                    >
                      <HiTrash className="text-white text-xs" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Course Stats */}
          <div className="card text-sm">
            <h3 className="section-title text-base">Course Info</h3>
            <div className="space-y-2.5 text-gray-400">
              <div className="flex justify-between"><span>Category</span><span className="text-white">{course.category}</span></div>
              <div className="flex justify-between"><span>Level</span><span className="text-white capitalize">{course.level}</span></div>
              <div className="flex justify-between"><span>Students</span><span className="text-white">{course.enrollment_count}</span></div>
              <div className="flex justify-between"><span>Lessons</span><span className="text-white">{course.lessons?.length}</span></div>
            </div>
            {course.tags?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {course.tags.map(t => <span key={t} className="badge-gray text-xs">{t}</span>)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Lesson Modal */}
      {showAddLesson && canManage && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-strong border border-white/20 rounded-3xl p-6 w-full max-w-lg animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold text-white">Edit Lesson / Upload Materials</h2>
              <button onClick={() => setShowAddLesson(false)} className="text-gray-400 hover:text-white p-1"><HiX className="text-xl" /></button>
            </div>
            <form onSubmit={handleAddLesson} className="space-y-4">
              <div>
                <label className="label">Lesson Title</label>
                <input className="input" placeholder="E.g. Chapter 1: Basics" value={newLesson.title} onChange={e => setNewLesson(p => ({ ...p, title: e.target.value }))} required />
              </div>
              
              <div>
                <label className="label">Video Explanation (Optional)</label>
                <div className="relative">
                  <input 
                    type="file" 
                    accept="video/mp4,video/webm"
                    onChange={e => setVideoFile(e.target.files[0])}
                    className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-primary-600/20 file:text-primary-400 hover:file:bg-primary-600/30 cursor-pointer bg-dark-700 border border-white/10 rounded-xl p-2" 
                  />
                </div>
                {videoFile && <p className="text-xs text-primary-400 mt-1">Selected: {videoFile.name}</p>}
              </div>

              <div>
                <label className="label">Lesson Content / Notes</label>
                <textarea className="input resize-none" rows={4} placeholder="Write lesson notes or text content..." value={newLesson.content} onChange={e => setNewLesson(p => ({ ...p, content: e.target.value }))} />
              </div>

              <div>
                <label className="label">Supplementary Documents (PDF, Text)</label>
                <input 
                  type="file" 
                  multiple
                  accept=".pdf,.txt,.doc,.docx"
                  onChange={e => setDocFiles(Array.from(e.target.files))}
                  className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-dark-600 file:text-gray-300 hover:file:bg-dark-500 cursor-pointer bg-dark-700 border border-white/10 rounded-xl p-2" 
                />
                {docFiles.length > 0 && (
                  <ul className="text-xs text-gray-400 mt-2 space-y-1 pl-2">
                    {docFiles.map((f, i) => <li key={i}>• {f.name}</li>)}
                  </ul>
                )}
              </div>

              {uploadProgress && (
                <div className="p-3 rounded-lg bg-primary-900/30 border border-primary-500/20 text-primary-400 text-sm text-center font-medium animate-pulse">
                  {uploadProgress}
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAddLesson(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={addingLesson || !newLesson.title} className="btn-primary flex-1">
                  {addingLesson ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" /> : <>Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
