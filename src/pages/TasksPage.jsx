import React, { useMemo, useState } from 'react';

const STATUS_OPTIONS = ['To Do', 'In Progress', 'Completed'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High'];

export default function TasksPage({
  currentUser,
  allUsers,
  myTeams,
  myTasks,
  onCreateTask,
  onUpdateTaskStatus,
  onDeleteTask,
  onNavigate,
}) {
  const [selectedTeamId, setSelectedTeamId] = useState(myTeams[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState(currentUser.id);
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10)
  );
  const [priority, setPriority] = useState('Medium');
  const [milestone, setMilestone] = useState('Milestone 1: MVP');

  const [filterTeam, setFilterTeam] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [error, setError] = useState('');

  const activeTeamForForm = myTeams.find((t) => t.id === (selectedTeamId || myTeams[0]?.id));
  const formMembers = useMemo(() => {
    if (!activeTeamForForm) return [currentUser];
    return activeTeamForForm.memberIds
      .map((id) => allUsers.find((u) => u.id === id))
      .filter(Boolean);
  }, [activeTeamForForm, allUsers, currentUser]);

  const effectiveAssigneeId = formMembers.some((m) => m.id === assigneeId)
    ? assigneeId
    : formMembers[0]?.id || currentUser.id;

  const filteredTasks = useMemo(() => {
    return myTasks.filter((task) => {
      if (filterTeam !== 'All' && task.teamId !== filterTeam) return false;
      if (filterStatus !== 'All' && task.status !== filterStatus) return false;
      return true;
    });
  }, [myTasks, filterTeam, filterStatus]);

  const completedCount = myTasks.filter((t) => t.status === 'Completed').length;
  const progressPercent =
    myTasks.length > 0 ? Math.round((completedCount / myTasks.length) * 100) : 0;

  function handleCreate(e) {
    e.preventDefault();
    setError('');
    const teamId = selectedTeamId || myTeams[0]?.id;
    if (!teamId) {
      setError('Create or join a team first before adding team tasks.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    onCreateTask({
      teamId,
      title: title.trim(),
      description: description.trim(),
      assigneeId: effectiveAssigneeId,
      deadline,
      priority,
      milestone: milestone.trim() || 'General Milestone',
    });
    setTitle('');
    setDescription('');
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1>Tasks &amp; Milestones</h1>
          <p className="page-subtitle">
            Break team projects into clear milestones, assign owners, and update task status.
          </p>
        </div>
        <div className="completeness-pill">
          <span>Overall Completion</span>
          <strong>
            {completedCount}/{myTasks.length} ({progressPercent}%)
          </strong>
        </div>
      </div>

      {myTeams.length === 0 ? (
        <div className="empty-state-card">
          <h3>Create a team to start tracking tasks</h3>
          <p>
            Tasks and milestones belong to student teams. Launch a team or accept an invitation
            first.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('teams')}
          >
            Go to My Teams
          </button>
        </div>
      ) : (
        <div className="two-col-grid">
          <form onSubmit={handleCreate} className="card form-stack">
            <h2>Create New Task</h2>
            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="task-team">Team</label>
              <select
                id="task-team"
                value={selectedTeamId || myTeams[0].id}
                onChange={(e) => setSelectedTeamId(e.target.value)}
              >
                {myTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-title">Task Title</label>
              <input
                id="task-title"
                type="text"
                placeholder="e.g. Build pitch deck slides"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="task-desc">Details</label>
              <textarea
                id="task-desc"
                rows={2}
                placeholder="What needs to be delivered?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="task-assignee">Assign Member</label>
                <select
                  id="task-assignee"
                  value={effectiveAssigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                >
                  {formMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="task-deadline">Deadline</label>
                <input
                  id="task-deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="task-priority">Priority</label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="task-milestone">Milestone</label>
                <input
                  id="task-milestone"
                  type="text"
                  value={milestone}
                  onChange={(e) => setMilestone(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              Add Task
            </button>
          </form>

          <section className="card form-stack">
            <div className="card-header">
              <div>
                <h2>Team Task Board</h2>
                <p>Filter tasks by team or status and update progress inline.</p>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="filter-task-team">Filter by Team</label>
                <select
                  id="filter-task-team"
                  value={filterTeam}
                  onChange={(e) => setFilterTeam(e.target.value)}
                >
                  <option value="All">All My Teams</option>
                  {myTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="filter-task-status">Filter by Status</label>
                <select
                  id="filter-task-status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="empty-inline">
                <p className="muted-text">
                  No tasks match this filter yet. Create a task on the left to get started.
                </p>
              </div>
            ) : (
              <div className="list-stack">
                {filteredTasks.map((task) => {
                  const team = myTeams.find((t) => t.id === task.teamId);
                  const assignee = allUsers.find((u) => u.id === task.assigneeId);

                  return (
                    <article key={task.id} className="task-row-card">
                      <div className="task-row-top">
                        <div>
                          <div className="title-with-badge">
                            <strong>{task.title}</strong>
                            <span
                              className={`badge ${
                                task.status === 'Completed' ? 'badge-pink' : 'badge-neutral'
                              }`}
                            >
                              {task.status}
                            </span>
                          </div>
                          {task.description && <p className="muted-text">{task.description}</p>}
                          <p className="muted-small">
                            {team?.name} &middot; {task.milestone} &middot; Assigned to{' '}
                            {assignee?.name || 'Member'} &middot; Due {task.deadline || 'TBD'} &middot;{' '}
                            {task.priority} priority
                          </p>
                        </div>
                      </div>

                      <div className="task-controls">
                        <div className="status-switcher" role="group" aria-label="Task status">
                          {STATUS_OPTIONS.map((status) => (
                            <button
                              key={status}
                              type="button"
                              className={`choice-pill choice-pill-sm ${
                                task.status === status ? 'is-active' : ''
                              }`}
                              onClick={() => onUpdateTaskStatus(task.id, status)}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="link-btn link-btn-muted"
                          onClick={() => onDeleteTask(task.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
