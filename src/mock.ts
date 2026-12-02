// P4 mock data still left: the people on tickets (U6). Rule 27: every value here is a {placeholder}.
const ticketOf = ['{ticketKey1}', '{ticketKey2}', '{ticketKey3}', '{ticketKey4}', '{ticketKey5}'];
const watcher = '{watcherName} (Watcher)';
export const ticketPeople: Record<string, string[]> = {
  [ticketOf[0]]: ['{assigneeName1} (Assignee)', watcher],
  [ticketOf[1]]: ['{assigneeName1} (Assignee)', watcher],
  [ticketOf[2]]: ['{assigneeName3} (Assignee)', watcher],
  [ticketOf[3]]: ['{assigneeName2} (Assignee)', watcher],
  [ticketOf[4]]: ['{assigneeName3} (Assignee)', watcher],
};
