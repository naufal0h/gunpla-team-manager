import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { 
  ArrowLeft, 
  CheckCircle2, 
  Circle, 
  Plus, 
  Trash2, 
  Edit2,
  Calendar,
  User,
  Flag,
  Loader2
} from 'lucide-react'
import { format } from 'date-fns'

function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [teamMembers, setTeamMembers] = useState([])
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    priority: 'MEDIUM',
    due_date: ''
  })

  useEffect(() => {
    fetchProject()
    fetchTeamMembers()
  }, [id])

  const fetchProject = async () => {
    try {
      const response = await axios.get(`/api/projects/${id}`, { withCredentials: true })
      setProject(response.data)
    } catch (error) {
      console.error('Failed to fetch project:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTeamMembers = async () => {
    try {
      const response = await axios.get('/api/teams', { withCredentials: true })
      if (response.data.length > 0) {
        const membersRes = await axios.get(`/api/teams/${response.data[0].id}/members`, { withCredentials: true })
        setTeamMembers(membersRes.data)
      }
    } catch (error) {
      console.error('Failed to fetch team members:', error)
    }
  }

  const toggleStage = async (stageId, isCompleted) => {
    try {
      await axios.patch(`/api/build-stages/${stageId}`, 
        { is_completed: !isCompleted }, 
        { withCredentials: true }
      )
      fetchProject()
    } catch (error) {
      console.error('Failed to update stage:', error)
    }
  }

  const createTask = async (e) => {
    e.preventDefault()
    try {
      await axios.post('/api/tasks', {
        ...taskForm,
        project_id: id
      }, { withCredentials: true })
      setShowTaskModal(false)
      setTaskForm({ title: '', description: '', assigned_to: '', priority: 'MEDIUM', due_date: '' })
      fetchProject()
    } catch (error) {
      console.error('Failed to create task:', error)
    }
  }

  const deleteTask = async (taskId) => {
    if (!confirm('Are you sure you want to delete this task?')) return
    try {
      await axios.delete(`/api/tasks/${taskId}`, { withCredentials: true })
      fetchProject()
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'CRITICAL': return 'text-purple-400 bg-purple-500/20'
      case 'HIGH': return 'text-red-400 bg-red-500/20'
      case 'MEDIUM': return 'text-yellow-400 bg-yellow-500/20'
      case 'LOW': return 'text-green-400 bg-green-500/20'
      default: return 'text-gray-400 bg-gray-500/20'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'DONE': return <CheckCircle2 className="text-green-500" size={20} />
      case 'IN_PROGRESS': return <Circle className="text-blue-500" size={20} />
      default: return <Circle className="text-gray-500" size={20} />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-gundam-blue" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="card text-center py-16">
          <p className="text-gray-400">Project not found</p>
          <Link to="/projects" className="text-gundam-blue hover:underline mt-4 inline-block">
            Back to Projects
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back Button */}
      <Link 
        to="/projects" 
        className="inline-flex items-center text-gray-400 hover:text-white mb-6"
      >
        <ArrowLeft size={20} className="mr-2" />
        Back to Projects
      </Link>

      {/* Project Header */}
      <div className="card mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">{project.name}</h1>
            <p className="text-gray-400 mb-4">{project.description || 'No description'}</p>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="text-gray-400">
                <span className="text-gray-500">Model:</span>{' '}
                <span className="text-white">{project.gunpla_model || 'Not specified'}</span>
              </span>
              {project.deadline && (
                <span className="flex items-center text-gray-400">
                  <Calendar size={14} className="mr-1" />
                  Due {format(new Date(project.deadline), 'MMM d, yyyy')}
                </span>
              )}
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                project.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                project.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-400' :
                'bg-yellow-500/20 text-yellow-400'
              }`}>
                {project.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Build Stages */}
        <div className="card">
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
            <CheckCircle2 className="mr-2 text-gundam-blue" size={24} />
            Build Stages
          </h2>
          <div className="space-y-3">
            {project.build_stages?.map((stage) => (
              <div 
                key={stage.id}
                onClick={() => toggleStage(stage.id, stage.is_completed)}
                className={`flex items-center p-4 rounded-lg cursor-pointer transition-colors ${
                  stage.is_completed 
                    ? 'bg-green-500/10 border border-green-500/30' 
                    : 'bg-gundam-gray/50 hover:bg-gundam-gray border border-transparent'
                }`}
              >
                {stage.is_completed ? (
                  <CheckCircle2 className="text-green-500 mr-3" size={24} />
                ) : (
                  <Circle className="text-gray-500 mr-3" size={24} />
                )}
                <div className="flex-1">
                  <h3 className={`font-medium ${stage.is_completed ? 'text-green-400 line-through' : 'text-white'}`}>
                    {stage.stage_name}
                  </h3>
                  <p className="text-sm text-gray-500">{stage.description}</p>
                </div>
                {stage.is_completed && stage.completed_at && (
                  <span className="text-xs text-green-500">
                    {format(new Date(stage.completed_at), 'MMM d')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Tasks */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center">
              <Flag className="mr-2 text-gundam-red" size={24} />
              Tasks
            </h2>
            <button
              onClick={() => setShowTaskModal(true)}
              className="btn-primary flex items-center space-x-2 text-sm"
            >
              <Plus size={16} />
              <span>Add Task</span>
            </button>
          </div>

          {project.tasks?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No tasks yet</p>
              <button
                onClick={() => setShowTaskModal(true)}
                className="text-gundam-blue hover:underline mt-2"
              >
                Create your first task
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {project.tasks?.map((task) => (
                <div 
                  key={task.id}
                  className="bg-gundam-gray/50 rounded-lg p-4 hover:bg-gundam-gray transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        {getStatusIcon(task.status)}
                        <h3 className={`font-medium ${task.status === 'DONE' ? 'line-through text-gray-500' : 'text-white'}`}>
                          {task.title}
                        </h3>
                      </div>
                      <p className="text-sm text-gray-400 mb-3">{task.description}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`px-2 py-1 rounded ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        {task.assigned_name && (
                          <span className="flex items-center text-gray-500">
                            <User size={12} className="mr-1" />
                            {task.assigned_name}
                          </span>
                        )}
                        {task.due_date && (
                          <span className="text-gray-500">
                            Due {format(new Date(task.due_date), 'MMM d')}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="p-2 text-gray-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="card w-full max-w-md">
            <h2 className="text-xl font-semibold text-white mb-6">Add New Task</h2>
            <form onSubmit={createTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                  className="input-field"
                  placeholder="Panel line the torso"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                  className="input-field"
                  rows="2"
                  placeholder="Add details about this task..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Assigned To
                </label>
                <select
                  value={taskForm.assigned_to}
                  onChange={(e) => setTaskForm({...taskForm, assigned_to: e.target.value})}
                  className="input-field"
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({...taskForm, priority: e.target.value})}
                    className="input-field"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskForm.due_date}
                    onChange={(e) => setTaskForm({...taskForm, due_date: e.target.value})}
                    className="input-field"
                  />
                </div>
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProjectDetail
