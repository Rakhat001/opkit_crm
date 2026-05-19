import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import { api, TaskStatus } from '../utils/api';
import type { Task, TaskStats } from '../utils/api';
import { TaskCard } from './TaskCard';
import { TaskModal } from './TaskModal';
import { LogOut, Plus, CheckSquare, ClipboardList, TrendingUp } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user, token, logout } = useAuth();
  const { socket, addToast } = useWebSocket();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<TaskStats>({ TODO: 0, IN_PROGRESS: 0, DONE: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const refreshStats = useCallback(async () => {
    if (!token) return;
    try {
      const taskStats = await api.getStats(token);
      setStats(taskStats);
    } catch (e) {
      console.error('Ошибка обновления статистики:', e);
    }
  }, [token]);

  useEffect(() => {
    const fetchData = async () => {
      if (!token) return;
      try {
        const allTasks = await api.getTasks(token);
        setTasks(allTasks);

        const taskStats = await api.getStats(token);
        setStats(taskStats);
      } catch (e) {
        console.error('Ошибка загрузки данных:', e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [token]);

  useEffect(() => {
    if (!socket) return;

    socket.on('taskCreated', (task: Task) => {
      setTasks((prev) => {
        if (prev.some((t) => t.id === task.id)) return prev;
        return [task, ...prev];
      });
      void refreshStats();
      addToast('Новая задача', `Создана задача "${task.title}"`, 'created');
    });

    socket.on('taskUpdated', (data: { id: string; title: string; description?: string; status: TaskStatus; updatedAt: string }) => {
      const statusMap: Record<string, string> = {
        TODO: 'В очереди',
        IN_PROGRESS: 'В работе',
        DONE: 'Выполнено',
      };

      setTasks((prev) =>
        prev.map((t) =>
          t.id === data.id
            ? { ...t, title: data.title, description: data.description, status: data.status, updatedAt: data.updatedAt }
            : t
        )
      );
      void refreshStats();

      addToast(
        'Задача обновлена',
        `Задача "${data.title}" переведена в статус "${statusMap[data.status]}"`,
        'updated'
      );
    });

    socket.on('taskDeleted', (data: { id: string }) => {
      setTasks((prev) => {
        const deletedTask = prev.find((t) => t.id === data.id);
        if (deletedTask) {
          addToast('Задача удалена', `Задача "${deletedTask.title}" была успешно удалена`, 'deleted');
        }
        return prev.filter((t) => t.id !== data.id);
      });
      void refreshStats();
    });

    return () => {
      socket.off('taskCreated');
      socket.off('taskUpdated');
      socket.off('taskDeleted');
    };
  }, [socket, addToast, refreshStats]);

  const handleCreateTask = async (title: string, description: string) => {
    if (!token) return;
    await api.createTask({ title, description }, token);
  };

  const handleUpdateStatus = async (id: string, newStatus: TaskStatus) => {
    if (!token) return;
    await api.updateTask(id, { status: newStatus }, token);
  };

  const handleDeleteTask = async (id: string) => {
    if (!token) return;
    await api.deleteTask(id, token);
  };

  const todoTasks = tasks.filter((t) => t.status === TaskStatus.TODO);
  const inProgressTasks = tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS);
  const doneTasks = tasks.filter((t) => t.status === TaskStatus.DONE);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header className="dashboard-header">
        <div className="brand">
          <div className="logo-icon">O</div>
          <span className="brand-name">OpKit CRM</span>
        </div>

        <div className="header-actions">

          <div className="user-profile">
            <div className="user-avatar">{user?.email[0].toUpperCase()}</div>
            <span className="user-email">{user?.email}</span>
          </div>

          <button className="logout-btn" onClick={logout} title="Выйти из аккаунта">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="stats-container">
          <div className="stat-card todo">
            <div className="stat-info">
              <span className="stat-title">В очереди</span>
              <span className="stat-value">{stats.TODO}</span>
            </div>
            <div className="stat-icon">
              <ClipboardList size={22} />
            </div>
          </div>

          <div className="stat-card inprogress">
            <div className="stat-info">
              <span className="stat-title">В работе</span>
              <span className="stat-value">{stats.IN_PROGRESS}</span>
            </div>
            <div className="stat-icon">
              <TrendingUp size={22} />
            </div>
          </div>

          <div className="stat-card done">
            <div className="stat-info">
              <span className="stat-title">Выполнено</span>
              <span className="stat-value">{stats.DONE}</span>
            </div>
            <div className="stat-icon">
              <CheckSquare size={22} />
            </div>
          </div>
        </section>

        <section className="dashboard-toolbar">
          <div className="dashboard-title-group">
            <h2 className="dashboard-page-title">Управление задачами</h2>
          </div>

          <button className="add-task-btn" onClick={() => setIsModalOpen(true)}>
            <Plus size={18} /> Добавить задачу
          </button>
        </section>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
            Загрузка ваших задач...
          </div>
        ) : (
          <section className="kanban-board">
            <div className="kanban-column">
              <div className="column-header">
                <div className="column-title-group">
                  <span className="column-dot todo"></span>
                  <h3 className="column-title">В очереди</h3>
                </div>
                <span className="column-counter">{todoTasks.length}</span>
              </div>
              <div className="column-tasks-container">
                {todoTasks.length === 0 ? (
                  <div className="empty-column-state">Нет задач в очереди</div>
                ) : (
                  todoTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onUpdateStatus={handleUpdateStatus}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="kanban-column">
              <div className="column-header">
                <div className="column-title-group">
                  <span className="column-dot inprogress"></span>
                  <h3 className="column-title">В работе</h3>
                </div>
                <span className="column-counter">{inProgressTasks.length}</span>
              </div>
              <div className="column-tasks-container">
                {inProgressTasks.length === 0 ? (
                  <div className="empty-column-state">Нет задач в работе</div>
                ) : (
                  inProgressTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onUpdateStatus={handleUpdateStatus}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="kanban-column">
              <div className="column-header">
                <div className="column-title-group">
                  <span className="column-dot done"></span>
                  <h3 className="column-title">Выполнено</h3>
                </div>
                <span className="column-counter">{doneTasks.length}</span>
              </div>
              <div className="column-tasks-container">
                {doneTasks.length === 0 ? (
                  <div className="empty-column-state">Нет выполненных задач</div>
                ) : (
                  doneTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onUpdateStatus={handleUpdateStatus}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateTask}
      />
    </div>
  );
};
