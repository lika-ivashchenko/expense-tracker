const COMMENTS_URL = 'https://jsonplaceholder.typicode.com/comments?postId=2';
const RATE_URL = 'https://api.frankfurter.dev/v2/rate';
 
function todayISO() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 10);
}
 
// API не повертає суму, тому вона виводиться з довжини коментаря
function commentToOperation(comment) {
    return {
        id: `api-${comment.id}`,
        name: comment.name,
        note: comment.body,
        category: 'other',
        date: todayISO(),
        amount: 50 + comment.body.length % 250,
        type: 'витрата',
        source: 'api'
    };
}
 
// Мок-операції з JSONPlaceholder: GET /comments?postId=2 (name - призначення, body - коментар)
async function fetchComments() {
    const response = await fetch(COMMENTS_URL);
    if (!response.ok) throw new Error(`Сервер відповів кодом ${response.status}`);
    return response.json();
}
 
// Курс обміну з Frankfurter API: GET /v2/rate/{base}/{quote}
async function fetchRate(from, to) {
    if (from === to) return 1;
 
    const response = await fetch(`${RATE_URL}/${from}/${to}`);
    if (!response.ok) throw new Error(`Сервер відповів кодом ${response.status}`);
 
    const { rate } = await response.json();
    return rate;
}
 