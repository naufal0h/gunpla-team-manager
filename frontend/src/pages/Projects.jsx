import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { 
  Plus, 
  FolderKanban, 
  Calendar, 
  CheckSquare,
  Loader2,
  AlertCircle
} from 'lucide-react'
import { format } from 'date-fns'

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    gunpla_model: '',
    deadline: ''
  })

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      const response = await axios.get('/api/projects', { withCredentials: true })
      setProjects(response.data)
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await axios.post('/api/projects', formData, { withCredentials: true })
      setShowModal(false)
      setFormData({ name: '', description: '', gunpla_model: '', deadline: '' })
      fetchProjects()
    } catch (error) {
      console.error('Failed to create project:', error)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'IN_PROGRESS': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'PLANNING': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-gundam-blue" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Projects</h1>
          <p className="text-gray-400">Manage your Gunpla build projects</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>New Project</span>
        </button>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="card text-center py-16">
          <FolderKanban size={64} className="mx-auto text-gray-500 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No projects yet</h3>
          <p className="text-gray-400 mb-6">Create your first Gunpla build project</p>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary"
          >
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="card hover:border-gundam-blue transition-colors group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-gundam-blue to-gundam-red rounded-lg flex items-center justify-center">
                  <FolderKanban className="text-white" size={24} />
                </div>
                <span className={`status-badge ${getStatusColor(project.status)}`}>
                  {project.status}
                </span>
              </div>

              <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-gundam-blue transition-colors">
                {project.name}
              </h3>
              <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                {project.description || 'No description'}
              </p>

              <div className="space-y-2 text-sm">
                <div className="flex items-center text-gray-400">
                  <span className="text-gray-500 w-20">Model:</span>
                  <span className="text-white">{project.gunpla_model || 'Not specified'}</span>
                </div>
                {project.deadline && (
                  <div className="flex items-center text-gray-400">
                    <Calendar size={14} className="mr-2" />
                    <span>Due {format(new Date(project.deadline), 'MMM d, yyyy')}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gundam-gray">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center text-gray-400">
                    <CheckSquare size={14} className="mr-2" />
                    <span>{project.completed_tasks || 0}/{project.total_tasks || 0} tasks</span>
                  </div>
                  <div className="text-gray-400">
                    {project.completed_stages || 0}/{project.total_stages || 0} stages
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="card w-full max-w-md">
            <h2 className="text-xl font-semibold text-white mb-6">Create New Project</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="input-field"
                  placeholder="RX-78-2 Group Build"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="input-field"
                  rows="3"
                  placeholder="Describe your build project..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Gunpla Model
                </label>
                <input
                  type="text"
                  value={formData.gunpla_model}
                  onChange={(e) => setFormData({...formData, gunpla_model: e.target.value})}
                  className="input-field"
                  placeholder="MG RX-78-2 Gundam Ver.3.0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Deadline
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({...formData, deadline: e.target.value})}
                  className="input-field"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Projects
