import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import axios from 'axios'
import { 
  FolderKanban, 
  CheckSquare, 
  Users, 
  TrendingUp, 
  Clock,
  AlertCircle,
  Loader2
} from 'lucide-react'
import { format } from 'date-fns'

function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/dashboard', { withCredentials: true })
      setStats(response.data)
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'CRITICAL': return 'priority-critical'
      case 'HIGH': return 'priority-high'
      case 'MEDIUM': return 'priority-medium'
      case 'LOW': return 'priority-low'
      default: return 'priority-medium'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'DONE': return 'bg-green-500/20 text-green-400'
      case 'IN_PROGRESS': return 'bg-blue-500/20 text-blue-400'
      case 'TODO': return 'bg-gray-500/20 text-gray-400'
      default: return 'bg-gray-500/20 text-gray-400'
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
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-gray-400">
          Here's what's happening with your Gunpla builds
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Projects</p>
              <p className="text-2xl font-bold text-white">
                {stats?.projects?.total_projects || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-gundam-blue/20 rounded-lg flex items-center justify-center">
              <FolderKanban className="text-gundam-blue" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Tasks</p>
              <p className="text-2xl font-bold text-white">
                {stats?.tasks?.in_progress_tasks || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <Clock className="text-yellow-500" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Completed</p>
              <p className="text-2xl font-bold text-white">
                {stats?.tasks?.completed_tasks || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <CheckSquare className="text-green-500" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Team Members</p>
              <p className="text-2xl font-bold text-white">
                {stats?.teamMembers?.length || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Users className="text-purple-500" size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* My Tasks */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center space-x-2">
              <CheckSquare size={20} className="text-gundam-blue" />
              <span>My Tasks</span>
            </h2>
            <Link to="/tasks" className="text-gundam-blue hover:text-blue-400 text-sm">
              View all
            </Link>
          </div>

          {stats?.myTasks?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CheckSquare size={48} className="mx-auto mb-4 opacity-50" />
              <p>No active tasks assigned to you</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats?.myTasks?.map((task) => (
                <div 
                  key={task.id} 
                  className="bg-gundam-gray/50 rounded-lg p-4 hover:bg-gundam-gray transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-white font-medium mb-1">{task.title}</h3>
                      <p className="text-gray-400 text-sm mb-2">{task.project_name}</p>
                      <div className="flex items-center space-x-2">
                        <span className={`status-badge ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        <span className={`status-badge ${getStatusColor(task.status)}`}>
                          {task.status}
                        </span>
                      </div>
                    </div>
                    {task.due_date && (
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Due</p>
                        <p className="text-sm text-gray-300">
                          {format(new Date(task.due_date), 'MMM d')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Projects */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center space-x-2">
              <FolderKanban size={20} className="text-gundam-red" />
              <span>Recent Projects</span>
            </h2>
            <Link to="/projects" className="text-gundam-blue hover:text-blue-400 text-sm">
              View all
            </Link>
          </div>

          {stats?.recentProjects?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FolderKanban size={48} className="mx-auto mb-4 opacity-50" />
              <p>No projects yet</p>
              <Link to="/projects" className="text-gundam-blue hover:underline mt-2 inline-block">
                Create your first project
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {stats?.recentProjects?.map((project) => (
                <Link 
                  key={project.id} 
                  to={`/projects/${project.id}`}
                  className="block bg-gundam-gray/50 rounded-lg p-4 hover:bg-gundam-gray transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-white font-medium mb-1">{project.name}</h3>
                      <p className="text-gray-400 text-sm mb-2">{project.gunpla_model}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span className="flex items-center space-x-1">
                          <CheckSquare size={14} />
                          <span>{project.completed_tasks}/{project.total_tasks} tasks</span>
                        </span>
                      </div>
                    </div>
                    <span className={`status-badge ${
                      project.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                      project.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {project.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team Members */}
      {stats?.teamMembers?.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-xl font-semibold text-white mb-6 flex items-center space-x-2">
            <Users size={20} className="text-gundam-accent" />
            <span>Team Members</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {stats.teamMembers.map((member) => (
              <div key={member.id} className="text-center">
                <img
                  src={member.avatar_url}
                  alt={member.name}
                  className="w-12 h-12 rounded-full bg-gundam-gray mx-auto mb-2"
                />
                <p className="text-white text-sm font-medium truncate">{member.name}</p>
                <p className="text-gray-500 text-xs">{member.role}</p>
                {member.active_tasks > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gundam-blue/20 text-gundam-blue mt-1">
                    {member.active_tasks} tasks
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
