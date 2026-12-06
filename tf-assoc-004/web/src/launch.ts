// One-shot hand-off from the History tab to the Quiz tab: "practise these questions".
let pending: { ids: string[]; label: string } | null = null
export const queueQuiz = (ids: string[], label: string) => { pending = { ids, label } }
export const takeQuiz = () => { const p = pending; pending = null; return p }
