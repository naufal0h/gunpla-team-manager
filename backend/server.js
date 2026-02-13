const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'gunpla-build-together-secret-key-2024';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Auth Middleware
const authenticateToken = async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, teamName } = req.body;

    // Check if user exists
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Create user
    const userId = uuidv4();
    const hashedPassword = await bcrypt.hash(password, 10);
    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;

    const newUser = await pool.query(
      'INSERT INTO users (id, email, password, name, avatar_url) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, name, avatar_url',
      [userId, email, hashedPassword, name, avatarUrl]
    );

    // Create team if provided
    let team = null;
    if (teamName) {
      const teamId = uuidv4();
      const newTeam = await pool.query(
        'INSERT INTO teams (id, name) VALUES ($1, $2) RETURNING *',
        [teamId, teamName]
      );
      team = newTeam.rows[0];

      // Add user as admin
      await pool.query(
        'INSERT INTO team_members (id, team_id, user_id, role) VALUES ($1, $2, $3, $4)',
        [uuidv4(), teamId, userId, 'ADMIN']
      );
    }

    // Generate token
    const token = jwt.sign({ userId, teamId: team?.id }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ 
      user: newUser.rows[0],
      team
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get user's team
    const teamMemberResult = await pool.query(
      `SELECT tm.*, t.name as team_name, t.description as team_description 
       FROM team_members tm 
       JOIN teams t ON tm.team_id = t.id 
       WHERE tm.user_id = $1 LIMIT 1`,
      [user.id]
    );

    const teamMember = teamMemberResult.rows[0];
    const token = jwt.sign({ 
      userId: user.id, 
      teamId: teamMember?.team_id 
    }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ 
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar_url: user.avatar_url,
        role: teamMember?.role
      },
      team: teamMember ? {
        id: teamMember.team_id,
        name: teamMember.team_name,
        description: teamMember.team_description
      } : null
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully' });
});

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const userResult = await pool.query(
      'SELECT id, email, name, avatar_url FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const teamMemberResult = await pool.query(
      `SELECT tm.*, t.name as team_name, t.description as team_description 
       FROM team_members tm 
       JOIN teams t ON tm.team_id = t.id 
       WHERE tm.user_id = $1 LIMIT 1`,
      [req.user.userId]
    );

    const teamMember = teamMemberResult.rows[0];

    res.json({ 
      user: {
        ...userResult.rows[0],
        role: teamMember?.role
      },
      team: teamMember ? {
        id: teamMember.team_id,
        name: teamMember.team_name,
        description: teamMember.team_description
      } : null
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// ==================== TEAMS ROUTES ====================

// Get all teams for user
app.get('/api/teams', authenticateToken, async (req, res) => {
  try {
    const teamsResult = await pool.query(
      `SELECT t.*, tm.role 
       FROM teams t 
       JOIN team_members tm ON t.id = tm.team_id 
       WHERE tm.user_id = $1`,
      [req.user.userId]
    );
    res.json(teamsResult.rows);
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Failed to get teams' });
  }
});

// Get team members
app.get('/api/teams/:id/members', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user is team member
    const memberCheck = await pool.query(
      'SELECT * FROM team_members WHERE team_id = $1 AND user_id = $2',
      [id, req.user.userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Not a team member' });
    }

    const membersResult = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, tm.role, tm.joined_at
       FROM users u
       JOIN team_members tm ON u.id = tm.user_id
       WHERE tm.team_id = $1`,
      [id]
    );

    res.json(membersResult.rows);
  } catch (error) {
    console.error('Get team members error:', error);
    res.status(500).json({ error: 'Failed to get team members' });
  }
});

// Create team
app.post('/api/teams', authenticateToken, async (req, res) => {
  try {
    const { name, description } = req.body;
    const teamId = uuidv4();

    const newTeam = await pool.query(
      'INSERT INTO teams (id, name, description) VALUES ($1, $2, $3) RETURNING *',
      [teamId, name, description]
    );

    // Add creator as admin
    await pool.query(
      'INSERT INTO team_members (id, team_id, user_id, role) VALUES ($1, $2, $3, $4)',
      [uuidv4(), teamId, req.user.userId, 'ADMIN']
    );

    res.status(201).json(newTeam.rows[0]);
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

// ==================== PROJECTS ROUTES ====================

// Get all projects for user's team
app.get('/api/projects', authenticateToken, async (req, res) => {
  try {
    // Get user's team
    const teamMemberResult = await pool.query(
      'SELECT team_id FROM team_members WHERE user_id = $1 LIMIT 1',
      [req.user.userId]
    );

    if (teamMemberResult.rows.length === 0) {
      return res.json([]);
    }

    const teamId = teamMemberResult.rows[0].team_id;

    const projectsResult = await pool.query(
      `SELECT p.*, 
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'DONE') as completed_tasks,
        (SELECT COUNT(*) FROM build_stages WHERE project_id = p.id) as total_stages,
        (SELECT COUNT(*) FROM build_stages WHERE project_id = p.id AND is_completed = true) as completed_stages
       FROM projects p 
       WHERE p.team_id = $1 
       ORDER BY p.created_at DESC`,
      [teamId]
    );

    res.json(projectsResult.rows);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Failed to get projects' });
  }
});

// Get single project
app.get('/api/projects/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const projectResult = await pool.query(
      `SELECT p.*, t.name as team_name
       FROM projects p
       JOIN teams t ON p.team_id = t.id
       WHERE p.id = $1`,
      [id]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get build stages
    const stagesResult = await pool.query(
      `SELECT * FROM build_stages 
       WHERE project_id = $1 
       ORDER BY order_index`,
      [id]
    );

    // Get tasks
    const tasksResult = await pool.query(
      `SELECT t.*, u.name as assigned_name, u.avatar_url as assigned_avatar
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.project_id = $1
       ORDER BY t.created_at DESC`,
      [id]
    );

    res.json({
      ...projectResult.rows[0],
      build_stages: stagesResult.rows,
      tasks: tasksResult.rows
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Failed to get project' });
  }
});

// Create project
app.post('/api/projects', authenticateToken, async (req, res) => {
  try {
    const { name, description, gunpla_model, deadline } = req.body;

    // Get user's team
    const teamMemberResult = await pool.query(
      'SELECT team_id FROM team_members WHERE user_id = $1 LIMIT 1',
      [req.user.userId]
    );

    if (teamMemberResult.rows.length === 0) {
      return res.status(400).json({ error: 'User not in any team' });
    }

    const teamId = teamMemberResult.rows[0].team_id;
    const projectId = uuidv4();

    const newProject = await pool.query(
      `INSERT INTO projects (id, team_id, name, description, gunpla_model, deadline) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
      [projectId, teamId, name, description, gunpla_model, deadline]
    );

    // Create default build stages
    const defaultStages = [
      'Snap Build', 'Panel Lining', 'Nub Removal', 'Seam Line Removal',
      'Priming', 'Painting', 'Decals', 'Weathering', 'Top Coat', 'Photography'
    ];

    for (let i = 0; i < defaultStages.length; i++) {
      await pool.query(
        `INSERT INTO build_stages (id, project_id, stage_name, order_index) 
         VALUES ($1, $2, $3, $4)`,
        [uuidv4(), projectId, defaultStages[i], i]
      );
    }

    res.status(201).json(newProject.rows[0]);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Update project
app.put('/api/projects/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, gunpla_model, status, deadline } = req.body;

    const updatedProject = await pool.query(
      `UPDATE projects 
       SET name = $1, description = $2, gunpla_model = $3, status = $4, deadline = $5
       WHERE id = $6 
       RETURNING *`,
      [name, description, gunpla_model, status, deadline, id]
    );

    if (updatedProject.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(updatedProject.rows[0]);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// Delete project
app.delete('/api/projects/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query('DELETE FROM projects WHERE id = $1', [id]);
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// Update build stage
app.patch('/api/build-stages/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_completed } = req.body;

    const updatedStage = await pool.query(
      `UPDATE build_stages 
       SET is_completed = $1, completed_at = $2
       WHERE id = $3 
       RETURNING *`,
      [is_completed, is_completed ? new Date() : null, id]
    );

    if (updatedStage.rows.length === 0) {
      return res.status(404).json({ error: 'Stage not found' });
    }

    res.json(updatedStage.rows[0]);
  } catch (error) {
    console.error('Update stage error:', error);
    res.status(500).json({ error: 'Failed to update stage' });
  }
});

// ==================== TASKS ROUTES ====================

// Get all tasks for user
app.get('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const tasksResult = await pool.query(
      `SELECT t.*, p.name as project_name, p.gunpla_model, u.name as assigned_name
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.assigned_to = $1 OR p.team_id IN (
         SELECT team_id FROM team_members WHERE user_id = $1
       )
       ORDER BY t.created_at DESC`,
      [req.user.userId]
    );

    res.json(tasksResult.rows);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to get tasks' });
  }
});

// Create task
app.post('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const { project_id, title, description, assigned_to, priority, due_date } = req.body;
    const taskId = uuidv4();

    const newTask = await pool.query(
      `INSERT INTO tasks (id, project_id, title, description, assigned_to, priority, due_date) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING *`,
      [taskId, project_id, title, description, assigned_to, priority, due_date]
    );

    res.status(201).json(newTask.rows[0]);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update task
app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status, assigned_to, priority, due_date } = req.body;

    const updatedTask = await pool.query(
      `UPDATE tasks 
       SET title = $1, description = $2, status = $3, assigned_to = $4, priority = $5, due_date = $6
       WHERE id = $7 
       RETURNING *`,
      [title, description, status, assigned_to, priority, due_date, id]
    );

    if (updatedTask.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(updatedTask.rows[0]);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Delete task
app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// ==================== DASHBOARD ROUTES ====================

// Get dashboard stats
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    // Get user's team
    const teamMemberResult = await pool.query(
      'SELECT team_id FROM team_members WHERE user_id = $1 LIMIT 1',
      [req.user.userId]
    );

    if (teamMemberResult.rows.length === 0) {
      return res.json({
        totalProjects: 0,
        totalTasks: 0,
        completedTasks: 0,
        inProgressProjects: 0
      });
    }

    const teamId = teamMemberResult.rows[0].team_id;

    // Project stats
    const projectStats = await pool.query(
      `SELECT 
        COUNT(*) as total_projects,
        COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) as in_progress,
        COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) as completed
       FROM projects WHERE team_id = $1`,
      [teamId]
    );

    // Task stats
    const taskStats = await pool.query(
      `SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'DONE' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'IN_PROGRESS' THEN 1 END) as in_progress_tasks,
        COUNT(CASE WHEN status = 'TODO' THEN 1 END) as todo_tasks
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       WHERE p.team_id = $1`,
      [teamId]
    );

    // Recent projects
    const recentProjects = await pool.query(
      `SELECT p.*, 
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id AND status = 'DONE') as completed_tasks
       FROM projects p 
       WHERE p.team_id = $1 
       ORDER BY p.created_at DESC 
       LIMIT 5`,
      [teamId]
    );

    // My tasks
    const myTasks = await pool.query(
      `SELECT t.*, p.name as project_name, p.gunpla_model
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       WHERE t.assigned_to = $1 AND t.status != 'DONE'
       ORDER BY t.due_date ASC
       LIMIT 5`,
      [req.user.userId]
    );

    // Team members
    const teamMembers = await pool.query(
      `SELECT u.id, u.name, u.avatar_url, tm.role,
        (SELECT COUNT(*) FROM tasks WHERE assigned_to = u.id AND status != 'DONE') as active_tasks
       FROM users u
       JOIN team_members tm ON u.id = tm.user_id
       WHERE tm.team_id = $1`,
      [teamId]
    );

    res.json({
      projects: projectStats.rows[0],
      tasks: taskStats.rows[0],
      recentProjects: recentProjects.rows,
      myTasks: myTasks.rows,
      teamMembers: teamMembers.rows
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to get dashboard data' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Gunpla Team Manager API running on http://localhost:${PORT}`);
  console.log(`📊 PostgreSQL database connected`);
});
