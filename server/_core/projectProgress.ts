type CompletionItem = { completed: boolean | null | undefined };

export function calculateProjectCompletion(
  tasks: CompletionItem[],
  subtasks: CompletionItem[],
  milestones: CompletionItem[]
) {
  const totalItems = tasks.length + subtasks.length + milestones.length;
  if (totalItems === 0) return 0;

  const completedItems =
    tasks.filter((item) => Boolean(item.completed)).length +
    subtasks.filter((item) => Boolean(item.completed)).length +
    milestones.filter((item) => Boolean(item.completed)).length;

  return Math.round((completedItems / totalItems) * 100);
}
