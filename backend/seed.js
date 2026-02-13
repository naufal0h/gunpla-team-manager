const pool = require('./db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const seedDatabase = async () => {
  try {
    console.log('Seeding database with Gunpla data...\n');

    // Clear existing data (in reverse order of dependencies)
    await pool.query('DELETE FROM comments');
    await pool.query('DELETE FROM tasks');
    await pool.query('DELETE FROM build_stages');
    await pool.query('DELETE FROM projects');
    await pool.query('DELETE FROM team_members');
    await pool.query('DELETE FROM teams');
    await pool.query('DELETE FROM users');
    console.log('✓ Cleared existing data');

    // Create users
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const users = [
      {
        id: uuidv4(),
        email: 'amuro@whitebase.com',
        password: hashedPassword,
        name: 'Amuro Ray',
        avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amuro'
      },
      {
        id: uuidv4(),
        email: 'char@zeon.com',
        password: hashedPassword,
        name: 'Char Aznable',
        avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Char'
      },
      {
        id: uuidv4(),
        email: 'kira@archangel.com',
        password: hashedPassword,
        name: 'Kira Yamato',
        avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Kira'
      },
      {
        id: uuidv4(),
        email: 'domon@shining.com',
        password: hashedPassword,
        name: 'Domon Kasshu',
        avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Domon'
      }
    ];

    for (const user of users) {
      await pool.query(
        'INSERT INTO users (id, email, password, name, avatar_url) VALUES ($1, $2, $3, $4, $5)',
        [user.id, user.email, user.password, user.name, user.avatar_url]
      );
    }
    console.log('✓ Created 4 users (Amuro, Char, Kira, Domon)');

    // Create teams
    const teams = [
      {
        id: uuidv4(),
        name: 'White Base Builders',
        description: 'Earth Federation elite Gunpla building team'
      },
      {
        id: uuidv4(),
        name: 'Zeon Custom Works',
        description: 'Principality of Zeon custom Gunpla specialists'
      }
    ];

    for (const team of teams) {
      await pool.query(
        'INSERT INTO teams (id, name, description) VALUES ($1, $2, $3)',
        [team.id, team.name, team.description]
      );
    }
    console.log('✓ Created 2 teams');

    // Create team members
    const teamMembers = [
      { team_id: teams[0].id, user_id: users[0].id, role: 'ADMIN' },  // Amuro - White Base Admin
      { team_id: teams[0].id, user_id: users[2].id, role: 'MEMBER' },  // Kira - White Base Member
      { team_id: teams[1].id, user_id: users[1].id, role: 'ADMIN' },  // Char - Zeon Admin
      { team_id: teams[1].id, user_id: users[3].id, role: 'MEMBER' }  // Domon - Zeon Member
    ];

    for (const member of teamMembers) {
      await pool.query(
        'INSERT INTO team_members (id, team_id, user_id, role) VALUES ($1, $2, $3, $4)',
        [uuidv4(), member.team_id, member.user_id, member.role]
      );
    }
    console.log('✓ Created team memberships');

    // Create projects with Gunpla models
    const projects = [
      {
        id: uuidv4(),
        team_id: teams[0].id,
        name: 'RX-78-2 Gundam Perfect Build',
        description: 'Group build of the legendary RX-78-2 with full detailing',
        gunpla_model: 'MG RX-78-2 Gundam Ver.3.0',
        status: 'IN_PROGRESS',
        deadline: '2024-03-15'
      },
      {
        id: uuidv4(),
        team_id: teams[0].id,
        name: 'Freedom Gundam Group Project',
        description: 'Collaborative build of the Freedom Gundam with custom paint',
        gunpla_model: 'RG Freedom Gundam',
        status: 'PLANNING',
        deadline: '2024-04-20'
      },
      {
        id: uuidv4(),
        team_id: teams[1].id,
        name: 'Sazabi Ver.Ka Team Build',
        description: 'Zeon team build of the mighty Sazabi',
        gunpla_model: 'MG Sazabi Ver.Ka',
        status: 'IN_PROGRESS',
        deadline: '2024-03-30'
      },
      {
        id: uuidv4(),
        team_id: teams[1].id,
        name: 'Zaku II Mass Production',
        description: 'Multiple Zaku II builds with different customizations',
        gunpla_model: 'HG Zaku II',
        status: 'COMPLETED',
        deadline: '2024-01-31'
      }
    ];

    for (const project of projects) {
      await pool.query(
        `INSERT INTO projects (id, team_id, name, description, gunpla_model, status, deadline) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [project.id, project.team_id, project.name, project.description, project.gunpla_model, project.status, project.deadline]
      );
    }
    console.log('✓ Created 4 Gunpla projects');

    // Create build stages for each project
    const buildStages = [];
    const defaultStages = [
      { name: 'Snap Build', description: 'Basic assembly without glue' },
      { name: 'Panel Lining', description: 'Adding panel lines for detail' },
      { name: 'Nub Removal', description: 'Cleaning up gate marks' },
      { name: 'Seam Line Removal', description: 'Hiding seam lines' },
      { name: 'Priming', description: 'Applying primer coat' },
      { name: 'Painting', description: 'Custom color application' },
      { name: 'Decals', description: 'Applying water slide decals' },
      { name: 'Weathering', description: 'Adding battle damage effects' },
      { name: 'Top Coat', description: 'Final protective coating' },
      { name: 'Photography', description: 'Final photoshoot' }
    ];

    for (const project of projects) {
      defaultStages.forEach((stage, index) => {
        buildStages.push({
          id: uuidv4(),
          project_id: project.id,
          stage_name: stage.name,
          description: stage.description,
          order_index: index,
          is_completed: project.status === 'COMPLETED' || (project.status === 'IN_PROGRESS' && index < 4),
          completed_at: (project.status === 'COMPLETED' || (project.status === 'IN_PROGRESS' && index < 4)) ? new Date() : null
        });
      });
    }

    for (const stage of buildStages) {
      await pool.query(
        `INSERT INTO build_stages (id, project_id, stage_name, description, order_index, is_completed, completed_at) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [stage.id, stage.project_id, stage.stage_name, stage.description, stage.order_index, stage.is_completed, stage.completed_at]
      );
    }
    console.log('✓ Created build stages for all projects');

    // Create tasks
    const tasks = [
      // RX-78-2 Project tasks
      {
        project_id: projects[0].id,
        assigned_to: users[0].id,
        title: 'Frame Assembly',
        description: 'Complete the inner frame assembly with careful nub removal',
        status: 'DONE',
        priority: 'HIGH',
        due_date: '2024-02-01'
      },
      {
        project_id: projects[0].id,
        assigned_to: users[2].id,
        title: 'Armor Panel Lining',
        description: 'Apply panel liner to all white armor pieces',
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        due_date: '2024-02-10'
      },
      {
        project_id: projects[0].id,
        assigned_to: users[0].id,
        title: 'Weapon Detailing',
        description: 'Detail paint the beam rifle and shield',
        status: 'TODO',
        priority: 'MEDIUM',
        due_date: '2024-02-15'
      },
      // Freedom Project tasks
      {
        project_id: projects[1].id,
        assigned_to: users[2].id,
        title: 'Research Color Scheme',
        description: 'Decide on custom color palette for the build',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        due_date: '2024-02-20'
      },
      // Sazabi Project tasks
      {
        project_id: projects[2].id,
        assigned_to: users[1].id,
        title: 'Red Armor Painting',
        description: 'Apply custom red metallic paint to armor pieces',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        due_date: '2024-02-25'
      },
      {
        project_id: projects[2].id,
        assigned_to: users[3].id,
        title: 'Psycho Frame Effect',
        description: 'Create glowing effect for psycho frame parts',
        status: 'TODO',
        priority: 'CRITICAL',
        due_date: '2024-03-01'
      },
      // Zaku Project tasks (completed)
      {
        project_id: projects[3].id,
        assigned_to: users[1].id,
        title: 'Green Camo Pattern',
        description: 'Apply camouflage pattern to main body',
        status: 'DONE',
        priority: 'MEDIUM',
        due_date: '2024-01-15'
      },
      {
        project_id: projects[3].id,
        assigned_to: users[3].id,
        title: 'Spike Armor Weathering',
        description: 'Add rust and wear effects to shoulder spikes',
        status: 'DONE',
        priority: 'LOW',
        due_date: '2024-01-20'
      }
    ];

    for (const task of tasks) {
      await pool.query(
        `INSERT INTO tasks (id, project_id, assigned_to, title, description, status, priority, due_date) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [uuidv4(), task.project_id, task.assigned_to, task.title, task.description, task.status, task.priority, task.due_date]
      );
    }
    console.log('✓ Created 8 tasks');

    // Create some comments
    const allTasks = await pool.query('SELECT * FROM tasks');
    const comments = [
      {
        task_id: allTasks.rows[0].id,
        user_id: users[0].id,
        content: 'Frame assembly complete! The joints are really tight on this kit.'
      },
      {
        task_id: allTasks.rows[0].id,
        user_id: users[2].id,
        content: 'Looking good! Can\'t wait to see it with armor on.'
      },
      {
        task_id: allTasks.rows[4].id,
        user_id: users[1].id,
        content: 'Using Tamiya Metallic Red for the main armor. Photos coming soon!'
      }
    ];

    for (const comment of comments) {
      await pool.query(
        'INSERT INTO comments (id, task_id, user_id, content) VALUES ($1, $2, $3, $4)',
        [uuidv4(), comment.task_id, comment.user_id, comment.content]
      );
    }
    console.log('✓ Created 3 comments');

    console.log('\n🎉 Database seeded successfully with Gunpla data!');
    console.log('\nLogin credentials:');
    console.log('  Amuro Ray: amuro@whitebase.com / password123');
    console.log('  Char Aznable: char@zeon.com / password123');
    console.log('  Kira Yamato: kira@archangel.com / password123');
    console.log('  Domon Kasshu: domon@shining.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
