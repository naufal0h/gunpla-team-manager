import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { 
  CheckSquare, 
  Filter, 
  Calendar, 
  User, 
  FolderKanban,
  Loader2,
  ArrowRight
} from 'lucide-react'
import { format } from 'date-fns'

function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    try {
      const response = await axios.get('/api/tasks', { withCredentials: true })
      setTasks(response.data)
    } catch (error) {
      console.error('Failed to fetch tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredTasks = tasks.filter(task => {
    if (filter === 'ALL') return true
    if (filter === 'TODO') return task.status === 'TODO'
    if (filter === 'IN_PROGRESS') return task.status === 'IN_PROGRESS'
    if (filter === 'DONE') return task.status === 'DONE'
    if (filter === 'MY_TASKS') return task.assigned_to === null // Will be filtered by backend
    return true
  })

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'CRITICAL': return 'text-purple-400 bg-purple-500/20 border-purple-500/30'
      case 'HIGH': return 'text-red-400 bg-red-500/20 border-red-500/30'
      case 'MEDIUM': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30'
      case 'LOW': return 'text-green-400 bg-green-500/20 border-green-500/30'
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'DONE': return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'IN_PROGRESS': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'TODO': return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    }
  }

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const task = tasks.find(t => t.id === taskId)
      await axios.put(`/api/tasks/${taskId}`, {
        ...task,
        status: newStatus
      }, { withCredentials: true })
      fetchTasks()
    } catch (error) {
      console.error('Failed to update task:', error)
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">All Tasks</h1>
          <p className="text-gray-400">Manage and track your build tasks</p>
        </div>
        <div className="flex items-center space-x-2">
          <Filter size={20} className="text-gray-400" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-gundam-gray border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-gundam-blue"
          >
            <option value="ALL">All Tasks</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Completed</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="card py-4">
          <p className="text-gray-400 text-sm mb-1">Total</p>
          <p className="text-2xl font-bold text-white">{tasks.length}</p>
        </div>
        <div className="card py-4">
          <p className="text-gray-400 text-sm mb-1">To Do</p>
          <p className="text-2xl font-bold text-white">
            {tasks.filter(t => t.status === 'TODO').length}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-gray-400 text-sm mb-1">In Progress</p>
          <p className="text-2xl font-bold text-blue-400">
            {tasks.filter(t => t.status === 'IN_PROGRESS').length}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-gray-400 text-sm mb-1">Done</p>
          <p className="text-2xl font-bold text-green-400">
            {tasks.filter(t => t.status === 'DONE').length}
          </p>
        </div>
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <div className="card text-center py-16">
          <CheckSquare size={64} className="mx-auto text-gray-500 mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No tasks found</h3>
          <p className="text-gray-400">
            {filter === 'ALL' 
              ? "You don't have any tasks yet. Create a project and add tasks!"
              : "No tasks match the selected filter."
            }
          </p>
          {filter !== 'ALL' && (
            <button
              onClick={() => setFilter('ALL')}
              className="text-gundam-blue hover:underline mt-4"
            >
              Show all tasks
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <div 
              key={task.id}
              className="card hover:border-gundam-blue transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <h3 className={`text-lg font-medium ${task.status === 'DONE' ? 'line-through text-gray-500' : 'text-white'}`}>
                      {task.title}
                    </h3>
                    <span className={`status-badge ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                    <span className={`status-badge ${getStatusColor(task.status)}`}>
                      {task.status}
                    </span>
                  </div>
                  
                  <p className="text-gray-400 mb-4">{task.description || 'No description'}</p>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <Link 
                      to={`/projects/${task.project_id}`}
                      className="flex items-center text-gundam-blue hover:underline"
                    >
                      <FolderKanban size={14} className="mr-1" />
                      {task.project_name}
                      {task.gunpla_model && ` (${task.gunpla_model})`}
                    </Link>
                    
                    {task.assigned_name && (
                      <span className="flex items-center text-gray-400">
                        <User size={14} className="mr-1" />
                        {task.assigned_name}
                      </span>
                    )}
                    
                    {task.due_date && (
                      <span className={`flex items-center ${new Date(task.due_date) < new Date() && task.status !== 'DONE' ? 'text-red-400' : 'text-gray-400'}`}>
                        <Calendar size={14} className="mr-1" />
                        Due {format(new Date(task.due_date), 'MMM d, yyyy')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Actions */}
                <div className="flex flex-col space-y-2 ml-4">
                  {task.status !== 'TODO' && (
                    <button
                      onClick={() => updateTaskStatus(task.id, 'TODO')}
                      className="p-2 text-gray-500 hover:text-white hover:bg-gundam-gray rounded transition-colors"
                      title="Mark as To Do"
                    >
                      <span className="text-xs">To Do</span>
                    </button>
                  )}
                  {task.status !== 'IN_PROGRESS' && (
                    <button
                      onClick={() => updateTaskStatus(task.id, 'IN_PROGRESS')}
                      className="p-2 text-blue-500 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors"
                      title="Mark as In Progress"
                    >
                      <span className="text-xs">In Progress</span>
                    </button>
                  )}
                  {task.status !== 'DONE' && (
                    <button
                      onClick={() => updateTaskStatus(task.id, 'DONE')}
                      className="p-2 text-green-500 hover:text-green-400 hover:bg-green-500/10 rounded transition-colors"
                      title="Mark as Done"
                    >
                      <span className="text-xs">Done</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Tasks
