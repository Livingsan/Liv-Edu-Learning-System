import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import {
  HiAcademicCap, HiSearch, HiPlus, HiUsers, HiBookOpen,
  HiStar, HiArrowRight, HiX, HiCheck, HiPencil, HiTrash
} from 'react-icons/hi'

const CATEGORIES = ['All', 'Programming', 'Mathematics', 'Science', 'Database', 'AI/ML', 'Business', 'Design', 'Other']
const LEVELS = ['All', 'beginner', 'intermediate', 'advanced']

const COURSE_BANNERS = [
  'from-blue-600/40 to-indigo-600/30',
  'from-purple-600/40 to-pink-600/30',
  'from-green-600/40 to-teal-600/30',
  'from-orange-600/40 to-red-600/30',
  'from-cyan-600/40 to-blue-600/30',
  'from-yellow-600/40 to-orange-600/30',
]

export default function Courses() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState('All')
  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editCourse, setEditCourse] = useState(null)
  const [creating, setCreating] = useState(false)
  const [enrolling, setEnrolling] = useState('')
  const [newCourse, setNewCourse] = useState({
    title: '', description: '', category: 'Programming',
    level: 'beginner', tags: '', number_of_lessons: 5
  })

  useEffect(() => { fetchCourses() }, [search, category, level])

  const fetchCourses = async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (category !== 'All') params.category = category
      if (level !== 'All') params.level = level
      const res = await api.get('/courses', { params })
      setCourses(res.data)
    } catch { toast.error('Failed to load courses') }
    finally { setLoading(false) }
  }

  const handleEnroll = async (courseId) => {
    setEnrolling(courseId)
    try {
      await api.post('/courses/enroll', { course_id: courseId })
      toast.success('Enrolled successfully! 🎉')
      fetchCourses()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Enrollment failed')
    } finally { setEnrolling('') }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const payload = {
        ...newCourse,
        tags: newCourse.tags.split(',').map(t => t.trim()).filter(Boolean),
        number_of_lessons: parseInt(newCourse.number_of_lessons) || 0
      }
      await api.post('/courses', payload)
      toast.success('Course created!')
      setShowCreate(false)
      setNewCourse({ title: '', description: '', category: 'Programming', level: 'beginner', tags: '', number_of_lessons: 5 })
      fetchCourses()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to create course')
    } finally { setCreating(false) }
  }

  const handleEdit = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const payload = {
        title: editCourse.title,
        description: editCourse.description,
        category: editCourse.category,
        level: editCourse.level,
        tags: typeof editCourse.tags === 'string'
          ? editCourse.tags.split(',').map(t => t.trim()).filter(Boolean)
          : editCourse.tags,
      }
      await api.put(`/courses/${editCourse.id}`, payload)
      toast.success('Course updated!')
      setShowEdit(false)
      setEditCourse(null)
      fetchCourses()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to update course')
    } finally { setCreating(false) }
  }

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) return
    try {
      await api.delete(`/courses/${course.id}`)
      toast.success('Course deleted')
      fetchCourses()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to delete course')
    }
  }

  const canManageCourse = (course) => {
    if (user?.role === 'admin') return true
    if (user?.role === 'lecturer' && course.lecturer_id === user?.id) return true
    return false
  }

  const levelColors = { beginner: 'badge-green', intermediate: 'badge-yellow', advanced: 'badge-red' }

  return (
    <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="page-header mb-0">
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">Explore and enroll in available courses</p>
        </div>
        {['lecturer', 'admin'].includes(user?.role) && (
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2 shrink-0 shadow-lg shadow-primary-600/20">
            <HiPlus className="text-lg" /> Create Course
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input className="input pl-10 py-2.5 text-sm" placeholder="Search courses..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-2 flex-wrap">
            {LEVELS.map(l => (
              <button key={l} onClick={() => setLevel(l)}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-all capitalize
                  ${level === l ? 'bg-primary-600 text-white' : 'glass text-gray-400 hover:text-white border border-white/10'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap mt-3">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${category === c ? 'bg-accent-600 text-white' : 'glass text-gray-400 hover:text-white border border-white/10'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : courses.length === 0 ? (
        <div className="text-center py-20 card">
          <HiAcademicCap className="text-6xl text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No courses found</p>
          <p className="text-gray-600 text-sm mt-1">Try different filters or search terms</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {courses.map((course, idx) => (
            <div key={course.id} className="card-hover flex flex-col relative group">
              {/* Course Banner */}
              <div className={`w-full h-36 rounded-xl bg-gradient-to-br ${COURSE_BANNERS[idx % COURSE_BANNERS.length]} flex items-center justify-center mb-4 border border-white/10 relative overflow-hidden`}>
                <HiAcademicCap className="text-5xl text-white/30" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />

                {/* Edit/Delete overlay — top right of banner */}
                {canManageCourse(course) && (
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditCourse({ ...course, tags: course.tags?.join(', ') || '' }); setShowEdit(true) }}
                      className="w-8 h-8 bg-blue-600 hover:bg-blue-500 rounded-lg flex items-center justify-center shadow-lg transition-colors"
                      title="Edit Course"
                    >
                      <HiPencil className="text-white text-sm" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(course) }}
                      className="w-8 h-8 bg-red-600 hover:bg-red-500 rounded-lg flex items-center justify-center shadow-lg transition-colors"
                      title="Delete Course"
                    >
                      <HiTrash className="text-white text-sm" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className={levelColors[course.level] || 'badge-gray'}>{course.level}</span>
                <span className="badge-gray">{course.category}</span>
              </div>
              <h3 className="text-white font-semibold text-lg mb-1 leading-snug">{course.title}</h3>
              <p className="text-gray-400 text-sm mb-3 flex-1 line-clamp-2">{course.description}</p>
              <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                <span className="flex items-center gap-1"><HiUsers /> {course.enrollment_count} enrolled</span>
                <span className="flex items-center gap-1"><HiBookOpen /> {course.lesson_count} lessons</span>
                <span className="flex items-center gap-1"><HiStar className="text-yellow-400" /> {course.rating || '4.5'}</span>
              </div>
              <p className="text-gray-500 text-xs mb-3">By {course.lecturer_name}</p>
              <div className="flex gap-2 mt-auto">
                <button onClick={() => navigate(`/courses/${course.id}`)} className="btn-secondary flex-1 text-sm py-2">
                  View <HiArrowRight />
                </button>
                {user?.role === 'student' && (
                  <button onClick={() => handleEnroll(course.id)} disabled={enrolling === course.id}
                    className="btn-primary flex-1 text-sm py-2">
                    {enrolling === course.id
                      ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <><HiCheck /> Enroll</>}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-strong border border-white/20 rounded-3xl p-6 w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold text-white">Create New Course</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-white p-1"><HiX className="text-xl" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">Course Title</label>
                <input className="input" placeholder="Introduction to Python" value={newCourse.title} onChange={e => setNewCourse(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input resize-none" rows={3} placeholder="What will students learn?" value={newCourse.description} onChange={e => setNewCourse(p => ({ ...p, description: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Category</label>
                  <select className="input" value={newCourse.category} onChange={e => setNewCourse(p => ({ ...p, category: e.target.value }))}>
                    {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Level</label>
                  <select className="input" value={newCourse.level} onChange={e => setNewCourse(p => ({ ...p, level: e.target.value }))}>
                    {LEVELS.filter(l => l !== 'All').map(l => <option key={l} value={l} className="capitalize">{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Tags (comma separated)</label>
                  <input className="input" placeholder="python, programming" value={newCourse.tags} onChange={e => setNewCourse(p => ({ ...p, tags: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Total Lessons</label>
                  <input type="number" min="1" max="50" className="input" placeholder="5" value={newCourse.number_of_lessons} onChange={e => setNewCourse(p => ({ ...p, number_of_lessons: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={creating} className="btn-primary flex-1">
                  {creating ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><HiPlus /> Create</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEdit && editCourse && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-strong border border-white/20 rounded-3xl p-6 w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold text-white">Edit Course</h2>
              <button onClick={() => { setShowEdit(false); setEditCourse(null) }} className="text-gray-400 hover:text-white p-1"><HiX className="text-xl" /></button>
            </div>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="label">Course Title</label>
                <input className="input" value={editCourse.title} onChange={e => setEditCourse(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input resize-none" rows={3} value={editCourse.description} onChange={e => setEditCourse(p => ({ ...p, description: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Category</label>
                  <select className="input" value={editCourse.category} onChange={e => setEditCourse(p => ({ ...p, category: e.target.value }))}>
                    {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Level</label>
                  <select className="input" value={editCourse.level} onChange={e => setEditCourse(p => ({ ...p, level: e.target.value }))}>
                    {LEVELS.filter(l => l !== 'All').map(l => <option key={l} value={l} className="capitalize">{l}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Tags (comma separated)</label>
                <input className="input" value={editCourse.tags} onChange={e => setEditCourse(p => ({ ...p, tags: e.target.value }))} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowEdit(false); setEditCourse(null) }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={creating} className="btn-primary flex-1">
                  {creating ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><HiCheck /> Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
