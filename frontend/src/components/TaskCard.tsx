import React from "react";
import { TaskStatus } from "../utils/api";
import type { Task } from "../utils/api";
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";

interface TaskCardProps {
  task: Task;
  onUpdateStatus: (id: string, newStatus: TaskStatus) => void;
  onDelete: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onUpdateStatus,
  onDelete,
}) => {

  return (
    <div className="task-card">
      <div className="task-card-header">
        <h4 className="task-title">{task.title}</h4>
      </div>

      {task.description && <p className="task-desc">{task.description}</p>}

      <div className="task-meta">
        <div />

        <div className="task-actions">
          {task.status !== TaskStatus.TODO && (
            <button
              className="card-action-btn"
              title="Переместить назад"
              onClick={() => {
                const prevStatus =
                  task.status === TaskStatus.DONE
                    ? TaskStatus.IN_PROGRESS
                    : TaskStatus.TODO;
                onUpdateStatus(task.id, prevStatus);
              }}
            >
              <ArrowLeft size={14} />
            </button>
          )}

          <button
            className="card-action-btn delete"
            title="Удалить задачу"
            onClick={() => onDelete(task.id)}
          >
            <Trash2 size={14} />
          </button>

          {task.status !== TaskStatus.DONE && (
            <button
              className="card-action-btn"
              title="Переместить вперед"
              onClick={() => {
                const nextStatus =
                  task.status === TaskStatus.TODO
                    ? TaskStatus.IN_PROGRESS
                    : TaskStatus.DONE;
                onUpdateStatus(task.id, nextStatus);
              }}
            >
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
