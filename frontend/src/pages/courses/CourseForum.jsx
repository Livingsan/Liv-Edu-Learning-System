import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import { formatDistanceToNow } from 'date-fns'
import {
  HiArrowLeft, HiChat, HiPlus, HiX, HiThumbUp, HiCheckCircle,
  HiTrash, HiBadgeCheck, HiLightningBolt, HiAnnotation
} from 'react-icons/hi'

const CATEGORIES = ['question', 'discussion', 'announcement']
const CATEGORY_COLORS = {
  question: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  discussion: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  announcement: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
}

export default function CourseForum() {
  const { id: courseId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [posts, setPosts] = useState([])
  const [selectedPost, setSelectedPost] = useState(null)
  const [replies, setReplies] = useState([])
  const [loading, setLoading] = useState(true)
  const [repliesLoading, setRepliesLoading] = useState(false)
  const [showNewPost, setShowNewPost] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', content: '', category: 'question' })
  const [replyContent, setReplyContent] = useState('')
  const [posting, setPosting] = useState(false)
  const [replying, setReplying] = useState(false)
  const [courseTitle, setCourseTitle] = useState('')

  useEffect(() => { fetchPosts() }, [courseId])
  useEffect(() => {
    if (selectedPost) fetchReplies(selectedPost.id)
  }, [selectedPost])

  const fetchPosts = async () => {
    setLoading(true)
    try {
      const [postsRes, courseRes] = await Promise.all([
        api.get(`/forum/posts/${courseId}`),
        api.get(`/courses/${courseId}`)
      ])
      setPosts(postsRes.data)
      setCourseTitle(courseRes.data.title)
    } catch { toast.error('Failed to load forum') }
    finally { setLoading(false) }
  }

  const fetchReplies = async (postId) => {
    setRepliesLoading(true)
    try {
      const res = await api.get(`/forum/replies/${postId}`)
      setReplies(res.data)
    } catch {}
    finally { setRepliesLoading(false) }
  }

  const handleCreatePost = async (e) => {
    e.preventDefault()
    if (!newPost.title.trim() || !newPost.content.trim()) return toast.error('Fill all fields')
    setPosting(true)
    try {
      await api.post('/forum/posts', { ...newPost, course_id: courseId })
      toast.success('Post created!')
      setShowNewPost(false)
      setNewPost({ title: '', content: '', category: 'question' })
      fetchPosts()
    } catch { toast.error('Failed to create post') }
    finally { setPosting(false) }
  }

  const handleReply = async (e) => {
    e.preventDefault()
    if (!replyContent.trim()) return
    setReplying(true)
    try {
      await api.post('/forum/replies', { post_id: selectedPost.id, content: replyContent })
      setReplyContent('')
      fetchReplies(selectedPost.id)
      fetchPosts()
    } catch { toast.error('Failed to post reply') }
    finally { setReplying(false) }
  }

  const handleUpvote = async (postId) => {
    try {
      await api.post(`/forum/posts/${postId}/upvote`)
      fetchPosts()
    } catch {}
  }

  const handleResolve = async (postId) => {
    try {
      await api.put(`/forum/posts/${postId}/resolve`)
      toast.success('Marked as resolved!')
      fetchPosts()
      if (selectedPost?.id === postId) setSelectedPost(p => ({ ...p, is_resolved: true }))
    } catch {}
  }

  const handleMarkAnswer = async (replyId) => {
    try {
      await api.put(`/forum/replies/${replyId}/mark-answer`)
      toast.success('Marked as answer!')
      fetchReplies(selectedPost.id)
    } catch {}
  }

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this post?')) return
    try {
      await api.delete(`/forum/posts/${postId}`)
      toast.success('Post deleted')
      if (selectedPost?.id === postId) setSelectedPost(null)
      fetchPosts()
    } catch {}
  }

  const handleDeleteReply = async (replyId) => {
    try {
      await api.delete(`/forum/replies/${replyId}`)
      fetchReplies(selectedPost.id)
    } catch {}
  }

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6 flex-wrap">
        <button onClick={() => navigate(`/courses/${courseId}`)} className="btn-secondary text-sm">
          <HiArrowLeft /> Back to Course
        </button>
        <div className="flex-1">
          <h1 className="page-title flex items-center gap-2 mb-0">
            <HiChat className="text-primary-400" /> Discussion Forum
          </h1>
          <p className="text-gray-500 text-sm">{courseTitle}</p>
        </div>
        <button onClick={() => setShowNewPost(true)} className="btn-primary flex items-center gap-2">
          <HiPlus /> New Post
        </button>
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        {/* Posts List */}
        <div className="lg:col-span-2 space-y-3">
          {posts.length === 0 ? (
            <div className="card text-center py-16">
              <HiAnnotation className="text-5xl text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No posts yet.</p>
              <p className="text-gray-600 text-sm mt-1">Be the first to start a discussion!</p>
            </div>
          ) : posts.map(post => (
            <div key={post.id}
              onClick={() => setSelectedPost(post)}
              className={`card cursor-pointer transition-all hover:-translate-y-0.5 ${selectedPost?.id === post.id ? 'border-primary-500/50 bg-primary-500/5' : ''}`}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${CATEGORY_COLORS[post.category]}`}>
                  {post.category}
                </span>
                <div className="flex items-center gap-2">
                  {post.is_resolved && <span className="text-green-400 text-xs flex items-center gap-1"><HiCheckCircle /> Resolved</span>}
                  <span className="text-gray-500 text-xs">{post.reply_count} replies</span>
                </div>
              </div>
              <h3 className="text-white font-semibold text-sm leading-snug mb-1">{post.title}</h3>
              <p className="text-gray-400 text-xs line-clamp-2 mb-3">{post.content}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-[10px] font-bold text-white">
                    {post.author_name?.[0]?.toUpperCase()}
                  </div>
                  <span className="text-gray-500 text-xs">{post.author_name}</span>
                  {post.author_role === 'lecturer' && <HiBadgeCheck className="text-primary-400 text-xs" title="Lecturer" />}
                </div>
                <span className="text-gray-600 text-xs">
                  {post.created_at ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true }) : ''}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Post Detail & Replies */}
        <div className="lg:col-span-3">
          {selectedPost ? (
            <div className="space-y-4">
              {/* Post Detail */}
              <div className="card">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${CATEGORY_COLORS[selectedPost.category]}`}>
                        {selectedPost.category}
                      </span>
                      {selectedPost.is_resolved && (
                        <span className="text-green-400 text-xs flex items-center gap-1 bg-green-500/10 px-2 py-0.5 rounded-full">
                          <HiCheckCircle /> Resolved
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-display font-bold text-white mb-2">{selectedPost.title}</h2>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold text-white">
                        {selectedPost.author_name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <span className="text-gray-300 text-sm font-medium">{selectedPost.author_name}</span>
                        {selectedPost.author_role === 'lecturer' && <span className="ml-1 text-xs text-primary-400">(Lecturer)</span>}
                        <p className="text-gray-500 text-xs">
                          {selectedPost.created_at ? formatDistanceToNow(new Date(selectedPost.created_at), { addSuffix: true }) : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(selectedPost.author_id === user?.id || ['admin', 'lecturer'].includes(user?.role)) && !selectedPost.is_resolved && (
                      <button onClick={() => handleResolve(selectedPost.id)} className="text-xs text-green-400 hover:text-green-300 bg-green-500/10 px-3 py-1.5 rounded-lg">
                        ✓ Mark Resolved
                      </button>
                    )}
                    {(selectedPost.author_id === user?.id || ['admin', 'lecturer'].includes(user?.role)) && (
                      <button onClick={() => handleDeletePost(selectedPost.id)} className="text-gray-500 hover:text-red-400 p-1.5">
                        <HiTrash />
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-gray-300 leading-relaxed whitespace-pre-wrap text-sm mb-4 p-4 bg-dark-700/30 rounded-xl">
                  {selectedPost.content}
                </div>
                <button onClick={() => handleUpvote(selectedPost.id)} className="flex items-center gap-1.5 text-gray-400 hover:text-primary-400 text-sm transition-colors">
                  <HiThumbUp /> {selectedPost.upvotes || 0} upvotes
                </button>
              </div>

              {/* Replies */}
              <div className="card">
                <h3 className="section-title text-sm"><HiChat /> Replies ({replies.length})</h3>
                {repliesLoading ? (
                  <div className="flex justify-center py-8"><LoadingSpinner size="sm" /></div>
                ) : (
                  <div className="space-y-4 mb-6">
                    {replies.length === 0 && <p className="text-gray-500 text-sm text-center py-4">No replies yet. Be the first to respond!</p>}
                    {replies.map(reply => (
                      <div key={reply.id} className={`p-4 rounded-xl border ${reply.is_answer ? 'bg-green-500/5 border-green-500/30' : 'bg-dark-700/30 border-white/5'}`}>
                        {reply.is_answer && (
                          <div className="flex items-center gap-1.5 text-green-400 text-xs font-semibold mb-2">
                            <HiCheckCircle /> Accepted Answer
                          </div>
                        )}
                        <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap mb-3">{reply.content}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-accent-500 to-primary-500 flex items-center justify-center text-[10px] font-bold text-white">
                              {reply.author_name?.[0]?.toUpperCase()}
                            </div>
                            <span className="text-gray-400 text-xs">{reply.author_name}</span>
                            {reply.author_role === 'lecturer' && <HiBadgeCheck className="text-primary-400 text-xs" />}
                            <span className="text-gray-600 text-xs">
                              {reply.created_at ? formatDistanceToNow(new Date(reply.created_at), { addSuffix: true }) : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {['lecturer', 'admin'].includes(user?.role) && !reply.is_answer && (
                              <button onClick={() => handleMarkAnswer(reply.id)} className="text-[10px] text-green-400 hover:text-green-300 bg-green-500/10 px-2 py-1 rounded-md">
                                Mark Answer
                              </button>
                            )}
                            {(reply.author_id === user?.id || ['admin', 'lecturer'].includes(user?.role)) && (
                              <button onClick={() => handleDeleteReply(reply.id)} className="text-gray-600 hover:text-red-400 p-1">
                                <HiTrash className="text-xs" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Input */}
                <form onSubmit={handleReply} className="flex gap-2 items-end">
                  <textarea
                    className="input flex-1 resize-none text-sm"
                    rows={3}
                    placeholder="Write your reply..."
                    value={replyContent}
                    onChange={e => setReplyContent(e.target.value)}
                  />
                  <button type="submit" disabled={replying || !replyContent.trim()} className="btn-primary px-5 py-3 self-end">
                    {replying ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <HiLightningBolt />}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="card text-center py-24">
              <HiChat className="text-6xl text-gray-700 mx-auto mb-4" />
              <p className="text-gray-400">Select a post to view the discussion</p>
            </div>
          )}
        </div>
      </div>

      {/* New Post Modal */}
      {showNewPost && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-strong border border-white/20 rounded-3xl p-6 w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-bold text-white">Create New Post</h2>
              <button onClick={() => setShowNewPost(false)} className="text-gray-400 hover:text-white"><HiX className="text-xl" /></button>
            </div>
            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="label">Category</label>
                <div className="flex gap-2">
                  {CATEGORIES.map(cat => (
                    <button key={cat} type="button"
                      onClick={() => setNewPost(p => ({ ...p, category: cat }))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-all ${newPost.category === cat ? CATEGORY_COLORS[cat] : 'bg-dark-700/50 text-gray-400 border-white/10'}`}>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Title</label>
                <input className="input" placeholder="What's your question or topic?" value={newPost.title}
                  onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Details</label>
                <textarea className="input resize-none" rows={5} placeholder="Explain in detail..."
                  value={newPost.content} onChange={e => setNewPost(p => ({ ...p, content: e.target.value }))} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowNewPost(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={posting} className="btn-primary flex-1">
                  {posting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><HiPlus /> Post</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
